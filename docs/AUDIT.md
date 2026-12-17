# PrintKarr Repository Audit & Master Build Plan (Phase 0)

Date: 17 December 2026  
Branch inspected: `master` (working tree includes recent mobile-only redesign edits in `printkarr-astro/`)  
Target architecture: Two distinct products from one codebase — **Ordering App** (`apps/app`, web + Capacitor Android APK `in.printkarr.app`) and **Trust/Story Website** (`apps/web`, prerendered at `printkarr.in`), sharing `packages/ui` and `packages/core` on the existing Cloudflare backend.

---

## 1. Repository & Stack Audit

The repository currently contains **five** overlapping code trees:

| Folder | Stack | Current Role | Keep / Action |
| --- | --- | --- | --- |
| `printkarr-astro/` | Astro 7.3.8 + `@astrojs/cloudflare` 14.3.4 + Tailwind CSS v4 + TypeScript + Vitest (64 passing tests) | **Live production site & backend (`printkarr.in`)** on Cloudflare Workers (D1 SQLite, R2 bucket, KV namespaces, Razorpay live key, Google OAuth, print agent APIs, partner shop QR SaaS, Admin Ops). | **Primary backend & source of truth.** Keep all working backend APIs, D1/R2/KV bindings, partner shop routes (`/s/*`, `/partner`, `/for-shops`), and SEO routes. Split cleanly into `apps/web`, `apps/app`, `packages/ui`, `packages/core` while serving Cloudflare Worker APIs + SSR/prerender routes without downtime. |
| `agent/` | Node.js + PowerShell (`print-agent.mjs`, SumatraPDF) | Local Windows print-desk auto-print daemon polling `/api/agent/*` for Epson L3250. | Keep untouched (working production print bridge). |
| `server.mjs` + `lib/` + `public/` | Legacy Express 4 + MongoDB SSR | Earlier v0 prototype (superseded by `printkarr-astro`). | Leave untouched (do not delete without approval); not part of new build. |
| `mobile/` | Expo 58 / React Native (`printkarr-partner`) | Partner shop mobile app prototype. | Leave untouched. |
| `mobile-customer/` | Expo 58 / React Native (`printkarr-customer`) | Earlier Expo customer app prototype. | Replaced for customer APK by `apps/app` + Capacitor (`in.printkarr.app`) per Master Prompt §7. Keep folder untouched until confirmed. |

**Local Android toolchain detected (ready for Phase 5):**
- JDK 17: `C:\Program Files\Java\jdk-17\bin\java.exe`
- Android SDK: `ANDROID_HOME=D:\Android-SDK`
- Capacitor is not installed yet (will be added in `apps/app` during Phase 5).

---

## 2. Backend, Database, Storage & Auth Audit (`printkarr-astro/`)

### Cloudflare Bindings (`printkarr-astro/wrangler.toml`)
- **D1 Database (`DB`):** `printkarr-prod` (`3fa21fcd-b3ab-4764-a395-5394e9bf9f2e`)
  - Schema (`src/lib/db/schema.sql`) + migrations `001`–`007`: `users`, `addresses`, `orders`, `purchases`, `drafts`, `wallets`, `wallet_transactions`, `coupons`, `packs`, `pack_subscriptions`, `settings`, `shops`, `shop_leads`, `funnel_events`, `referrals`, plus pending migration `007_ready_prints_catalog.sql` (`products`, `order_items`, `otp_challenges`, `order_issues`).
- **R2 Storage (`UPLOADS`):** `printkarr-uploads` (private object storage for uploaded PDFs/images, served only via authenticated/token-checked API endpoints `/api/order/file/[id]`, `/api/admin/orders/file/[id]`, `/api/agent/file/[id]`).
- **KV Namespaces:** `SESSION`, `SESSIONS`, `RATE_LIMIT`.
- **Cloudflare AI (`AI`):** Bound for `/api/chat`.

### API Routes (42 endpoints in `printkarr-astro/src/pages/api/`)
- **Ordering & Files:** `/api/order/upload`, `/api/order/create`, `/api/order/preview`, `/api/order/file/[id]`, `/api/cart/checkout`
- **Auth:** `/api/auth/otp` (Phone OTP — needs real SMS gateway env vars; currently dev preview fallback), `/api/auth/google`, `/api/auth/google/callback`, `/api/auth/customer-login`, `/api/auth/logout`, `/auth/google/*`
- **Customer & Help:** `/api/customer/wallet`, `/api/help/issue`, `/api/consent`, `/api/contact`, `/api/analytics`, `/api/health`
- **Mobile JSON APIs:** `/api/mobile/auth`, `/api/mobile/feed`, `/api/mobile/push-token`, `/api/mobile/version`, `/api/mobile/customer/{addresses,bootstrap,coupon,orders,stream,upload,wallet}`, `/api/mobile/file/[id]`
- **Print Agent:** `/api/agent/next`, `/api/agent/file/[id]`, `/api/agent/[id]/[action]`
- **Partner Shop QR SaaS:** `/api/shops/lead`, `/api/shops/register`, `/api/shops/[slug]/{order,pass,status}`, `/api/partner/{login,orders,subscribe,file/[id]}`
- **Admin Ops:** `/api/admin/[resource]` (pricing, settings, shop-status, coupons, orders, users), `/api/admin/orders/status`, `/api/admin/orders/file/[id]`, `/api/admin/analytics`, `/api/admin/google-reviews`, `/api/admin/shops`

