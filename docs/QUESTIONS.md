# PrintKarr Open Questions & Missing Facts (Phase 0)

Per Master Prompt §1, **no reviews, ratings, user counts, stock levels, timers, fees, or delivery promises will be invented.** Please confirm these items before Phase 2 and Phase 4 lock them into server config and website copy.

---

## 1. Hosting & App URL (Needed for Phase 2 & Phase 4 Redirects)
1. Should the web version of the Ordering App live on **`https://app.printkarr.in`** or **`https://printkarr.in/app`**?
2. Should `printkarr.in/order` and `printkarr.in/track` 301-redirect directly to `app.printkarr.in/order` (or `printkarr.in/app/order`)?

## 2. Pricing, Delivery Formula & Admin Toggles (Needed for Phase 2)
3. **Final delivery fee formula** to seed into Admin server config (editable later without an APK rebuild):
   - Distance-based (`₹20` up to 2 km + `₹6/km` beyond, `₹0` Chala pickup, `₹30` late-night `11:30pm–6am`), OR
   - Flat zone fee (`₹15` Vapi, `₹25` Daman), OR
   - Something else?
4. **Free delivery threshold:** Should free delivery above `₹149` be **ON** or **OFF** by default in Admin config at launch?
5. **Binding & paper add-on prices** to seed in server config (`Staple ₹5`, `Spiral ₹30`, `Wiro ₹45`, `Hardcover ₹120`, `Lamination ₹30`, `100 GSM +₹1/side`, `Glossy ₹17/pg`, `Cardstock ₹25/pg`, `Sticker ₹69/sheet`) — confirm exact rates.

## 3. Operating Hours & Delivery Promise (Needed for Phase 2 & Phase 4)
6. **Actual daily operating hours** (e.g., `8:00 AM – 10:00 PM` daily, or Mon–Sat).
7. **Realistic delivery ETA wording** when Open vs Busy.
8. **File auto-delete window** (exact hours after printing/delivery that uploaded PDFs are purged from R2).

## 4. Real Facts for Website Story (Needed for Phase 4 — Never Invented)
9. **Founder details for "Inside our hub":** Display name and 1–2 genuine lines about starting PrintKarr in Chala, Vapi.
10. **Google Reviews:** `GOOGLE_PLACES_API_KEY` + Google Business Profile Place ID & direct Review URL (if unavailable, we link directly to Google Maps without inventing star counts).
11. **Hub equipment details:** Exact printer model(s) and paper brands you want shown in "Inside our hub".

## 5. Integrations & Legacy Folders (Needed for Phase 2 & Phase 5)
12. **SMS OTP provider** (`MSG91`, `Fast2SMS`, `2Factor`, or Firebase/Supabase Auth).
13. **Razorpay Webhook Secret:** Confirm you can add `https://printkarr.in/api/webhooks/razorpay` in Razorpay Dashboard and set `RAZORPAY_WEBHOOK_SECRET` in Cloudflare Worker secrets.
14. **Legacy folders** (`mobile-customer/` Expo app and root `server.mjs`): confirm leaving untouched on branch while `apps/app` (Capacitor) + `apps/web` + `packages/*` become the new workspace.
