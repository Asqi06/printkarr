import { validatePrintOffer, offerActive, describePrintOffer } from './public/print-pricing.js';
import { printPlan, printSides, printDescription } from './public/print-plan.js';
import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { sameOrigin, redisRateStore, asyncHandler, scriptContext } from './lib/security.js';
import { capturedPayment, validSignature, assertUnusedPayment } from './lib/payments.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import multer from 'multer';
import { atlasEnabled, initAtlas, flushAtlas, refreshAtlas, closeAtlas } from './lib/atlas.js';
import { DATA_DIR, DATA_FILE, assertPersistentStorage, blankDb, loadDb, saveDb } from './lib/db.js';
import { transition, canTransition, nextStates, printedAt, canFulfil } from './lib/machine.js';
import { quote, activePrintJobs, surchargeFees, deliveryPoint, addressPoint, deliveryFeeFor } from './lib/pricing.js';
import { LOCALITIES } from './public/localities.js';
import { notifyState, runNotificationJobs } from './lib/notify.js';
import { installNotificationRoutes } from './lib/notify_routes.js';
import { influencerStats } from './lib/influencers.js';
import { requestOtp, verifyOtp, normPhone, requestEmailOtp, verifyEmailOtp, normEmail } from './lib/otp.js';
import { janitor } from './lib/janitor.js';
import {
  COOKIE, verifyCredentials, createSession, getSessionUser,
  destroySession, parseCookies, demoLoginOn, customerDestination, hashPassword, passwordMatches
} from './lib/auth.js';
import { layout, esc, loginPage, loginOtpPage, staffLoginPage, completeProfilePage, setFestivalTheme, setPromoItems } from './lib/views.js';
import { analyzeUpload, orderFile, mimeFor, splitMixedPdf } from './lib/files.js';
import { saveReview, deleteReview, publicReviews } from './lib/reviews.js';
import { addPrint, cartFor, cartItems, cartQuote, createPurchase, confirmPurchase, printNet, checkPackQuota, cancelPurchase } from './lib/store.js';
import { installStoreRoutes } from './lib/store_routes.js';
import { installDeliveryRoutes } from './lib/delivery_routes.js';
import { customerDashboard, ordersList, orderDetail } from './lib/views_customer.js';
import { uploadStep, optionsStep, summaryStep, payStep, walletPage, profilePage } from './lib/views_order.js';
import { canUseOwnerTestPrint } from './lib/owner-test.js';
import { packsPage, packDashboardHtml, adminPacksPage } from './lib/views_packs.js';
import { referralsPage, adminReferralsPage, activeOfferBannerText } from './lib/views_referrals.js';
import {
  getConfig as referralConfig, codeFor as referralCodeFor, findReferrer,
  validateReferral, referralDiscountFor, createReferral, voidPendingForOrder,
  cashWalletOf, monthEarned, monthKey, qualifyForOrder, qualifyForPack,
  qualifyForTopup, validUpiId, referralProgress, myReferralStatus, shareSummary
} from './lib/referrals.js';
import { PACKS, BOOKING_FEE, packById, mySubs, dueOf, leftOf, usableOf, coverFor, deductSides, newSub, ensurePackSubs } from './lib/packs.js';
import { campaignConfig, validateCampaign, eligibleWalletOffers, walletOf, walletPrintPerks, effectivePrintOffers, consumePrintPerks, restorePrintPerks, adminWalletCredit, debitWallet, refundWallet, topupTerms, applyTopup, claimWalletFiles, fulfilWalletFiles, deliveryPlan, deliveryChoice, validateDestination, institutionAddress, batchPrice, settleWallets } from './lib/campus.js';
import { firstOffers } from './lib/offers.js';
import { emailConfigured } from './lib/email.js';
import { POSTS, vapiPage, damanPage, printPricesPage, landing, orderPage, phonePage, otpPage, howItWorksPage, aboutPage, contactPage, CONTACT_TOPICS, contactThankYouPage, notFoundPage, blogsPage, blogArticlePage, termsPage, privacyPage, referAndEarnPage } from './lib/views_public.js';
import { discoveryRoutes, SITE } from './lib/seo.js';
import QRCode from 'qrcode';
import { buildOrderCover } from './agent/cover.js';
import { adminDashboard, orderQueue, adminOrderDetail, printQueuePage, customersPage, customerDetailAdmin, pricingPage, offersPage, couponsPage, analyticsPage, settingsPage, classroomQr } from './lib/views_admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const PORT = process.env.PORT || 3000;
const HOME = { customer: '/customer', admin: '/admin', rider: '/rider' };

// Google sign-in (production). Set GOOGLE_CLIENT_ID/SECRET to enable;
// the button hides itself when keys are absent (local demo unaffected).
const GOOGLE = {
  id: process.env.GOOGLE_CLIENT_ID || '',
  secret: process.env.GOOGLE_CLIENT_SECRET || ''
};

// WhatsApp order forwarding needs NO api key — just your number in
// international format, digits only (e.g. 919876543210).
const OWNER_WA = (process.env.OWNER_WHATSAPP_NUMBER || '').replace(/\D/g, '');

// Razorpay (optional). Keys set → real checkout appears on the pay page;
// absent → simulated methods only. Never commit these.
const RAZORPAY = {
  id: process.env.RAZORPAY_KEY_ID || '',
  secret: process.env.RAZORPAY_KEY_SECRET || ''
};

// Live mode: production + real gateway keys. Only real money moves —
// Razorpay and funded wallets. Simulated UPI/wallet top-ups are refused.
const LIVE_PAY = process.env.NODE_ENV === 'production' && !!(RAZORPAY.id && RAZORPAY.secret);
const gatewayOn = () => !!(RAZORPAY.id && RAZORPAY.secret);
const livePayFor = () => LIVE_PAY || process.env.NODE_ENV === 'production';

const oauthStates = new Map(); // state -> expiresAt (CSRF guard, 10 min)

function googleRedirectUri(req) {
  return `${baseUrl(req)}/auth/google/callback`;
}

const loginView = (err) => loginPage(err, !!GOOGLE.id);

// Live-map config — Leaflet + OpenStreetMap needs no API keys.
// Override tiles (e.g. Mapbox) or hub via env; no code change required.
const HUB = {
  lat: Number(process.env.HUB_LAT) || 20.2825,
  lng: Number(process.env.HUB_LNG) || 72.8349,
  label: 'Printkarr Hub · Sarigam'
};
const TILES = process.env.MAP_TILES_URL || 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const TILE_ATTR = process.env.MAP_ATTRIBUTION || '© OpenStreetMap contributors © CARTO';
const TILES_FALLBACK = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTR_FALLBACK = '© OpenStreetMap contributors';

// Approximate drop area: deterministic pseudo-offset from the hub so the
// map shows *something* without a geocoding service. Labelled approximate.
function pseudoDrop(addr, seedStr) {
  const s = `${addr.address || ''}|${addr.area || ''}|${seedStr}`;
  let h = 0;
  for (const ch of s) h = ((h * 31 + ch.charCodeAt(0)) >>> 0);
  const ang = ((h % 360) * Math.PI) / 180;
  const km = 0.8 + (((h >> 9) % 42) / 10);
  const cosLat = Math.cos((HUB.lat * Math.PI) / 180);
  return {
    lat: +(HUB.lat + ((km * Math.cos(ang)) / 111)).toFixed(5),
    lng: +(HUB.lng + ((km * Math.sin(ang)) / (111 * cosLat))).toFixed(5),
    approxKm: +km.toFixed(1)
  };
}

// Time-boxed public PDF link for one order (7 days). Lets a wa.me message
// carry the actual file with zero login and zero WhatsApp API key.
function shareTokenFor(db, orderId) {
  db.shareTokens ||= [];
  const now = Date.now();
  db.shareTokens = db.shareTokens.filter((t) => Date.parse(t.expiresAt) > now);
  let tok = db.shareTokens.find((t) => t.orderId === orderId);
  if (!tok) {
    tok = {
      token: crypto.randomBytes(16).toString('hex'),
      orderId,
      expiresAt: new Date(now + 7 * 864e5).toISOString()
    };
    db.shareTokens.push(tok);
  }
  return tok.token;
}

function baseUrl(req) {
  if (process.env.NODE_ENV === 'production') return SITE;
  const hostname=new URL(SITE).hostname;
  return [hostname,'www.'+hostname,'printkarr.onrender.com','printkarr.com','www.printkarr.com'].includes(req.hostname) ? SITE : `${req.protocol}://${req.get('host')}`;
}

// Full order brief → wa.me chat with the owner. No API key involved.
function waForwardUrl(db, req, order) {
  if (!OWNER_WA) return null;
  const c = db.users.find((u) => u.id === order.customerId) || {};
  const a = db.addresses.find((x) => x.id === order.addressId) || {};
  const tok = shareTokenFor(db, order.id);
  const lines = [
    `New Printkarr order ${order.id}`,
    `- ${order.document} (${order.pages} pages x${order.copies})`,
    `- ${printDescription(order)}, ${order.sides}, ${order.paper || 'A4'}${order.pageRange ? `, pages ${order.pageRange}` : ''}`,
    `- Customer: ${c.name || ''} ${c.phone || ''}`,
    `- Delivery: ${[a.address, a.area, a.pin].filter(Boolean).join(', ') || order.slot || ''}`,
    `- Slot: ${order.slot || ''}`,
    `- Printing Rs.${order.subtotal}, Delivery Rs.${order.deliveryFee}${order.couponDiscount ? `, Coupon -Rs.${order.couponDiscount}` : ''}, Total Rs.${order.total} (${order.paymentStatus})`,
    `- PDF: ${baseUrl(req)}/share/${tok}`
  ];
  const point = deliveryPoint(a.lat, a.lng);
  if (point) lines.splice(5, 0, `- ${a.locationAccuracy === 'locality' ? 'Address search (locality approximate)' : 'Location'}: https://www.google.com/maps?q=${encodeURIComponent(a.locationAccuracy === 'locality' ? [a.address,a.area,a.pin].filter(Boolean).join(', ') : point.lat+','+point.lng)}`);
  if (order.notes) lines.splice(4, 0, `- Note: ${order.notes}`);
  return `https://wa.me/${OWNER_WA}?text=${encodeURIComponent(lines.join('\n'))}`;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS ?? 1)); // Set to 0 for direct hosting; match the actual proxy chain.
app.use(scriptContext);
app.use(helmet({ contentSecurityPolicy: { directives: {
  scriptSrc: ["'self'", (_req,res) => `'nonce-${res.locals.scriptNonce}'`, 'https://checkout.razorpay.com', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'https://www.googletagmanager.com'],
  scriptSrcAttr: ["'none'"], objectSrc: ["'none'"], baseUri: ["'self'"], frameAncestors: ["'none'"],
  frameSrc: ["'self'", 'https://*.razorpay.com'],
  connectSrc: ["'self'", 'https://*.razorpay.com', 'https://*.google-analytics.com', 'https://*.google.com'],
  imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
  upgradeInsecureRequests: process.env.NODE_ENV === 'production' && SITE.startsWith('https:') ? [] : null
} }, crossOriginEmbedderPolicy: false, referrerPolicy: { policy: 'strict-origin-when-cross-origin' } }));
app.use(compression());
discoveryRoutes(app, POSTS);
app.use(['/admin', '/customer', '/rider', '/cart', '/order', '/login', '/logout', '/auth', '/api', '/share', '/c', '/qr.png'], (_req, res, next) => {
  res.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  next();
});
app.get('/index.html', (_req, res) => res.redirect(301, '/'));
morgan.token('safe-url', req => req.path.replace(/^(\/(?:share|c)\/)[^/]+/, '$1[redacted]'));
app.use(morgan(':remote-addr :method :safe-url :status :response-time ms'));

// Brute-force guard on the front door; generous API ceiling for normal use.
const loginLimiter = rateLimit({ store: redisRateStore('pk:login'), windowMs: 60_000, max: 120, standardHeaders: 'draft-7', legacyHeaders: false });
const staffLimiter = rateLimit({ store: redisRateStore('pk:staff'), windowMs: 60_000, max: 10, standardHeaders: 'draft-7', legacyHeaders: false });
const staffAccountLimiter = rateLimit({ store: redisRateStore('pk:staff-account'), keyGenerator: req => normEmail(req.body.email) || req.ip, windowMs:60_000, max:10, standardHeaders:'draft-7', legacyHeaders:false });
const otpLimiter = rateLimit({ store: redisRateStore('pk:otp'), windowMs: 60_000, max: 120, standardHeaders: 'draft-7', legacyHeaders: false });
const apiLimiter = rateLimit({ store: redisRateStore('pk:api'), windowMs: 60_000, max: 300, standardHeaders: 'draft-7', legacyHeaders: false });
app.use('/api/', apiLimiter);
app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '64kb' }));
app.use((req,res,next) => {
  if (['GET','HEAD','OPTIONS'].includes(req.method) || req.path.startsWith('/api/agent/') || req.path === '/api/payments/webhook') return next();
  siteOrigin(req,res,next);
});
app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  if (!atlasEnabled || (['GET', 'HEAD'].includes(req.method) && /\.(?:css|js|png|jpe?g|svg|webp|ico|woff2?)$/i.test(req.path))) return next();
  refreshAtlas().then(() => {
    const end = res.end;
    let ending = false;
    res.end = function (...args) {
      if (ending) return this;
      ending = true;
      flushAtlas().then(() => end.apply(this, args)).catch((error) => {
        console.error('Atlas write failed:', error.message);
        if (this.headersSent) return this.destroy(error);
        this.removeHeader('Content-Length');
        this.removeHeader('Content-Type');
        this.statusCode = 503;
        end.call(this, 'Storage temporarily unavailable. Please retry.');
      });
      return this;
    };
    next();
  }).catch((error) => {
    console.error('Atlas read failed:', error.message);
    res.status(503).send('Storage temporarily unavailable. Please retry.');
  });
});
app.use(['/admin', '/customer', '/rider', '/order', '/cart', '/login', '/auth', '/api', '/share'], (_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});
app.use((req, _res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/') && !/\.[a-z0-9]{1,8}$/i.test(req.path)) {
    try { syncPromoFeed(loadDb()); } catch {}
  }
  next();
});

// ---- Never serve internals: only public/ reaches the user ----
app.get(['/*.md', '/server.mjs', '/package.json', '/package-lock.json'], (_req, res) =>
  res.status(404).send('Not found')
);
app.get(['/data/*', '/lib/*'], (_req, res) => res.status(404).send('Not found'));

function currentUser(req) {
  if (!Object.hasOwn(req, 'sessionUser')) req.sessionUser = getSessionUser(parseCookies(req.headers.cookie)[COOKIE]);
  return req.sessionUser;
}

// A customer can order only after Google sign-in has captured their mobile and
// a delivery address. This is the single source of truth for that gate.
function defaultAddressFor(db, userId) {
  const mine = (db.addresses || []).filter((a) => a.customerId === userId && !a.campusId && a.area !== 'Kiosk pickup');
  return mine.find((a) => a.isDefault) || mine[0] || null;
}
function profileComplete(db, user) {
  return !!(user && user.role === 'customer' && user.phone && defaultAddressFor(db, user.id));
}

const customerReturnTo = (req) => customerDestination(parseCookies(req.headers.cookie).pk_next);

const LOGIN_FOR = { customer: '/login', admin: '/admin/login', rider: '/rider/login' };
function requireRole(role) {
  return (req, res, next) => {
    const user = currentUser(req);
    if (!user) {
      if (req.path?.startsWith('/api/') || req.get?.('accept')?.includes('application/json') || String(req.headers['content-type'] || '').startsWith('application/json')) return res.status(401).json({error:'Sign in again to continue with your saved checkout.',login:'/login'});
      if (role === 'customer' && req.method === 'GET') res.cookie('pk_next', customerDestination(req.path), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' || req.protocol === 'https', maxAge: 10 * 60_000 });
      return res.redirect(LOGIN_FOR[role] || '/login');
    }
    if (user.role !== role) {
      return res.status(403).send(
        layout({
          title: 'Forbidden', user, active: HOME[user.role],
          body: `<p class="eyebrow">403</p><h1 class="display" style="font-size:clamp(2rem,6vw,4rem)">Not your<br><em>counter.</em></h1><a class="btn solid" style="margin-top:18px" href="${HOME[user.role]}"><span>← Back to your dashboard</span></a>`
        })
      );
    }
    if (role === 'admin' && adminGoogleOnly() && !isAdminEmail(user.email)) {
      return res.redirect('/admin/login');
    }
    req.user = user;
    next();
  };
}

// ---- Auth (§3) ----
app.get('/login', (req, res) => {
  const user = currentUser(req);
  if (user) {
    if (user.role !== 'customer') return res.redirect(HOME[user.role] || '/');
    const db = loadDb(), fresh = db.users.find((u) => u.id === user.id) || user;
    const next = customerReturnTo(req);
    return res.redirect(profileComplete(db, fresh) ? next : '/account/complete' + (next !== '/customer' ? '?next=' + encodeURIComponent(next) : ''));
  }
  res.send(loginView(null));
});

function sessionCookie(req, token) {
  const secure = process.env.NODE_ENV === 'production' || req.protocol === 'https' ? '; Secure' : '';
  return [`${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`, `pk_next=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`];
}

const ADMIN_SSO_EMAIL = 'printkarrvapi@gmail.com';
const adminGoogleOnly = () => typeof GOOGLE !== 'undefined' && !!(GOOGLE.id && GOOGLE.secret);
const allowedAdminEmail = () => adminGoogleOnly()
  ? ADMIN_SSO_EMAIL
  : String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const isAdminEmail = (email) => {
  const norm = String(email || '').trim().toLowerCase();
  const adminEmail = allowedAdminEmail();
  return !!adminEmail && norm === adminEmail;
};
app.post('/login', loginLimiter, (req, res) => {
  res.status(401).send(loginView('Customers sign in only with Google. Continue with Google to print.'));
});

// Customer email codes are retired: Google is the only customer sign-in.
app.post('/login/code-request', loginLimiter, (req, res) => res.redirect('/login'));
app.post('/login/code-verify', loginLimiter, (req, res) => res.redirect('/login'));

function ensureSingleSsoAdmin(db, name = 'Owner') {
  let owner = db.users.find((u) => u.email.toLowerCase() === ADMIN_SSO_EMAIL) || db.users.find((u) => u.id === 'ADM-OWNER');
  let changed = false;
  for (const u of db.users) {
    if (u.role === 'admin' && u !== owner && u.email.toLowerCase() !== ADMIN_SSO_EMAIL) {
      u.role = 'customer';
      delete u.passwordHash;
      delete u.password;
      db.sessions = (db.sessions || []).filter((s) => s.userId !== u.id);
      changed = true;
    }
  }
  if (!owner) {
    owner = { id: 'ADM-OWNER', role: 'admin', name: String(name || 'Owner').slice(0, 60), email: ADMIN_SSO_EMAIL, phone: '', online: true };
    db.users.push(owner);
    changed = true;
  } else {
    if (owner.email.toLowerCase() !== ADMIN_SSO_EMAIL) {
      owner.email = ADMIN_SSO_EMAIL;
      db.sessions = (db.sessions || []).filter((s) => s.userId !== owner.id);
      changed = true;
    }
    if (owner.role !== 'admin') { owner.role = 'admin'; changed = true; }
    if (owner.passwordHash || owner.password) { delete owner.passwordHash; delete owner.password; changed = true; }
  }
  return { admin: owner, changed };
}

function staffLogin(role) {
  const home = HOME[role];
  const mkPage = (err) => staffLoginPage(role, err, role === 'admin' && adminGoogleOnly());
  return {
    show: (req, res) => {
      const user = currentUser(req);
      if (user) {
        if (role === 'admin' && user.role === 'admin' && adminGoogleOnly() && !isAdminEmail(user.email)) {
          destroySession(parseCookies(req.headers.cookie)[COOKIE]);
          return res.status(403).send(mkPage(`Access denied — only ${ADMIN_SSO_EMAIL} can open Admin with Google.`));
        }
        return res.redirect(HOME[user.role] || '/');
      }
      res.send(mkPage(null));
    },
    run: async (req, res) => {
      if (role === 'admin' && adminGoogleOnly()) {
        return res.status(403).send(mkPage(`Admin access uses Google sign-in only (${ADMIN_SSO_EMAIL}).`));
      }
      const user = await verifyCredentials(req.body.email, req.body.password);
      if (!user || user.role !== role) return res.status(401).send(mkPage('No match — check your email and password.'));
      const token = createSession(user.id);
      res.setHeader('Set-Cookie', sessionCookie(req, token));
      res.redirect(home);
    }
  };
}
const adminLogin = staffLogin('admin');
app.get('/admin/login', adminLogin.show);
app.post('/admin/login', staffLimiter, staffAccountLimiter, asyncHandler(adminLogin.run));
for (const role of ['rider']) {
  const login = staffLogin(role);
  app.get(`/${role}/login`, login.show);
  app.post(`/${role}/login`, staffLimiter, staffAccountLimiter, asyncHandler(login.run));
}



app.get('/auth/google', loginLimiter, (req, res) => {
  if (!GOOGLE.id) return res.redirect('/login');
  for (const [key, entry] of oauthStates) {
    const exp = typeof entry === 'object' && entry !== null ? entry.exp : entry;
    if (exp < Date.now()) oauthStates.delete(key);
  }
  const state = crypto.randomBytes(16).toString('hex');
  const adminIntent = req.query.for === 'admin';
  oauthStates.set(state, { exp: Date.now() + 10 * 60_000, adminIntent });
  res.setHeader('Set-Cookie', `g_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${process.env.NODE_ENV === 'production' || req.protocol === 'https' ? '; Secure' : ''}`);
  const params = new URLSearchParams({
    client_id: GOOGLE.id,
    redirect_uri: googleRedirectUri(req),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account'
  });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + params.toString());
});

function setRefCookie(req, res, db, rawCode) {
  const code = String(rawCode || '').trim().toUpperCase().slice(0, 12);
  if (!/^[A-Z2-9]{6,12}$/.test(code) || !findReferrer(db, code)) return '';
  const secure = process.env.NODE_ENV === 'production' || req.protocol === 'https' ? '; Secure' : '';
  res.append('Set-Cookie', `pk_ref=${code}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`);
  return code;
}