### Payments Audit
- **Razorpay:** `RAZORPAY_KEY_ID` (`rzp_live_U4mMOKBsfdkGjy`) in `wrangler.toml`; `RAZORPAY_KEY_SECRET` in Cloudflare Worker secrets.
- Server-side HMAC-SHA256 verification exists in `src/lib/razorpay.ts` (`verifyRazorpaySignature`, `verifyRazorpayOrderPayment`, `createRazorpayOrder`, `createWalletTopupRazorpayOrder`).
- **Critical Gap #1 — Missing Razorpay Webhook:** There is currently **no** `/api/webhooks/razorpay` endpoint. If a user pays via UPI and closes the browser/APK before the client callback fires, the order remains `PAYMENT_PENDING`. Must add HMAC-verified `payment.captured` / `order.paid` webhook reconciliation in Phase 2.
- **Critical Gap #2 — Server-Side Upload JSON & Password-PDF Check:** `/api/order/upload.ts` redirects on all responses instead of returning JSON when requested via `Accept: application/json`, does not explicitly detect encrypted/password-protected PDFs (`/Encrypt`) to return a clear plain-language error, and `Permissions-Policy: camera=()` in `src/middleware/index.ts` currently blocks the browser camera picker on upload.
- **Critical Gap #3 — Idempotency & Server Page Recount in Cart Checkout:** `/api/cart/checkout.ts` needs idempotency key deduplication (`idempotency_key` unique constraint in `orders`) and server-side draft page recount from D1/R2 rather than accepting client-submitted page counts.
- **Critical Gap #4 — Hardcoded Pricing/Delivery Rules:** `src/lib/pricing/index.ts` has both `same_day` (`₹15/₹25`) and dynamic distance (`₹20` + `₹6/km` + `₹149` free-delivery threshold). Master Prompt §5 requires **all pricing, delivery fees, free-delivery toggle, offers, banners, categories, and shop status to come from one server config editable in Admin** without hardcoding unconfirmed delivery rules or rebuilding the APK.

---

## 3. Public SEO & Route Inventory (Must Preserve 100%)

### Core English SEO Pages (all in `sitemap.xml.js`)
- `/` (Home — currently redesigned as an app shelf; **must be restored to editorial trust-building story website** per Master Prompt §6)
- `/printing-prices`, `/how-it-works`, `/printing-in-vapi`, `/printing-in-daman`, `/admit-card-printing`, `/custom-printing-vapi`, `/printing-services-vapi`, `/spiral-binding-vapi`, `/photo-printing-vapi`, `/custom-stickers-vapi`, `/certificate-card-printing-vapi`
- `/business-printing-india`, `/brochure-printing-india`, `/custom-sticker-printing-india`, `/online-bulk-printing-india`
- `/about`, `/contact`, `/contact/thanks`, `/faq`, `/refer-and-earn`, `/r/[code]`
- Legal: `/privacy`, `/terms`, `/refund-policy`, `/shipping-policy`
- Discovery: `/sitemap.xml`, `/sitemap-index.xml`, `/rss.xml`, `/robots.txt`, `/llms.txt`

### Localized SEO Pages (Preserve All)
- **Gujarati (`/gu/*`):** `/gu`, `/gu/about`, `/gu/admit-card-printing`, `/gu/contact`, `/gu/custom-printing-vapi`, `/gu/faq`, `/gu/for-shops`, `/gu/how-it-works`, `/gu/order`, `/gu/printing-in-daman`, `/gu/printing-in-vapi`, `/gu/printing-prices`, `/gu/track`
- **Hinglish (`/hinglish/*`):** `/hinglish`, `/hinglish/about`, `/hinglish/admit-card-printing`, `/hinglish/contact`, `/hinglish/custom-printing-vapi`, `/hinglish/faq`, `/hinglish/for-shops`, `/hinglish/how-it-works`, `/hinglish/order`, `/hinglish/printing-in-daman`, `/hinglish/printing-in-vapi`, `/hinglish/printing-prices`, `/hinglish/track`

