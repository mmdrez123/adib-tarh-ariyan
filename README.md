# ادیب طرح آرین

برای اجرای کامل از Node.js 24 و دیسک پایدار استفاده کنید. در GitHub Pages فقط نمایشگر و تماس تلفنی کار می‌کنند.

```sh
npm ci
export DB=/path/to/private-volume/adib.sqlite
export STAFF_EMAIL=support@example.org
read -rs -p "Staff password: " STAFF_PASSWORD
STAFF_PASSWORD="$STAFF_PASSWORD" node server.mjs --staff
unset STAFF_PASSWORD
NODE_ENV=production npm start
```

مسیر و ایمیل نمونه را عوض کنید. پوشهٔ پایگاه داده باید موجود، قابل نوشتن و خارج از مسیر عمومی سایت باشد. دستور staff حساب پشتیبان را می‌سازد یا رمز آن را تغییر می‌دهد و نشست‌های قبلی را می‌بندد. از ایمیل اختصاصی و رمز حداقل ۱۲ نویسه‌ای استفاده کنید. DB و STAFF_EMAIL باید در محیط اجرای سرور هم تنظیم شوند.

سایت را در ریشهٔ دامنه با HTTPS و یک نمونهٔ سرور روی PORT (پیش‌فرض ۳۰۰۰) ارائه کنید. پشت پراکسی، تنظیم trust proxy را فقط برای پراکسی مورد اعتماد انجام دهید تا محدودیت درخواست برای هر مشتری جدا باشد. از پایگاه داده نسخهٔ پشتیبان بگیرید. ایمیل کاربران تأیید نمی‌شود و صرفاً شناسهٔ ورود است. برای توسعهٔ محلی npm start را بدون NODE_ENV اجرا کنید.

برای بازسازی مدل‌ها از three@0.160.1 و esbuild طبق توضیح بالای gear-source.js استفاده کنید.

## Cloudflare Workers + D1

نسخهٔ آنلاین در https://adib-tarh-ariyan.sonic222390.workers.dev است. دکمه‌های حساب و پشتیبانی در GitHub Pages همین نسخه را باز می‌کنند. نشست در کوکی امن دامنهٔ Worker ذخیره می‌شود.

برای حساب مدیر با شناسهٔ support@adib.invalid یک رمز تصادفی حداقل ۱۶ نویسه‌ای را با دستور زیر یا از بخش Variables and Secrets به صورت Secret تنظیم کنید. این حساب امکان ثبت‌نام عمومی ندارد.

```sh
npx wrangler secret put STAFF_PASSWORD
```

برای اجرای محلی و انتشار تغییرات بعدی به ترتیب از دستورات زیر استفاده کنید. سرور Node و Worker پایگاه دادهٔ مشترک ندارند.

```sh
npm ci
npx wrangler d1 migrations apply DB --local
npm run dev
# بعد از تست و توقف سرور محلی
npx wrangler d1 migrations apply DB --remote
npm run deploy
```