function autoLinkReferral(db, user, req, res) {
  if (!user || user.role !== 'customer') return false;
  const raw = String(req.query?.ref || parseCookies(req.headers.cookie).pk_ref || '').trim().toUpperCase().slice(0, 12);
  if (!raw) return false;
  const v = validateReferral(db, user, raw, 0);
  if (!v.ok) {
    if (parseCookies(req.headers.cookie).pk_ref && res) {
      const secure = process.env.NODE_ENV === 'production' || req.protocol === 'https' ? '; Secure' : '';
      res.append('Set-Cookie', `pk_ref=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
    }
    return false;
  }
  createReferral(db, { referrerId: v.referrer.id, refereeId: user.id, code: raw, friendDiscount: 0, sourceKind: 'link', sourceId: raw });
  if (res) {
    const secure = process.env.NODE_ENV === 'production' || req.protocol === 'https' ? '; Secure' : '';
    res.append('Set-Cookie', `pk_ref=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
  }
  return true;
}

app.get('/auth/google/callback', asyncHandler(async (req, res) => {
  const fail = () => res.status(401).send(loginView('Google could not verify your account. Please try again.'));
  try {
    if (!GOOGLE.id || !GOOGLE.secret) return fail();
    const cookies = parseCookies(req.headers.cookie);
    const { code, state } = req.query;
    const rawState = oauthStates.get(state);
    oauthStates.delete(state);
    const exp = typeof rawState === 'object' && rawState !== null ? rawState.exp : rawState;
    const adminIntent = !!(typeof rawState === 'object' && rawState !== null && rawState.adminIntent);
    if (!code || !state || !exp || exp < Date.now() || cookies.g_state !== state) return fail();
    const tok = await (await fetch('https://oauth2.googleapis.com/token', {
      signal: AbortSignal.timeout(15000),
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code, client_id: GOOGLE.id, client_secret: GOOGLE.secret,
        redirect_uri: googleRedirectUri(req), grant_type: 'authorization_code'
      })
    })).json();
    if (!tok.access_token) return fail();
    const info = await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${tok.access_token}` }
    })).json();
    const email = String(info.email || '').toLowerCase();
    if (!email || info.email_verified !== true) return fail();
    const db = loadDb();
    if (adminIntent) {
      if (!isAdminEmail(email)) {
        return res.status(403).send(staffLoginPage('admin', `Access denied — only ${allowedAdminEmail() || 'the authorized owner account'} can sign in to Admin with Google.`, adminGoogleOnly()));
      }
      const { admin, changed } = ensureSingleSsoAdmin(db, info.name || 'Owner');
      if (changed) saveDb(db);
      const token = createSession(admin.id);
      res.setHeader('Set-Cookie', sessionCookie(req, token));
      return res.redirect('/admin');
    }
    let user = db.users.find((u) => u.email.toLowerCase() === email);
    // Customer OAuth never creates or signs in a staff account.
    if (isAdminEmail(email) || (user && user.role !== 'customer')) return res.redirect('/admin/login');

    if (!user) {
      user = {
        id: 'CUS-' + crypto.randomUUID(), role: 'customer',
        name: String(info.name || email.split('@')[0]).slice(0, 60),
        email, password: null, phone: '', student: false
      };
      db.users.push(user);
      if (!db.wallets.some((w) => w.customerId === user.id)) db.wallets.push({ customerId: user.id, balance: 0 });
      referralCodeFor(db, user);
      autoLinkReferral(db, user, req, res);
      saveDb(db);
    } else if (user.role === 'customer' && autoLinkReferral(db, user, req, res)) {
      saveDb(db);
    }
    const destination = user.role === 'customer' ? customerReturnTo(req) : HOME[user.role] || '/';
    const token = createSession(user.id);
    res.setHeader('Set-Cookie', sessionCookie(req, token));
    if (user.role === 'customer') {
      const freshDb = loadDb(), fresh = freshDb.users.find((u) => u.id === user.id) || user;
      if (!profileComplete(freshDb, fresh)) return res.redirect('/account/complete' + (destination !== '/customer' ? '?next=' + encodeURIComponent(destination) : ''));
    }
    res.redirect(destination);
  } catch { return fail(); }
}));

app.post('/logout', (req, res) => {
  destroySession(parseCookies(req.headers.cookie)[COOKIE]);
  const secure = process.env.NODE_ENV === 'production' || req.protocol === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
  res.redirect('/login');
});

// ---- One-time profile capture after Google sign-in ----
// Name, mobile and address are saved here, never asked again at print checkout.
const profileLocalities = () => LOCALITIES.filter((l) => ['vapi', 'daman', 'sarigam', 'bhilad'].includes(l.zone));
app.get('/account/complete', requireRole('customer'), (req, res) => {
  const db = loadDb(), fresh = db.users.find((u) => u.id === req.user.id) || req.user;
  const next = customerDestination(req.query.next || parseCookies(req.headers.cookie).pk_next);
  res.send(completeProfilePage(fresh, null, next, profileLocalities()));
});

app.post('/account/complete', requireRole('customer'), siteOrigin, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id) || req.user;
  const next = customerDestination(req.body.next);
  const fail = (message) => res.status(400).send(completeProfilePage(user, message, next, profileLocalities()));
  const name = String(req.body.name || '').trim().slice(0, 60);
  const phone = normPhone(req.body.phone);
  const line = String(req.body.address || '').trim().slice(0, 200);
  const pin = String(req.body.pin || '').trim();
  const locality = profileLocalities().find((l) => l.id === req.body.localityId);
  if (!name || !phone || line.length < 5 || !/^[1-9]\d{5}$/.test(pin) || !locality) {
    return fail('Add your name, a 10-digit mobile, street address, locality and a valid six-digit PIN.');
  }
  let point;
  try { point = addressPoint(locality.zone, { localityId: locality.id }, {}); }
  catch (error) { return fail(error.message); }
  const area = { vapi: 'Vapi', daman: 'Daman', sarigam: 'Sarigam', bhilad: 'Bhilad' }[locality.zone];
  const mine = (db.addresses || []).filter((a) => a.customerId === user.id && !a.campusId && a.area !== 'Kiosk pickup');
  const existing = mine.find((a) => a.isDefault) || mine[0] || null;
  const record = {
    customerId: user.id, ...point, label: 'Home', name, phone: '+91 ' + phone,
    address: line, area, landmark: String(req.body.landmark || '').trim().slice(0, 100), pin, isDefault: true
  };
  if (existing) Object.assign(existing, record, { id: existing.id });
  else db.addresses.push({ id: 'ADR-' + crypto.randomUUID(), ...record });
  const savedId = existing ? existing.id : db.addresses.at(-1).id;
  mine.forEach((a) => { a.isDefault = a.id === savedId; });
  user.name = name;
  user.phone = '+91 ' + phone;
  autoLinkReferral(db, user, req, res);
  saveDb(db);
  res.redirect(next);
});

// ---- Admin (§26–§37) ----
function couponOrder(db, code, customerId) {
  const matches = [...(db.orders || []), ...(db.purchases || [])].filter((o) => o.customerId === customerId && o.couponCode && String(o.couponCode).trim().toUpperCase() === String(code).trim().toUpperCase());
  // Paid/refunded use wins; otherwise the oldest open order reserves the code.
  // Unpaid customer cancellations also say "refunded", but have no payment method or confirmation.
  return matches.find((o) => ['paid', 'demo'].includes(o.paymentStatus) || o.paymentStatus === 'refunded' && (o.paymentMethod || o.history?.some((h) => h.to === 'CONFIRMED')))
    || matches.find((o) => !['CANCELLED', 'PAYMENT_FAILED', 'REFUNDED'].includes(o.status));
}

function validateCoupon(db, code, subtotal, customerId, reservingId) {
  const used = couponOrder(db, code, customerId);
  if (reservingId && used?.id === reservingId) return { ok: true, code: used.couponCode, discount: used.couponDiscount, influencer: used.influencer || null };
  const c = (db.coupons || []).find((x) => x.code === String(code || '').trim().toUpperCase());
  if (!c) return { ok: false, error: (db.users || []).some((u) => u.referralCode === String(code || '').trim().toUpperCase()) ? "This is a friend's referral code. Use the referral field, not the coupon field." : 'Unknown code.' };
  if (!c.active) return { ok: false, error: 'Code disabled.' };
  if (c.expiry && c.expiry < new Date().toISOString().slice(0, 10)) return { ok: false, error: 'Code expired.' };
  if (used) return { ok: false, error: 'You have already used this coupon or reserved it on another order. Each coupon can be used once per customer.' };
  if (subtotal < (c.minOrder || 0)) return { ok: false, error: `Needs ₹${c.minOrder}+ order.` };
  const discount = c.type === 'percent'
    ? Math.round((subtotal * c.value) / 100 * 100) / 100
    : Math.min(c.value, subtotal);
  return { ok: true, discount, code: c.code, influencer: c.influencer || null };
}

function couponOnce(req, res, next) {
  const user = req.user || currentUser(req), db = loadDb();
  const order = db.orders.find((o) => o.id === (req.params.id || req.body.orderId) && o.customerId === user?.id);
  if (order && ['CREATED', 'PAYMENT_PENDING'].includes(order.status) && ((db.carts || []).some((c) => c.printIds.includes(order.id)) || (db.purchases || []).some((p) => p.status === 'CREATED' && p.printIds.includes(order.id)))) {
    const error = 'This print is in a shared basket. Pay for the basket from your cart.';
    return req.path.startsWith('/api/') ? res.status(409).json({ error }) : res.status(409).send(oops(user, '/cart', error));
  }
  if (order && ['CREATED', 'PAYMENT_PENDING'].includes(order.status)) {
    try { checkPackQuota(db, [order]); }
    catch (error) { return req.path.startsWith('/api/') ? res.status(409).json({ error: error.message }) : res.status(409).send(oops(user, `/customer/orders/${order.id}`, esc(error.message))); }
  }
  if (['CREATED', 'PAYMENT_PENDING'].includes(order?.status) && order.couponCode && couponOrder(db, order.couponCode, order.customerId)?.id !== order.id) {
    const error = 'This coupon has already been used or reserved on another order. Please place this order without it.';
    return req.path.startsWith('/api/') ? res.status(409).json({ error }) : res.status(409).send(oops(user, `/customer/orders/${order.id}`, error));
  }
  next();
}

const isDemoUser = (u) => u && String(u.email||'').toLowerCase().endsWith('@demo.printkarr.in');
const visibleOrders = (db, orders) => demoLoginOn() ? orders : orders.filter(o => {
  const u = db.users.find(x => x.id === o.customerId);
  return !isDemoUser(u);
});
const visibleCustomers = (db) => demoLoginOn() ? db.users.filter(u=>u.role==='customer') : db.users.filter(u=>u.role==='customer' && !isDemoUser(u));

const FILTER_FN = {
  all: () => true,
  new: (o) => ['CREATED', 'PAYMENT_PENDING'].includes(o.status),
  printing: (o) => ['CONFIRMED', 'PRINT_QUEUE', 'PRINTING'].includes(o.status),
  ready: (o) => ['PRINTED', 'READY_FOR_PICKUP'].includes(o.status),
  completed: (o) => ['DELIVERED', 'REFUNDED'].includes(o.status),
  cancelled: (o) => ['CANCELLED', 'PAYMENT_FAILED', 'PRINT_FAILED', 'DELIVERY_FAILED'].includes(o.status)
};

function liveCounts(orders) {
  const inS = (...ss) => orders.filter((o) => ss.includes(o.status)).length;
  return {
    printing: inS('PRINTING'),
    ready: inS('PRINTED', 'READY_FOR_PICKUP'),
    delivered: inS('DELIVERED')
  };
}

app.get('/admin', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const all = visibleOrders(db, db.orders);
  const now = new Date().toISOString();
  const todays = all.filter((o) => sameDay(o.createdAt, now));
  const printedToday = all.filter((o) => sameDay(printedAt(o), now));
  const counts = liveCounts(all);
  res.send(adminDashboard(req.user, {
    today: todays.length,
    printing: counts.printing, ready: counts.ready,
    delivered: todays.filter((o) => o.status === 'DELIVERED').length,
    revenue: todays.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.total, 0),
    pages: printedToday.reduce((s, o) => s + o.pages * o.copies, 0)
  }));
});

app.get('/admin/orders', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const filter = FILTER_FN[req.query.filter] ? req.query.filter : 'all';
  const q = String(req.query.q || '').trim().toLowerCase();
  let rows = visibleOrders(db, [...db.orders].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))).filter(FILTER_FN[filter]);
  if (q) {
    rows = rows.filter((o) => {
      const c = db.users.find((u) => u.id === o.customerId) || {};
      return o.id.toLowerCase().includes(q) || (c.name || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
    });
  }
  res.send(orderQueue(req.user, {
    filter, q: req.query.q || '',
    rows: rows.map((o) => {
      const c = db.users.find((u) => u.id === o.customerId) || {};
      return { ...o, cname: c.name || '?' };
    })
  }));
});

app.get('/admin/orders/:id', requireRole('admin'), asyncHandler(async (req, res) => {
  const db = loadDb();
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).send(oops(req.user, '/admin/orders', 'Order <em>not found.</em>'));
  const c = db.users.find((u) => u.id === o.customerId) || {};
  const a = db.addresses.find((x) => x.id === o.addressId) || {};
  const waUrl = waForwardUrl(db, req, o);
  saveDb(db);
  const queuePause = db.orders.find(x => ['PRINTING', 'PRINT_FAILED'].includes(x.status));
  res.send(adminOrderDetail(req.user, { ...o, queuePause: queuePause?.id }, c, a, nextStates(o.status).filter(s => s !== 'RIDER_ASSIGNED'), waUrl, agentSeenAt));
}));

function finishPrintForDelivery(db, order, by) {
  order.printAwaitingVerification = false;
  transition(order, 'PRINTED', { by, note: 'printing finished' });
  const printed = { ...order };
  transition(order, 'READY_FOR_PICKUP', { by, note: 'ready for delivery' });
  saveDb(db);
  notifyState(printed);
  notifyState(order);
}

app.post('/admin/orders/:id/transition', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).send(oops(req.user, '/admin/orders', 'Order <em>not found.</em>'));
  const to = req.body.to;
  if (to === o.status || req.body.from && req.body.from !== o.status) return res.redirect(`/admin/orders/${o.id}`);
  if (['CONFIRMED','PRINT_QUEUE','PRINTING','PRINTED'].includes(to) && !canFulfil(o)) return res.status(409).send(oops(req.user, `/admin/orders/${o.id}`, 'Payment is not confirmed. Ask the customer to complete online/wallet payment or confirm cash from their checkout before printing.'));
  if (o.printAgentActive && !o.printAwaitingVerification) {
    if (to === 'PRINT_FAILED') { o.printStopRequested=true;saveDb(db);return res.redirect(`/admin/orders/${o.id}`); }
    return res.status(409).send(oops(req.user, `/admin/orders/${o.id}`, 'The automatic agent is still printing. Wait for it to finish or request a safe stop before changing this job.'));
  }
  if(to==='PAYMENT_PENDING' && o.status==='PRINT_FAILED' && (canFulfil(o) || o.purchaseId))return res.status(409).send(oops(req.user,`/admin/orders/${o.id}`,'Only an unpaid standalone print can return to checkout. Use the shared purchase for other payment changes.'));
  if (['PRINT_QUEUE','PAYMENT_PENDING'].includes(to) && o.status==='PRINT_FAILED' && req.body.confirmRetry!=='1') return res.status(400).send(oops(req.user, `/admin/orders/${o.id}`, 'A retry prints the cover and whole document again. Confirm this, or download the split sets to print only missing pages manually.'));
  if (o.purchaseId && ['PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(to)) return res.status(409).send(oops(req.user, `/admin/purchases/${o.purchaseId}`, 'Pack and fulfil all items together from the shared purchase.'));
  if (['CANCELLED', 'REFUNDED'].includes(to)) {
    const p = (db.purchases || []).find((p) => (o.purchaseId && p.id === o.purchaseId) || (p.printIds || []).includes(o.id));
    if (p && (!p.items || p.items.length === 0) && (p.printIds || []).filter(id => id !== o.id).length === 0) {
      try { cancelPurchase(db, p, req.user.id, restorePackQuota, voidPendingForOrder); } catch {}
    } else if (p) {
      p.printIds = (p.printIds || []).filter(id => id !== o.id);
    }
  }
  if (!canTransition(o.status, to) || to === 'RIDER_ASSIGNED') {
    return res.status(400).send(oops(req.user, `/admin/orders/${o.id}`, `This job is now ${esc(o.status)}. Refresh and use the available next action.`));
  }
  if (to === 'PRINTED') {
    const pr = db.printers[0];
    if (pr) {
      pr.paper = Math.max(5, pr.paper - Math.ceil((o.pages * o.copies) / 10));
      pr.ink = Math.max(5, pr.ink - (o.printType === 'color' ? 4 : 1));
      pr.currentJob = o.id;
    }
  }
  try {
    if (to === 'PRINTED') finishPrintForDelivery(db, o, req.user.id);
    else { transition(o, to, { by: req.user.id });if(to==='PRINTING'){o.printOwner='manual';o.printAgentActive=false;}if(['PRINT_QUEUE','PAYMENT_PENDING'].includes(to)){o.printOwner=null;o.printAgentActive=false;o.printAwaitingVerification=false;o.printStopRequested=false;if(to==='PRINT_QUEUE')o.printProgress=null;} }
  }
  catch { return res.status(400).send(oops(req.user, `/admin/orders/${o.id}`, `This job is now ${esc(o.status)}. Refresh and use the available next action.`)); }
  if (['CANCELLED', 'REFUNDED'].includes(to)) { refundPaidOrder(db, o); voidPendingForOrder(db, o.id); }
  if (to === 'DELIVERED') { qualifyForOrder(db, o); settleWallets(db); }
  if (to !== 'PRINTED') {
    saveDb(db);
    notifyState(o);
  }
  res.redirect(`/admin/orders/${o.id}`);
});

function safeOrderId(id) {
  const s = String(id || '').trim();
  if (!/^(PK-[A-Z0-9-]{3,}|D[A-Za-z0-9]{6,})$/.test(s)) return null;
  return s;
}
app.get('/admin/orders/:id/file', requireRole('admin'), asyncHandler(async (req, res) => {
  const safe = safeOrderId(req.params.id);
  if (!safe) return res.status(400).send(oops(req.user, '/admin/orders', 'Bad <em>ID.</em>'));
  const db = loadDb();
  const o = db.orders.find((x) => x.id === safe);
  const p = path.join(DATA_DIR, 'uploads', orderFile(safe, o && o.fileExt));
  if (!fs.existsSync(p)) return res.status(404).send(oops(req.user, '/admin/orders', 'File <em>missing.</em>'));
  try {
    if(req.query.part==='cover')return res.type('pdf').attachment(safe+'-cover.pdf').send(await buildOrderCover(o));
    if(['bw','color'].includes(req.query.part)) { const part=(await splitMixedPdf(fs.readFileSync(p),o)).find(p=>p.printType===req.query.part);return res.type('pdf').attachment(safe+'-'+req.query.part+'.pdf').send(part.bytes); }
    if(req.query.part)return res.status(400).send('Choose the cover, B&W or colour set.');
    res.download(p, orderFile(safe, o && o.fileExt));
  }catch{return res.status(400).send(oops(req.user,`/admin/orders/${safe}`,'Could not prepare this print set. Review the original PDF before printing.'));}
}));

// §47 route map: printer status lives inside the print queue — canonical redirect.
app.get('/admin/printers', requireRole('admin'), (_req, res) => {
  res.redirect('/admin/print-queue');
});

app.get('/admin/qr', requireRole('admin'), (req, res) => {
  res.send(classroomQr(req.user, `${baseUrl(req)}/order`));
});

app.get('/admin/print-queue', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const rank = { PRINTING: 0, PRINT_QUEUE: 1, CONFIRMED: 2 };
  const jobs = visibleOrders(db, db.orders)
    .filter((o) => ['CONFIRMED', 'PRINT_QUEUE', 'PRINTING'].includes(o.status))
    .sort((a, b) => (rank[a.status] - rank[b.status]) || (a.createdAt || '').localeCompare(b.createdAt || ''));
  const printer = db.printers[0] || { name: 'Epson L3250', online: true, ink: 80, paper: 70, currentJob: null };
  const oldest = visibleOrders(db, db.orders).filter((o) => o.status === 'PRINTING').sort((a, b) => (a.updatedAt || '').localeCompare(b.updatedAt || ''))[0];
  printer.currentJob = oldest ? oldest.id : printer.currentJob;
  res.send(printQueuePage(req.user, jobs, printer));
});

app.get('/admin/customers', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const rows = visibleCustomers(db).map((c) => {
    const co = db.orders.filter((o) => o.customerId === c.id);
    const w = walletOf(db, c.id);
    return {
      id: c.id, name: c.name, count: co.length,
      spent: co.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.total, 0),
      wallet: w ? w.balance : 0,
      pendingFiles: db.walletTx.filter((t) => t.customerId === c.id && t.freeFiles?.color && !t.freeFiles.fulfilledAt).reduce((n, t) => n + t.freeFiles.quantity, 0)
    };
  });
  res.send(customersPage(req.user, rows));
});

app.get('/admin/customers/:id', requireRole('admin'), (req, res) => {
  res.set('Referrer-Policy', 'strict-origin');
  const db = loadDb();
  const c = db.users.find((u) => u.id === req.params.id && u.role === 'customer');
  if (!c) return res.status(404).send(oops(req.user, '/admin/customers', 'Customer <em>unknown.</em>'));
  const orders = db.orders.filter((o) => o.customerId === c.id).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const wallet = walletOf(db, c.id);
  res.send(customerDetailAdmin(req.user, c, orders, wallet, db.addresses.filter((a) => a.customerId === c.id), (db.packSubs || []).filter((s) => s.customerId === c.id), db.walletTx.filter((t) => t.customerId === c.id && t.freeFiles), db.walletTx.filter(t=>t.customerId===c.id), (db.purchases || []).filter((p) => p.customerId === c.id)));
});

app.post('/admin/customers/:id/files/:txId/fulfil', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb();
  try { fulfilWalletFiles(db, req.params.id, req.params.txId, req.user.id); }
  catch (error) { return res.status(400).send(oops(req.user, '/admin/customers', esc(error.message))); }
  saveDb(db);
  res.redirect(`/admin/customers/${encodeURIComponent(req.params.id)}`);
});

app.post('/admin/customers/:id/wallet-credit', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb();
  try { adminWalletCredit(db, req.params.id, Number(req.body.amount), req.body.reason, req.user.id, req.body.requestId); }
  catch (error) { return res.status(400).send(oops(req.user, '/admin/customers', esc(error.message))); }
  saveDb(db);
  res.redirect('/admin/customers/' + encodeURIComponent(req.params.id));
});

function sanitizePromoHref(raw) {
  const s = String(raw || '').trim();
  return /^\/(?!\/)[a-zA-Z0-9/_?&=%#-]*$/.test(s) ? s.slice(0, 120) : '/order';
}

function buildPromoItems(db) {
  const items = [];
  for (const a of db.settings?.promoUpdates || []) {
    if (a && a.enabled !== false && offerActive(a) && a.text) {
      items.push({ tag: a.tag || 'Update', text: a.text, href: sanitizePromoHref(a.href), cta: a.cta || 'View' });
    }
  }
  for (const o of db.pricing?.printOffers || []) {
    if (o && offerActive(o)) {
      const msg = (o.tagline || describePrintOffer(o)) + (o.endsOn ? ` · till ${o.endsOn}` : '');
      items.push({ tag: 'Offer', text: msg, href: '/order', cta: 'Claim offer' });
    }
  }
  const rcfg = referralConfig(db);
  if (rcfg.enabled) {
    const repeatTotal = (rcfg.repeatStages || []).reduce((n, s) => n + (Number(s.referrerBonus) || 0), 0);
    items.push({
      tag: 'Refer & Earn',
      text: `Give ₹${rcfg.friendOff} off and earn up to ₹${rcfg.referrerCredit + repeatTotal} on prints`,
      href: '/refer-and-earn',
      cta: 'Invite'
    });
  }
  const bestWallet = (campaignConfig(db).wallets || [])
    .filter((o) => o && offerActive(o) && (o.printOffer || o.bonus > 0 || o.freeFiles > 0))
    .sort((a, b) => (b.printOffer ? 1 : 0) - (a.printOffer ? 1 : 0) || (b.bonus || 0) - (a.bonus || 0))[0];
  if (bestWallet) {
    const perk = bestWallet.printOffer
      ? (bestWallet.printOffer.tagline || describePrintOffer(bestWallet.printOffer))
      : bestWallet.bonus
        ? `₹${bestWallet.amount + bestWallet.bonus} credit`
        : `+${bestWallet.freeFiles} free files`;
    items.push({
      tag: 'Wallet',
      text: `${bestWallet.name}: Pay ₹${bestWallet.amount} → ${perk}`,
      href: '/customer/wallet',
      cta: 'Top up'
    });
  }
  return items;
}

function syncPromoFeed(db) {
  if (!db) return;
  setFestivalTheme(db.settings?.festivalTheme);
  setPromoItems(buildPromoItems(db));
}

app.get('/admin/offers', requireRole('admin'), (req, res) => {
  const db = loadDb();
  res.send(offersPage(req.user, db.pricing, campaignConfig(db), db.settings?.promoUpdates || []));
});

app.post('/admin/offers/announcement', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb();
  db.settings.promoUpdates ||= [];
  const list = db.settings.promoUpdates;
  const id = String(req.body.id || '').trim();
  const existing = id ? list.find((a) => a.id === id) : null;
  if (id && !existing) return res.status(400).send(oops(req.user, '/admin/offers', 'Update changed. Refresh and try again.'));
  const text = String(req.body.text || '').trim().slice(0, 140);
  if (!text) return res.status(400).send(oops(req.user, '/admin/offers', 'Enter banner text before saving.'));
  const tag = ['Offer', 'Update', 'Important'].includes(req.body.tag) ? req.body.tag : 'Update';
  const entry = {
    id: existing?.id || crypto.randomUUID().slice(0, 12),
    tag,
    text,
    cta: String(req.body.cta || 'View').trim().slice(0, 24) || 'View',
    href: sanitizePromoHref(req.body.href),
    enabled: req.body.enabled === '1',
    startsOn: /^\d{4}-\d{2}-\d{2}$/.test(req.body.startsOn || '') ? req.body.startsOn : '',
    endsOn: /^\d{4}-\d{2}-\d{2}$/.test(req.body.endsOn || '') ? req.body.endsOn : ''
  };
  if (existing) list[list.indexOf(existing)] = entry;
  else list.unshift(entry);
  if (list.length > 20) db.settings.promoUpdates = list.slice(0, 20);
  saveDb(db);
  syncPromoFeed(db);
  res.redirect('/admin/offers');
});

app.post('/admin/offers/announcement/delete', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb();
  const id = String(req.body.id || '');
  db.settings.promoUpdates = (db.settings.promoUpdates || []).filter((a) => a.id !== id);
  saveDb(db);
  syncPromoFeed(db);
  res.redirect('/admin/offers');
});

function parsePrintRule(body, prefix = '') {
  const k = (name) => prefix ? prefix + name[0].toUpperCase() + name.slice(1) : name;
  const mode = String(body[k('mode')] || (prefix ? 'none' : 'bundle'));
  if (prefix && mode === 'none') return null;
  const rule = {
    mode: ['rate', 'bogo', 'bundle'].includes(mode) ? mode : 'bundle',
    type: body[k('type')] === 'color' ? 'color' : 'bw',
    maxSides: Number(body[k('maxSides')] || 0),
    tagline: String(body[k('tagline')] || '').trim()
  };
  if (rule.mode === 'rate') rule.rate = Number(body[k('rate')]);
  else if (rule.mode === 'bogo') {
    rule.buy = Number(body[k('buy')]);
    rule.free = Number(body[k('free')]);
    rule.repeat = body[k('repeat')] === '1';
  } else {
    rule.sides = Number(body[k('sides')]);
    rule.price = Number(body[k('price')]);
    rule.repeat = body[k('repeat')] === '1';
  }
  if (prefix) rule.benefitDays = Number(body.benefitDays || 0);
  return rule;
}

app.post('/admin/offers/wallet', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb(), cfg = structuredClone(campaignConfig(db));
  try {
    const existing = req.body.id ? cfg.wallets.find(o=>o.id===req.body.id) : null;
    if (req.body.id && !existing) throw new Error('Offer changed. Refresh and try again.');
    const credit = Number(req.body.credit);
    if (!Number.isFinite(credit) || credit < Number(req.body.amount) || credit > 20000 || Math.abs(credit*100-Math.round(credit*100)) > 1e-6) throw new Error('Total wallet credit must cover the payment and have up to two decimals.');
    const printOffer = parsePrintRule(req.body, 'print');
    const freeFiles = req.body.freeFiles != null ? Number(req.body.freeFiles || 0) : (existing?.freeFiles || 0);
    const freeFirstBatch = req.body.freeFirstBatch != null ? req.body.freeFirstBatch === '1' : !!existing?.freeFirstBatch;
    const offer = {...existing, id: existing?.id || crypto.randomUUID().slice(0, 12), name: String(req.body.name || '').trim(), amount: Number(req.body.amount), bonus: Math.round((Number(req.body.credit) - Number(req.body.amount))*100)/100, enabled: req.body.enabled === '1', firstOnly: req.body.firstOnly === '1', freeFiles, freeFirstBatch, startsOn: String(req.body.startsOn || ''), endsOn: String(req.body.endsOn || ''), validityDays: Number(req.body.validityDays)};
    if (printOffer) offer.printOffer = printOffer;
    else delete offer.printOffer;
    if (existing) cfg.wallets[cfg.wallets.indexOf(existing)] = offer; else cfg.wallets.push(offer);
    validateCampaign(cfg);
    db.settings.campaign = cfg;
  } catch (error) { return res.status(400).send(oops(req.user, '/admin/offers', esc(error.message))); }
  saveDb(db);
  res.redirect('/admin/offers');
});

app.post('/admin/offers/wallet/delete', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb(), cfg = structuredClone(campaignConfig(db));
  const id = String(req.body.id || '');
  cfg.wallets = cfg.wallets.filter((o) => o.id !== id);
  db.settings.campaign = cfg;
  saveDb(db);
  res.redirect('/admin/offers');
});

app.post('/admin/offers/print', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb(), offers = structuredClone(db.pricing.printOffers || []);
  try {
    const existing = req.body.id ? offers.find(o=>o.id===req.body.id) : null;
    if (req.body.id && !existing) throw new Error('Offer changed. Refresh and try again.');
    const rule = parsePrintRule(req.body);
    const offer = validatePrintOffer({id:existing?.id || crypto.randomUUID().slice(0,12), name:String(req.body.name || '').trim(), enabled:req.body.enabled==='1', ...rule, startsOn:String(req.body.startsOn || ''), endsOn:String(req.body.endsOn || '')});
    if (existing) offers[offers.indexOf(existing)] = offer; else offers.push(offer);
    if (offers.length > 30) throw new Error('Use up to 30 print offers. Edit an existing offer.');
    db.pricing.printOffers = offers;
  } catch (error) { return res.status(400).send(oops(req.user, '/admin/offers', esc(error.message))); }
  saveDb(db);
  res.redirect('/admin/offers');
});

app.post('/admin/offers/print/delete', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb();
  const id = String(req.body.id || '');
  db.pricing.printOffers = (db.pricing.printOffers || []).filter((o) => o.id !== id);
  saveDb(db);
  res.redirect('/admin/offers');
});

app.get('/admin/pricing', requireRole('admin'), (req, res) => {
  res.send(pricingPage(req.user, loadDb().pricing));
});

app.post('/admin/pricing', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const num = (v, fb) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : fb;
  };
  const p = db.pricing;
  p.bw = num(req.body.bw, p.bw);
  p.color = num(req.body.color, p.color);
  p.studentBw = num(req.body.studentBw, p.studentBw);
  p.studentColor = num(req.body.studentColor, p.studentColor);
  saveDb(db);
  res.redirect('/admin/pricing');
});

app.get('/admin/coupons', requireRole('admin'), (req, res) => {
  const db = loadDb();
  res.set('Referrer-Policy', 'strict-origin');
  res.send(couponsPage(req.user, db.coupons || [], influencerStats(db)));
});

app.post('/admin/coupons', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb();
  const code = String(req.body.code || '').trim().toUpperCase();
  const influencer = String(req.body.influencer || '').trim();
  const value = Number(req.body.value);
  const minOrder = Number(req.body.minOrder || 0);
  const expiry = String(req.body.expiry || '2099-12-31');
  const type = req.body.type === 'fixed' ? 'fixed' : 'percent';
  if (!/^[A-Z0-9]{3,20}$/.test(code) || !Number.isFinite(value) || !(value > 0) || (db.coupons || []).some((c) => c.code === code)) {
    return res.status(400).send(oops(req.user, '/admin/coupons', 'Bad or duplicate <em>code.</em>'));
  }
  if (db.users.some((u) => String(u.referralCode || '').toUpperCase() === code)) return res.status(400).send(oops(req.user, '/admin/coupons', 'That code belongs to <em>Refer &amp; Earn.</em> Choose a different coupon code.'));
  if (influencer.length > 80 || !Number.isFinite(minOrder) || minOrder < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(expiry) || !Number.isFinite(Date.parse(expiry)) || new Date(expiry).toISOString().slice(0, 10) !== expiry) return res.status(400).send(oops(req.user, '/admin/coupons', 'Check the influencer name (up to 80 characters), minimum order and <em>expiry date.</em>'));
  if (type === 'percent' && value > 100) return res.status(400).send(oops(req.user, '/admin/coupons', 'Percent must be <em>≤100.</em>'));
  if (type === 'fixed' && value > 500) return res.status(400).send(oops(req.user, '/admin/coupons', 'Fixed discount max <em>₹500.</em>'));
  db.coupons ||= [];
  db.coupons.push({
    code, type,
    value: Math.round(value * 100) / 100,
    minOrder, influencer: influencer || null,
    expiry, active: true
  });
  saveDb(db);
  res.redirect('/admin/coupons');
});

app.post('/admin/coupons/toggle', requireRole('admin'), siteOrigin, (req, res) => {
  const db = loadDb();
  const c = (db.coupons || []).find((x) => x.code === req.body.code);
  if (c) c.active = !c.active;
  saveDb(db);
  res.redirect('/admin/coupons');
});

app.get('/admin/analytics.csv', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const header = 'orderId,customer,document,pages,copies,type,sides,status,total,createdAt,printedAt\n';
  const rows = visibleOrders(db, db.orders).map(o => {
    const c = db.users.find(u => u.id === o.customerId) || {};
    const escCsv = s => `"${String(s||'').replace(/"/g,'""')}"`;
    return [o.id, c.name||c.email||'', o.document, o.pages, o.copies, o.printType, o.sides, o.status, o.total, o.createdAt, printedAt(o) || ''].map(escCsv).join(',');
  }).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="printkarr-orders.csv"');
  res.send(header + rows);
});