### Partner, App & Internal Routes (Must Keep Working)
- **Partner Shops:** `/s/[slug]`, `/partner`, `/for-shops`
- **Ordering & Customer (currently on root):** `/order`, `/order/options`, `/order/success`, `/order/failure`, `/track`, `/pay/razorpay`, `/shop`, `/product/[slug]`, `/search`, `/cart`, `/orders`, `/account`, `/help`, `/splash`, `/login`, `/customer`, `/customer/wallet`, `/customer/referrals`
  - Under the split architecture, ordering moves to `app.printkarr.in` (or `/app/*`), with **301 redirects** from `/order`, `/gu/order`, `/hinglish/order`, `/track`, `/gu/track`, `/hinglish/track`, `/shop`, `/cart`, `/orders` → the App URL (while preserving query params like `?order=PK-XXXX`!).
- **Admin Ops:** `/ops-gate-pk94`, `/admin`, `/admin/{analytics,compliance,delivery,finance,settings}`
- **Existing 301 Redirects (`src/middleware/index.ts`):** `/blogs/*`, `/xerox`, `/collections/trending-decor`, `/franchise`, `/kiosks` (all preserved).

---

## 4. Environment Variables Audit

| Variable | Location | Status / Notes |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | `wrangler.toml` | `https://printkarr.in` |
| `ADMIN_EMAIL` | `wrangler.toml` | `printkarrvapi@gmail.com` |
| `GOOGLE_CLIENT_ID` | `wrangler.toml` | Configured |
| `RAZORPAY_KEY_ID` | `wrangler.toml` | Live key ID (`rzp_live_...`, public) |
| `SESSION_SECRET` | CF Worker Secret | Required (`>= 32` chars) |
| `GOOGLE_CLIENT_SECRET` | CF Worker Secret | Required for Google OAuth |
| `RAZORPAY_KEY_SECRET` | CF Worker Secret | Required for order creation & verification |
| `RAZORPAY_WEBHOOK_SECRET` | **Missing** | Needed for Phase 2 `/api/webhooks/razorpay` |
| `FAST2SMS_API_KEY` / SMS OTP key | **Missing** | Needed for production Phone OTP |
| `GOOGLE_PLACES_API_KEY` / Place ID | Optional | Drives live Google Reviews snapshot (`src/lib/google-reviews.ts`) |
| `EMAIL_API_KEY` / `EMAIL_FROM` | CF Worker Secret | Order/receipt email notifications |
| `GEMINI_API_KEY` | CF Worker Secret | Optional AI chat helper |

*Security note:* Root `e:\prntkr\rzp-key.csv` and `e:\prntkr\.env` exist locally in the workspace root (verify `.gitignore` covers them; never bundle into `apps/app`, `apps/web`, or APK).

---

## 5. Architecture & Phase 1–5 Implementation Plan

To keep the working Cloudflare Workers backend (`D1`, `R2`, `KV`, Razorpay, Partner Shops, Print Agent, Admin) intact with **zero deleted auth/order/payment code**, we will set up npm workspaces at the repo root (on a new git branch `feat/web-app-split`):

```
packages/
  core/        Shared TypeScript types, server-driven pricing calculator, API client, i18n (en/gu/hinglish single-file dictionaries)
  ui/          Design tokens (Cobalt #2440E6, Ink #14161F, Highlighter #FFE14D, etc.), self-hosted Bricolage Grotesque + Figtree + Noto Sans Gujarati fonts, Lucide icons, Karru mascot SVG (6 poses), shared primitives
apps/
  app/         React + Vite + TypeScript Ordering App (web build at app.printkarr.in or /app, wrapped by Capacitor for Android APK in.printkarr.app)
  web/         Prerendered Astro public website at printkarr.in (editorial story layout, centered 430px mobile-only column on desktop, zero cart bar / zero bottom nav / zero product grid) + existing Cloudflare Workers API/SSR backend + Admin + Partner Shop routes
```

*(Note: `apps/web` will inherit/evolve `printkarr-astro/` so every existing D1/R2/KV binding, 42 API endpoints, `/s/[slug]`, `/partner`, `/for-shops`, `/admin`, and all 64 unit tests remain intact without rewriting the backend!)*

### Phase-by-Phase Execution Plan (Stop & Verify After Each Phase)

- **Phase 1 — Shared Tokens, Components & Repo Split**
  - Create new git branch `feat/web-app-split`.
  - Initialize workspace packages: `packages/core` (pricing, types, API client, single-file `en.ts` / `gu.ts` / `hinglish.ts` language dictionaries) and `packages/ui` (PRD + Master Prompt tokens, self-hosted **Bricolage Grotesque**, **Figtree**, **Noto Sans Gujarati**, **Lucide** icons, paper-and-ink registration mark utilities, button/card/sheet/chip primitives).
  - Scaffold `apps/app` (React + Vite + TS) and wire `apps/web` (preserving `printkarr-astro` Cloudflare backend & routes).
  - Verify: workspace build, unit tests for `packages/core` pricing & types, 360px/412px smoke render, commit.

