import express from "express";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
const db = new DatabaseSync(process.env.DB || "accounts.sqlite");
db.exec(`CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,salt TEXT,key TEXT,staff INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,email TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY,email TEXT,title TEXT,closed INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS messages(ticket INTEGER,staff INTEGER,body TEXT,created INTEGER);`);
const sql = (q) => db.prepare(q),
  random = () => randomBytes(32).toString("hex"),
  hash = (x) => createHash("sha256").update(x).digest("hex");
const app = express();
app.use("/assets", express.static("assets"));
app.get("/", (req, res) => res.sendFile("index.html", { root: "." }));
for (const file of [
  "index.html",
  "site.js",
  "account.js",
  "style.css",
  "sitemap.xml",
  "google9a9f50fd87b01a6c.html",
])
  app.get("/" + file, (req, res) => res.sendFile(file, { root: "." }));
app.use(
  "/api",
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET" && !req.is("application/json"))
      return res.sendStatus(415);
    next();
  },
  express.json({ limit: "16kb" }),
  rateLimit({ windowMs: 60000, limit: 90 }),
);
const lifetime = 7 * 86400000;
const cookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/api",
};
app.use("/api", (req, res, next) => {
  req.hash = hash(
    req.headers.cookie?.match(/(?:^|; *)ata=([a-f0-9]{64})\b/)?.[1] || "",
  );
  req.email = sql("SELECT email FROM sessions WHERE hash=? AND expires>?").get(
    req.hash,
    Date.now(),
  )?.email;
  req.staff =
    !!req.email &&
    req.email === process.env.STAFF_EMAIL &&
    !!sql("SELECT staff FROM users WHERE email=?").get(req.email)?.staff;
  next();
});
app.post(
  ["/api/login", "/api/register"],
  rateLimit({ limit: 12, windowMs: 600000 }),
  async (req, res) => {
    const { email: raw, password } = req.body;
    const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    if (
      !/^\S+@\S+\.\S+$/.test(email) ||
      email.length > 254 ||
      typeof password !== "string" ||
      password.length < 10 ||
      password.length > 256
    )
      return res.sendStatus(400);
    const user = sql("SELECT * FROM users WHERE email=?").get(email);
    const salt = user?.salt || random();
    const key = await promisify(scrypt)(password, salt, 64, {
      N: 32768,
      maxmem: 67108864,
    });
    if (req.path === "/api/register") {
      if (
        email === process.env.STAFF_EMAIL ||
        !sql("INSERT OR IGNORE INTO users VALUES(?,?,?,0)").run(
          email,
          salt,
          key.toString("hex"),
        ).changes
      )
        return res.sendStatus(409);
    } else if (!user || !timingSafeEqual(key, Buffer.from(user.key, "hex")))
      return res.sendStatus(401);
    const token = random();
    sql("DELETE FROM sessions WHERE expires<=? OR hash=?").run(
      Date.now(),
      req.hash,
    );
    sql("INSERT INTO sessions VALUES(?,?,?)").run(
      hash(token),
      email,
      Date.now() + lifetime,
    );
    res.cookie("ata", token, { ...cookie, maxAge: lifetime }).json({});
  },
);
app.get("/api/me", (req, res) =>
  res.json({ email: req.email, staff: req.staff }),
);
app.use("/api", (req, res, next) => (req.email ? next() : res.sendStatus(401)));
app.post("/api/logout", (req, res) => {
  sql("DELETE FROM sessions WHERE hash=?").run(req.hash);
  res.clearCookie("ata", cookie).json({});
});
app.get("/api/tickets", (req, res) => {
  const rows = sql(
    "SELECT * FROM tickets WHERE email=? OR ? ORDER BY id DESC",
  ).all(req.email, +req.staff);
  const messages = sql("SELECT * FROM messages WHERE ticket=? ORDER BY rowid");
  res.json(rows.map((t) => ({ ...t, messages: messages.all(t.id) })));
});
app.post("/api/tickets", (req, res) => {
  const { id, title, body, close } = req.body;
  if (id !== undefined) {
    if (
      !Number.isSafeInteger(id) ||
      !sql(
        "SELECT id FROM tickets WHERE id=? AND closed=0 AND (email=? OR ?)",
      ).get(id, req.email, +req.staff)
    )
      return res.sendStatus(403);
    if (close) {
      sql("UPDATE tickets SET closed=1 WHERE id=?").run(id);
      return res.json({});
    }
  } else if (typeof title !== "string" || !title.trim() || title.length > 100)
    return res.sendStatus(400);
  if (typeof body !== "string" || !body.trim() || body.length > 2000)
    return res.sendStatus(400);
  const ticket =
    id ??
    sql("INSERT INTO tickets(email,title) VALUES(?,?)").run(
      req.email,
      title.trim(),
    ).lastInsertRowid;
  sql("INSERT INTO messages VALUES(?,?,?,?)").run(
    ticket,
    +req.staff,
    body.trim(),
    Date.now(),
  );
  res.json({ ticket });
});
if (process.argv.includes("--staff")) {
  const email = process.env.STAFF_EMAIL,
    password = process.env.STAFF_PASSWORD,
    salt = random();
  if (
    !email ||
    email !== email.toLowerCase() ||
    !password ||
    password.length < 12
  )
    throw Error(
      "Set lowercase STAFF_EMAIL and STAFF_PASSWORD (12+ characters)",
    );
  const key = await promisify(scrypt)(password, salt, 64, {
    N: 32768,
    maxmem: 67108864,
  });
  sql("INSERT OR REPLACE INTO users VALUES(?,?,?,1)").run(
    email,
    salt,
    key.toString("hex"),
  );
  sql("DELETE FROM sessions WHERE email=?").run(email);
} else app.listen(process.env.PORT || 3000);