app.get('/admin/analytics', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const now = new Date().toISOString();
  const orders = visibleOrders(db, db.orders);
  const printed = orders.filter((o) => printedAt(o));
  const paid = orders.filter((o) => o.paymentStatus === 'paid');
  const inDay = (at) => sameDay(at, now);
  const delivs = orders.filter((o) => o.status === 'DELIVERED');
  const avgMs = delivs.length ? delivs.reduce((s, o) => s + (Date.parse(o.updatedAt) - Date.parse(o.createdAt)), 0) / delivs.length : 0;
  const perCust = {};
  orders.forEach((o) => { perCust[o.customerId] = (perCust[o.customerId] || 0) + 1; });
  const pages = printed.reduce((s, o) => s + o.pages * o.copies, 0);
  res.send(analyticsPage(req.user, {
    salesToday: paid.filter((o) => inDay(o.createdAt)).reduce((s, o) => s + o.total, 0),
    salesWeek: paid.filter((o) => Date.parse(now) - Date.parse(o.createdAt) < 7 * 864e5).reduce((s, o) => s + o.total, 0),
    pages,
    bw: printed.reduce((s, o) => s + printSides(o).bw, 0),
    color: printed.reduce((s, o) => s + printSides(o).color, 0),
    done: orders.filter((o) => ['DELIVERED', 'REFUNDED'].includes(o.status)).length,
    cancelled: orders.filter((o) => o.status === 'CANCELLED').length,
    live: orders.filter((o) => !['DELIVERED', 'REFUNDED', 'CANCELLED'].includes(o.status)).length,
    total: orders.length,
    repeat: Object.values(perCust).filter((n) => n > 1).length,
    customers: Object.keys(perCust).length,
    avgHrs: Math.round((avgMs / 36e5) * 10) / 10
  }));
});

app.get('/admin/settings', requireRole('admin'), (req, res) => {
  const db = loadDb();
  campaignConfig(db);
  const demos = db.users.filter((u) => u.email.toLowerCase().endsWith('@demo.printkarr.in'));
  res.send(settingsPage(req.user, db.settings, demos));
});

app.post('/admin/settings/campaign', requireRole('admin'), (req, res) => {
  const db = loadDb();
  try {
    const cfg = req.body.campaign ? JSON.parse(String(req.body.campaign)) : structuredClone(campaignConfig(db));
      if (cfg?.delivery) delete cfg.delivery.pickup;
    if (!req.body.campaign) {
      cfg.bonusValidityDays = Number(req.body.bonusValidityDays);
      cfg.showPages = req.body.showPages === '1';
      cfg.firstPrint = { enabled: req.body['firstPrint-enabled'] === '1', pages: Number(req.body['firstPrint-pages']) };
      for (const o of cfg.wallets) {
        o.name = req.body[`wallet-${o.id}-name`];
        for (const key of ['amount', 'bonus', 'memberDays', 'freeFiles']) o[key] = Number(req.body[`wallet-${o.id}-${key}`] || 0);
        for (const key of ['enabled', 'firstOnly', 'freeFirstBatch', 'freeBatch']) o[key] = req.body[`wallet-${o.id}-${key}`] === '1';
      }
      for (const key of ['enabled', 'guaranteeEnabled']) cfg.delivery[key] = req.body[`delivery-${key}`] === '1';
      for (const key of ['lateCredit']) cfg.delivery[key] = Number(req.body[`delivery-${key}`]);
      cfg.delivery.cutoff = req.body['delivery-cutoff'];
      for (const zone of ['vapi', 'daman']) cfg.delivery.local[zone] = { enabled: req.body[`local-${zone}-enabled`] === '1', fee: 0, radiusKm: Number(req.body[`local-${zone}-radiusKm`]) };
      for (const o of cfg.delivery.slots) {
        for (const key of ['name', 'start', 'end', 'cutoff']) o[key] = req.body[`slot-${o.id}-${key}`];
        for (const key of ['enabled', 'guaranteed']) o[key] = req.body[`slot-${o.id}-${key}`] === '1';
      }
      cfg.delivery.campuses = JSON.parse(String(req.body.campuses));
    }
    validateCampaign(cfg);
    db.settings.campaign = cfg;
  } catch (error) { return res.status(400).send(oops(req.user, '/admin/settings', esc(error.message))); }
  saveDb(db);
  res.redirect('/admin/settings');
});

// Remove one demo account. Never yourself (no lockouts); orders are kept.
app.post('/admin/demos/remove', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const d = db.users.find((u) => u.id === req.body.id && u.email.toLowerCase().endsWith('@demo.printkarr.in'));
  if (!d || d.id === req.user.id) {
    return res.status(400).send(oops(req.user, '/admin/settings', 'Can\'t remove <em>that one.</em>'));
  }
  db.users = db.users.filter((u) => u.id !== d.id);
  db.sessions = (db.sessions || []).filter((s) => s.userId !== d.id);
  saveDb(db);
  res.redirect('/admin/settings');
});

app.post('/admin/settings', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const s = db.settings;
  s.business.name = String(req.body.name || s.business.name).slice(0, 60);
  s.business.phone = String(req.body.phone || '').slice(0, 20);
  s.business.email = String(req.body.email || '').slice(0, 80);
  s.business.address = String(req.body.address || '').slice(0, 200);
  s.hours = String(req.body.hours || s.hours).slice(0, 80);
  s.order.maxFileMb = Math.max(1, parseInt(req.body.maxFileMb, 10) || s.order.maxFileMb);
  s.order.maxPages = Math.max(1, parseInt(req.body.maxPages, 10) || s.order.maxPages);
  const minTotal = Number(req.body.minTotal);
  if (!Number.isFinite(minTotal) || minTotal < 0 || minTotal > 100000) return res.status(400).send(oops(req.user, '/admin/settings', 'Enter a valid minimum order amount.'));
  s.order.minTotal = Math.round(minTotal * 100) / 100;
  saveDb(db);
  res.redirect('/admin/settings');
});

app.post('/admin/settings/theme', siteOrigin, requireRole('admin'), (req, res) => {
  const theme = String(req.body.festivalTheme || '');
  if (theme && !['diwali', 'holi', 'navratri', 'christmas'].includes(theme)) return res.status(400).send(oops(req.user, '/admin/settings#seasonal-design', 'Choose a listed festival palette.'));
  const db = loadDb();
  db.settings.festivalTheme = theme;
  saveDb(db);
  setFestivalTheme(theme);
  res.redirect('/admin/settings#seasonal-design');
});

// ---- Customer (§5–§19) ----
function maxUploadBytes() {
  const db = loadDb();
  return Math.min(20, Math.max(1, db.settings?.order?.maxFileMb || 20)) * 1024 * 1024;
}
let uploadsInFlight = 0;
app.use(['/order/upload','/customer/orders/new/upload'], (req,res,next) => {
  if (req.method !== 'POST') return next();
  // ponytail: at most two 20 MB parses; use isolated PDF workers/object storage before increasing these limits.
  if (uploadsInFlight >= 2) return res.status(503).set('Retry-After','5').send(oops(currentUser(req),'/order','Other files are being processed. Retry this upload in a few seconds.'));
  uploadsInFlight++;
  let released=false;
  const release=()=>{if(!released){released=true;uploadsInFlight--;}};
  req.once('aborted',release);res.once('finish',release);res.once('close',release);
  next();
});
const upload = multer({
  dest: path.join(DATA_DIR, 'uploads'),
  limits: { fileSize: 20 * 1024 * 1024, files: 1, fields: 50, parts: 52 },
  fileFilter: (_req, file, cb) => {
    if (!/\.(pdf|png|jpe?g)$/i.test(file.originalname)) return cb(new Error('PDF, PNG or JPG only — DOCX and PPTX are not supported yet.'));
    cb(null, true);
  }
});

function countPdfPages(buf) {
  const m = buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g);
  return m ? m.length : 0;
}
function nextOrderId(_db) {
  return 'PK-' + crypto.randomUUID().toUpperCase();
}
function offerDevice(req, res) {
  const token = parseCookies(req.headers.cookie).pk_offer_device;
  if (/^[a-f0-9]{32}$/.test(token || '')) return token;
  const fresh = crypto.randomBytes(16).toString('hex');
  res.append('Set-Cookie', `pk_offer_device=${fresh}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${process.env.NODE_ENV === 'production' || req.protocol === 'https' ? '; Secure' : ''}`);
  return fresh;
}
function zoneOf(area) {
  const a = String(area || '').toLowerCase().trim();
  if (a === 'vapi') return 'vapi';
  if (a === 'bhilad') return 'bhilad';
  if (a === 'daman') return 'daman';
  if (a === 'sarigam') return 'sarigam';
  return null;
}
function custOrders(db, customerId) {
  return db.orders
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}
function oops(user, active, msg) {
  return layout({
    title: 'Hmm', user, active,
    body: `<p class="eyebrow rv">Couldn't do that</p>
      <h1 role="alert" class="display rv" style="font-size:clamp(2rem,6vw,3.4rem)">${msg}</h1>
      <a class="btn solid rv" style="margin-top:18px" href="${active}"><span>← Back</span></a>`
  });
}
const ACTIVE = (o) => !['DELIVERED', 'REFUNDED', 'CANCELLED'].includes(o.status);

// ---- Semester packs: quota unlocks at ₹199, printing covered per order ----
function consumePackQuota(db, order) {
  if (!order.packSubId) return;
  checkPackQuota(db, [order]);
  const sub = (db.packSubs || []).find((s) => s.id === order.packSubId && s.customerId === order.customerId);
  if (!sub) return;
  deductSides(sub, order.printType, printSides(order));
  sub.updatedAt = new Date().toISOString();
}

function restorePackQuota(db, order) {
  if (!order.packSubId || order.packRestored) return;
  const sub = (db.packSubs || []).find((s) => s.id === order.packSubId && s.customerId === order.customerId);
  if (!sub) return;
  const sides = printSides(order);
  sub.colorUsed = Math.max(0, (sub.colorUsed || 0) - sides.color);
  sub.bwUsed = Math.max(0, (sub.bwUsed || 0) - sides.bw);
  order.packRestored = true;
}

function refundPaidOrder(db, order) {
  if (order.paymentStatus !== 'paid') return;
  if (order.paymentMethod === 'razorpay') throw Object.assign(new Error('Online refunds need confirmation from the payment provider. Contact support before marking this order refunded.'), {code:'ONLINE_REFUND_REQUIRED',status:409});
  if (order.paymentMethod === 'wallet' && !order.walletRefunded) {
    refundWallet(db, order.customerId, order.walletDebitId, order.total, `Refund #${order.id}`);
    order.walletRefunded = true;
  }
  restorePackQuota(db, order);
  restorePrintPerks(db, order.customerId, order);
}

app.get('/customer', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const current = custOrders(db, req.user.id).find(ACTIVE) || null;
  res.send(customerDashboard(req.user, { current, walletBalance: walletOf(db, req.user.id).balance }));
});

app.get('/customer/orders', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const tab = ['active', 'completed', 'cancelled'].includes(req.query.tab) ? req.query.tab : 'active';
  const mine = custOrders(db, req.user.id);
  const groups = {
    active: mine.filter((o) => ACTIVE(o)),
    completed: mine.filter((o) => ['DELIVERED', 'REFUNDED'].includes(o.status)),
    cancelled: mine.filter((o) => o.status === 'CANCELLED')
  };
  res.send(ordersList(req.user, {
    tab, counts: { active: groups.active.length, completed: groups.completed.length, cancelled: groups.cancelled.length },
    orders: groups[tab].map((o) => ({ ...o, fileAvailable: fs.existsSync(path.join(DATA_DIR, 'uploads', orderFile(o.id, o.fileExt))) }))
  }));
});

function printQuoteExtras(db, user, req) {
  const extra = surchargeFees(db.pricing, activePrintJobs(db));
  if (!user) return { ...extra, guest: true };
  const device=parseCookies(req.headers.cookie).pk_offer_device;
  const first=firstOffers(db,user,device,{pages:1000,bwPages:1000,copies:1,printType:'bw',rate:1,zone:'sarigam',deliveryFee:3,subtotal:1000});
  const packs=mySubs(db,user.id).filter(usableOf).map(p=>{
    const reserved={...p};
    for(const o of db.orders.filter(o=>o.packSubId===p.id && ['CREATED','PAYMENT_PENDING'].includes(o.status))){const n=printSides(o);reserved.bwUsed=(reserved.bwUsed||0)+n.bw;reserved.colorUsed=(reserved.colorUsed||0)+n.color;}
    return leftOf(reserved);
  });
  const cart=(db.carts || []).find(c=>c.customerId===user.id);
  let otherSubtotal=0,otherPrintedSides=0,otherPrintCounts={bw:0,color:0},otherPrints=[],otherItemsSubtotal=0;try{if(cart && !cart.purchaseId){const contents=cartItems(db,cart,user.id);otherSubtotal=contents.subtotal;otherItemsSubtotal=contents.items.reduce((n,i)=>n+i.total,0);otherPrints=contents.prints.map(o=>({counts:printSides(o),pack:!!o.packSubId,firstPrintDiscount:o.firstPrintDiscount || 0,couponDiscount:o.couponDiscount || 0}));otherPrintCounts=contents.prints.reduce((n,o)=>{const s=printSides(o);return {bw:n.bw+s.bw,color:n.color+s.color};},{bw:0,color:0});otherPrintedSides=otherPrintCounts.bw+otherPrintCounts.color;}}catch{}
  let campusFee=5,campusSlot='';try{const plan=deliveryPlan(db,'school');campusSlot=plan.slot;campusFee=batchPrice(db,user.id,plan,0,5).fee;}catch{}
  return {...extra,balance:walletOf(db,user.id).balance,gateway:gatewayOn(),firstPrintPages:first.print,packs,otherSubtotal,otherPrintedSides,otherPrintCounts,otherPrints,otherItemsSubtotal,campusFee,campusSlot,printOffers:effectivePrintOffers(db,user.id),walletPerks:walletPrintPerks(db,user.id)};
}

function purchaseForDraft(db, customerId, draftId) {
  const order=db.orders.find(o=>o.draftId===draftId && o.customerId===customerId);
  return order && (db.purchases || []).find(p=>p.customerId===customerId && p.printIds.includes(order.id) && !['CANCELLED','REFUNDED'].includes(p.status));
}

app.get('/customer/orders/new', requireRole('customer'), (req, res) => {
  offerDevice(req, res);
  const gateDb = loadDb(), gateUser = gateDb.users.find((u) => u.id === req.user.id) || req.user;
  if (autoLinkReferral(gateDb, gateUser, req, res)) saveDb(gateDb);
  if (!profileComplete(gateDb, gateUser)) return res.redirect('/account/complete?next=/customer/orders/new');
  if (!req.query.draft && !req.query.repeat && !req.query.fresh) {
    const db = loadDb(), token = parseCookies(req.headers.cookie).pk_guest;
    const draft = token && (db.drafts || []).filter(d => !d.customerId && d.guest === token).at(-1);
    if (draft) {
      if (!draft.customerId) { draft.customerId = req.user.id; delete draft.guest; saveDb(db); }
      return res.redirect(`/customer/orders/new?draft=${encodeURIComponent(draft.id)}`);
    }
  }
  if (req.query.draft) {
    const db = loadDb();
    const d = (db.drafts || []).find((x) => x.id === req.query.draft && x.customerId === req.user.id);
    if (!d) {const p=purchaseForDraft(db,req.user.id,req.query.draft);return p ? res.redirect(`/customer/purchases/${p.id}`) : res.status(404).send(oops(req.user,'/customer/orders','That draft <em>expired.</em>'));}
    const addresses = db.addresses.filter((a) => a.customerId === req.user.id);
    const last=db.orders.filter(o=>o.customerId===req.user.id && o.paymentStatus==='paid' && !['CANCELLED','REFUNDED'].includes(o.status)).at(-1);
    if(last){d.previousPrint=Object.fromEntries(['printType','copies','sides','paperGsm','orientation','binding'].filter(k=>last[k]!==undefined).map(k=>[k,last[k]]));d.defaults={addressId:last.institutionDelivery ? last.addressId : db.addresses.find(a=>a.customerId===req.user.id && a.isDefault)?.id || last.addressId,deliverySlot:deliveryChoice(last),institutionName:last.institutionName};}
    return res.send(optionsStep(req.user, d, addresses, campaignConfig(db), db.pricing, printQuoteExtras(db, req.user, req)));
  }
  const db = loadDb();
  const repeat = db.orders.find((o) => o.id === req.query.repeat && o.customerId === req.user.id);
  res.send(uploadStep(req.user, { pricing: db.pricing, campaign: campaignConfig(db), maxMb: db.settings.order.maxFileMb, repeat }));
});

