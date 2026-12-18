import { Buffer } from "node:buffer";
import {
  randomBytes,
  createHash,
  timingSafeEqual,
  pbkdf2Sync,
} from "node:crypto";
const random = () => randomBytes(32).toString("hex");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const reply = (data = {}, status = 200, cookie) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    },
  });
const fail = (status) => reply({}, status);
const age = 604800;
const cookie = (token = "") =>
  "__Host-ata=" +
  token +
  "; Secure; HttpOnly; Path=/; SameSite=Strict; Max-Age=" +
  (token ? age : 0);
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const route = req.method + " " + url.pathname;
    const sql = (q, ...args) => env.DB.prepare(q).bind(...args);
    const key = req.headers.get("CF-Connecting-IP") || "local";
    const session = hash(
      req.headers
        .get("Cookie")
        ?.match(/(?:^|; *)__Host-ata=([a-f0-9]{64})\b/)?.[1] || "",
    );
    let data = {};
    if (req.method === "POST") {
      if (
        req.headers.get("Origin") !== url.origin ||
        req.headers.get("Content-Type") !== "application/json"
      )
        return fail(403);
      if (Number(req.headers.get("Content-Length") || Infinity) > 16384)
        return fail(413);
      if (!(await env.POSTS.limit({ key })).success) return fail(429);
      try {
        data = await req.json();
      } catch {
        return fail(400);
      }
      if (!data || typeof data !== "object") return fail(400);
    }
    if (route === "POST /api/login" || route === "POST /api/register") {
      if (!(await env.AUTH.limit({ key })).success) return fail(429);
      const email =
        typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
      const { password } = data;
      if (
        !/^\S+@\S+\.\S+$/.test(email) ||
        email.length > 254 ||
        typeof password !== "string" ||
        password.length < 10 ||
        password.length > 256
      )
        return fail(400);
      const staff = email === env.STAFF_EMAIL;
      const register = route.endsWith("/register");
      if (staff) {
        if (register) return fail(409);
        if (
          !env.STAFF_PASSWORD ||
          env.STAFF_PASSWORD.length < 16 ||
          !timingSafeEqual(hashBytes(password), hashBytes(env.STAFF_PASSWORD))
        )
          return fail(401);
      } else {
        const row = await sql(
          "SELECT * FROM users WHERE email=?",
          email,
        ).first();
        const salt = row?.salt || random();
        const derived = pbkdf2Sync(password, salt, 100000, 32, "sha256");
        if (register) {
          if (
            !(
              await sql(
                "INSERT OR IGNORE INTO users VALUES(?,?,?)",
                email,
                salt,
                derived.toString("hex"),
              ).run()
            ).meta.changes
          )
            return fail(409);
        } else if (
          !row ||
          !timingSafeEqual(derived, Buffer.from(row.key, "hex"))
        )
          return fail(401);
      }
      const token = random();
      await env.DB.batch([
        sql(
          "DELETE FROM sessions WHERE expires<=? OR hash=?",
          Date.now(),
          session,
        ),
        sql(
          "INSERT INTO sessions VALUES(?,?,?,?)",
          hash(token),
          email,
          Date.now() + age * 1000,
          +staff,
        ),
      ]);
      return reply({}, 200, cookie(token));
    }
    if (route === "POST /api/logout") {
      await sql("DELETE FROM sessions WHERE hash=?", session).run();
      return reply({}, 200, cookie());
    }
    const user = await sql(
      "SELECT email,staff FROM sessions WHERE hash=? AND expires>?",
      session,
      Date.now(),
    ).first();
    if (route === "GET /api/me") return reply(user || {});
    if (!user) return fail(401);
    const { email, staff } = user;
    if (route === "GET /api/tickets") {
      const { results } = await sql(
        "SELECT t.*,m.staff,m.body,m.created FROM tickets t JOIN messages m ON m.ticket=t.id WHERE t.email=? OR ? ORDER BY t.id DESC,m.rowid",
        email,
        staff,
      ).all();
      const tickets = new Map();
      for (const {
        id,
        email,
        title,
        closed,
        staff,
        body,
        created,
      } of results) {
        if (!tickets.has(id))
          tickets.set(id, { id, email, title, closed, messages: [] });
        tickets.get(id).messages.push({ staff, body, created });
      }
      return reply([...tickets.values()]);
    }
    if (route !== "POST /api/tickets") return fail(404);
    const { id, title, body, close } = data;
    if (id !== undefined && !Number.isSafeInteger(id)) return fail(400);
    if (close && id) {
      const res = await sql(
        "UPDATE tickets SET closed=1 WHERE id=? AND (email=? OR ?)",
        id,
        email,
        staff,
      ).run();
      return res.meta.changes ? reply() : fail(403);
    }
    if (typeof body !== "string" || !body.trim() || body.length > 2000)
      return fail(400);
    if (id !== undefined) {
      const res = await sql(
        "INSERT INTO messages SELECT id,?,?,? FROM tickets WHERE id=? AND closed=0 AND (email=? OR ?)",
        staff,
        body,
        Date.now(),
        id,
        email,
        staff,
      ).run();
      return res.meta.changes ? reply({ ticket: id }) : fail(403);
    }
    if (typeof title !== "string" || !title.trim() || title.length > 100)
      return fail(400);
    const [res] = await env.DB.batch([
      sql("INSERT INTO tickets(email,title) VALUES(?,?)", email, title),
      sql(
        "INSERT INTO messages VALUES(last_insert_rowid(),?,?,?)",
        staff,
        body,
        Date.now(),
      ),
    ]);
    return reply({ ticket: res.meta.last_row_id });
  },
};
function hashBytes(value) {
  return createHash("sha256").update(value).digest();
}
