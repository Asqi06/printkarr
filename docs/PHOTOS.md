# PrintKarr Real Photo Inventory & Missing Slots (Phase 0)

Per Master Prompt §3: **Real photos for hub, prints, and team. Where a photo is missing, leave a marked slot in the UI and track it here.** All production photos should be shot on phone in natural daylight, cropped cleanly, and converted to **WebP under 80 KB**.

---

## 1. Existing Assets Audited in Repo

| Current File | Type | Verdict |
| --- | --- | --- |
| `printkarr-astro/public/images/hero-prints.webp` (58 KB) | Illustrative studio shot of printed sheets | Usable temporarily until real Vapi desk print photo is shot |
| `printkarr-astro/public/images/gallery-thesis.webp` (56 KB) | Illustrative bound thesis report | Replace with real PrintKarr spiral/wiro bound sample |
| `printkarr-astro/public/images/gallery-brochures.webp` (43 KB) | Illustrative brochure stack | Replace with real printed sample |
| `printkarr-astro/public/images/gallery-idcards.webp` (72 KB) | Illustrative ID/sticker print | Replace with real printed sample |
| `printkarr-astro/public/images/gallery-invitation.webp` (26 KB) | Illustrative card print | Replace with real printed sample |
| `printkarr-astro/public/images/catalog/*.webp` (3–24 KB) | Generated top-view Mist `#F3F4F8` placeholders (`pooja`, `kids`, `study`, `binding`, `addons`, `forms`, `photos`, `stickers`) | Temporary catalog visuals; replace with real overhead photos of printed packs on light grey `#F3F4F8` surface |

---

## 2. Missing Real Photos Needed (Marked Slots on Website & App)

### A. Website — "Inside our hub" (Section 6) — **HIGH PRIORITY**
- [ ] `hub-counter.webp` — Wide/4:3 real daylight photo of your Chala, Vapi print desk (tidy workspace, zero clutter).
- [ ] `hub-printer.webp` — Close-up of the actual printer(s) (e.g., Epson L3250 / laser printer) with a crisp page coming out.
- [ ] `hub-paper-binding.webp` — Real stack of 75 GSM & 100 GSM paper reams next to spiral binding coils and stapler.
- [ ] `hub-founder.webp` — Natural, friendly portrait of the founder at the print desk holding a finished spiral-bound order.

### B. Website — "What we print" Editorial List (Section 4)
- [ ] `sample-assignment.webp` — Real spiral-bound college assignment / project report (top-angle, natural light).
- [ ] `sample-admit-card.webp` — Sample/blurred admit card or resume printed crisp on A4 inside a clear folder.
- [ ] `sample-mixed-color.webp` — Open report showing B&W text pages alongside a vibrant colour chart page.
- [ ] `sample-pooja-book.webp` — Real printed Aarti Sangrah / Hanuman Chalisa open to show large readable print.
- [ ] `sample-photo-glossy.webp` — Real glossy A4 / 4×6 photo prints fanned on the desk.

### C. Website — "How it works" 4-Step Timeline (Section 3) — **DONE (captured in Phase 4)**
- [x] `apps/web/public/images/app-steps/step-1-upload.webp` (21 KB) — Real screenshot of `apps/app` Upload screen.
- [x] `apps/web/public/images/app-steps/step-2-settings.webp` (19 KB) — Real screenshot of `apps/app` Print Settings + Spiral binding preview.
- [x] `apps/web/public/images/app-steps/step-3-cart.webp` (20 KB) — Real screenshot of `apps/app` Cart & transparent bill + trust strip.
- [x] `apps/web/public/images/app-steps/step-4-track.webp` (17 KB) — Real screenshot of `apps/app` Order Confirmed stamp & 4-step Live Order Tracker.

### D. App — Ready Prints Real Overhead Product Shots (Mist `#F3F4F8` background, top view, `<80 KB` WebP)
- [ ] `ready-aarti-sangrah.webp` — Real top-view photo of printed Aarti Sangrah (Large Print) + 3 inside-page shots.
- [ ] `ready-hanuman-chalisa.webp` — Real top-view photo of printed Hanuman Chalisa Bold Print.
- [ ] `ready-kids-colouring.webp` — Real top-view photo of Kids Colouring Pack (30 sheets) + folder.
- [ ] `ready-kids-tracing.webp` — Real top-view photo of spiral-bound Tracing Book.
- [ ] `ready-graph-sheets.webp` — Real top-view photo of A4 Graph Sheets pack.
- [ ] `ready-exam-kit.webp` — Real top-view photo of Student Exam Kit (ruled sheets + button folder + pens + highlighter).
- [ ] `ready-clear-folder.webp` — Real top-view photo of A4 Clear Button Folder add-on.

---

## Shooting Checklist (For Solo Founder on Phone)
1. Shoot near a bright window during daytime (no yellow ceiling bulb glare, no flash).
2. Place prints flat on a clean white/light-grey chart paper sheet (`#F3F4F8` tone) and shoot straight down from above.
3. Blur or use dummy sample details on any admit card / resume before shooting.
4. Drop raw `.jpg`/`.png` files into `raw-photos/` and tell Antigravity to optimize them into `<80 KB` `.webp` assets automatically.