app.post('/customer/orders/new/upload', requireRole('customer'), upload.single('doc'), asyncHandler(async (req, res) => {
  if (!profileComplete(loadDb(), req.user)) { try { if (req.file) fs.unlinkSync(req.file.path); } catch {} return res.redirect('/account/complete?next=/customer/orders/new'); }
  if (!req.file) return res.status(400).send(oops(req.user, '/customer/orders/new', 'No file <em>arrived.</em>'));
  if (req.file.size > maxUploadBytes()) {
    try { fs.unlinkSync(req.file.path); } catch {}
    return res.status(400).send(oops(req.user, '/customer/orders/new', `Choose a file no larger than ${maxUploadBytes() / 1024 / 1024} MB.`));
  }
  let file = null;
  try {
    file = await analyzeUpload(req.file.originalname, fs.readFileSync(req.file.path));
  } catch (e) {
    try { fs.unlinkSync(req.file.path); } catch {}
    return res.status(400).send(oops(req.user, '/customer/orders/new', esc(e.message)));
  }
  const maxPages = Math.min(1000, loadDb().settings.order.maxPages || 1000);
  if (file.pages > maxPages) {
    try { fs.unlinkSync(req.file.path); } catch {}
    return res.status(400).send(oops(req.user, '/customer/orders/new', `Over ${maxPages} pages — <em>split it.</em>`));
  }
  const db = loadDb();
  db.drafts ||= [];
  const repeat = db.orders.find((o) => o.id === req.body.repeat && o.customerId === req.user.id);
  const draft = {
    id: 'D' + crypto.randomUUID(), customerId: req.user.id,
    document: req.file.originalname.slice(0, 120), stored: req.file.filename,
    pages: file.pages, fileType: file.fileType, fileExt: file.ext,
    createdAt: new Date().toISOString()
  };
  if (repeat) draft.selections = { printType: repeat.printType, mixedPageType: repeat.mixedPageType, copies: repeat.copies, sides: repeat.sides, institutionDelivery: repeat.institutionDelivery, institutionName: repeat.institutionName, orientation: repeat.orientation, binding: repeat.binding, notes: repeat.notes, addressId: repeat.addressId, zone: repeat.deliveryZone, deliveryMode: repeat.deliveryMode, campusId: repeat.campusId, slotId: repeat.slotId };
  db.drafts.push(draft);
  saveDb(db);
  res.redirect(`/customer/orders/new?draft=${draft.id}`);
}));

app.post('/customer/orders/new/confirm', requireRole('customer'), asyncHandler(async (req, res) => {
  if (!profileComplete(loadDb(), req.user)) return res.redirect('/account/complete?next=/customer/orders/new');
  if (req.body.checkout === '1' && !['add','wallet'].includes(req.body.next) && !['wallet','online'].includes(req.body.paymentMethod)) return res.status(400).send(oops(req.user, '/customer/orders/new', 'Choose wallet or Razorpay.'));
  let db = loadDb();
  let d = (db.drafts || []).find((x) => x.id === req.body.draft && x.customerId === req.user.id);
  if (!d) {const p=purchaseForDraft(db,req.user.id,req.body.draft);return p ? res.redirect('/customer/purchases/'+p.id) : res.status(404).send(oops(req.user, '/customer/orders', 'That draft <em>expired.</em>'));}
  d.form = Object.fromEntries(Object.entries(req.body).filter(([key, value]) => ['printType','copies','sides','paperGsm','range','mixedPageType','mixedRange','splitMixed','orientation','binding','notes','deliverySlot','institutionName','institutionLocation','schoolMeeting','schoolPhone','addressId','nn_phone','nn_address','nn_area','nn_pin','nn_landmark','localityId','deliveryLat','deliveryLng'].includes(key) && typeof value === 'string').map(([key, value]) => [key, value.slice(0, 6000)]));
  const fail = (message) => { saveDb(db); return res.status(400).send(optionsStep(req.user, d, db.addresses.filter(a => a.customerId === req.user.id), campaignConfig(db), db.pricing, printQuoteExtras(db, req.user, req), message)); };
  let print;
  try { print = printPlan({ ...req.body, range: d.fileType === 'image' ? '' : req.body.range }, d.pages); }
  catch (error) { return fail(error.message); }
  if (print.splitMixed) {
    const form = d.form;
    let splitError;
    try { await splitMixedPdf(fs.readFileSync(path.join(DATA_DIR,'uploads',d.stored)), {...print,filePages:d.pages}); }
    catch (error) { splitError = error; }
    // PDF parsing can yield; keep writes made by other requests during splitting.
    db = loadDb();
    d = db.drafts.find(x=>x.id === req.body.draft && x.customerId === req.user.id);
    if (!d) return res.status(404).send(oops(req.user, '/customer/orders', 'That draft <em>expired.</em>'));
    d.form = form;
    if (splitError) return fail('Could not split this PDF. Upload an unlocked, printable PDF.');
  }
  let address;
  let plan;
  let schoolAddress;
  try { if (String(req.body.deliverySlot).startsWith('school') && req.body.institutionLocation) schoolAddress=institutionAddress(db,req.body,req.user?.id); } catch(error) { return fail(error.message); }
  try { if (['college','college-express','pickup'].includes(req.body.deliverySlot)) throw new Error('Choose a supported delivery option.'); plan = validateDestination(deliveryPlan(db, req.body.deliverySlot, req.body.campusId), schoolAddress?.institutionName || req.body.institutionName); }
  catch (error) { return fail(error.message); }
  if (schoolAddress) {
    address = { ...schoolAddress, id: schoolAddress.id || 'ADR-' + crypto.randomUUID(), customerId: req.user.id, label:'School / College', name:req.user.name, phone:req.body.schoolPhone || schoolAddress.phone || req.user.phone, isDefault:schoolAddress.isDefault || false };
    const existing=db.addresses.find(a=>a.customerId===req.user.id && a.institutionName===address.institutionName && a.address===address.address && (a.landmark || '')===(address.landmark || ''));
    if(existing){address.id=existing.id;address.isDefault=!!existing.isDefault;}
  } else if (plan.campusId) {
    const campus = campaignConfig(db).delivery.campuses.find((c) => c.id === plan.campusId);
    const phone = normPhone(req.body.nn_phone || req.user.phone);
    if (!phone) return fail('Campus delivery needs a <em>contact phone.</em>');
    address = db.addresses.find((a) => a.customerId === req.user.id && a.campusId === campus.id);
    if (!address) { address = { id: 'ADR-' + crypto.randomUUID(), customerId: req.user.id, campusId: campus.id, label: 'College', phone, name: req.user.name, area: campus.zone, address: campus.address, pin: campus.pin, lat: campus.lat, lng: campus.lng }; db.addresses.push(address); }
    Object.assign(address, { phone, area: campus.zone, address: campus.address, pin: campus.pin, lat: campus.lat, lng: campus.lng });
  } else if (req.body.addressId === '__new') {
    const newZone = zoneOf(req.body.nn_area);
    if (!['vapi','daman','sarigam','bhilad'].includes(newZone) || !normPhone(req.body.nn_phone) || (typeof req.body.nn_address !== 'string' || !req.body.nn_address.trim() || !/^\d{6}$/.test(String(req.body.nn_pin || '')))) {
      return fail('New address needs <em>address, phone, PIN.</em>');
    }
    address = {
      id: 'ADR-' + crypto.randomUUID(), customerId: req.user.id,
      label: 'Home', name: req.user.name, phone: req.body.nn_phone,
      address: String(req.body.nn_address).trim().slice(0, 200), area: req.body.nn_area,
      landmark: String(req.body.nn_landmark || '').slice(0, 100), pin: req.body.nn_pin, isDefault: !db.addresses.some(a => a.customerId === req.user.id && a.isDefault)
    };
  } else {
    address = db.addresses.find((a) => a.id === req.body.addressId && a.customerId === req.user.id);
    if (!address) return fail('Pick a <em>delivery address.</em>');
  }
  {
    const phone = normPhone(schoolAddress ? address.phone : req.body.nn_phone || address.phone || req.user.phone);
    if (!phone) return fail('Enter a valid <em>contact phone.</em>');
    address.phone = '+91 ' + phone;
  }
  let zone = zoneOf(address.area);
  let point;
  try { point = plan.campusId ? deliveryPoint(address.lat, address.lng) : addressPoint(zone, schoolAddress ? {} : req.body, address); zone = deliveryFeeFor(db.pricing, zone, point, plan).zone; }
  catch (error) { return fail(esc(error.message)); }
  address.area = { sarigam: 'Sarigam', vapi: 'Vapi', bhilad: 'Bhilad', daman: 'Daman' }[zone];
  Object.assign(address, point || {lat:null,lng:null});
  if (plan.institutionDelivery) { address = { ...address, institutionName: plan.institutionName, label: 'School / College' }; }
  const savedAddress=db.addresses.find(a=>a.id===address.id && a.customerId===req.user.id);
  if (savedAddress && schoolAddress) Object.assign(savedAddress,address); else if(!savedAddress) db.addresses.push(address);
  d.selections = {
    ...print,
    orientation: ['portrait', 'landscape'].includes(req.body.orientation) ? req.body.orientation : 'auto',
    paperGsm: ['75gsm', '100gsm'].includes(req.body.paperGsm) ? req.body.paperGsm : '75gsm',
    binding: ['staple', 'spiral', 'wiro', 'hardcover'].includes(req.body.binding) ? req.body.binding : 'none',
    notes: String(req.body.notes || '').slice(0, 300),
    addressId: address.id, zone, deliveryPoint: point,
    zoneLabel: plan.campus || { sarigam: 'Sarigam', vapi: 'Vapi', bhilad: 'Bhilad', daman: 'Daman' }[zone],
    ...plan
  };
  db.users.find(u => u.id === req.user.id).phone = address.phone;
  delete d.form;
  saveDb(db);
  res.redirect(`/customer/orders/new/summary?draft=${d.id}${req.body.checkout==='1' ? '&'+new URLSearchParams({coupon:String(req.body.coupon || ''),referral:String(req.body.referral || '')}) : ''}`);
}));

app.get('/customer/orders/new/summary', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const d = (db.drafts || []).find((x) => x.id === req.query.draft && x.customerId === req.user.id);
  if (!d || !d.selections) {const p=purchaseForDraft(db,req.user.id,req.query.draft);return res.redirect(p ? `/customer/purchases/${p.id}` : '/customer/orders/new');}
  const s = d.selections;
  try { Object.assign(s, printPlan(s, d.pages)); }
  catch (error) { return res.status(400).send(oops(req.user, `/customer/orders/new?draft=${d.id}`, esc(error.message))); }
  let plan;
  try { plan = deliveryPlan(db, s); }
  catch (error) { return res.status(400).send(oops(req.user, `/customer/orders/new?draft=${d.id}`, esc(error.message))); }
  Object.assign(s, plan);
  if (plan.campusId) {
    s.zone = plan.campusZone;
    s.zoneLabel = plan.campus;
    s.deliveryPoint = plan.campusPoint;
    const address = db.addresses.find((a) => a.id === s.addressId && a.customerId === req.user.id);
    if (!address) return res.status(400).send(oops(req.user, '/customer/orders/new', 'Choose a valid campus address.'));
    Object.assign(address, { address: plan.campusAddress, pin: plan.campusPin, area: plan.campusZone, lat: plan.campusPoint.lat, lng: plan.campusPoint.lng });
  }
  let q;
  try { q = quote({ ...plan, pages: s.effPages, copies: s.copies, printType: s.printType, bwPages: s.bwPages, colorPages: s.colorPages, student: !!req.user.student, zone: s.zone, point: s.deliveryPoint, customerId: req.user.id }); }
  catch (error) { return res.status(400).send(oops(req.user, `/customer/orders/new?draft=${d.id}`, esc(error.message))); }
  const batch = batchPrice(db, req.user.id, { ...plan, offerDevice: parseCookies(req.headers.cookie).pk_offer_device }, q.subtotal, q.deliveryFee);
  q = { ...q, deliveryFee: batch.fee, total: Math.round((q.total - q.deliveryFee + batch.fee) * 100) / 100 };
  const packCover = coverFor(db, req.user.id, s.printType, printSides(s));
  const packDiscount = packCover ? q.subtotal : 0;
  const offers = firstOffers(db, req.user, parseCookies(req.headers.cookie).pk_offer_device, {
    pages: s.effPages, copies: s.copies, printType: s.printType, bwPages: s.bwPages, rate: q.rate,
    zone: s.zone, deliveryFee: q.deliveryFee, subtotal: q.subtotal, packDiscount
  });
  const refCode = String(req.query.referral || '').trim().toUpperCase().slice(0, 12);
  let ref = { code: refCode, error: req.query.referrError || null, discount: 0 };
  if (refCode && !ref.error) {
    const v = validateReferral(db, req.user, refCode, q.subtotal);
    if (!v.ok) ref = { code: refCode, error: v.error, discount: 0 };
    else ref.discount = referralDiscountFor(db, q.subtotal, packDiscount + offers.print, 0);
  }
  let couponCode=null,couponDiscount=0,influencer=null;
  if(!packCover && String(req.query.coupon || '').trim()){
    const v=validateCoupon(db,req.query.coupon,q.subtotal,req.user.id);
    if(!v.ok)ref.error=v.error;else{couponCode=v.code;couponDiscount=Math.min(v.discount,q.subtotal-offers.print);influencer=v.influencer || null;}
  }
  if(ref.code && !ref.error)ref.discount=referralDiscountFor(db,q.subtotal,packDiscount+offers.print,couponDiscount);
  const cart=cartFor(db,req.user.id,parseCookies(req.headers.cookie).pk_cart);
  if(cart.purchaseId)return res.redirect(`/customer/purchases/${cart.purchaseId}`);
  const previous=cartItems(db,cart,req.user.id);
  const temporary={id:'DRAFT-'+d.id,pricingVersion:1,customerId:req.user.id,status:'CREATED',paymentStatus:'pending',...s,pages:s.effPages,deliveryZone:s.zone,subtotal:q.subtotal,packSubId:packCover?.id || null,packDiscount,firstPrintDiscount:offers.print,firstDeliveryDiscount:offers.delivery,firstBatchFree:batch.firstBatchFree,couponCode,couponDiscount,influencer,referralDiscount:ref.discount};
  db.orders.push(temporary);
  let final;
  try{final=cartQuote(db,{...cart,printIds:[...cart.printIds,temporary.id]},req.user.id,{addressId:s.addressId,deliverySlot:deliveryChoice(s)},validateCoupon);}
  catch(error){return res.status(400).send(oops(req.user,`/customer/orders/new?draft=${d.id}`,esc(error.message)));}
  const qShow={...q,subtotal:final.subtotal+(temporary.packDiscount || 0)+(temporary.firstPrintDiscount || 0)+(temporary.couponDiscount || 0)+ref.discount,bulkDiscount:final.bulkDiscount,processingFee:final.processingFee,printedSides:final.printedSides,firstPrintDiscount:temporary.firstPrintDiscount,packDiscount:temporary.packDiscount,couponDiscount:temporary.couponDiscount,deliveryFee:final.deliveryFee,lateNightFee:final.lateNightFee,surgeFee:final.surgeFee,total:final.total};
  res.send(summaryStep(req.user,d,s,qShow,packCover,ref,{coupon:String(req.query.coupon || '').trim().slice(0,40),balance:walletOf(db,req.user.id).balance,gateway:gatewayOn(),prints:previous.prints.map(o=>({...o,net:printNet(o)})),items:previous.items,address:final.address}));
});

async function sendSplitDraft(req, res, draft) {
  if (!draft || !draft.stored || path.basename(draft.stored) !== draft.stored || !['bw','color'].includes(req.params.part) || draft.fileType === 'image') return res.sendStatus(404);
  try {
    const plan = printPlan({printType:'mixed',splitMixed:'1',mixedRange:req.query.mixedRange,range:req.query.range},draft.pages);
    const parts = await splitMixedPdf(await fs.promises.readFile(path.join(DATA_DIR,'uploads',draft.stored)),{...plan,filePages:draft.pages});
    res.set('Cache-Control','private, no-store').type('pdf').send(parts.find(p=>p.printType === req.params.part).bytes);
  } catch (error) { res.status(400).type('text').send('Could not split this PDF. Check the page selection and upload an unlocked, printable PDF.'); }
}
app.get('/customer/orders/new/:draftId/split/:part.pdf', requireRole('customer'), (req,res)=> {
  const draft = loadDb().drafts.find(d=>d.id === req.params.draftId && d.customerId === req.user.id);
  return sendSplitDraft(req,res,draft);
});
app.get('/order/:draft/split/:part.pdf', (req,res)=> {
  const draft = guestDraft(loadDb(),{headers:req.headers,query:{draft:req.params.draft}});
  return sendSplitDraft(req,res,draft);
});

app.get('/customer/orders/new/:draftId/preview.pdf', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const d = (db.drafts || []).find((x) => x.id === req.params.draftId && x.customerId === req.user.id);
  if (!d || !d.stored || path.basename(d.stored) !== d.stored) return res.sendStatus(404);
  const p = path.join(DATA_DIR, 'uploads', d.stored);
  if (!fs.existsSync(p)) return res.sendStatus(404);
  res.setHeader('Cache-Control', 'private, no-store');
  res.type(mimeFor(d.fileExt)).sendFile(p);
});

app.post('/customer/orders/new/place', requireRole('customer'), (req, res) => {
  if (req.body.checkout === '1' && !['add','wallet'].includes(req.body.next) && !['wallet','online'].includes(req.body.paymentMethod)) return res.status(400).send(oops(req.user, '/customer/orders/new', 'Choose wallet or Razorpay.'));
  const db = loadDb();
  const di = (db.drafts || []).findIndex((x) => x.id === req.body.draft && x.customerId === req.user.id);
  if (di < 0 || !db.drafts[di].selections) {
    const purchase=purchaseForDraft(db,req.user.id,req.body.draft);
    if(purchase && req.get('accept')?.includes('application/json'))return res.json({id:purchase.id,total:purchase.total,paid:purchase.paymentStatus==='paid'});
    return res.redirect(purchase ? `/customer/purchases/${purchase.id}` : '/customer/orders/new');
  }
  const d = db.drafts[di];
  const pendingCart = (db.carts || []).find((c) => c.customerId === req.user.id && c.purchaseId);
  if (pendingCart) {
    const pendingPurchase = (db.purchases || []).find(p => p.id === pendingCart.purchaseId && p.customerId === req.user.id);
    if (pendingPurchase && pendingPurchase.status === 'CREATED' && pendingPurchase.paymentStatus === 'pending' && !pendingPurchase.gatewayOrderId && !pendingPurchase.gatewayCreating) {
      cancelPurchase(db, pendingPurchase, req.user.id);
    } else if (pendingPurchase && pendingPurchase.paymentStatus !== 'pending') {
      return res.status(409).send(oops(req.user, '/cart', 'Finish or cancel your current checkout before adding a print.'));
    }
  }
  const s = d.selections;
  try { Object.assign(s, printPlan(s, d.pages)); }
  catch (error) { return res.status(400).send(oops(req.user, `/customer/orders/new?draft=${d.id}`, esc(error.message))); }
  let plan;
  try { plan = deliveryPlan(db, s); }
  catch (error) { return res.status(400).send(oops(req.user, `/customer/orders/new?draft=${d.id}`, esc(error.message))); }
  Object.assign(s, plan);
  if (plan.campusId) {
    s.zone = plan.campusZone;
    s.zoneLabel = plan.campus;
    s.deliveryPoint = plan.campusPoint;
    const address = db.addresses.find((a) => a.id === s.addressId && a.customerId === req.user.id);
    if (!address) return res.status(400).send(oops(req.user, '/customer/orders/new', 'Choose a valid campus address.'));
    Object.assign(address, { address: plan.campusAddress, pin: plan.campusPin, area: plan.campusZone, lat: plan.campusPoint.lat, lng: plan.campusPoint.lng });
  }
  let q;
  try { q = quote({ ...plan, pages: s.effPages, copies: s.copies, printType: s.printType, bwPages: s.bwPages, colorPages: s.colorPages, student: !!req.user.student, zone: s.zone, point: s.deliveryPoint, customerId: req.user.id }); }
  catch (error) { return res.status(400).send(oops(req.user, `/customer/orders/new?draft=${d.id}`, esc(error.message))); }
  const id = nextOrderId(db);
  const batch = batchPrice(db, req.user.id, { ...plan, offerDevice: parseCookies(req.headers.cookie).pk_offer_device }, q.subtotal, q.deliveryFee);
  q = { ...q, deliveryFee: batch.fee, total: Math.round((q.total - q.deliveryFee + batch.fee) * 100) / 100 };
  const packCover = coverFor(db, req.user.id, s.printType, printSides(s));
  const packDiscount = packCover ? q.subtotal : 0;
  const offers = firstOffers(db, req.user, parseCookies(req.headers.cookie).pk_offer_device, {
    pages: s.effPages, copies: s.copies, printType: s.printType, bwPages: s.bwPages, rate: q.rate,
    zone: s.zone, deliveryFee: q.deliveryFee, subtotal: q.subtotal, packDiscount
  });
  let couponCode = null, couponDiscount = 0, influencer = null;
  if (!packCover && req.body.coupon && String(req.body.coupon).trim()) {
    const vc = validateCoupon(db, req.body.coupon, q.subtotal, req.user.id);
    if (!vc.ok) return res.status(400).send(oops(req.user, `/customer/orders/new/summary?draft=${encodeURIComponent(d.id)}`, esc(vc.error)));
    if (vc.ok) { couponCode = vc.code; couponDiscount = Math.min(vc.discount, q.subtotal - offers.print); influencer = vc.influencer || null; }
  }
  let referralCode = null, referralDiscount = 0;
  const refIn = String(req.body.referral || '').trim().toUpperCase().slice(0, 12);
  if (refIn) {
    const v = validateReferral(db, req.user, refIn, q.subtotal);
    if (!v.ok) {
      return res.redirect(`/customer/orders/new/summary?draft=${d.id}&referral=${encodeURIComponent(refIn)}&referrError=${encodeURIComponent(v.error)}`);
    }
    referralCode = refIn;
    referralDiscount = referralDiscountFor(db, q.subtotal, packDiscount + offers.print, couponDiscount);
  }
  const order = {
    id, draftId: d.id, customerId: req.user.id, document: d.document, pages: s.effPages, filePages: d.pages, fileType: d.fileType || 'pdf', fileExt: d.fileExt || 'pdf', copies: s.copies,
    printType: s.printType, bwPages: s.bwPages, colorPages: s.colorPages, bwRange: s.bwRange, colorRange: s.colorRange, mixedPageType: s.mixedPageType, mixedRange: s.mixedRange, splitMixed: s.splitMixed, sides: s.sides, paper: 'A4', orientation: s.orientation,
    binding: s.binding, notes: s.notes, pageRange: s.range,
    addressId: s.addressId, ...plan, firstBatchFree: batch.firstBatchFree, bonusValidityDays: campaignConfig(db).bonusValidityDays,
    pricingVersion:1,regularSubtotal:q.regularSubtotal,bulkDiscount:q.bulkDiscount,printedSides:q.printedSides,bwRate:q.bwRate,colorRate:q.colorRate,processingFee:q.processingFee,subtotal: q.subtotal, deliveryFee: q.deliveryFee, deliveryKm: q.deliveryKm, deliveryZone: q.deliveryZone, lateNightFee: q.lateNightFee, surgeFee: q.surgeFee, discount: q.studentDiscount,
    couponCode, couponDiscount, influencer, packSubId: packCover ? packCover.id : null, packDiscount,
    firstPrintDiscount: offers.print, firstDeliveryDiscount: offers.delivery,
    offerDevice: parseCookies(req.headers.cookie).pk_offer_device || null,
    campus: plan.campus || (s.zone === 'pickup' ? 'LIT Sarigam' : null),
    referralCode, referralDiscount,
    total: Math.round((q.subtotal - packDiscount - offers.print - couponDiscount - referralDiscount + q.processingFee + q.deliveryFee - offers.delivery + q.lateNightFee + q.surgeFee) * 100) / 100,
    paymentStatus: 'pending', paymentMethod: null,
    status: 'CREATED', history: [{ from: '—', to: 'CREATED', at: new Date().toISOString(), by: req.user.id, note: null }],
    riderId: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
  };
  db.orders.push(order);
  if (referralCode) {
    const referrer = findReferrer(db, referralCode);
    if (referrer) {
      createReferral(db, {
        referrerId: referrer.id, refereeId: req.user.id, orderId: id,
        code: referralCode, friendDiscount: referralDiscount
      });
    }
  }
  const ownerTest = canUseOwnerTestPrint(req.user, order);
  let purchase;
  if (!ownerTest) {
    cartFor(db,req.user.id,parseCookies(req.headers.cookie).pk_cart);const cart=addPrint(db,req.user.id,order.id);
    if(req.body.checkout==='1' && req.body.next!=='add'){
      try{purchase=createPurchase(db,cart,req.user.id,{addressId:s.addressId,deliverySlot:deliveryChoice(s)},validateCoupon);purchase.focused=true;}
      catch(error){return req.get('accept')?.includes('application/json') ? res.status(400).json({error:error.message}) : res.status(400).send(oops(req.user,`/customer/orders/new/summary?draft=${d.id}`,esc(error.message)));}
    }
  }
  try { fs.renameSync(path.join(DATA_DIR,'uploads',d.stored), path.join(DATA_DIR,'uploads',orderFile(id,d.fileExt))); }
  catch { return res.status(400).send(oops(req.user, '/customer/orders/new', 'Upload the file again before <em>placing this order.</em>')); }
  db.drafts.splice(di,1);
  saveDb(db);
  if(purchase && req.get('accept')?.includes('application/json'))return res.json({id:purchase.id,total:purchase.total,paid:false});
  res.redirect(ownerTest ? `/customer/orders/${id}/pay` : req.body.next==='add' ? '/customer/orders/new?fresh=1' : purchase ? req.body.next==='wallet' ? `/customer/wallet?purchase=${purchase.id}` : `/customer/purchases/${purchase.id}` : '/cart');
});

