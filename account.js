(() => {
  const $ = (s) => document.querySelector(s),
    panel = $("#panel"),
    content = $("#content"),
    notice = $("#notice"),
    account = $(".account");
  const escape = (s) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const num = (n) => n.toLocaleString("fa-IR");
  async function api(path, data) {
    const r = await fetch(
      "api/" + path,
      data
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        : { cache: "no-store" },
    );
    if (!r.ok || !r.headers.get("content-type")?.includes("application/json"))
      throw Error(
        {
          400: "اطلاعات واردشده را بررسی کنید.",
          401: "ایمیل یا رمز اشتباه است یا نشست شما پایان یافته است.",
          409: "این آدرس قابل ثبت نیست.",
          429: "تعداد درخواست‌ها زیاد است. کمی بعد تلاش کنید.",
        }[r.status] || "سرویس حساب کاربری در دسترس نیست.",
      );
    return r.json();
  }
  function run(fn) {
    return async (e) => {
      e?.preventDefault();
      notice.textContent = "";
      try {
        await fn(e);
      } catch (err) {
        notice.textContent = err.message;
      }
    };
  }
  function screen(title, html) {
    $("#heading").textContent = title;
    content.innerHTML = html;
    notice.textContent = "";
  }
  function auth(register = false) {
    const action = register ? "ثبت‌نام" : "ورود";
    screen(
      action,
      `<form><label>ایمیل<input type=email name=email dir=ltr required autocomplete=email maxlength=254></label>
 <label>رمز عبور<input type=password name=password dir=ltr required minlength=10 maxlength=256 autocomplete="${register ? "new" : "current"}-password"></label>
 <small>حداقل ۱۰ نویسه</small><button class=primary>${action}</button></form>
 <button id=switch>${register ? "قبلاً ثبت‌نام کرده‌ام" : "ساخت حساب جدید"}</button>`,
    );
    $("#switch").onclick = () => auth(!register);
    $("#content form").onsubmit = run(async (e) => {
      await api(
        register ? "register" : "login",
        Object.fromEntries(new FormData(e.target)),
      );
      await dashboard();
    });
  }
  const message =
    "<label>پیام<textarea rows=3 name=body maxlength=2000 required></textarea></label><button class=primary>ارسال پیام</button>";
  async function dashboard() {
    const user = await api("me");
    account.textContent = user.email ? "حساب من" : "ورود / ثبت‌نام";
    if (!user.email) return auth();
    const tickets = await api("tickets");
    screen(
      user.staff ? "مدیریت پشتیبانی" : "تیکت‌های من",
      `<small>${escape(user.email)}</small> <button id=exit>خروج</button>
 <details ${tickets.length ? "" : "open"}><summary>ثبت درخواست جدید</summary><form><label>موضوع<input required maxlength=100 name=title></label>${message}</form></details>
 <button id=refresh>به‌روزرسانی پیام‌ها ↻</button>
 ${tickets
   .map(
     (
       t,
     ) => `<article><strong>کد ${num(t.id)} · ${escape(t.title)}</strong><small>${user.staff ? escape(t.email) : ""} · ${t.closed ? "بسته" : t.messages.at(-1)?.staff ? "پاسخ داده شد" : "در انتظار پاسخ"}</small>
 <details><summary>گفت‌وگو</summary>
 ${t.messages.map((m) => `<small>${m.staff ? "پشتیبانی" : "مشتری"} · ${new Date(m.created).toLocaleString("fa-IR")}</small><p dir=auto>${escape(m.body)}</p>`).join("")}
 ${t.closed ? "" : `<form data-id="${t.id}">${message}</form><button data-close="${t.id}">بستن تیکت</button>`}</details></article>`,
   )
   .join("")}`,
    );
    $("#exit").onclick = run(async () => {
      await api("logout", {});
      account.textContent = "ورود / ثبت‌نام";
      panel.close();
    });
    $("#refresh").onclick = run(dashboard);
    for (const f of content.querySelectorAll("form"))
      f.onsubmit = run(async () => {
        const result = await api("tickets", {
          id: Number(f.dataset.id) || undefined,
          ...Object.fromEntries(new FormData(f)),
        });
        await dashboard();
        notice.textContent = "پیام ثبت شد. کد پیگیری " + num(result.ticket);
      });
    for (const b of content.querySelectorAll("[data-close]"))
      b.onclick = run(async () => {
        await api("tickets", { id: Number(b.dataset.close), close: true });
        await dashboard();
      });
  }
  $("#dismiss").onclick = () => panel.close();
  account.onclick = $(".support").onclick = run(async () => {
    if (location.hostname === "mmdrez123.github.io") {
      location.assign("https://adib-tarh-ariyan.sonic222390.workers.dev/?account");
      return;
    }
    screen("حساب کاربری و پشتیبانی", "در حال اتصال…");
    panel.showModal();
    try {
      await dashboard();
    } catch {
      screen("پشتیبانی", "برای پیگیری درخواست با دفتر شرکت تماس بگیرید.");
      notice.textContent = "ورود و ثبت‌نام در این نسخه در دسترس نیست.";
    }
  });
  if (new URLSearchParams(location.search).has("account")) account.click();
})();
