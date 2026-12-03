# PrintKarr Partner (`in.printkarr.partner`)

Native Android app synced in real time with `https://printkarr.in` (Cloudflare Workers + D1 + R2).
Supports **3 modes in 1 APK**:
- **Admin Desk** — live website & partner orders, 1-tap Open PDF, Auto-Print to Pilot PC, Rider assignment, Shop Leads & SaaS plan control.
- **Shop Counter** — live QR print queue, PC agent online/offline heartbeat, urgent pins, Daily Hisaab + WhatsApp summary, Prepaid Print Passes, Auto-Print toggle.
- **Delivery Rider** — Vapi/Daman dispatch queue, COD cash prompt, free Google Maps directions, live GPS tracking, Swipe-to-Deliver.

## Build Free Local APK with Android Studio

Run the 1-click build script (keeps Gradle cache on `E:\` so `C:\` never fills up):

```powershell
cd e:\prntkr\mobile
.\build-apk.ps1
```

APK output: `e:\prntkr\mobile\PrintKarr-Partner-v1.0.0.apk`

## Enable Background Lock-Screen Push Later (100% Free Firebase Spark Plan)

The app already rings loudly with full-screen swipe accept while open. To also wake killed/locked phones via Firebase Cloud Messaging (free):

1. Create a free Firebase project → add Android app with package `in.printkarr.partner` → download `google-services.json` into `e:\prntkr\mobile\google-services.json`.
2. In `e:\prntkr\mobile\app.json`, add `"googleServicesFile": "./google-services.json"` inside `"android"`.
3. In Firebase Console → Project Settings → Service Accounts → Generate new private key JSON → save to Cloudflare Workers:
   ```powershell
   cd e:\prntkr\printkarr-astro
   Get-Content path\to\service-account.json -Raw | node ./node_modules/wrangler/bin/wrangler.js secret put FCM_SERVICE_ACCOUNT_JSON
   ```
4. Rebuild the APK (`npx expo prebuild --platform android --clean` then `.\gradlew assembleRelease`).