app.get('/customer/orders/:id/preview.pdf', requireRole('customer'), (req, res) => {
  const safe = safeOrderId(req.params.id);
  if (!safe) return res.sendStatus(404);
  const db = loadDb();
  const o = db.orders.find((x) => x.id === safe && x.customerId === req.user.id);
  if (!o) return res.sendStatus(404);
  const p = path.join(DATA_DIR, 'uploads', orderFile(safe, o.fileExt));
  if (!fs.existsSync(p)) return res.sendStatus(404);
  res.setHeader('Cache-Control', 'private, no-store');
  res.type(mimeFor(o.fileExt)).sendFile(p);
});

app.get('/customer/orders/:id/pay', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const o = db.orders.find((x) => x.id === req.params.id && x.customerId === req.user.id);
  if (!o) return res.status(404).send(oops(req.user, '/customer/orders', 'Order <em>not found.</em>'));
  if (!['CREATED', 'PAYMENT_PENDING'].includes(o.status)) return res.redirect(`/customer/orders/${o.id}`);
  const basket = (db.purchases || []).find((p) => p.status === 'CREATED' && p.printIds.includes(o.id));
  if (basket) return res.redirect(`/customer/purchases/${basket.id}`);
  if (!canUseOwnerTestPrint(req.user, o)) {
    try { addPrint(db, req.user.id, o.id); saveDb(db); return res.redirect('/cart'); }
    catch (error) { return res.status(409).send(oops(req.user, '/cart', esc(error.message))); }
  }
  const w = walletOf(db, req.user.id);
  const waUrl = waForwardUrl(db, req, o);
  saveDb(db);
  const short = Math.round((o.total - w.balance) * 100) / 100;
  let top = null;
  try { top = !livePayFor(db) && short > 0 && short <= 10000 ? { short: Math.max(10, short), bonus: topupTerms(db, req.user.id, Math.max(10, short)).bonus } : null; } catch {}
  const testPrintsLeft = canUseOwnerTestPrint(req.user, o) ? req.user.ownerTestPrintsLeft : 0;
  res.send(payStep({ ...req.user, walletBalance: w.balance }, o, { razorpay: gatewayOn(), waUrl, walletTopup: top, livePay: livePayFor(db), testPrintsLeft, offers: gatewayOn() || !livePayFor(db) ? eligibleWalletOffers(db, req.user.id) : [], bonusValidityDays: campaignConfig(db).bonusValidityDays }));
});

app.post('/customer/orders/:id/pay', requireRole('customer'), couponOnce, (req, res) => {
  const db = loadDb();
  const o = db.orders.find((x) => x.id === req.params.id && x.customerId === req.user.id);
  if (!o) return res.status(404).send(oops(req.user, '/customer/orders', 'Order <em>not found.</em>'));
  if (!['CREATED', 'PAYMENT_PENDING'].includes(o.status)) return res.redirect(`/customer/orders/${o.id}`);
  if (!['upi', 'wallet', 'wallet_topup'].includes(req.body.method)) return res.status(400).send(oops(req.user, '/customer/orders', 'Choose wallet or Razorpay.'));
  if (o.gatewayOrderId || o.gatewayCreating || o.purchaseId) return res.status(409).send(oops(req.user, '/customer/orders', 'Use the saved checkout to complete payment.'));
  let method = req.body.method;
  if (livePayFor(db) && method !== 'wallet') {
    return res.status(400).send(oops(req.user, `/customer/orders/${o.id}/pay`, 'That method is <em>demo-only.</em>'));
  }
  if (method === 'wallet_topup') {
    // Merged top-up + pay: one tap covers the shortfall, bonus included.
    const w = walletOf(db, req.user.id);
    const short = Math.round((o.total - w.balance) * 100) / 100;
    if (short > 0) {
      try { applyTopup(db, req.user.id, topupTerms(db, req.user.id, Math.max(10, short)), 'Top-up for order (demo)'); }
      catch (error) { return res.status(400).send(oops(req.user, `/customer/orders/${o.id}/pay`, esc(error.message))); }
    }
    method = 'wallet';
  }
  if (o.status === 'CREATED') transition(o, 'PAYMENT_PENDING', { by: req.user.id });
  if (method === 'wallet') {
    const w = walletOf(db, req.user.id);
    if (w.balance < o.total) {
      saveDb(db);
      return res.status(402).send(oops(req.user, `/customer/orders/${o.id}/pay`, 'Wallet too <em>light.</em>'));
    }
    o.walletDebitId = debitWallet(db, req.user.id, o.total, `Order #${o.id}`);
    o.paymentStatus = 'paid';
  } else {
    o.paymentStatus = 'paid';
  }
  o.paymentMethod = method;
  transition(o, 'CONFIRMED', { by: req.user.id, note: `simulated ${method}` });
  // V0 pilot: a paid order goes straight to the print queue — no human click.
  // Order: both transitions, ONE save, then both pings. (A saveDb between the
  // notifies would clobber the first ping with a stale in-memory snapshot.)
  try { transition(o, 'PRINT_QUEUE', { by: 'system', note: 'auto-queued on payment' }); } catch {}
  consumePackQuota(db, o);
  consumePrintPerks(db, req.user.id, printSides(o), o);
  saveDb(db);
  notifyState({ ...o, status: 'CONFIRMED' });
  if (o.status === 'PRINT_QUEUE') notifyState(o);
  res.redirect(`/customer/orders/${o.id}?fresh=1`);
});

// Capped owner test prints use a separate payment status so they never count as sales.
app.post('/customer/orders/:id/demo-pay', requireRole('customer'), couponOnce, (req, res) => {
  const db = loadDb();
  const tester = db.users.find((u) => u.id === req.user.id);
  const o = db.orders.find(x => x.id === req.params.id && x.customerId === req.user.id);
  if (!o) return res.status(404).send(oops(req.user, '/customer/orders', 'Order <em>not found.</em>'));
  if (!['CREATED','PAYMENT_PENDING'].includes(o.status)) return res.redirect(`/customer/orders/${o.id}`);
  if (!canUseOwnerTestPrint(tester, o)) {
    return res.status(403).send(oops(req.user, `/customer/orders/${o.id}/pay`, 'Test prints require an owner test credit and at most five sheets.'));
  }
  if (o.status === 'CREATED') transition(o, 'PAYMENT_PENDING', { by: req.user.id });
  tester.ownerTestPrintsLeft--;
  o.paymentStatus = 'demo';
  o.paymentMethod = 'owner-test';
  transition(o, 'CONFIRMED', { by: req.user.id, note: 'owner test print (no charge)' });
  try { transition(o, 'PRINT_QUEUE', { by: 'system', note: 'auto-queued on demo pay' }); } catch {}
  saveDb(db);
  notifyState({ ...o, status: 'CONFIRMED' });
  if (o.status === 'PRINT_QUEUE') notifyState(o);
  res.redirect(`/customer/orders/${o.id}?fresh=1`);
});

app.get('/customer/orders/:id', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const o = db.orders.find((x) => x.id === req.params.id && x.customerId === req.user.id);
  if (!o) return res.status(404).send(oops(req.user, '/customer/orders', 'Order <em>not found.</em>'));
  const waUrl = waForwardUrl(db, req, o);
  const share = shareSummary(db, req.user, baseUrl(req));
  const activeOfferText = activeOfferBannerText(db.pricing);
  saveDb(db);
  res.send(orderDetail(req.user, o, null, waUrl, req.query.fresh === '1', { share, activeOfferText }));
});

// Private order status for customer and admin tracking.
app.get('/api/orders/:id/status', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Not signed in.' });
  const db = loadDb();
  const o = db.orders.find(x => x.id === req.params.id);
  if (!o || (o.customerId !== user.id && user.role !== 'admin')) return res.status(404).json({ error: 'Not found.' });
  const friendly = { CREATED:'Draft', PAYMENT_PENDING:'Awaiting payment', CONFIRMED:'Confirmed', PRINT_QUEUE:'In print queue', PRINTING:'Printing', PRINTED:'Printed', READY_FOR_PICKUP:'Ready for delivery', DELIVERED:'Delivered', CANCELLED:'Cancelled', PRINT_FAILED:'Print failed' }[o.status] || o.status;
  res.json({ status: o.status, friendly, updatedAt: o.updatedAt });
});

app.post('/customer/orders/:id/reorder', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const src = db.orders.find((x) => x.id === req.params.id && x.customerId === req.user.id);
  if (!src) return res.status(404).send(oops(req.user, '/customer/orders', 'Order <em>not found.</em>'));
  const address = db.addresses.find((a) => a.id === src.addressId && a.customerId === req.user.id);
  const zone = zoneOf(address?.area);
  const id = 'D-' + crypto.randomUUID();
  const stored = `${id}.${src.fileExt || 'pdf'}`;
  try { fs.copyFileSync(`data/uploads/${orderFile(src.id, src.fileExt)}`, `data/uploads/${stored}`); }
  catch { return res.redirect(`/customer/orders/new?repeat=${encodeURIComponent(src.id)}`); }
  db.drafts.push({ id, customerId: req.user.id, document: src.document, stored, pages: src.filePages || src.pages, fileType: src.fileType || 'pdf', fileExt: src.fileExt || 'pdf', createdAt: new Date().toISOString(),
    selections: { effPages: src.pages, copies: src.copies, printType: src.printType, bwPages: src.bwPages, colorPages: src.colorPages, bwRange: src.bwRange, colorRange: src.colorRange, mixedPageType: src.mixedPageType, mixedRange: src.mixedRange, splitMixed: src.splitMixed, sides: src.sides, orientation: src.orientation || 'auto', binding: src.binding || 'none', notes: src.notes || '', range: src.pageRange || null, addressId: src.addressId, zone, zoneLabel: address?.area, deliveryPoint: deliveryPoint(address?.lat, address?.lng), deliveryMode: src.deliveryMode, slotId: src.slotId, campusId: src.campusId }
  });
  saveDb(db);
  res.redirect(`/customer/orders/new/summary?draft=${id}`);
});

app.post('/customer/orders/:id/cancel', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const o = db.orders.find((x) => x.id === req.params.id && x.customerId === req.user.id);
  if (!o) return res.status(404).send(oops(req.user, '/customer/orders', 'Order <em>not found.</em>'));
  if (o.gatewayOrderId || o.gatewayCreating) return res.status(409).send(oops(req.user, '/customer/orders', 'An online payment is open. Contact support before cancellation.'));
  const p = (db.purchases || []).find((p) => (o.purchaseId && p.id === o.purchaseId) || (p.printIds || []).includes(o.id));
  if (p && (p.gatewayOrderId || p.gatewayCreating)) return res.status(409).send(oops(req.user, '/customer/orders', 'An online payment is open. Contact support before cancellation.'));
  if (p && (!p.items || p.items.length === 0) && (p.printIds || []).filter(id => id !== o.id).length === 0) {
    try {
      cancelPurchase(db, p, req.user.id, restorePackQuota, voidPendingForOrder);
      saveDb(db);
      notifyState(o);
      return res.redirect(`/customer/orders/${o.id}`);
    } catch {}
  }
  try {
    transition(o, 'CANCELLED', { by: req.user.id });
  } catch {
    return res.redirect(`/customer/orders/${o.id}`);
  }
  try { refundPaidOrder(db, o); } catch {}
  voidPendingForOrder(db, o.id);
  o.paymentStatus = 'refunded';
  if (p) {
    p.printIds = (p.printIds || []).filter((id) => id !== o.id);
    if (p.printIds.length === 0 && (!p.items || p.items.length === 0)) {
      p.status = p.paymentStatus === 'paid' ? 'REFUNDED' : 'CANCELLED';
      p.paymentStatus = p.paymentStatus === 'paid' ? 'refunded' : 'pending';
      p.history.push({ to: p.status, at: new Date().toISOString(), by: req.user.id });
      const cart = (db.carts || []).find((c) => c.purchaseId === p.id);
      if (cart) cart.purchaseId = null;
    }
  }
  for (const cart of db.carts || []) cart.printIds = (cart.printIds || []).filter((id) => id !== o.id);
  saveDb(db);
  notifyState(o);
  res.redirect(`/customer/orders/${o.id}`);
});

// §47 route map: addresses live inside profile — canonical redirect.
app.get('/customer/addresses', requireRole('customer'), (_req, res) => {
  res.redirect('/customer/profile#addresses');
});

app.get('/customer/wallet', requireRole('customer'), (req, res) => {
  res.set('Referrer-Policy', 'strict-origin');
  const db = loadDb();
  autoLinkReferral(db, req.user, req, res);
  const w = walletOf(db, req.user.id);
  const tx = (db.walletTx || []).filter((t) => t.customerId === req.user.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);
  const cash = cashWalletOf(db, req.user.id).balance;
  const rcfg = referralConfig(db);
  const returnPurchase=(db.purchases || []).find(p=>p.id===req.query.purchase && p.customerId===req.user.id && p.status==='CREATED')?.id;
  const returnOrder = db.orders.find((o) => o.id === req.query.order && o.customerId === req.user.id && ['CREATED', 'PAYMENT_PENDING'].includes(o.status))?.id;
  const share = shareSummary(db, req.user, baseUrl(req));
  saveDb(db);
  res.send(walletPage(req.user, w, tx, db.pricing, { livePay: livePayFor(db), razorpay: gatewayOn(), cash, returnOrder, returnPurchase, selectedOffer: String(req.query.offer || '').slice(0, 32), refErr: req.query.referrError || null, refMin: rcfg.minTopup, refBonus: rcfg.friendOff, myReferral: myReferralStatus(db, req.user.id), share, toppedUp: req.query.toppedUp === '1', campaign: campaignConfig(db), firstBatchAvailable: batchPrice(db, req.user.id, { deliveryMode: 'batch', institutionDelivery: true }, 0, 10).firstBatchFree, bonusBalance: db.walletTx.filter((t) => t.customerId === req.user.id && t.remaining > 0).reduce((n, t) => n + t.remaining, 0), offers: eligibleWalletOffers(db, req.user.id), walletPerks: walletPrintPerks(db, req.user.id), fileGifts: db.walletTx.filter((t) => t.customerId === req.user.id && t.freeFiles) }));
});

app.post('/customer/wallet/files/:txId/claim', requireRole('customer'), siteOrigin, (req, res) => {
  const db = loadDb();
  try { claimWalletFiles(db, req.user.id, req.params.txId, req.body.color); }
  catch (error) { return res.status(400).send(oops(req.user, '/customer/wallet', esc(error.message))); }
  saveDb(db);
  res.redirect('/customer/wallet#free-files');
});

app.post('/customer/wallet/add', requireRole('customer'), (req, res) => {
  const db = loadDb();
  if (livePayFor(db)) return res.status(400).send(oops(req.user, '/customer/wallet', 'Demo top-ups are <em>off</em> in live mode.'));
  let terms;
  try { terms = topupTerms(db, req.user.id, req.body.amount, req.body.offerId); }
  catch (error) { return res.status(400).send(oops(req.user, '/customer/wallet', esc(error.message))); }
  const refIn = String(req.body.referral || '').trim().toUpperCase().slice(0, 12);
  let referrer;
  if (refIn) {
    const v = validateReferral(db, req.user, refIn, terms.amount);
    if (!v.ok) return res.redirect(`/customer/wallet?referrError=${encodeURIComponent(v.error)}`);
    referrer = v.referrer;
  }
  const topTx = applyTopup(db, req.user.id, terms, 'Added (demo)');
  if (referrer) createReferral(db, { referrerId: referrer.id, refereeId: req.user.id, code: refIn, friendDiscount: 0, sourceKind: 'topup', sourceId: topTx.id });
  qualifyForTopup(db, topTx.id, req.user.id);
  saveDb(db);
  const order = db.orders.find((o) => o.id === req.body.orderId && o.customerId === req.user.id && ['CREATED', 'PAYMENT_PENDING'].includes(o.status));
  const purchase=(db.purchases || []).find(p=>p.id===req.body.purchaseId && p.customerId===req.user.id && p.status==='CREATED');
  res.redirect(purchase ? `/customer/purchases/${encodeURIComponent(purchase.id)}` : order ? `/customer/orders/${encodeURIComponent(order.id)}/pay` : '/customer/wallet?toppedUp=1');
});

// ---- Semester packs (§-packs): ₹199 secures, rest in installments ----
app.get('/customer/packs', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const w = walletOf(db, req.user.id);
  saveDb(db);
  res.send(packsPage(req.user, { subs: mySubs(db, req.user.id), walletBalance: w.balance, livePay: livePayFor(db), refErr: req.query.referrError || null, refOff: referralConfig(db).friendOff }));
});

app.post('/customer/packs/:id/subscribe', requireRole('customer'), (req, res) => {
  const pack = packById(req.params.id);
  if (!pack) return res.status(404).send(oops(req.user, '/customer/packs', 'Pack <em>not found.</em>'));
  const plan = req.body.plan === 'full' ? 'full' : 'booking';
  const charge = plan === 'full' ? pack.price : Math.min(pack.price, BOOKING_FEE);
  let method = req.body.method === 'wallet' ? 'wallet' : 'upi';
  const db = loadDb();
  ensurePackSubs(db);
  if (livePayFor(db) && method === 'upi') {
    return res.status(400).send(oops(req.user, '/customer/packs', 'That method is <em>demo-only.</em>'));
  }
  let referralCode = null, referralDiscount = 0, referrerId = null;
  const refIn = String(req.body.referral || '').trim().toUpperCase().slice(0, 12);
  if (refIn) {
    const v = validateReferral(db, req.user, refIn, charge);
    if (!v.ok) {
      return res.redirect(`/customer/packs?referral=${encodeURIComponent(refIn)}&referrError=${encodeURIComponent(v.error)}`);
    }
    referralCode = refIn;
    referrerId = v.referrer.id;
    referralDiscount = referralDiscountFor(db, charge, 0, 0);
  }
  const due = Math.round((charge - referralDiscount) * 100) / 100;
  const now = new Date().toISOString();
  if (method === 'wallet') {
    const w = walletOf(db, req.user.id);
    if (w.balance < due) {
      saveDb(db);
      return res.status(402).send(oops(req.user, '/customer/packs', 'Wallet too <em>light.</em>'));
    }
    debitWallet(db, req.user.id, due, `${pack.name} ${plan}`);
  }
  const sub = newSub(pack, req.user.id, due);
  sub.payments[0].method = method === 'wallet' ? 'wallet' : 'upi-sim';
  if (referralDiscount) sub.price = Math.round((sub.price - referralDiscount) * 100) / 100;
  if (referralCode) {
    sub.referralCode = referralCode;
    sub.referralDiscount = referralDiscount;
  }
  db.packSubs.push(sub);
  if (referralCode) {
    createReferral(db, {
      referrerId, refereeId: req.user.id, orderId: null,
      code: referralCode, friendDiscount: referralDiscount,
      sourceKind: 'pack', sourceId: sub.id
    });
    qualifyForPack(db, sub);
  }
  db.notifications ||= [];
  db.notifications.push({ id: `NT-${crypto.randomUUID()}`, customerId: req.user.id, orderId: sub.id, text: `${pack.name} secured — ${due >= sub.price ? 'fully paid' : `₹${due} booking, ₹${Math.round((sub.price - due) * 100) / 100} in installments`}.`, at: now, read: false });
  saveDb(db);
  res.redirect('/customer/packs');
});

app.post('/customer/packs/:subId/pay', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const sub = (db.packSubs || []).find((s) => s.id === req.params.subId && s.customerId === req.user.id);
  if (!sub) return res.status(404).send(oops(req.user, '/customer/packs', 'Subscription <em>not found.</em>'));
  const due = dueOf(sub);
  if (due <= 0) return res.redirect('/customer/packs');
  const amount = Math.round(Number(req.body.amount) || 0);
  if (!(amount >= 1) || amount > due) {
    return res.status(400).send(oops(req.user, '/customer/packs', 'Amount must be <em>₹1 – due.</em>'));
  }
  let method = req.body.method === 'wallet' ? 'wallet' : 'upi';
  if (livePayFor(db) && method === 'upi') {
    return res.status(400).send(oops(req.user, '/customer/packs', 'That method is <em>demo-only.</em>'));
  }
  const now = new Date().toISOString();
  if (method === 'wallet') {
    const w = walletOf(db, req.user.id);
    if (w.balance < amount) {
      saveDb(db);
      return res.status(402).send(oops(req.user, '/customer/packs', 'Wallet too <em>light.</em>'));
    }
    debitWallet(db, req.user.id, amount, `${sub.packName} installment`);
  }
  sub.paidTotal = Math.round((sub.paidTotal + amount) * 100) / 100;
  sub.payments.push({ amount, method: method === 'wallet' ? 'wallet' : 'upi-sim', at: now });
  sub.updatedAt = now;
  saveDb(db);
  res.redirect('/customer/packs');
});

app.post('/customer/packs/:subId/files/claim', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const sub = (db.packSubs || []).find((s) => s.id === req.params.subId && s.customerId === req.user.id);
  if (!sub) return res.status(404).send(oops(req.user, '/customer/packs', 'Subscription <em>not found.</em>'));
  const l = leftOf(sub);
  if (l.files <= 0) return res.status(400).send(oops(req.user, '/customer/packs', 'No free files <em>left.</em>'));
  if ((sub.paidTotal || 0) < BOOKING_FEE) return res.status(400).send(oops(req.user, '/customer/packs', 'Quota unlocks at <em>₹199.</em>'));
  sub.filesUsed = (sub.filesUsed || 0) + 1;
  sub.updatedAt = new Date().toISOString();
  db.notifications ||= [];
  db.notifications.push({ id: `NT-${crypto.randomUUID()}`, customerId: req.user.id, orderId: sub.id, text: `Free file claimed (${sub.filesUsed}/${sub.filesTotal}) — ready for handover with your next delivery. Contact support to arrange it.`, at: new Date().toISOString(), read: false });
  saveDb(db);
  res.redirect('/customer/packs');
});

