# PrintKarr APK & App Edit Guide (Hinglish)

Ye guide isliye hai taaki tum khud kabhi bhi PrintKarr Android APK (`in.printkarr.app`) mein colors, text, products, ya version badal sako — bina kisi confusion ke.

---

## 1. Kaunsi cheezein BINA naye APK ke badal jaati hain (Admin Panel se)

Ye sab live database + `/api/config` se aata hai. **Admin Panel (`https://printkarr.in/admin`)** mein change karo, 30 seconds mein saare installed phones par update ho jayega — **naya APK banana zaroori nahi**:
- Print rates & bulk slabs (B&W / Colour per-side rates)
- Delivery fee, free-delivery toggle, aur minimum threshold
- Shop status (`open` / `busy` / `closed`)
- Offers, banners aur categories

---

## 2. Code mein kya kahan badalna hai (Jab APK update karna ho)

| Kya badalna hai | Exact file path |
| --- | --- |
| **Colors, spacing, button radius** | `packages/ui/src/tokens.css` (`--pk-cobalt`, `--pk-ink`, `--pk-highlighter`, etc.) |
| **English UI text** | `packages/core/src/i18n/en.ts` |
| **Gujarati UI text** | `packages/core/src/i18n/gu.ts` |
| **Hinglish UI text** | `packages/core/src/i18n/hinglish.ts` |
| **Ready Prints catalog & prices fallback** | `packages/core/src/catalog.ts` |
| **Festival / Offer Home Banner image** | `apps/app/public/images/festival-banner.webp` (16:5 ratio, e.g. 960×300px) |
| **ETA speed / binding time formula** | `packages/core/src/eta.ts` |
| **Live backend URL (APK kis server se baat kare)** | `apps/app/.env.production` (`VITE_API_BASE_URL=https://printkarr.in`) |
| **App Icon (folded sheet vector)** | `apps/app/android/app/src/main/res/drawable/ic_launcher_foreground.xml` |
| **Version number (`versionCode`, `versionName`)** | `apps/app/android/app/build.gradle` |

---

## 3. Naya Debug APK kaise rebuild karein (Exact 3 Commands)

PowerShell kholo aur ye exact commands chalao:

```powershell
# 1. React app build karo
cd e:\prntkr\apps\app
npm run build

# 2. Built web files ko Android project mein copy + sync karo
npx cap sync android

# 3. JDK 17 aur Android SDK ke saath Debug APK compile karo
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
$env:ANDROID_HOME = "D:\Android-SDK"
cd e:\prntkr\apps\app\android
.\gradlew.bat assembleDebug
```

**Debug APK yahan banega:**
`e:\prntkr\apps\app\android\app\build\outputs\apk\debug\app-debug.apk`

**Website (`printkarr.in/downloads/printkarr.apk`) par direct download update karne ke liye:**
```powershell
Copy-Item e:\prntkr\apps\app\android\app\build\outputs\apk\debug\app-debug.apk e:\prntkr\printkarr-astro\public\downloads\printkarr.apk -Force
cd e:\prntkr\printkarr-astro; npm run build; npx wrangler deploy
```

Is file ko WhatsApp / USB cable se apne Android phone par bhejo aur install karke test karo (including Razorpay UPI intent aur WhatsApp se "Share PDF to PrintKarr"!).

---

## 4. `versionCode` aur `versionName` kaise badhayein (Har naye update par)

File kholo: `apps/app/android/app/build.gradle`

```gradle
defaultConfig {
    applicationId "in.printkarr.app"
    versionCode 2      // Har update par +1 karo (1 -> 2 -> 3...)
    versionName "1.1"  // User ko dikhne wala version ("1.0" -> "1.1")
}
```

**Rule:** Play Store purane `versionCode` ko accept nahi karta — har release par `versionCode` zaroor badhana.

---

## 5. Play Store ke liye Signed Release APK & AAB kaise banayein

> **IMPORTANT:** Keystore file (`printkarr-release.keystore`) aur uska password **KABHI git mein commit mat karna**! Isko Google Drive / USB backup mein safe rakhna — agar keystore kho gaya toh Play Store par same app update nahi kar paoge.

### Step 1: Ek baar apna Release Keystore banao (project folder ke BAHAR, e.g. `D:\Keys\`)
```powershell
mkdir D:\Keys
& "C:\Program Files\Java\jdk-17\bin\keytool.exe" -genkey -v `
  -keystore D:\Keys\printkarr-release.keystore `
  -alias printkarr `
  -keyalg RSA -keysize 2048 -validity 10000
```
Password aur apna naam/city (`Vapi`, `Gujarat`, `IN`) daal kar save kar lo.

### Step 2: Signed Release APK aur Play Store AAB build karo
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
$env:ANDROID_HOME = "D:\Android-SDK"
cd e:\prntkr\apps\app\android

# Signed APK (direct phone share ke liye):
.\gradlew.bat assembleRelease `
  -Pandroid.injected.signing.store.file="D:\Keys\printkarr-release.keystore" `
  -Pandroid.injected.signing.store.password="TUMHARA_STORE_PASS" `
  -Pandroid.injected.signing.key.alias="printkarr" `
  -Pandroid.injected.signing.key.password="TUMHARA_KEY_PASS"

# Signed AAB (Google Play Console upload ke liye):
.\gradlew.bat bundleRelease `
  -Pandroid.injected.signing.store.file="D:\Keys\printkarr-release.keystore" `
  -Pandroid.injected.signing.store.password="TUMHARA_STORE_PASS" `
  -Pandroid.injected.signing.key.alias="printkarr" `
  -Pandroid.injected.signing.key.password="TUMHARA_KEY_PASS"
```

**Output files:**
- Release APK: `apps/app/android/app/build/outputs/apk/release/app-release.apk`
- Play Store AAB: `apps/app/android/app/build/outputs/bundle/release/app-release.aab`

---

## 6. Website (`printkarr-astro/`) kaise deploy karein (Alag kaam)

Website aur backend sirf `e:\prntkr\printkarr-astro` mein rehte hain:
```powershell
cd e:\prntkr\printkarr-astro
npm run build
npx wrangler deploy
```
