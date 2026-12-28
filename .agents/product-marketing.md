# Product Marketing Context — PrintKarr

**Document version:** v1
**Last updated:** 2026-12-28

## Product Overview
**One-liner:** 24x7 online PDF printout, xerox, binding, and ready local print pack delivery across Vapi & Daman.
**What it does:** Students, families, and Vapi GIDC / Daman offices upload PDF/JPG/PNG files anytime, see their exact bill upfront (with automatic bulk discounts and mixed B&W + colour page splitting), pay online, and receive doorstep delivery. PrintKarr also sells 16 freshly printed ready packs (Pooja booklets, kids tracing/colouring packs, exam kits, stationery add-ons) without needing a PDF upload.
**Product category:** Hyperlocal online printing & xerox delivery service (Vapi & Daman) + B2B commercial print quotes (Pan-India).
**Product type:** Local e-commerce / on-demand print service.
**Legal entity:** Anirudh A Verma (Sole Proprietorship), Chala, Vapi, Gujarat 396191. (`[NEED: 15-digit GSTIN number if printing on public footer/invoices]`)
**Business model:** Pay-per-print (B&W ₹3→₹1.50/side, Colour ₹6→₹3.20/side, Student B&W ₹2.00/side) + specialty sheets (Glossy ₹17, 250 GSM ₹25, Sticker ₹69) + binding (₹5–₹120) + ready packs (₹20–₹179) + distance delivery (₹20 base up to 2 km + ₹6/km, FREE above ₹149; +₹30 night rider 11:30 PM–6:00 AM IST). Doorstep delivery only (walk-in Chala Hub pickup closed). Prepaid online only (UPI, Cards, NetBanking, Wallet; no COD).

## Target Audience
- **Primary (high intent):** Students & exam candidates (ROFEL, Polytechnic, GIDC colleges, school boards) needing urgent admit cards, notes, spiral/thesis binding, and assignments.
- **Secondary (high LTV B2B):** Vapi GIDC Phases 1–4, Sarigam & Daman factories/offices needing bulk manuals (500+ sides), GST invoices, stickers, brochures, visiting cards, and bill books.
- **Tertiary (local families):** Parents & households buying Pooja booklets (Hindi/Gujarati), kids colouring/tracing packs, and stationery add-ons.

## Competitive Landscape
- **Direct / Status quo:** Local street-corner xerox shops (limited hours, queues, manual pen-drive/WhatsApp handoff, unclear mixed colour pricing).
- **Indirect:** Home printers (ink/maintenance cost) and Amazon/Blinkit (no custom PDF printing or Gujarati/local packs in 20–45 mins).

## Differentiation
- 24x7 online intake + doorstep delivery (including midnight exam emergencies).
- Mixed B&W + colour splitting inside a single PDF upload.
- Exact bill shown upfront with automatic bulk tiers (no coupon hunting).
- Zero minimum order (even 1-page admit cards).
- Automatic PDF deletion after printing + free reprint guarantee within 48 hours on defects.
- Distinctive mascot brand asset: Pingu (coral-goggled 3D penguin).

## Objections & Responses
| Objection | Response |
|-----------|----------|
| "Online advance payment safe hai?" | Razorpay verified prepaid checkout, real Google reviews (4.8★, 14 reviews on Google Maps), free reprint/refund on defects within 48h, live proprietor name (Anirudh A Verma). |
| "Delivery fee product se mehengi lagti hai" | Orders above ₹149 unlock FREE doorstep delivery; bundle packs / combine friend's notes to save on both per-side rate and delivery. |
| "PDF file leak toh nahi hogi?" | Files are used solely to print the order and auto-deleted after printing/retention window. |
| "Chala hub se khud pickup kar sakte hain?" | Walk-in pickup is currently closed; doorstep delivery only across Vapi & Daman. |

## Proof Points
- **Google Business Profile:** 4.8★ across 14 verified reviews (https://g.page/r/CR1JfRynulz5EBM/review).
- **Active phone / WhatsApp:** +91 90167 03180 (9:00 AM–9:00 PM IST).
- **Gaps (`MISSING`):** GSC data for `printkarr.in`, GA4/Clarity conversion funnel metrics, real desk/product photography (11/16 ready pack SKUs currently share 4 repeated mockups), per-product reviews.

## Goals
- Increase qualified local clicks (Vapi & Daman exact-intent print searches + GBP discovery).
- Improve Ready Pack conversion & AOV (from ₹75 catalog avg toward ₹155+ via ₹149+ free-delivery bundles).
- Instrument end-to-end funnel (`add_to_cart → cart_open → checkout_started → payment_failed → purchase_completed`).

## Learnings
| Date | Learning | Evidence | Applies to | Status |
|------|----------|----------|------------|--------|
| 2026-12-28 | Only 1/16 Ready Pack SKUs crosses the ₹149 free-delivery threshold (avg ₹75), creating delivery-fee shock on prepaid checkout. | Catalog audit (`catalog/index.ts`) | `offers`, `pricing`, `/packs` | active |
| 2026-12-28 | Live pages & `llms.txt` had conflicting pickup/photo-price claims (`₹0 pickup` vs doorstep-only, `₹39` vs `₹79` passport photos). | Live crawl + `ai-seo` fact-consistency check | `ai-seo`, `seo-audit` | active |

## Changelog
- v1 (2026-12-28) — Initial context auto-drafted from live site and codebase during marketing audit.