app.get('/admin/packs', requireRole('admin'), (req, res) => {
  const db = loadDb();
  ensurePackSubs(db);
  saveDb(db);
  res.send(adminPacksPage(req.user, { subs: [...db.packSubs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')), users: db.users }));
});

// ---- Referrals: first-order discount, print credit after collection ----
function referralStats(db, customerId) {
  const mine = (db.referrals || []).filter((r) => r.referrerId === customerId);
  return {
    joined: mine.filter((r) => r.status !== 'void').length,
    qualified: mine.filter((r) => r.status === 'qualified').length,
    earned: (db.walletTx || []).filter((t) => t.customerId === customerId && t.source === 'referral' && t.amount > 0).reduce((s, t) => s + t.amount, 0)
  };
}

app.get('/customer/referrals', requireRole('customer'), (req, res) => {
  const db = loadDb();
  autoLinkReferral(db, req.user, req, res);
  const cfg = referralConfig(db);
  const code = referralCodeFor(db, db.users.find((u) => u.id === req.user.id) || req.user);
  const cash = cashWalletOf(db, req.user.id);
  const credit = walletOf(db, req.user.id);
  const payouts = (db.payouts || []).filter((p) => p.customerId === req.user.id)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const progress = referralProgress(db, req.user.id);
  const myStatus = myReferralStatus(db, req.user.id);
  const origin = baseUrl(req);
  saveDb(db);
  res.send(referralsPage(req.user, {
    cfg, code,
    stats: referralStats(db, req.user.id),
    progress, myStatus, origin,
    cash, credit, payouts,
    shareText: `Assignment ya notes print karwane hain? PrintKarr pe mera invite link kholo (${origin}/r/${code}). Wallet mein ₹${cfg.minTopup}+ top-up aur 1st print deliver hote hi tumhe ₹${cfg.friendOff} print credit milega + repeat prints par extra bonus.`
  }));
});

app.post('/customer/referrals/withdraw', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const cfg = referralConfig(db);
  const cash = cashWalletOf(db, req.user.id);
  const amount = Math.round(Number(req.body.amount) || 0);
  const upiId = validUpiId(req.body.upiId);
  if (!upiId) return res.status(400).send(oops(req.user, '/customer/referrals', 'That UPI ID <em>looks off.</em>'));
  if (!(amount >= cfg.minWithdrawal)) {
    return res.status(400).send(oops(req.user, '/customer/referrals', `Minimum withdrawal is <em>₹${cfg.minWithdrawal}.</em>`));
  }
  if (amount > cash.balance) {
    return res.status(402).send(oops(req.user, '/customer/referrals', 'More than your <em>cash balance.</em>'));
  }
  const now = new Date().toISOString();
  cash.balance = Math.round((cash.balance - amount) * 100) / 100;
  db.cashTx ||= [];
  db.cashTx.push({ id: `CTX-${crypto.randomUUID()}`, customerId: req.user.id, amount: -amount, kind: 'debit', label: `Withdrawal to ${upiId}`, at: now });
  db.payouts ||= [];
  db.payouts.push({ id: 'PAY-' + crypto.randomUUID(), customerId: req.user.id, amount, upiId, status: 'requested', createdAt: now, decidedAt: null });
  db.notifications ||= [];
  db.notifications.push({ id: `NT-${crypto.randomUUID()}`, customerId: req.user.id, orderId: null, text: `Withdrawal of ₹${amount} requested — the shop sends it on UPI shortly.`, at: now, read: false });
  saveDb(db);
  res.redirect('/customer/referrals');
});

app.get('/admin/referrals', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const cfg = referralConfig(db);
  saveDb(db);
  res.send(adminReferralsPage(req.user, {
    cfg,
    referrals: [...(db.referrals || [])].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    users: db.users,
    payouts: [...(db.payouts || [])].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
  }));
});

app.post('/admin/referrals/config', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const cfg = referralConfig(db);
  const num = (v, fb, max) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 && n <= (max || 100000) ? Math.round(n * 100) / 100 : fb;
  };
  try {
    const milestones = String(req.body.milestones ?? cfg.milestones.map((m) => `${m.n}:${m.bonus}`).join(',')).trim();
    const parsed = milestones ? milestones.split(',').map((part) => {
      const match = part.trim().match(/^(\d+):(\d+(?:\.\d{1,2})?)$/);
      if (!match || Number(match[1]) < 1 || Number(match[1]) > 10000 || Number(match[2]) > 10000) throw new Error('Use count:bonus, e.g. 3:50, 5:100.');
      return { n: Number(match[1]), bonus: Number(match[2]) };
    }) : [];
    if (new Set(parsed.map((m) => m.n)).size !== parsed.length) throw new Error('Milestone counts must be unique.');
    cfg.milestones = parsed.sort((a, b) => a.n - b.n);
    const repeatRaw = String(req.body.repeatStages ?? cfg.repeatStages.map((s) => `${s.orderN}:${s.minOrder}:${s.friendBonus}:${s.referrerBonus}`).join(',')).trim();
    const parsedRepeat = repeatRaw ? repeatRaw.split(',').map((part) => {
      const match = part.trim().match(/^(\d+):(\d+(?:\.\d{1,2})?):(\d+(?:\.\d{1,2})?):(\d+(?:\.\d{1,2})?)$/);
      if (!match || Number(match[1]) < 2 || Number(match[1]) > 100 || Number(match[2]) > 10000 || Number(match[3]) > 500 || Number(match[4]) > 500) {
        throw new Error('Repeat stages format: orderN:minOrder:friendBonus:referrerBonus (orderN >= 2).');
      }
      return { orderN: Number(match[1]), minOrder: Number(match[2]), friendBonus: Number(match[3]), referrerBonus: Number(match[4]) };
    }) : [];
    if (new Set(parsedRepeat.map((s) => s.orderN)).size !== parsedRepeat.length) throw new Error('Repeat stage order numbers must be unique.');
    cfg.repeatStages = parsedRepeat.sort((a, b) => a.orderN - b.orderN);
  } catch (error) { return res.status(400).send(oops(req.user, '/admin/referrals', esc(error.message))); }
  cfg.enabled = req.body.enabled === '1';
  cfg.friendOff = num(req.body.friendOff, cfg.friendOff, 500);
  cfg.minTopup = num(req.body.minTopup, cfg.minTopup, 100000);
  cfg.friendMinOrder = num(req.body.friendMinOrder, cfg.friendMinOrder, 100000);
  cfg.referrerCredit = num(req.body.referrerCredit, cfg.referrerCredit, 500);
  cfg.minWithdrawal = num(req.body.minWithdrawal, cfg.minWithdrawal, 100000);
  cfg.monthlyCap = num(req.body.monthlyCap, cfg.monthlyCap, 100000);
  saveDb(db);
  res.redirect('/admin/referrals');
});

app.post('/admin/referrals/payouts/:id/pay', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const p = (db.payouts || []).find((x) => x.id === req.params.id && x.status === 'requested');
  if (!p) return res.status(404).send(oops(req.user, '/admin/referrals', 'Payout <em>unknown.</em>'));
  p.status = 'paid';
  p.decidedAt = new Date().toISOString();
  db.notifications ||= [];
  db.notifications.push({ id: `NT-${crypto.randomUUID()}`, customerId: p.customerId, orderId: null, text: `₹${p.amount} sent to ${p.upiId} — spend it well.`, at: p.decidedAt, read: false });
  saveDb(db);
  res.redirect('/admin/referrals');
});

app.post('/admin/referrals/payouts/:id/reject', requireRole('admin'), (req, res) => {
  const db = loadDb();
  const p = (db.payouts || []).find((x) => x.id === req.params.id && x.status === 'requested');
  if (!p) return res.status(404).send(oops(req.user, '/admin/referrals', 'Payout <em>unknown.</em>'));
  p.status = 'rejected';
  p.decidedAt = new Date().toISOString();
  const w = cashWalletOf(db, p.customerId);
  w.balance = Math.round((w.balance + p.amount) * 100) / 100;
  db.cashTx.push({ id: `CTX-${crypto.randomUUID()}`, customerId: p.customerId, amount: p.amount, kind: 'credit', label: `Withdrawal to ${p.upiId} rejected — refunded`, at: p.decidedAt });
  saveDb(db);
  res.redirect('/admin/referrals');
});

app.get('/customer/profile', requireRole('customer'), (req, res) => {
  // Keep the source domain across review redirects without sharing account or document paths.
  res.set('Referrer-Policy', 'strict-origin');
  const db = loadDb();
  // Re-read user from DB so profile always reflects latest edits (session may be stale)
  const fresh = db.users.find(u => u.id === req.user.id) || req.user;
  const addresses = db.addresses.filter((a) => a.customerId === req.user.id);
  const notes = (db.notifications || []).filter((n) => n.customerId === req.user.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);
  res.send(profilePage(fresh, addresses, notes, { review: db.reviews.find(r => r.customerId === fresh.id), reviewSaved: req.query.review === 'saved' }));
});

// Reviews are public, but only their author or an admin can remove them.
function siteOrigin(req, res, next) {
  return sameOrigin(req, res, next, SITE);
}
app.post('/customer/review', requireRole('customer'), siteOrigin, (req, res) => {
  const db = loadDb();
  try { saveReview(db, req.user, req.body); }
  catch (error) {
    return res.status(400).send(profilePage(req.user, db.addresses.filter(a => a.customerId === req.user.id), db.notifications.filter(n => n.customerId === req.user.id), { review: { ...req.body, id: db.reviews.find(r => r.customerId === req.user.id)?.id }, reviewError: error.message }));
  }
  saveDb(db);
  res.redirect('/customer/profile?review=saved#review');
});
app.post('/reviews/:id/delete', siteOrigin, (req, res) => {
  const user = currentUser(req);
  if (!user) return res.status(401).send('Sign in to delete a review.');
  const db = loadDb();
  try { if (!deleteReview(db, user, req.params.id)) return res.status(404).send('Review not found.'); }
  catch (error) { return res.status(403).send(error.message); }
  saveDb(db);
  res.redirect('/#reviews');
});

app.post('/customer/profile', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const u = db.users.find(x => x.id === req.user.id);
  if (!u) return res.redirect('/customer/profile');
  const name = String(req.body.name || '').trim().slice(0, 60);
  const phone = String(req.body.phone || '').trim().slice(0, 20);
  if (name) u.name = name;
  if (phone) u.phone = phone;
  // Sync default address name/phone so order slips stay consistent
  db.addresses.filter(a => a.customerId === u.id && a.isDefault).forEach(a => { if (name) a.name = name; if (phone) a.phone = phone; });
  saveDb(db);
  res.redirect('/customer/profile');
});

