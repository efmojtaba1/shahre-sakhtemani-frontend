# API Endpoints موردنیاز فرانت — برای هماهنگی با بک‌اند لاراول

> این سند همه endpointهایی است که فرانت شهر ساختمانی صدا می‌زند.
> ✅ = در `routes/api.php` موجود است · 🔶 کنترلر موجود ولی روت ثبت نشده · ❌ باید ساخته شود

## احراز هویت — ✅ موجود
```
POST /api/v1/auth/login-mobile          { phone }                    → ارسال OTP
POST /api/v1/auth/login-email           { email, password }
POST /api/v1/auth/register-email        { email, password? }
POST /api/v1/auth/verify-otp            { phone, code }              → { token, user }
POST /api/v1/auth/forgot-password       { email }
POST /api/v1/auth/reset-password        { email, code, password }
GET  /api/v1/auth/google/redirect
POST /api/v1/auth/logout
```

## Passkey — ❌ (در Laravel_13 پیاده است؛ باید منتقل شود)
```
POST /api/v1/passkeys/register/options · /passkeys/register
POST /api/v1/passkeys/authenticate/options · /passkeys/authenticate
```

## فروشگاه عمومی — ✅ موجود
```
GET /api/v1/shop/products               ?search&category&sort&page&per_page
GET /api/v1/shop/products/{identifier}  (slug یا id)
GET /api/v1/shop/categories/tree
GET /api/v1/shop/posts · /shop/posts/{id}
GET /api/v1/shop/locations/provinces
GET /api/v1/settings
```

## پنل کاربر — ✅ موجود
```
GET  /api/v1/user/profile               POST /api/v1/user/profile/update
POST /api/v1/user/change-password
GET  /api/v1/user/orders                GET /api/v1/user/orders/{orderNumber}
POST /api/v1/user/orders/confirm-delivery/{id}
GET  /api/v1/user/wallet/transactions   POST /api/v1/user/wallet/charge
POST /api/v1/user/supplier-request      POST /api/v1/user/supplier-request/documents
GET  /api/v1/user/tickets               (apiResource)
```

## 🔶/❌ جدید — فرانت ساخته، بک‌اند باید جواب بدهد

### سبد خرید و سفارش (کنترلرهای Order/Payment/Coupon موجودند؛ روت‌ها ثبت نشده)
```
🔶 POST /api/v1/orders                   — ثبت سفارش از سبد (cart سمت کلاینت)
   body: { items:[{product_id, qty, unit_price}], coupon_code?, gateway: zarinpal|zibal, note }
   → { redirect_url } (درگاه) یا { order_number }
🔶 POST /api/v1/orders/{id}/pay          — پرداخت مجدد سفارش (PaymentController@pay موجود)
🔶 POST /api/v1/coupons/check            { code, total } → { discount }
🔶 GET  /api/v1/invoices/{id}/pdf        (InvoiceController موجود)
```

### فیچرهای UX-doc (کنترلر ندارد)
```
❌ POST /api/v1/inquiries               استعلام قیمت کالای ناموجود
   body: { sale_type, product, spec?, qty, unit, name, phone } → پیامک به کارشناس

❌ POST /ai/chat                        پراکسی LLM برای دستیار هوشمند
   body: { messages:[{role, content}] } → { reply }
   نکته: کلید API فقط سمت سرور (NVIDIA/OpenRouter). system prompt در lib/api/ai.ts هست.

❌ GET  /api/v1/shop/market-prices      قیمت روز بورس کالا
   → [{ product, unit, low, high, avg, ours, trend }] — کران‌جاب روزانه از بورس کالا

❌ POST /api/v1/user/pay-links          ساخت لینک پرداخت (doc خط ۹۴)
❌ GET  /api/v1/user/pay-links          لیست لینک‌های من
❌ GET  /api/v1/pay-links/{token}       عمومی — نمایش مبلغ به بدهکار
❌ POST /api/v1/pay-links/{token}/pay   عمومی — پرداخت → درگاه
   واریزی در کارتابل به نام طرف‌حساب ثبت شود

❌ POST /api/v1/exports                 فرم صادرات
   body: { sale_type, product, tonnage, country, customs, company, phone, desc }

❌ POST /api/v1/projects/{id}/testimonials  باشگاه مشتریان — رضایت ویدئویی
❌ GET  /api/v1/guides                  راهنمای خرید (یا در پنل ادمین مدیریت شود)
```

### داده‌های فرم‌های موجود که فعلاً demo هستند
```
🔶 GET  /api/v1/user/favorites          علاقه‌مندی‌ها (مدل Review-like لازم است)
🔶 DELETE /api/v1/user/favorites/{id}
🔶 آدرس‌ها: GET/POST/PUT/DELETE /api/v1/user/addresses
🔶 تیکت‌ها پاسخ: POST /api/v1/user/tickets/{id}/reply
```

## نکات فنی
- همه روت‌های احرازداره‌دار: middleware `auth:sanctum` + هدر `Authorization: Bearer`
- درگاه‌ها: zarinpal / zibal (Setting: gateway_{name}_active)
- OTP: کد ۵ رقمی — فرانت ۴ باکس دارد؛ اگر ۵ رقمی است بگویید تا UI اصلاح شود
- Passkey: rp.id باید با دامنه فرانت یکی باشد (HTTPS الزامی)