- **Phase 2 — App Screens & Ordering System (`apps/app` + Backend Hardening)**
  - Build complete ordering flow in `apps/app`: Home/Quick Upload + Ready Prints → Multi-file Upload (PDF/JPG/PNG up to 20MB, real XHR progress, retry, password-PDF error) → Print Settings (live preview, B&W/Colour/Mixed tap-page grid, sides, paper, binding, copies, sticky live price, collapsed advanced options) → Unified Cart (admin-toggleable free-delivery bar, itemized bill, delivery/pickup, 1 relevant non-preselected add-on, slab-saving nudge) → Phone OTP Login (cart persists across login/refresh/restart) → Address → Razorpay UPI-first Payment (trust strip beside Pay) → 4-step Live Order Tracker + Orders + Reorder + Invoice + Account + Help.
  - Harden backend APIs: add `/api/webhooks/razorpay` (HMAC signature check + idempotent reconcile), server JSON response & `/Encrypt` password-PDF rejection on `/api/order/upload`, server-driven config endpoint `/api/config` (prices, delivery formula, free-delivery toggle, offers, banners, categories, shop status — editable from Admin without APK rebuild!), server page recount + idempotency on checkout, allow `camera=(self)` in `Permissions-Policy`.
  - Verify: pricing & payment webhook unit tests, full build, 360px & 412px screenshots, commit.

- **Phase 3 — Karru Mascot & State Animations (`packages/ui` + `apps/app`)**
  - Design original SVG mascot **Karru** (folded A4 sheet, small expressive face, cobalt corner) in all 6 poses: `waving`, `waiting`, `printing`, `riding-scooter`, `celebrating`, `confused`.
  - Implement all 10 PRD §4 state animations (CSS/SVG transform+opacity only, `<1.2s` unless loading loop, `prefers-reduced-motion` respected, never blocking taps): empty cart, uploading pages feeding into printer, counting pages flip, add-to-cart sheet fold drop, binding preview morph, rolling price digits, calm payment processing loop, "Order confirmed" stamp landing, real-status Printing/Scooter/Doorstep scenes, offline/error/no-results confused Karru.
  - Verify: interactive & reduced-motion check at 360px & 412px, screenshots, commit.

- **Phase 4 — Editorial Website (`apps/web`) & SEO Redirects**
  - Rebuild `printkarr.in` Home (`/` + `/gu` + `/hinglish`) as a **story-driven mobile-only website** (centered max `430px` on desktop, **no product grid, no cart bar, no app bottom nav**) following the exact 10-section order in Master Prompt §6:
    1. Hero (`"Submission kal hai? Print aaj ghar aayega."` + PDF-to-bound-report animation + `"Upload & print"` / `"How it works"`)
    2. Problem (closed shop, long queue, unknown bill — illustrated scenes)
    3. How it works (4-step timeline with real app screenshots)
    4. What we print (editorial list with photos/slots linking to SEO pages)
    5. Price, openly (server-backed slab table + interactive calculator)
    6. Inside our hub (marked real photo slots from `docs/PHOTOS.md`)
    7. Promises (reprint, file privacy, delivery areas/hours linking to policies)
    8. Reviews (real Google reviews only + link to all Google reviews — zero invented numbers)
    9. For shops and business (1 short block)
    10. FAQ + Get the app + WhatsApp + Footer
  - Add 301 redirects for moved app routes (`/order`, `/track`, `/gu/order`, `/hinglish/order`, `/gu/track`, `/hinglish/track`) while preserving every existing public SEO URL, meta tag, hreflang, sitemap, and `/s/[slug]` / `/partner` / `/for-shops`.
  - Verify: LCP/overflow/SEO check at 360px & 412px, screenshots, commit.

- **Phase 5 — Capacitor Android APK (`in.printkarr.app`), Device Test & `docs/EDIT.md`**
  - Add Capacitor (latest stable) to `apps/app`, App ID `in.printkarr.app`, bundling local `dist/` (not remote live URL).
  - Configure native plugins & Android manifest: splash screen, adaptive icon from PrintKarr logo, status bar, hardware back button, file picker, camera, **Share-a-PDF-to-PrintKarr Android intent**, push notifications for order status, deep links, offline screen, Razorpay UPI intent (`upi://` query intent filter), minimum permissions only.
  - Build debug APK locally with JDK 17 + `D:\Android-SDK`, test on device/emulator, write release keystore + signed APK/AAB guide (never committing keystore/passwords), and write simple Hinglish `docs/EDIT.md` covering colors, text, prices, banners, rebuild commands, and `versionCode` bump.
  - Verify: debug APK built & verified, commit.