app.get('/customer/data/export', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const u = db.users.find(x => x.id === req.user.id) || req.user;
  const addresses = (db.addresses || []).filter(a => a.customerId === req.user.id);
  const orders = (db.orders || []).filter(o => o.customerId === req.user.id).map(o => ({
    id: o.id,
    document: o.document,
    pages: o.pages,
    copies: o.copies,
    printType: o.printType,
    sides: o.sides,
    status: o.status,
    total: o.total,
    createdAt: o.createdAt
  }));
  const purchases = (db.purchases || []).filter(p => p.customerId === req.user.id);
  const wallet = (db.wallets || []).find(w => w.customerId === req.user.id);
  const exportPayload = {
    exportDate: new Date().toISOString(),
    account: {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      student: !!u.student,
      createdAt: u.createdAt
    },
    addresses,
    orders,
    purchases,
    wallet: wallet ? { balance: wallet.balance } : null
  };
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="printkarr-data-${u.id}.json"`);
  res.send(JSON.stringify(exportPayload, null, 2));
});

app.post('/customer/data/delete', requireRole('customer'), siteOrigin, (req, res) => {
  if (req.body.confirmDelete !== '1') {
    return res.status(400).send(oops(req.user, '/customer/profile#privacy-data', 'Confirmation is required to delete your account.'));
  }
  const db = loadDb();
  const activeOrders = (db.orders || []).filter(o => o.customerId === req.user.id && ['CONFIRMED', 'PRINT_QUEUE', 'PRINTING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'].includes(o.status));
  if (activeOrders.length) {
    return res.status(400).send(oops(req.user, '/customer/profile#privacy-data', 'You have active in-progress orders. Please wait for them to be delivered or cancel them before deleting your account.'));
  }
  const u = db.users.find(x => x.id === req.user.id);
  if (u) {
    u.name = 'Deleted Customer';
    u.phone = '';
    u.email = `deleted-${u.id}@deleted.printkarr.local`;
    u.deleted = true;
    u.deletedAt = new Date().toISOString();
  }
  db.addresses = (db.addresses || []).filter(a => a.customerId !== req.user.id);
  db.notifications = (db.notifications || []).filter(n => n.customerId !== req.user.id);
  saveDb(db);
  destroySession(parseCookies(req.headers.cookie)[COOKIE]);
  const secure = process.env.NODE_ENV === 'production' || req.protocol === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
  res.redirect('/?deleted=1');
});

app.get('/api/customer/addresses', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const mine = (db.addresses || []).filter((a) => a.customerId === req.user.id && !a.campusId && ['vapi', 'daman', 'sarigam', 'bhilad'].includes(String(a.area).toLowerCase()));
  res.json({ addresses: mine });
});

app.post('/customer/addresses/add', requireRole('customer'), (req, res) => {
  const db = loadDb();
  let point;
  try { point = addressPoint(zoneOf(req.body.area), req.body); } catch (error) {
    if (req.get('accept')?.includes('application/json')) return res.status(400).json({ error: error.message });
    return res.status(400).send(oops(req.user, req.body.next || '/customer/profile#addresses', esc(error.message)));
  }
  if (!point || !String(req.body.address || '').trim() || String(req.body.address).length > 200 || !normPhone(req.body.phone) || !/^[1-9]\d{5}$/.test(String(req.body.pin || '')) || !['Vapi','Daman','Sarigam','Bhilad'].includes(req.body.area)) {
    if (req.get('accept')?.includes('application/json')) return res.status(400).json({ error: 'Add a valid address, phone, PIN and locality.' });
    return res.status(400).send(oops(req.user, req.body.next || '/customer/profile#addresses', 'Add a valid address, phone, PIN and locality.'));
  }
  const newAddress = {
    id: 'ADR-' + crypto.randomUUID(), customerId: req.user.id,
    ...point, label: String(req.body.label || 'Home').slice(0, 40), name: String(req.body.name || req.user.name || '').slice(0, 60), phone: String(req.body.phone).slice(0, 20),
    address: String(req.body.address).slice(0, 200), area: req.body.area || 'Sarigam',
    landmark: String(req.body.landmark || '').slice(0, 100), pin: String(req.body.pin).slice(0, 10),
    isDefault: !db.addresses.some((a) => a.customerId === req.user.id)
  };
  db.addresses.push(newAddress);
  if (!normPhone(req.user.phone)) db.users.find(u => u.id === req.user.id).phone = '+91 ' + normPhone(req.body.phone);
  saveDb(db);
  if (req.get('accept')?.includes('application/json')) return res.json({ ok: true, address: newAddress });
  res.redirect(req.body.next || '/customer/profile#addresses');
});

app.post('/customer/addresses/default', requireRole('customer'), (req, res) => {
  const db = loadDb();
  const mine = db.addresses.filter((a) => a.customerId === req.user.id);
  const target = mine.find(a => a.id === req.body.id);
  if (!target) {
    if (req.get('accept')?.includes('application/json')) return res.status(404).json({ error: 'Address not found.' });
    return res.redirect(req.body.next || '/customer/profile#addresses');
  }
  mine.forEach((a) => { a.isDefault = a.id === req.body.id; });
  saveDb(db);
  if (req.get('accept')?.includes('application/json')) return res.json({ ok: true, address: target });
  res.redirect(req.body.next || '/customer/profile#addresses');
});

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

// ---- Public guest funnel: price before identity, OTP at the end ----
function guestToken(req, res) {
  const c = parseCookies(req.headers.cookie).pk_guest;
  if (c) return c;
  const t = 'G' + crypto.randomBytes(12).toString('hex');
  const secure = process.env.NODE_ENV === 'production' || req.protocol === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `pk_guest=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`);
  return t;
}
function guestDraft(db, req) {
  const t = parseCookies(req.headers.cookie).pk_guest;
  if (!t) return null;
  return (db.drafts || []).find((x) => x.id === (req.body?.draft || req.query?.draft) && !x.customerId && x.guest === t) || null;
}

app.get('/order', (req, res) => {
  const user = currentUser(req);
  if (user?.role === 'customer') return res.redirect('/customer/orders/new');
  offerDevice(req, res);
  const db = loadDb();
  setRefCookie(req, res, db, req.query.ref);
  const d = req.query.draft ? guestDraft(db, req) : null;
  if (req.query.draft && !d) return res.redirect('/order');
  if (d) return res.redirect('/customer/orders/new');
  res.send(orderPage({ draft: d, pricing: db.pricing, campaign: campaignConfig(db), error: null, maxMb: db.settings.order.maxFileMb, surcharges: printQuoteExtras(db, null, req) }));
});

app.post('/order/upload', (req, res, next) => currentUser(req) ? res.redirect(307, '/customer/orders/new/upload') : next(), upload.single('doc'), asyncHandler(async (req, res) => {
  if (!req.file) return res.send(orderPage({ draft: null, pricing: loadDb().pricing, error: 'No file arrived — try again.', maxMb: loadDb().settings.order.maxFileMb }));
  if (req.file.size > maxUploadBytes()) {
    try { fs.unlinkSync(req.file.path); } catch {}
    return res.status(400).send(orderPage({ draft: null, pricing: loadDb().pricing, error: `Choose a file no larger than ${maxUploadBytes() / 1024 / 1024} MB.`, maxMb: loadDb().settings.order.maxFileMb }));
  }
  let file = null;
  try {
    file = await analyzeUpload(req.file.originalname, fs.readFileSync(req.file.path));
  } catch (error) {
    try { fs.unlinkSync(req.file.path); } catch {}
    return res.status(400).send(orderPage({ draft: null, pricing: loadDb().pricing, error: error.message, maxMb: loadDb().settings.order.maxFileMb }));
  }
  const maxPages = Math.min(1000, loadDb().settings.order.maxPages || 1000);
  if (file.pages > maxPages) {
    try { fs.unlinkSync(req.file.path); } catch {}
    return res.status(400).send(orderPage({ draft: null, pricing: loadDb().pricing, error: `Over ${maxPages} pages — split it.`, maxMb: loadDb().settings.order.maxFileMb }));
  }
  const db = loadDb();
  db.drafts ||= [];
  const t = guestToken(req, res);
  const draft = {
    id: 'D' + crypto.randomUUID(), guest: t, customerId: null,
    document: req.file.originalname.slice(0, 120), stored: req.file.filename,
    pages: file.pages, fileType: file.fileType, fileExt: file.ext,
    createdAt: new Date().toISOString()
  };
  db.drafts.push(draft);
  saveDb(db);
  res.redirect('/customer/orders/new');
}));

app.get('/order/:draft/preview', (req, res) => {
  const d = guestDraft(loadDb(), { headers: req.headers, query: { draft: req.params.draft } });
  if (!d || !d.stored || path.basename(d.stored) !== d.stored) return res.sendStatus(404);
  res.set('Cache-Control', 'private, no-store');
  res.type(mimeFor(d.fileExt)).sendFile(path.join(DATA_DIR, 'uploads', d.stored));
});

// Shared by the one-page guest checkout (/order/options submits contact along with
// print settings) and the fallback /order/phone screen (/order/otp-request).
// Validates the contact block, resolves the delivery point and sends the email code.
async function guestContactFlow(db, d, req) {
  d.contactForm = Object.fromEntries(Object.entries(req.body).filter(([key, value]) => ['name','email','phone','address','pin','landmark','referral','localityId','deliveryLat','deliveryLng'].includes(key) && typeof value === 'string').map(([key,value]) => [key,value.slice(0,200)]));
  saveDb(db);
  const email = normEmail(req.body.email);
  const phoneRaw = String(req.body.phone || '').replace(/\D/g, '');
  const phone = phoneRaw ? normPhone(phoneRaw) : '';
  if (!req.body.name || !email || (!d.selections.institutionAddress && !d.selections.campusId && d.selections.zone !== 'pickup' && (!req.body.address || !/^\d{6}$/.test(String(req.body.pin || ''))))) {
    return { error: 'Add your name and email, plus an address and PIN for delivery.', status: 200 };
  }
  if ((phoneRaw && !phone) || (d.selections.zone !== 'pickup' && !phone)) {
    return { error: 'That phone number looks off — enter a 10-digit contact number for delivery.', status: 200 };
  }
  let point;
  try {
    point = d.selections.zone === 'pickup' ? null : d.selections.campusId ? d.selections.campusPoint : addressPoint(d.selections.zone, d.selections.institutionAddress ? {} : req.body, d.selections.institutionAddress || {});
    d.selections.zone = deliveryFeeFor(db.pricing, d.selections.zone, point, d.selections).zone;
    d.selections.area = { sarigam: 'Sarigam', vapi: 'Vapi', bhilad: 'Bhilad', daman: 'Daman', pickup: 'Pickup' }[d.selections.zone];
  }
  catch (error) { return { error: error.message, status: 400 }; }
  d.contact = {
    name: String(req.body.name).slice(0, 60), email,
    phone: phone ? '+91 ' + phone : '',
    address: d.selections.zone === 'pickup' ? d.selections.pickupAddress : d.selections.campusId ? d.selections.campusAddress : d.selections.institutionAddress?.address || String(req.body.address).slice(0, 200),
    landmark: String(d.selections.institutionAddress?.landmark || req.body.landmark || '').slice(0, 100),
    pin: d.selections.campusId ? d.selections.campusPin : d.selections.institutionAddress?.pin || String(req.body.pin || '').slice(0, 10), deliveryPoint: point,
    referral: String(req.body.referral || '').trim().toUpperCase().slice(0, 12)
  };
  if (d.contact.referral) {
    // Preliminary check now (the checkout page can show the error); re-validated
    // strictly at verify time once the account is resolved.
    const existing = db.users.find((u) => String(u.email || '').toLowerCase() === email);
    const q0 = quote({ ...d.selections, pages: d.selections.effPages, copies: d.selections.copies, printType: d.selections.printType, bwPages: d.selections.bwPages, colorPages: d.selections.colorPages, student: !!(existing && existing.student), zone: d.selections.zone, point });
    const pv = validateReferral(db, existing || { id: '__new__' }, d.contact.referral, q0.subtotal);
    if (!pv.ok) return { error: pv.error, status: 200 };
  }
  saveDb(db);
  const otp = await requestEmailOtp(email);
  if (!otp.ok) return { error: otp.error, status: 200 };
  return { email, otp: { mailed: otp.mailed, demo: otp.demo, error: otp.error } };
}

app.post('/order/options', asyncHandler(async (req, res) => {
  return res.redirect('/customer/orders/new');
  /* Legacy guest checkout retained below for existing drafts; new orders now
     continue through the signed-in customer flow and saved profile details. */
  let db = loadDb();
  let d = guestDraft(db, req);
  if (!d) return res.redirect('/order');
  d.form = Object.fromEntries(Object.entries(req.body).filter(([key, value]) => ['printType','copies','sides','range','mixedPageType','mixedRange','splitMixed','orientation','binding','notes','area','deliverySlot','institutionName','institutionLocation','schoolMeeting','schoolPhone'].includes(key) && typeof value === 'string').map(([key, value]) => [key, value.slice(0, 6000)]));
  const fail = (message) => { saveDb(db); return res.status(400).send(orderPage({ draft: d, pricing: db.pricing, campaign: campaignConfig(db), error: message, maxMb: db.settings.order.maxFileMb, surcharges: printQuoteExtras(db, null, req) })); };
  let print;
  try { print = printPlan({ ...req.body, range: d.fileType === 'image' ? '' : req.body.range }, d.pages); }
  catch (error) { return fail(error.message); }
  if (print.splitMixed) {
    const form = d.form;
    let splitError;
    try { await splitMixedPdf(fs.readFileSync(path.join(DATA_DIR,'uploads',d.stored)), {...print,filePages:d.pages}); }
    catch (error) { splitError = error; }
    db = loadDb();
    d = guestDraft(db, req);
    if (!d) return res.redirect('/order');
    d.form = form;
    if (splitError) return fail('Could not split this PDF. Upload an unlocked, printable PDF.');
  }
  let plan;
  let schoolAddress;
  try { if (String(req.body.deliverySlot).startsWith('school') && req.body.institutionLocation) schoolAddress=institutionAddress(db,req.body,req.user?.id); } catch(error) { return fail(error.message); }
  try { if (['college','college-express','pickup'].includes(req.body.deliverySlot)) throw new Error('Choose a supported delivery option.'); plan = validateDestination(deliveryPlan(db, req.body.deliverySlot, req.body.campusId), schoolAddress?.institutionName || req.body.institutionName); }
  catch (error) { return fail(error.message); }
  const campus = plan.campusId ? campaignConfig(db).delivery.campuses.find((c) => c.id === plan.campusId) : null;
  const area = schoolAddress ? {sarigam:'Sarigam',bhilad:'Bhilad',vapi:'Vapi',daman:'Daman'}[schoolAddress.area.toLowerCase()] : campus ? { sarigam: 'Sarigam', bhilad: 'Bhilad', vapi: 'Vapi', daman: 'Daman' }[campus.zone] : ['Sarigam', 'Vapi', 'Bhilad', 'Daman'].includes(req.body.area) ? req.body.area : null;
  if (!area) return fail('Choose a supported delivery area.');
  d.selections = {
    ...print, orientation: ['portrait', 'landscape'].includes(req.body.orientation) ? req.body.orientation : 'auto', binding: ['staple', 'spiral'].includes(req.body.binding) ? req.body.binding : 'none', notes: String(req.body.notes || '').slice(0, 300),
    area, zone: zoneOf(area), zoneLabel: area, ...plan, institutionAddress:schoolAddress, campusAddress: campus?.address, campusPin: campus?.pin, campusPoint: campus ? { lat: campus.lat, lng: campus.lng } : null
  };
  delete d.form;
  saveDb(db);
  res.redirect(`/order/phone?draft=${d.id}`);
}));

app.get('/order/phone', (req, res) => {
  return res.redirect('/customer/orders/new');
  const db = loadDb();
  const d = guestDraft(db, req);
  if (!d || !d.selections) return res.redirect('/order');
  res.send(phonePage({ draft: { ...d, area: d.selections.area }, error: null, referral: parseCookies(req.headers.cookie).pk_ref }));
});

app.post('/order/otp-request', otpLimiter, asyncHandler(async (req, res) => {
  return res.redirect('/customer/orders/new');
  const db = loadDb();
  const d = guestDraft(db, req);
  if (!d || !d.selections) return res.redirect('/order');
  if (!req.body.resend) {
    d.contactForm = Object.fromEntries(Object.entries(req.body).filter(([key, value]) => ['name','email','phone','address','pin','landmark','referral','localityId','deliveryLat','deliveryLng'].includes(key) && typeof value === 'string').map(([key,value]) => [key,value.slice(0,200)]));
    saveDb(db);
    const email = normEmail(req.body.email);
    const phoneRaw = String(req.body.phone || '').replace(/\D/g, '');
    const phone = phoneRaw ? normPhone(phoneRaw) : '';
    if (!req.body.name || !email || (!d.selections.institutionAddress && !d.selections.campusId && d.selections.zone !== 'pickup' && (!req.body.address || !/^\d{6}$/.test(String(req.body.pin || ''))))) {
      return res.send(phonePage({ draft: { ...d, area: d.selections.area }, error: 'Add your name and email, plus an address and PIN for delivery.' }));
    }
    if ((phoneRaw && !phone) || (d.selections.zone !== 'pickup' && !phone)) {
      return res.send(phonePage({ draft: { ...d, area: d.selections.area }, error: 'That phone number looks off — enter a 10-digit contact number for delivery.' }));
    }
    let point;
    try {
      point = d.selections.zone === 'pickup' ? null : d.selections.campusId ? d.selections.campusPoint : addressPoint(d.selections.zone, d.selections.institutionAddress ? {} : req.body, d.selections.institutionAddress || {});
      d.selections.zone = deliveryFeeFor(db.pricing, d.selections.zone, point, d.selections).zone;
      d.selections.area = { sarigam: 'Sarigam', vapi: 'Vapi', bhilad: 'Bhilad', daman: 'Daman', pickup: 'Pickup' }[d.selections.zone];
    }
    catch (error) { return res.status(400).send(phonePage({ draft: { ...d, area: d.selections.area }, error: error.message })); }
    d.contact = {
      name: String(req.body.name).slice(0, 60), email,
      phone: phone ? '+91 ' + phone : '',
      address: d.selections.zone === 'pickup' ? d.selections.pickupAddress : d.selections.campusId ? d.selections.campusAddress : d.selections.institutionAddress?.address || String(req.body.address).slice(0, 200),
      landmark: String(d.selections.institutionAddress?.landmark || req.body.landmark || '').slice(0, 100),
      pin: d.selections.campusId ? d.selections.campusPin : d.selections.institutionAddress?.pin || String(req.body.pin || '').slice(0, 10), deliveryPoint: point,
      referral: String(req.body.referral || '').trim().toUpperCase().slice(0, 12)
    };
    if (d.contact.referral) {
      const existing = db.users.find((u) => String(u.email || '').toLowerCase() === email);
      const q0 = quote({ ...d.selections, pages: d.selections.effPages, copies: d.selections.copies, printType: d.selections.printType, bwPages: d.selections.bwPages, colorPages: d.selections.colorPages, student: !!(existing && existing.student), zone: d.selections.zone, point });
      const pv = validateReferral(db, existing || { id: '__new__' }, d.contact.referral, q0.subtotal);
      if (!pv.ok) {
        return res.send(phonePage({ draft: { ...d, area: d.selections.area }, error: pv.error }));
      }
    }
    saveDb(db);
  }
  const email = d.contact.email;
  const otp = await requestEmailOtp(email);
  if (!otp.ok) return res.send(phonePage({ draft: { ...d, area: d.selections.area }, error: otp.error }));
  res.send(otpPage({ draft: d, email, demoCode: otp.mailed ? null : otp.demo, mailError: otp.mailed ? null : otp.error, error: null }));
}));

app.post('/order/otp-verify', otpLimiter, (req, res) => {
  return res.redirect('/customer/orders/new');
  let db = loadDb();
  let d = guestDraft(db, req);
  if (!d || !d.selections || !d.contact) return res.redirect('/order');
  try { deliveryFeeFor(db.pricing, d.selections.zone, d.contact.deliveryPoint, d.selections); }
  catch { return res.status(400).send(phonePage({ draft: { ...d, area: d.selections.area }, error: 'Select a valid delivery point before confirming.' })); }
  const v = verifyEmailOtp(d.contact.email, req.body.code);
  if (!v.ok) return res.send(otpPage({ draft: d, email: d.contact.email, demoCode: null, mailError: null, error: v.error }));
  db = loadDb(); d = guestDraft(db, req);
  if (!d || !d.contact || !d.selections) return res.redirect('/order');
  let user = db.users.find((u) => String(u.email || '').toLowerCase() === d.contact.email.toLowerCase());
  if (user && user.role !== 'customer') return res.status(403).send(phonePage({ draft: { ...d, area: d.selections.area }, error: 'Use a customer account for this order.' }));
  if (!user) {
    user = {
      id: 'CUS-' + crypto.randomUUID(), role: 'customer', name: d.contact.name,
      email: d.contact.email, password: null,
      phone: d.contact.phone || '', student: false
    };
    db.users.push(user);
    db.wallets.push({ customerId: user.id, balance: 0 });
  }
  referralCodeFor(db, user);
  const s = d.selections;
  const address = {
    id: 'ADR-' + crypto.randomUUID(), customerId: user.id, campusId: s.campusId, institutionName: s.institutionName, label: s.institutionDelivery || s.campusId ? 'School / College' : 'Home',
    name: d.contact.name, phone: d.contact.phone || '', address: d.contact.address,
    area: s.area, landmark: d.contact.landmark, pin: d.contact.pin,
    ...d.contact.deliveryPoint, lat: d.contact.deliveryPoint?.lat ?? null, lng: d.contact.deliveryPoint?.lng ?? null, isDefault: !db.addresses.some(a => a.customerId === user.id && a.isDefault)
  };
  db.addresses.push(address);
  if (d.contact.phone) user.phone = d.contact.phone;
  d.customerId = user.id;
  delete d.guest;
  delete d.contactForm;
  d.selections.addressId = address.id;
  d.selections.deliveryPoint = d.contact.deliveryPoint;
  if (d.contact.referral) {
    const v = validateReferral(db, user, d.contact.referral, 0);
    if (v.ok) createReferral(db, { referrerId: v.referrer.id, refereeId: user.id, code: d.contact.referral, friendDiscount: 0 });
  }
  saveDb(db);
  const token = createSession(user.id);
  res.setHeader('Set-Cookie', sessionCookie(req, token));
  res.redirect(`/customer/orders/new/summary?draft=${d.id}`);
});

// Upload errors (too big, wrong type) get a designed page, not a stack trace.
installStoreRoutes(app, { loadDb, saveDb, currentUser, requireRole, siteOrigin, validateCoupon, notifyState, restorePackQuota, voidPendingForOrder, qualifyForOrder, gateway: RAZORPAY, baseUrl });
installDeliveryRoutes(app, { loadDb, saveDb, requireRole, siteOrigin, notifyState, qualifyForOrder });
installNotificationRoutes(app, { loadDb, saveDb, currentUser, requireRole, siteOrigin });

app.use((err, req, res, next) => {
  if (!(err instanceof multer.MulterError) && !/PDF, PNG or JPG|Only PDF/i.test(err?.message || '')) return next(err);
  const message = err.code === 'LIMIT_FILE_SIZE' ? `Choose a file no larger than ${Math.min(200, maxUploadBytes() / 1024 / 1024)} MB.` : err instanceof multer.MulterError ? 'Choose one PDF, PNG or JPG in the document field and try again.' : err.message;
  const user = currentUser(req);
  if (!user) {
    // Guest funnel: show the public order page error, not a login redirect
    const isGuestOrder = req.path === '/order/upload';
    if (isGuestOrder) return res.status(400).send(orderPage({ draft: null, pricing: loadDb().pricing, error: message, maxMb: loadDb().settings.order.maxFileMb }));
    return res.redirect('/login');
  }
  res.status(400).send(oops(user, '/customer/orders/new', esc(message)));
});

// ---- API ----
app.get('/api/health', (_req, res) =>
  res.json({ ok: true, app: 'printkarr', mode: process.env.NODE_ENV === 'production' ? 'live' : 'demo', time: new Date().toISOString() })
);

app.get('/api/me', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Not signed in.' });
  res.json({ user });
});

app.get('/api/config', (_req, res) => {
  const db = loadDb();
  res.json({
    pricing: db.pricing,
    zones: db.settings.zones,
    hours: db.settings.hours,
    mode: process.env.NODE_ENV === 'production' ? 'live' : 'demo',
    map: { tiles: TILES, attribution: TILE_ATTR, tilesFallback: TILES_FALLBACK, attributionFallback: TILE_ATTR_FALLBACK, hub: HUB }
  });
});

// ---- Print agent API (V0 classroom pilot: laptop polls, prints, reports) ----
const AGENT_TOKEN = process.env.AGENT_TOKEN || '';
let agentSeenAt = 0; // last successful agent poll (in-memory; pilot ops hint)
function agentAuth(req, res, next) {
  if (!AGENT_TOKEN) return res.status(503).json({ error: 'Print agent not configured (AGENT_TOKEN).' });
  const got = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const a = crypto.createHash('sha256').update(got).digest();
  const b = crypto.createHash('sha256').update(AGENT_TOKEN).digest();
  if (!got || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: 'Bad agent token.' });
  agentSeenAt = Date.now();
  next();
}
const agentJob = (o) => ({
  id: o.id, document: o.document, pages: o.pages, copies: o.copies,
  splitMixed: o.splitMixed === true, printType: o.printType, bwPages: o.bwPages, colorPages: o.colorPages, bwRange: o.bwRange, colorRange: o.colorRange, orientation: o.orientation, binding: o.binding, notes: o.notes, sides: o.sides, paper: o.paper || 'A4',
  filePages: o.filePages || (o.pageRange ? null : o.pages),
  pageRange: o.pageRange || null, fileType: o.fileType || 'pdf', fileExt: o.fileExt || 'pdf',
  status: o.status
});

app.get('/api/agent/next', agentAuth, (req, res) => {
  const db = loadDb();
  const blocked = db.orders.find(o => !o.fulfillmentId && ['PRINTING', 'PRINT_FAILED'].includes(o.status));
  if (blocked) return res.json({ paused: true, reason: `Inspect ${blocked.id} in admin before continuing` });
  const job = db.orders
    .filter((o) => !o.fulfillmentId && o.status === 'PRINT_QUEUE' && canFulfil(o) && (o.printType !== 'mixed' || o.splitMixed === true && req.query?.splitMixed === '1'))
    .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''))[0];
  if (!job) return res.status(204).end();
  res.json({ order: agentJob(job) });
});

app.get('/api/agent/file/:id', agentAuth, (req, res) => {
  const safe = safeOrderId(req.params.id);
  if (!safe) return res.status(400).json({ error: 'Bad ID.' });
  const db = loadDb();
  const o = db.orders.find((x) => x.id === safe);
  if (!o || !canFulfil(o) || o.fulfillmentId || o.printType === 'mixed' && !o.splitMixed || !['PRINT_QUEUE', 'PRINTING'].includes(o.status)) {
    return res.status(404).json({ error: 'Not printable right now.' });
  }
  const p = path.join(DATA_DIR, 'uploads', orderFile(safe, o.fileExt));
  if (!fs.existsSync(p)) return res.status(404).json({ error: 'File missing.' });
  res.setHeader('Content-Type', mimeFor(o.fileExt));
  res.sendFile(p);
});

function agentStep(to, note) {
  return (req, res) => {
    const safe = safeOrderId(req.params.id);
    if (!safe) return res.status(400).json({ error: 'Bad ID.' });
    const db = loadDb();
    const o = db.orders.find((x) => x.id === safe);
    if (!o) return res.status(404).json({ error: 'Unknown order.' });
    if (o.fulfillmentId || o.printType === 'mixed' && (!o.splitMixed || req.body.splitMixed !== true)) return res.status(409).json({ error: 'This order requires the updated split-print agent or manual fulfilment.' });
    try {
      if(to==='PRINTING' && !canFulfil(o))throw new Error('Payment not confirmed');
      if (to === 'PRINTING' && db.orders.some(x => !x.fulfillmentId && x.id !== o.id && (['PRINTING', 'PRINT_FAILED'].includes(x.status)))) throw new Error('Print queue paused');
      transition(o, to, { by: 'agent', note: note || req.body.note || null });
      if (to === 'PRINTING') Object.assign(o,{printOwner:'agent',printAgentActive:true,printStopRequested:false,printAwaitingVerification:false,printProgress:{phase:'preparing',completedParts:[],at:new Date().toISOString()}});
    } catch {
      return res.status(409).json({ error: `Cannot move to ${to} from ${o.status}.` });
    }
    saveDb(db);
    notifyState(o);
    res.json({ ok: true, order: agentJob(o) });
  };
}
app.get('/api/agent/:id/progress', agentAuth, (req,res)=>{
  const o=loadDb().orders.find(o=>o.id===req.params.id);
  if(!o || o.fulfillmentId)return res.status(404).json({error:'Unknown central print job.'});
  res.json({stopRequested:o.printStopRequested===true || o.status!=='PRINTING' || o.printOwner==='manual'});
});
app.post('/api/agent/:id/progress', agentAuth, (req,res)=>{
  const db=loadDb(),o=db.orders.find(o=>o.id===req.params.id);
  if(!o || o.fulfillmentId || o.status!=='PRINTING' || o.printOwner!=='agent')return res.status(409).json({error:'This job is no longer claimed by the automatic agent.'});
  const phase=req.body.phase, parts=req.body.completedParts;
  if(!['preparing','cover','bw','color','document','verify'].includes(phase) || !Array.isArray(parts) || parts.some(p=>!['cover','bw','color','document'].includes(p)))return res.status(400).json({error:'Invalid print progress.'});
  o.printProgress={phase,completedParts:[...new Set(parts)],at:new Date().toISOString()};saveDb(db);
  res.json({ok:true,stopRequested:o.printStopRequested===true});
});
app.post('/api/agent/:id/started', agentAuth, agentStep('PRINTING', 'agent picked up'));
app.post('/api/agent/:id/done', agentAuth, (req, res) => {
  const safe = safeOrderId(req.params.id);
  if (!safe) return res.status(400).json({ error: 'Bad ID.' });
  const db = loadDb();
  const o = db.orders.find((x) => x.id === safe);
  if (!o) return res.status(404).json({ error: 'Unknown order.' });
  if (o.fulfillmentId || o.printType === 'mixed' && (!o.splitMixed || req.body.splitMixed !== true)) return res.status(409).json({ error: 'This order requires the updated split-print agent or manual fulfilment.' });
  if (o.status !== 'PRINTING' || o.printOwner==='manual') return res.status(409).json({ error: `Automatic output cannot be reported for this ${o.status} job.` });
  if (o.splitMixed && (!Array.isArray(req.body.completedParts) || req.body.completedParts.length !== 2 || !['bw','color'].every(type=>req.body.completedParts.includes(type)))) return res.status(400).json({error:'Both B&W and colour print sets must finish before reporting completion.'});
  if (!Number.isInteger(req.body.observedJobs) || req.body.observedJobs<(o.splitMixed ? 2 : 1) || req.body.observedJobs>1000)return res.status(400).json({error:'No printer submission was observed for every document set. Inspect output before retrying.'});
  if(!o.splitMixed && req.body.completedParts !== undefined && (!Array.isArray(req.body.completedParts) || req.body.completedParts.length!==1 || req.body.completedParts[0]!=='document'))return res.status(400).json({error:'Invalid document completion report.'});
  if (req.body.queueDrained !== true) return res.status(400).json({ error: 'Printer queue completion report required. Update the print agent.' });
  // Spooler completion is not proof of legible output. An operator confirms the tray.
  o.printAgentActive=false;o.printProgress={...o.printProgress,phase:'verify',completedParts:req.body.completedParts || ['document'],at:new Date().toISOString()};
  o.printAwaitingVerification = true;
  o.printReport = { queueDrainedAt: new Date().toISOString(), observedJobs: Math.max(0, Math.min(1000, Number(req.body.observedJobs) || 0)) };
  saveDb(db);
  res.json({ ok: true, order: agentJob(o), verificationRequired: true });
});
app.post('/api/agent/:id/failed', agentAuth, (req, res) => {
  const safe = safeOrderId(req.params.id);
  if (!safe) return res.status(400).json({ error: 'Bad ID.' });
  const db = loadDb();
  const o = db.orders.find((x) => x.id === safe);
  if (!o) return res.status(404).json({ error: 'Unknown order.' });
  if(o.status==='PRINT_FAILED'){o.printAgentActive=false;saveDb(db);return res.json({ok:true,order:agentJob(o)});}
  if (o.fulfillmentId || o.printOwner==='manual' || !['PRINT_QUEUE', 'PRINTING'].includes(o.status)) {
    return res.status(409).json({ error: `Cannot fail this ${o.status} job from the automatic agent.` });
  }
  try {
    o.printAgentActive=false;
    transition(o, 'PRINT_FAILED', { by: 'agent', note: String(req.body.error || 'print failed').slice(0, 200) });
  } catch {
    return res.status(409).json({ error: `Cannot fail from ${o.status}.` });
  }
  saveDb(db);
  notifyState(o);
  res.json({ ok: true, order: agentJob(o) });
});

// Classroom QR (V0 §11): always encodes THIS server's /order URL, so the
// printed QR works wherever the laptop sits (LAN IP included).
const qrCache = new Map();
app.get('/qr.png', asyncHandler(async (req, res) => {
  const url = `${baseUrl(req)}/order`;
  try {
    if (!qrCache.has(url)) {
      qrCache.set(url, await QRCode.toBuffer(url, { width: 640, margin: 2 }));
      if (qrCache.size > 20) qrCache.clear();
    }
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(qrCache.get(url));
  } catch {
    res.status(500).send('QR unavailable.');
  }
}));

function safeToken(t) {
  return /^[a-f0-9]{32}$/.test(String(t || '')) ? String(t) : null;
}
// Public, expiring PDF link for one order. No login — the token IS the key.
app.get('/share/:token', (req, res) => {
  const tok = safeToken(req.params.token);
  if (!tok) return res.status(400).send('Bad link.');
  const db = loadDb();
  const t = (db.shareTokens || []).find((x) => x.token === tok);
  if (!t || Date.parse(t.expiresAt) < Date.now()) {
    return res.status(410).send('This link has expired. Ask the shop for a fresh one.');
  }
  const safe = safeOrderId(t.orderId);
  if (!safe) return res.status(410).send('Bad link.');
  const o = db.orders.find((x) => x.id === safe);
  const fname = orderFile(safe, o && o.fileExt);
  const p = path.join(DATA_DIR, 'uploads', fname);
  if (!fs.existsSync(p)) return res.status(404).send('File not found.');
  res.setHeader('Content-Type', mimeFor(o && o.fileExt));
  res.setHeader('Content-Disposition', `inline; filename="${fname}"`);
  res.sendFile(p);
});

app.get('/api/agent/health', agentAuth, (_req, res) => {
  const db = loadDb();
  const queueDepth = db.orders.filter(o => ['PRINT_QUEUE','PRINTING'].includes(o.status)).length;
  res.json({ ok: true, agentSeenAt: agentSeenAt || null, queueDepth, secondsSinceSeen: agentSeenAt ? Math.round((Date.now()-agentSeenAt)/1000) : null });
});

// Readiness probe for production debugging: counts + capability flags,
// no secrets, no personal data.
app.get('/api/ready', (_req,res) => res.json({ok:true,storage:atlasEnabled ? 'mongodb-atlas' : 'persistent-local'}));
app.get('/api/ready/details', requireRole('admin'), (_req, res) => {
  const db = loadDb();
  let uploadsWritable = false;
  try {
    fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });
    const probe = path.join(DATA_DIR, 'uploads', '.probe');
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    uploadsWritable = true;
  } catch { uploadsWritable = false; }
  let volumeMarker = null;
  try { volumeMarker = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', '.diskid'), 'utf8')); } catch {}
  res.json({
    ok: true,
    users: db.users.length,
    orders: db.orders.length,
    uploadsWritable,
    volume: atlasEnabled ? { remote: true, provider: 'mongodb-atlas' } : volumeMarker
      ? { marker: true, since: volumeMarker.createdAt, lastCommit: volumeMarker.lastCommit }
      : { marker: false },
    capabilities: {
      razorpay: !!(RAZORPAY.id && RAZORPAY.secret),
      whatsappForward: !!OWNER_WA,
      google: !!GOOGLE.id
    }
  });
});

// Persist the provider order before returning it. Never accept an unrelated payment proof.
app.post('/api/razorpay/order', requireRole('customer'), couponOnce, asyncHandler(async (req, res) => {
  if (!gatewayOn()) return res.status(503).json({ error: 'Online payment is unavailable.' });
  let db = loadDb(), o = db.orders.find(x => x.id === req.body.orderId && x.customerId === req.user.id);
  if (!o || o.purchaseId || !['CREATED','PAYMENT_PENDING'].includes(o.status) || !(o.total > 0)) return res.status(400).json({error:'Use the saved checkout to complete payment.'});
  if (o.gatewayOrderId) return res.json({keyId:RAZORPAY.id,rzpOrderId:o.gatewayOrderId,amount:Math.round(o.total*100),orderId:o.id});
  if (o.gatewayCreating) return res.status(409).json({error:'Payment is opening. Please wait and retry.'});
  const id=o.id, amount=Math.round(o.total*100);
  o.gatewayCreating=true; saveDb(db);
  try {
    const r=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(`${RAZORPAY.id}:${RAZORPAY.secret}`).toString('base64')},body:JSON.stringify({amount,currency:'INR',receipt:id,notes:{orderId:id}})});
    const d=await r.json();
    if(!r.ok || !d.id || d.amount!==amount || d.currency!=='INR')throw new Error('Payment provider refused this order.');
    db=loadDb();o=db.orders.find(x=>x.id===id && x.customerId===req.user.id);
    if(!o || !['CREATED','PAYMENT_PENDING'].includes(o.status) || Math.round(o.total*100)!==amount)throw new Error('Order changed. Contact support before retrying.');
    o.gatewayOrderId=d.id;o.gatewayCreating=false;saveDb(db);
    res.json({keyId:RAZORPAY.id,rzpOrderId:d.id,amount,orderId:id});
  } catch(error) {
    db=loadDb();o=db.orders.find(x=>x.id===id);if(o){o.gatewayCreating=false;saveDb(db);}
    res.status(502).json({error:'Payment could not open. Your order is saved; please retry.'});
  }
}));

function gatewayTarget(db, providerOrderId) {
  const topup=(db.topups || []).find(t=>t.rzpOrderId===providerOrderId);
  if(topup)return {kind:'topup',record:topup,amount:topup.amount,ownerId:topup.rzpOrderId};
  const purchase=(db.purchases || []).find(p=>p.gatewayOrderId===providerOrderId);
  if(purchase)return {kind:'purchase',record:purchase,amount:purchase.total,ownerId:purchase.id};
  const order=db.orders.find(o=>!o.purchaseId && o.gatewayOrderId===providerOrderId);
  return order ? {kind:'order',record:order,amount:order.total,ownerId:order.id} : null;
}

function finishGatewayPayment(db, payment) {
  const target=gatewayTarget(db,payment.order_id);
  if(!target || payment.currency!=='INR' || payment.status!=='captured' || payment.amount!==Math.round(target.amount*100))throw new Error('Payment does not match the saved checkout. Contact support.');
  const {kind,record,ownerId}=target;
  if(record.paymentId===payment.id && (record.used || ['paid','refunded'].includes(record.paymentStatus)))return {target,changed:false};
  assertUnusedPayment(db,payment.id,ownerId);
  if(kind==='purchase')return {target,changed:confirmPurchase(db,record,'razorpay',payment.id,validateCoupon)};
  if(kind==='topup') {
    if(record.used)throw new Error('Top-up already used.');
    const user=db.users.find(u=>u.id===record.customerId);
    if(!user || user.role!=='customer')throw new Error('Customer account unavailable. Contact support.');
    let referrer;
    if(record.referral){const v=validateReferral(db,user,record.referral,record.amount);if(v.ok)referrer=v.referrer;}
    const tx=applyTopup(db,user.id,record.terms || topupTerms(db,user.id,record.amount),`Top-up via Razorpay (${payment.id.slice(0,14)})`,payment.id);
    record.used=true;record.paymentId=payment.id;
    if(referrer)createReferral(db,{referrerId:referrer.id,refereeId:user.id,code:record.referral,friendDiscount:0,sourceKind:'topup',sourceId:tx.id});
    qualifyForTopup(db,tx.id,user.id);
  } else {
    if(!['CREATED','PAYMENT_PENDING'].includes(record.status) || record.paymentStatus==='paid')throw new Error('Order already changed. Contact support.');
    if(record.status==='CREATED')transition(record,'PAYMENT_PENDING',{by:record.customerId});
    record.paymentStatus='paid';record.paymentMethod='razorpay';record.paymentId=payment.id;
    transition(record,'CONFIRMED',{by:record.customerId,note:'Captured Razorpay payment'});
    transition(record,'PRINT_QUEUE',{by:'system',note:'auto-queued on payment'});
    consumePackQuota(db,record);
    consumePrintPerks(db,record.customerId,printSides(record),record);
  }
  return {target,changed:true};
}

function paymentNotifications(db, target) {
  if(target.kind==='order')notifyState(target.record,db);
  if(target.kind==='purchase')for(const id of target.record.printIds)notifyState(db.orders.find(o=>o.id===id),db);
}

app.post('/api/payments/webhook', asyncHandler(async (req,res) => {
  const secret=process.env.RAZORPAY_WEBHOOK_SECRET;
  if(!secret)return res.sendStatus(503);
  if(!Buffer.isBuffer(req.body) || !validSignature(secret,req.body,req.get('x-razorpay-signature')))return res.sendStatus(400);
  let event;try{event=JSON.parse(req.body.toString('utf8'));}catch{return res.sendStatus(400);}
  if(event.event!=='payment.captured')return res.sendStatus(200);
  const received=event.payload?.payment?.entity;
  const target=gatewayTarget(loadDb(),received?.order_id);
  if(!target)return res.status(503).send('Saved payment order not available. Retry later.');
  const payment=await capturedPayment(RAZORPAY,received.order_id,received.id,target.amount,undefined,fetch,true);
  const db=loadDb(), result=finishGatewayPayment(db,payment);
  if(result.changed){paymentNotifications(db,result.target);saveDb(db);}
  res.sendStatus(200);
}));

// Real wallet top-up via Razorpay: pending record first (amount stays
// server-side so the verify step can never be told a bigger number).
app.post('/api/wallet/topup-order', asyncHandler(async (req, res) => {
  const user = currentUser(req);
  if (!user || user.role !== 'customer') return res.status(401).json({ error: 'Not signed in.' });
  if (!(RAZORPAY.id && RAZORPAY.secret)) return res.status(503).json({ error: 'Online payment not configured.' });
  const db0 = loadDb();
  const returnPurchase=req.body.purchaseId ? (db0.purchases || []).find(p=>p.id===req.body.purchaseId && p.customerId===user.id && p.status==='CREATED') : null;
  if(req.body.purchaseId && !returnPurchase)return res.status(400).json({error:'That checkout is unavailable.'});
  const returnOrder = req.body.orderId ? db0.orders.find((o) => o.id === req.body.orderId && o.customerId === user.id && ['CREATED', 'PAYMENT_PENDING'].includes(o.status)) : null;
  if (req.body.orderId && !returnOrder) return res.status(400).json({ error: 'That checkout is unavailable. Return to your orders.' });
  let terms;
  try { terms = topupTerms(db0, user.id, req.body.amount, req.body.offerId); }
  catch (error) { return res.status(400).json({ error: error.message }); }
  const amount = terms.amount;
  const refIn = String(req.body.referral || '').trim().toUpperCase().slice(0, 12);
  if (refIn) {
    const v = validateReferral(db0, user, refIn, amount);
    if (!v.ok) return res.status(400).json({ error: v.error });
  }
  try {
    const r = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Basic ' + Buffer.from(`${RAZORPAY.id}:${RAZORPAY.secret}`).toString('base64')
      },
      body: JSON.stringify({
        amount: Math.round(amount * 100),
        currency: 'INR',
        receipt: 'w-' + crypto.randomBytes(16).toString('hex'),
        notes: { customer: user.id, kind: 'wallet-topup' }
      })
    });
    const d = await r.json();
    if (!r.ok || !d.id || d.amount !== Math.round(amount * 100) || d.currency !== 'INR') return res.status(502).json({ error: 'Gateway refused the order.' });
    const db = loadDb();
    db.topups ||= [];
    db.topups.push({ rzpOrderId: d.id, customerId: user.id, amount, terms, referral: refIn || null, returnPurchaseId:returnPurchase?.id || null,returnOrderId: returnOrder?.id || null, used: false, at: new Date().toISOString() });
    saveDb(db);
    res.json({ keyId: RAZORPAY.id, rzpOrderId: d.id, amount: d.amount });
  } catch {
    res.status(502).json({ error: 'Gateway unreachable. Try again.' });
  }
}));

app.post('/customer/wallet/topup-verify', requireRole('customer'), asyncHandler(async (req,res) => {
  const {razorpay_order_id:orderId,razorpay_payment_id:paymentId,razorpay_signature:signature}=req.body;
  const target=gatewayTarget(loadDb(),orderId);
  if(!target || target.kind!=='topup' || target.record.customerId!==req.user.id)return res.status(400).send(oops(req.user,'/customer/wallet','Unknown top-up.'));
  const payment=await capturedPayment(RAZORPAY,orderId,paymentId,target.amount,signature,fetch);
  const db=loadDb(),result=finishGatewayPayment(db,payment);
  if(result.changed)saveDb(db);
  const pending=result.target.record;
  res.redirect(pending.returnPurchaseId ? `/customer/purchases/${encodeURIComponent(pending.returnPurchaseId)}` : pending.returnOrderId ? `/customer/orders/${encodeURIComponent(pending.returnOrderId)}/pay` : '/customer/wallet?toppedUp=1');
}));

app.post('/customer/orders/:id/razorpay-verify', requireRole('customer'), couponOnce, asyncHandler(async (req,res) => {
  const {razorpay_order_id:orderId,razorpay_payment_id:paymentId,razorpay_signature:signature}=req.body;
  const target=gatewayTarget(loadDb(),orderId);
  if(!target || target.kind!=='order' || target.record.id!==req.params.id || target.record.customerId!==req.user.id)return res.status(400).send(oops(req.user,'/customer/orders','Payment proof does not belong to this order.'));
  const payment=await capturedPayment(RAZORPAY,orderId,paymentId,target.amount,signature,fetch);
  const db=loadDb(),result=finishGatewayPayment(db,payment);
  if(result.changed){paymentNotifications(db,result.target);saveDb(db);}
  res.redirect(`/customer/orders/${encodeURIComponent(req.params.id)}?fresh=1`);
}));

app.get('/r/:code', (req, res) => {
  const db = loadDb();
  const code = setRefCookie(req, res, db, req.params.code);
  const user = currentUser(req);
  if (code && user?.role === 'customer') {
    if (autoLinkReferral(db, user, req, res)) saveDb(db);
    return res.redirect('/customer/wallet');
  }
  res.redirect(code ? `/refer-and-earn?ref=${encodeURIComponent(code)}` : '/refer-and-earn');
});

app.get('/refer-and-earn', (req, res) => {
  const db = loadDb();
  const refCode = setRefCookie(req, res, db, req.query.ref) || String(parseCookies(req.headers.cookie).pk_ref || '').trim().toUpperCase();
  const referrer = refCode ? findReferrer(db, refCode) : null;
  const referrerName = referrer ? String(referrer.name || '').trim().split(/\s+/)[0] : '';
  res.send(referAndEarnPage({ cfg: referralConfig(db), refCode: referrer ? refCode : '', referrerName, pricing: db.pricing }));
});

function publicShareContext(db, req, user) {
  const u = user?.role === 'customer' ? (db.users || []).find((x) => x.id === user.id) || user : null;
  const hadCode = !!u?.referralCode;
  const share = shareSummary(db, u, baseUrl(req));
  if (u && !hadCode && u.referralCode) saveDb(db);
  return share;
}

// The public home stays accessible to signed-in customers and review moderators.
app.get('/', (req, res) => {
  const user = currentUser(req);
  res.set('Cache-Control', 'private, no-store');
  res.set('Referrer-Policy', 'strict-origin');
  const db = loadDb();
  if (req.query.ref) setRefCookie(req, res, db, req.query.ref);
  const pagesPrinted = db.orders
    .filter((o) => o.paymentStatus === 'paid' && !['CANCELLED', 'REFUNDED'].includes(o.status))
    .reduce((s, o) => s + (Number(o.pages) || 0) * (Number(o.copies) || 1), 0);
  res.send(landing({ signedIn: user?.role === 'customer', pagesPrinted, pricing: db.pricing, maxMb: db.settings.order.maxFileMb, campaign: campaignConfig(db), walletOffers: gatewayOn() || !livePayFor(db) ? eligibleWalletOffers(db) : [], reviews: publicReviews(db, user), share: publicShareContext(db, req, user) }));
});

// Marketing pages — Grok workspace port (server-rendered, no auth).
app.get('/printing-in-vapi', (req, res) => {
  const db = loadDb();
  res.send(vapiPage({ pricing: db.pricing, share: publicShareContext(db, req, currentUser(req)) }));
});
app.get('/printing-in-daman', (req, res) => {
  const db = loadDb();
  res.send(damanPage({ pricing: db.pricing, share: publicShareContext(db, req, currentUser(req)) }));
});
app.get('/printing-prices', (req, res) => {
  const db = loadDb();
  res.send(printPricesPage({ pricing: db.pricing, share: publicShareContext(db, req, currentUser(req)) }));
});
app.get('/how-it-works', (_req, res) => res.send(howItWorksPage()));
app.get('/about', (_req, res) => res.send(aboutPage()));
// Public enquiries: bounded fields, honeypot, origin check and per-IP throttling.
// ponytail: per-process limit resets on restart; use a shared rate-limit store before adding replicas.
const contactLimiter = rateLimit({ windowMs: 15 * 60_000, max: 5, standardHeaders: 'draft-7', legacyHeaders: false,
  handler: (_req,res) => res.status(429).send(contactPage({error:'Too many enquiries. Please try again in 15 minutes, or call us for urgent order help.'})) });
app.get('/contact', (_req, res) => res.send(contactPage()));
app.get('/contact/thank-you', (req,res) => {
  const confirmed = parseCookies(req.headers.cookie).pk_contact_sent === '1';
  res.clearCookie('pk_contact_sent', {path:'/contact/thank-you'});
  res.set('Cache-Control','no-store').set('X-Robots-Tag','noindex,nofollow').send(contactThankYouPage({confirmed}));
});
app.post('/contact', contactLimiter, siteOrigin, (req, res) => {
  const body = req.body || {}, values = {};
  const limits = {model:80,name:100,phone:24,email:254,message:4000};
  for (const [key,max] of Object.entries(limits)) values[key] = typeof body[key] === 'string' ? body[key].trim().slice(0,max) : '';
  if (body.website) return res.redirect(303,'/contact/thank-you');
  const invalid = Object.entries(limits).some(([key,max]) => typeof body[key] !== 'string' || body[key].length > max) || !CONTACT_TOPICS.includes(values.model) || !values.name || !values.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || !/^[+()\d\s-]+$/.test(values.phone) || !/^\d{7,15}$/.test(values.phone.replace(/\D/g,''));
  if (invalid) return res.status(400).send(contactPage({error:'Check your name, email, phone, enquiry type and message, then send again.',values}));
  try {
    const db = loadDb();
    db.leads = db.leads || [];
    db.leads.unshift({ at: new Date().toISOString(), ...values });
    saveDb(db);
  } catch {
    return res.status(503).send(contactPage({error:'Your enquiry could not be saved. Your details are below; please try again or call us.',values}));
  }
  res.cookie('pk_contact_sent','1',{httpOnly:true,sameSite:'lax',secure:req.secure,maxAge:120000,path:'/contact/thank-you'});
  res.redirect(303,'/contact/thank-you');
});
app.get('/blogs', (_req, res) => res.send(blogsPage()));
app.get('/blogs/:slug', (req, res) => res.status(POSTS.some(p => p.slug === req.params.slug) ? 200 : 404).send(blogArticlePage(req.params.slug)));
app.get('/terms', (_req, res) => res.send(termsPage()));
app.get('/privacy', (_req, res) => res.send(privacyPage()));

// ---- Static (production surface = public/ only) ----
app.use(express.static(PUBLIC, { maxAge: '1h', extensions: ['html'], setHeaders(res, file) {
  if (/[/\\]vendor[/\\](?:motion|gsap|three)-\d+\.\d+\.\d+/.test(file)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
} }));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.status(404).set('X-Robots-Tag', 'noindex').send(notFoundPage());
});

app.use((error,req,res,_next) => {
  console.error('Request failed:', error.code || error.name || 'Error');
  if(res.headersSent)return res.destroy();
  const status=error.status || (error.message?.includes('Rate-limit') ? 503 : 500);
  const message=error.code==='DB_STALE_WRITE' ? 'Your order changed. Refresh and retry. No newer data was overwritten.' : error.code==='ONLINE_REFUND_REQUIRED' ? error.message : 'We could not complete this request. Your saved checkout is available. Retry, or contact support if money was deducted.';
  res.status(status);
  if(req.path.startsWith('/api/') || req.get('accept')?.includes('application/json'))return res.json({error:message});
  res.send(oops(currentUser(req),'/customer/orders',esc(message)));
});

// Production bootstrap: on a fresh volume (no users yet), create the owner
// admin from env so the live app never needs the demo credentials.
function storageCheck() {
  // Prove the database AND uploads are writable at boot. If either fails,
  // every save silently breaks — the classic "nothing works in production".
  try {
    const db = loadDb();
    saveDb(db);
    const up = path.join(DATA_DIR, 'uploads');
    fs.mkdirSync(up, { recursive: true });
    const probe = path.join(up, '.probe');
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return { ok: true, users: db.users.length, orders: db.orders.length };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// Volume-wipe detector: data/.diskid is written once and must survive every
// redeploy. A missing marker means this boot sees a fresh volume — on a live
// shop that means the disk was wiped (no persistent disk attached) and every
// coupon, customer and order created in production is already gone.
function diskCheck() {
  const p = path.join(ROOT, 'data', '.diskid');
  const commit = process.env.RENDER_GIT_COMMIT || null;
  try {
    const prev = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (commit && prev.lastCommit && prev.lastCommit !== commit) {
      console.log(`Data volume survived redeploy (${String(prev.lastCommit).slice(0, 7)} → ${String(commit).slice(0, 7)}) — coupons, customers and orders intact.`);
    }
    if (commit && prev.lastCommit !== commit) {
      prev.lastCommit = commit;
      fs.writeFileSync(p, JSON.stringify(prev));
    }
    return { fresh: false };
  } catch {
    try {
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, JSON.stringify({ id: crypto.randomBytes(8).toString('hex'), createdAt: new Date().toISOString(), lastCommit: commit }));
    } catch {}
    return { fresh: true };
  }
}

async function bootstrap() {
  if (process.env.NODE_ENV === 'production' && process.env.ADMIN_PASSWORD && (process.env.ADMIN_PASSWORD.length < 12 || process.env.ADMIN_PASSWORD.length > 200)) throw new Error('ADMIN_PASSWORD must contain 12–200 characters.');
  assertPersistentStorage();
  await initAtlas(DATA_FILE, path.join(DATA_DIR, 'uploads'));
  await refreshAtlas(); // File restoration can take long enough for another instance to update Atlas.
  if (!atlasEnabled && process.env.NODE_ENV === 'production' && !fs.existsSync(DATA_FILE) && process.env.INIT_EMPTY_DB === 'yes') {
    if (fs.existsSync(path.join(DATA_DIR, '.diskid'))) throw new Error('Previously initialized data volume has no database; restore its backup before starting.');
    saveDb(blankDb());
  }
  const store = storageCheck();
  if (!store.ok) {
    throw new Error(`Storage unavailable: ${store.error}`);
  }
  const startDb = loadDb();
  syncPromoFeed(startDb);
  console.log(`Storage OK — ${store.users} users, ${store.orders} orders.`);
  janitor(ROOT,undefined,DATA_FILE,path.join(DATA_DIR,'uploads')); // Remove expired/restored working files before accepting traffic.
  const vol = atlasEnabled ? { fresh: false } : diskCheck();
  if (vol.fresh && process.env.NODE_ENV === 'production') {
    console.warn('Fresh data marker created. Confirm this is the intended data directory and verify customer, order, coupon and pricing records before accepting traffic.');
  }
  const db = loadDb();
  if(!db.pricing.bulkPricingV1){if(db.pricing.color===5 && db.pricing.studentColor===4)db.pricing.color=4;db.pricing.bulkPricingV1=true;saveDb(db);}
  campaignConfig(db);
  if (settleWallets(db)) saveDb(db);
  // Backfill referral codes + config for databases created before referrals.
  let touched = false;
  // An unfinished create call never returned a provider ID to the browser; allow a fresh attempt after restart.
  for (const record of [...db.orders,...db.purchases]) if (record.gatewayCreating) { record.gatewayCreating=false; touched=true; }
  for (const u of db.users) {
    if (u.role === 'customer' && !u.referralCode) {
      referralCodeFor(db, u);
      touched = true;
    }
  }
  referralConfig(db);
  if (touched) saveDb(db);
  // Always ensure the .env owner admin exists and has the current password
  // (covers the case where .env was updated after the DB was seeded)
  if (adminGoogleOnly()) {
    const { changed } = ensureSingleSsoAdmin(db);
    if (changed) {
      saveDb(db);
      console.log(`Enforced SSO-only owner admin (${ADMIN_SSO_EMAIL})`);
    }
  } else if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const normOwner = String(process.env.ADMIN_EMAIL).trim().toLowerCase();
    let owner = db.users.find(u => u.email.toLowerCase() === normOwner);
    if (!owner) {
      owner = { id: 'ADM-' + crypto.randomUUID(), role: 'admin', name: 'Owner', email: process.env.ADMIN_EMAIL.trim(), passwordHash: hashPassword(process.env.ADMIN_PASSWORD), phone: '', online: true };
      db.users.push(owner);
      saveDb(db);
      console.log(`Bootstrapped owner admin ${process.env.ADMIN_EMAIL}`);
    } else if (!passwordMatches(process.env.ADMIN_PASSWORD, owner.passwordHash) || owner.role !== 'admin') {
      owner.passwordHash = hashPassword(process.env.ADMIN_PASSWORD);
      delete owner.password;
      db.sessions = db.sessions.filter(s => s.userId !== owner.id);
      owner.role = 'admin';
      saveDb(db);
      console.log(`Updated owner admin ${process.env.ADMIN_EMAIL} password/role`);
    }
  } else if (db.users.length === 0) {
    console.warn('⚠ No users and no ADMIN_EMAIL/ADMIN_PASSWORD — nobody can log in. Set the env vars and restart.');
  }
  if (process.env.NODE_ENV === 'production') {
    for (const user of db.users) {
      if (user.password && !String(user.email || '').endsWith('@demo.printkarr.in')) {
        user.passwordHash ||= hashPassword(user.password); delete user.password;
        db.sessions = db.sessions.filter(s => s.userId !== user.id);
      }
    }
    saveDb(db);
    const weak = db.users.find((u) => u.email === 'admin@demo.printkarr.in' && u.password === 'admin123');
    if (weak) {
      console.warn('Demo admin records exist but production authentication refuses them.');
    }
    if (!OWNER_WA) console.warn('⚠ OWNER_WHATSAPP_NUMBER not set — WhatsApp order forwarding is hidden.');
    if (!(RAZORPAY.id && RAZORPAY.secret)) console.warn('⚠ RAZORPAY_KEY_ID/SECRET not set — online payments unavailable; funded wallets remain usable.');
    if (!GOOGLE.id) console.warn('⚠ GOOGLE_CLIENT_ID not set — no Google sign-in button.');
  }
  await flushAtlas(true);
}
async function start() {
  // Only boot maintenance is retried; customer writes must still fail on a version conflict.
  for (let attempt = 0; ; attempt++) {
    try { await bootstrap(); break; }
    catch (error) {
      if (error.code !== 'ATLAS_VERSION_CONFLICT' || attempt >= 2) throw error;
      console.warn('Atlas changed during startup; reloading the latest data.');
    }
  }
  const server = app.listen(PORT);
  server.requestTimeout = 120000;
  server.headersTimeout = 20000;
  server.keepAliveTimeout = 5000;
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  const stop = () => {
    server.close(async () => {
      try { await flushAtlas(); await closeAtlas(); }
      catch (error) { console.error('Shutdown storage flush failed:', error.message); process.exitCode=1; }
    });
  };
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
  console.log(`Printkarr (${process.env.NODE_ENV === 'production' ? 'production' : 'demo'}) live on port ${PORT}`);
  setInterval(async () => {
    try { await refreshAtlas(); janitor(ROOT,undefined,DATA_FILE,path.join(DATA_DIR,'uploads')); await flushAtlas(true); }
    catch (error) { console.error('File cleanup failed:', error.message); }
  }, 300e3).unref();
  setInterval(async () => {
    try { await refreshAtlas(); const current = loadDb(); if (settleWallets(current)) saveDb(current); await flushAtlas(); }
    catch (error) { console.error('Wallet settlement failed:', error.message); }
  }, 60000).unref();
  setInterval(async () => {
    try { await refreshAtlas(); await runNotificationJobs(); await flushAtlas(); }
    catch (error) { console.error('Notification delivery failed:', error.message); }
  }, 60000).unref();
}
start().catch(async (error) => {
  console.error('Startup refused:', error.message);
  await closeAtlas().catch(() => {});
  process.exitCode = 1;
});
