import { scriptNonce } from './security.js';
import { privateDescription, analyticsHead } from './seo.js';
import { LOCALITIES } from '../public/localities.js';
// Server-rendered views — shared shell + role login.

export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Bump when public/*.css or public/*.js changes — forces browsers past the 1h static cache.
export const ASSET_V = '20261215-promo-strip-v1';
let festivalTheme = '';
export function setFestivalTheme(theme) {
  festivalTheme = ['diwali', 'holi', 'navratri', 'christmas'].includes(theme) ? theme : '';
}
export const festivalAttr = () => festivalTheme ? ` data-festival="${festivalTheme}"` : '';

let promoItems = [];
export function setPromoItems(items) {
  promoItems = Array.isArray(items) ? items.filter((i) => i && i.text && i.href) : [];
}
export function promoStripHtml(customerMode = false) {
  if (!promoItems.length) return '';
  const mapHref = (href) => {
    if (!customerMode) return href;
    if (href === '/refer-and-earn') return '/customer/referrals';
    if (href === '/order') return '/customer/orders/new';
    return href;
  };
  return `<div class="pk-promo-strip" data-promo-strip role="region" aria-label="Offers and important updates"><div class="pk-promo-strip-inner">${promoItems.map((item, i) => `<a class="pk-promo-link" href="${esc(mapHref(item.href))}" ${i ? 'hidden' : ''}><span class="pk-promo-tag">${esc(item.tag || 'Offer')}</span><span class="pk-promo-msg">${esc(item.text)}</span><span class="pk-promo-cta">${esc(item.cta || 'View')} →</span></a>`).join('')}${promoItems.length > 1 ? `<button type="button" class="pk-promo-next" data-promo-next aria-label="Next offer or update">1/${promoItems.length} ›</button>` : ''}</div></div>`;
}

// Bind beside the form: uploads must not wait for deferred animation libraries.
export function uploadScript(auto = false) {
  return `<script nonce="${scriptNonce()}">(function(){
    var input=document.getElementById('doc'), form=input.form, button=form.querySelector('[type="submit"]'), label=button.querySelector('span'), status=document.getElementById('fname'), original=label.textContent, busy=false, timer;
    status.setAttribute('role','status');
    function reset(){busy=false;clearTimeout(timer);form.removeAttribute('aria-busy');button.disabled=false;label.textContent=original;status.textContent=input.files[0]?input.files[0].name:'';}
    input.addEventListener('change',function(){
      input.setCustomValidity('');
      var file=input.files[0];status.textContent=file?file.name:'';
      if(!file)return;
      if(file.size>Number(form.dataset.maxMb)*1024*1024){input.setCustomValidity('Choose a file no larger than '+form.dataset.maxMb+' MB.');input.reportValidity();return;}
      ${auto ? 'form.requestSubmit();' : ''}
    });
    form.addEventListener('submit',function(event){
      if(busy){event.preventDefault();return;}
      busy=true;form.setAttribute('aria-busy','true');button.disabled=true;label.textContent='Uploading & counting pages…';status.textContent='Your file is uploading. Your price will appear when it is ready.';
      timer=setTimeout(function(){status.textContent='Still processing your file. Keep this page open; larger PDFs or a slow connection can take a little longer.';},8000);
    });
    window.addEventListener('pageshow',function(event){if(event.persisted)reset();});
  })();</script>`;
}

export const THEME_SCRIPTS = `<script src="/security.js?v=${ASSET_V}" defer></script><script src="/vendor/motion-12.23.24.js" defer></script><script src="/design-motion.js?v=${ASSET_V}" defer></script><script src="/design-feel.js?v=${ASSET_V}" defer></script>`;
export function icon(name) {
  return `<svg class="ui-icon" width="20" height="20" aria-hidden="true"><use href="/icons.svg?v=${ASSET_V}#${name}"></use></svg>`;
}

export function greeting(name) {
  const h = new Date().getHours();
  const part = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  return `Good ${part}, ${esc(name)}`;
}

const NAVS = {
  customer: [
    ['Home', '/customer'],
    ['Print', '/customer/orders/new'],
    ['Stationery', '/stationery'],
    ['Orders', '/customer/orders'],
    ['Wallet', '/customer/wallet'],
    ['My Account', '/customer/profile'],
    ['Notifications', '/customer/notifications'],
    ['Cart', '/cart'],
    ['Refer & Earn', '/customer/referrals'],
    ['Packs', '/customer/packs']
  ],
  admin: [
    ['Dashboard', '/admin'],
    ['Orders', '/admin/orders'],
    ['Print Queue', '/admin/print-queue'],
    ['Delivery batches', '/admin/delivery'],
    ['Stationery', '/admin/catalogue'],
    ['Customers', '/admin/customers'],
    ['Notifications', '/admin/notifications'],
    ['Packs', '/admin/packs'],
    ['Referrals', '/admin/referrals'],
    ['Pricing', '/admin/pricing'],
    ['Offers', '/admin/offers'],
    ['Coupons', '/admin/coupons'],
    ['Analytics', '/admin/analytics'],
    ['Settings', '/admin/settings']
  ],
  rider: [['Delivery trips', '/rider']]
};

export const leafletHead = () => `
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">
<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js" defer></script>
<script nonce="${scriptNonce()}">
window.addEventListener('load', function () {
  if (typeof L !== 'undefined') return;
  var l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(l);
  var s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  document.head.appendChild(s);
});
</script>`;

export const DELIVERY_MAP_HEAD = `<script src="/delivery-map.js?v=${ASSET_V}" defer></script>`;

export function deliveryPicker(area = 'Vapi', point = null) {
  const zone = String(area || 'Vapi').toLowerCase();
  return `<div class="delivery-picker" data-delivery-picker data-area="${esc(area || 'Vapi')}">
    <div class="field"><label for="delivery-locality">Locality</label><select id="delivery-locality" name="localityId" ${point?.lat && point?.locationAccuracy !== 'locality' ? '' : 'required'}><option value="">Choose your locality</option>${LOCALITIES.map(l => `<option value="${l.id}" data-zone="${l.zone}" data-lat="${l.lat}" data-lng="${l.lng}" ${l.zone === zone ? '' : 'hidden disabled'} ${point?.localityId === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select><small>Delivery fee uses a locality estimate. Your full address guides the rider.</small></div>
    <button type="button" class="rowlink" data-use-location>Use current location (optional)</button>
    <p class="field-hint" data-delivery-status role="status">${point?.lat ? point.locationAccuracy === 'locality' ? 'Saved locality selected.' : 'Saved location retained.' : 'Pick your locality below — a map pin is optional.'}</p>
    <input type="hidden" name="deliveryLat" value="${point?.locationAccuracy !== 'locality' ? esc(point?.lat || '') : ''}"><input type="hidden" name="deliveryLng" value="${point?.locationAccuracy !== 'locality' ? esc(point?.lng || '') : ''}">
  </div>`;
}

export function layout({ title, user, active, body, extraCss, extraHead, focused = false, back }) {
  if (focused) return `<!DOCTYPE html><html lang="en"${festivalAttr()}><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><script src="/design-feel-boot.js?v=${ASSET_V}"></script><title>${esc(title)} — PrintKarr</title><meta name="robots" content="noindex,nofollow"><meta name="description" content="${esc(privateDescription(title))}"><meta name="theme-color" content="#14261A">${analyticsHead()}<link rel="icon" href="/favicon.ico?v=${ASSET_V}"><link rel="preload" href="/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/design.css?v=${ASSET_V}"><link rel="stylesheet" href="/customer.css?v=${ASSET_V}"><link rel="stylesheet" href="/order-flow.css?v=${ASSET_V}">${extraCss && extraCss !== '/customer.css' ? `<link rel="stylesheet" href="${extraCss}?v=${ASSET_V}">` : ''}<link rel="stylesheet" href="/site-overhaul.css?v=${ASSET_V}">
<link rel="stylesheet" href="/studio.css?v=${ASSET_V}">
<link rel="stylesheet" href="/nature-overhaul.css?v=${ASSET_V}"><link rel="stylesheet" href="/playful-system.css?v=${ASSET_V}">${extraHead || ''}<script src="/order-flow.js?v=${ASSET_V}" defer></script><script type="module" src="/print-options.js?v=${ASSET_V}"></script></head><body data-design="paper-studio" class="order-focus"><header class="order-header"><a class="order-back" href="${esc(back || (user ? '/customer' : '/'))}" aria-label="Go back">←</a><a class="pk-logo" href="/" aria-label="PrintKarr home"><img class="pk-logo-img pk-logo-dark" src="/wordmark.svg?v=${ASSET_V}" alt="PrintKarr" width="140" height="34"></a><a href="/contact">Help</a></header><main id="main" class="order-main"><script nonce="${scriptNonce()}">if(!document.head.querySelector('script[type="module"][src="/print-options.js?v=${ASSET_V}"]'))location.replace(location.href);</script>${body}</main><footer class="order-footer"><a href="/terms">Terms</a><a href="/privacy">Privacy</a></footer></body></html>`;
  const nav = NAVS[user.role] || [];
  const mobileIcons = { '/stationery': 'stack', '/customer': 'house', '/customer/orders/new': 'printer', '/customer/orders': 'receipt', '/customer/wallet': 'wallet', '/customer/profile': 'user-circle', '/customer/referrals': 'gift', '/customer/packs': 'stack', '/admin': 'squares-four', '/admin/orders': 'receipt', '/admin/print-queue': 'printer', '/admin/packs': 'stack', '/admin/referrals': 'gift', '/admin/customers': 'users', '/admin/pricing': 'tag', '/admin/coupons': 'tag', '/admin/analytics': 'chart-line-up', '/admin/settings': 'gear-six', '/cart':'stack', '/customer/notifications':'clock', '/admin/notifications':'clock', '/admin/catalogue':'stack', '/admin/delivery':'map-pin', '/rider':'map-pin' };
  const sectionLabels = user.role === 'admin' ? {'/admin':'Overview','/admin/orders':'Operations','/admin/catalogue':'Commerce','/admin/customers':'Customers'} : {'/customer':'Your Print Desk','/customer/wallet':'Your Account'};
  const primaryHrefs = {
    customer: new Set(['/customer','/customer/orders/new','/stationery','/customer/orders','/customer/wallet','/customer/referrals','/customer/profile']),
    admin: new Set(['/admin','/admin/orders','/admin/print-queue','/admin/delivery','/admin/catalogue','/admin/customers'])
  }[user.role];
  const navLink = ([label, href]) => `<a href="${href}" class="${href === active ? 'live' : ''}" ${['/customer/orders/new','/stationery','/customer/orders','/customer/profile'].includes(href) ? 'data-mobile-primary' : ''} ${href === active ? 'aria-current="page"' : ''}>${mobileIcons[href] ? `<span class="nav-icon" aria-hidden="true">${icon(mobileIcons[href])}</span>` : ''}<span>${esc(label)}</span></a>`;
  const side = nav
    .filter(([, href]) => !primaryHrefs || primaryHrefs.has(href))
    .map(([label, href]) => `${sectionLabels[href] ? '<span class="nav-section">' + sectionLabels[href] + '</span>' : ''}${navLink([label, href])}`)
    .join('') + (primaryHrefs && nav.some(([, href]) => !primaryHrefs.has(href))
      ? `<details class="snav-more"><summary><span>More tools</span>${icon('arrow-down')}</summary><div class="snav-more-list">${nav.filter(([, href]) => !primaryHrefs.has(href)).map(navLink).join('')}</div></details>`
      : '');
  const fonts = `<link rel="preload" href="/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin>`;
  const icons = `<link rel="icon" href="/favicon.ico?v=${ASSET_V}"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=${ASSET_V}"><link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=${ASSET_V}"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${ASSET_V}"><link rel="manifest" href="/site.webmanifest?v=${ASSET_V}">`;
  return `<!DOCTYPE html>
<html lang="en"${festivalAttr()}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script src="/design-feel-boot.js?v=${ASSET_V}"></script>
<title>${esc(title)} — PrintKarr</title>
<meta name="robots" content="noindex,nofollow"><meta name="description" content="${esc(privateDescription(title))}"><meta name="theme-color" content="#14261A">${analyticsHead()}
${icons}
${fonts}
<link rel="stylesheet" href="/design.css?v=${ASSET_V}">
${extraCss ? `<link rel="stylesheet" href="${extraCss}?v=${ASSET_V}">` : ''}
${extraHead || ''}
<link rel="stylesheet" href="/site-overhaul.css?v=${ASSET_V}">
<link rel="stylesheet" href="/studio.css?v=${ASSET_V}">
<link rel="stylesheet" href="/nature-overhaul.css?v=${ASSET_V}"><link rel="stylesheet" href="/playful-system.css?v=${ASSET_V}">
</head>
<body data-design="paper-studio" class="app-view app-${esc(user.role)}" data-page="${esc(active || '')}" data-notification-user="${esc(user.id)}" data-notification-role="${esc(user.role)}">
<div class="pk-page">
${user.role === 'customer' ? promoStripHtml(true) : ''}
<div id="offlineBanner" style="display:none;position:fixed;top:0;left:0;right:0;z-index:9999;background:#c2410c;color:#fff;font-size:12px;text-align:center;padding:8px;letter-spacing:.06em">You are offline. Reconnect before submitting your order.</div>
<header class="pk-header"><div class="pk-header-inner">
  <div class="workspace-brand"><a class="pk-logo" href="/${esc(user.role)}" aria-label="PrintKarr home"><img class="pk-logo-img pk-logo-dark" src="/wordmark.svg?v=${ASSET_V}" alt="PrintKarr" width="140" height="34"></a><span class="workspace-label">${({admin:'Operations',rider:'Delivery workspace'})[user.role] || 'Your print desk'}</span></div>
  <div class="pk-header-cta">
    ${['customer','admin'].includes(user.role) ? `<a class="pk-contact" href="/${esc(user.role)}/notifications">Alerts <span data-notification-count aria-label="Unread notifications">0</span></a>` : ''}
    ${user.role === 'admin' ? '<button class="pk-contact" type="button" data-notification-sound aria-pressed="false">Enable sound</button>' : ''}
    <span class="account-name"><span class="account-avatar" aria-hidden="true">${esc(user.name?.charAt(0) || 'P')}</span>${esc(user.name)}</span>
    <details class="app-account-menu"><summary>Menu</summary><div class="app-account-popover">${user.role === 'customer' ? '<a href="/stationery">Stationery</a><a href="/cart">Cart</a><a href="/customer/profile">My Account &amp; addresses</a><a href="/customer/wallet">Wallet &amp; top-up</a><a href="/customer/referrals">Refer &amp; Earn</a><a href="/customer/packs">Semester packs</a>' : nav.map(([label, href]) => `<a href="${href}">${esc(label)}</a>`).join('')}<a href="/">Visit website</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a><form method="POST" action="/logout"><button type="submit">Log out</button></form></div></details>
    <form method="POST" action="/logout" style="display:inline"><button class="pk-contact" type="submit">Log out</button></form>
  </div>
</div></header>
<div class="app-workspace"><aside class="app-sidebar"><a class="workspace-sidebar-brand" href="/${esc(user.role)}" aria-label="PrintKarr workspace">PrintKarr<span>.</span></a><p class="workspace-edition">${({admin:'THE OPERATIONS DESK',rider:'THE DELIVERY DESK'})[user.role] || 'YOUR PERSONAL PRINT DESK'}</p><nav class="snav" aria-label="Workspace">${side}</nav><a class="sidebar-print btn loud" href="${user.role === 'customer' ? '/customer/orders/new' : '/' + user.role}">${icon(user.role === 'customer' ? 'upload-simple' : 'squares-four')}${user.role === 'customer' ? 'New print' : 'Open workspace'}</a><a class="rowlink sidebar-website" href="/">Visit website ${icon('arrow-up-right')}</a></aside><main id="main" class="main"><div class="workspace-breadcrumb"><a href="/${esc(user.role)}">${({admin:'Operations',rider:'Delivery workspace'})[user.role] || 'Your print desk'}</a><span aria-hidden="true">/</span><span>${esc(title)}</span></div><div class="workspace-content">${body}</div></main></div>
<footer class="workspace-footer"><span>PrintKarr · ${({admin:'Operations',rider:'Delivery workspace'})[user.role] || 'Your everyday print desk'}</span><nav aria-label="Workspace help"><a href="/">Visit website ↗</a><a href="/contact">Help</a><a href="/privacy">Privacy</a><button type="button" class="cookie-preferences" data-cookie-settings>Cookies</button></nav></footer>
</div>

<div class="pk-cart-strip" id="cartStrip" aria-live="polite" aria-label="Cart summary">
  <div class="pk-cart-strip-info">
    <span class="pk-cart-strip-count" id="cartStripCount">0 items</span>
    <span class="pk-cart-strip-price" id="cartStripPrice"></span>
  </div>
  <a href="/cart" class="pk-cart-strip-cta">View Cart &rarr;</a>
</div>
<div class="toast" id="toast"></div>
${THEME_SCRIPTS}<script src="/shell.js?v=${ASSET_V}" defer></script>
<script src="/notifications.js?v=${ASSET_V}" defer></script>
<script nonce="${scriptNonce()}">(function(){const b=document.getElementById('offlineBanner');function upd(){b.style.display=navigator.onLine?'none':'block';}window.addEventListener('online',upd);window.addEventListener('offline',upd);upd();})();</script>
</body>
</html>`;
}

export function roleHome(user) {
  const next =
    user.role === 'customer'
      ? 'Ordering, tracking and wallet — upload, choose delivery and track your prints.'
      : 'Queue, print console and pricing — your delivery operations desk.';
  const ctas =
    user.role === 'customer'
      ? `<a class="btn loud big" href="/customer/orders"><span>+ New Print Order</span></a>`
      : `<a class="btn loud big" href="/admin/orders"><span>Open order queue</span></a>`;
  return layout({
    title: 'Dashboard',
    user,
    active: `/${user.role}`,
    body: `
      <p class="eyebrow rv">Dashboard</p>
      <h1 class="display rv" style="font-size:clamp(2.2rem,6vw,4.4rem)">${greeting(user.name).replace(/, ([^,]+)$/, ', <em>$1</em>')}</h1>
      <p class="muted rv" style="margin:12px 0 22px;max-width:52ch">${esc(next)}</p>
      <div class="rv">${ctas}</div>
      <div class="grid c3" style="margin-top:22px">
        <div class="card rv" style="background:var(--pale)"><div class="stat"><div class="v">Live</div><div class="k">Auth + shell · online</div></div></div>
        <div class="card rv"><div class="stat"><div class="v" style="font-size:1.4rem">${esc(user.role)}</div><div class="k">Signed in as ${esc(user.email)}</div></div></div>
        <div class="card ink rv"><div class="stat"><div class="v"><em>24/7</em></div><div class="k">Online ordering</div></div></div>
      </div>`
  });
}

export function stubPage(user, active, title, phaseNote) {
  return layout({
    title,
    user,
    active,
    body: `
      <p class="eyebrow rv">${esc(title)}</p>
      <h1 class="display rv" style="font-size:clamp(2rem,6vw,4rem)">On the press.<br><em>${esc(phaseNote)}</em></h1>
      <p class="muted rv" style="margin:12px 0 22px">This screen is part of the upcoming phase. The shell, session and nav are already live.</p>
      <a class="btn solid rv" href="/${esc(user.role)}"><span>← Back to dashboard</span></a>`
  });
}

export function pkPublicHead(title) {
  return `<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)} — PrintKarr</title>
<meta name="robots" content="noindex,nofollow"><meta name="description" content="${esc(privateDescription(title))}"><meta name="theme-color" content="#14261A">${analyticsHead()}
<link rel="icon" href="/favicon.ico?v=${ASSET_V}">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=${ASSET_V}">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=${ASSET_V}">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${ASSET_V}">
<link rel="manifest" href="/site.webmanifest?v=${ASSET_V}">
<link rel="preload" href="/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<script src="/design-feel-boot.js?v=${ASSET_V}"></script>
<link rel="stylesheet" href="/design.css?v=${ASSET_V}">
<link rel="stylesheet" href="/login.css?v=${ASSET_V}">
<link rel="stylesheet" href="/site-overhaul.css?v=${ASSET_V}">
<link rel="stylesheet" href="/studio.css?v=${ASSET_V}">
<link rel="stylesheet" href="/nature-overhaul.css?v=${ASSET_V}"><link rel="stylesheet" href="/playful-system.css?v=${ASSET_V}">`;
}

export function pkPublicHeader(active = '') {
  const primary = [['/order', 'Print desk'], ['/stationery', 'Stationery'], ['/printing-prices', 'Pricing'], ['/refer-and-earn', 'Refer & Earn'], ['/how-it-works', 'How it works']];
  const mobile = [['/order', 'Start a print'], ['/cart', 'Cart'], ['/customer/wallet', 'Wallet / Top-up'], ['/refer-and-earn', 'Refer & Earn'], ['/customer/referrals', 'My Referral Tracker'], ['/customer/profile', 'My Account'], ['/customer/orders', 'My Orders'], ...primary.filter(([h]) => h !== '/refer-and-earn'), ['/customer/packs', 'Semester packs'], ['/about', 'About'], ['/contact', 'Contact'], ['/blogs', 'Journal']];
  return `${promoStripHtml(false)}<header class="site-header"><div class="site-header-inner">
    <a class="pk-logo" href="/" aria-label="PrintKarr home"><img class="pk-logo-img pk-logo-dark" src="/wordmark.svg?v=${ASSET_V}" alt="PrintKarr" width="140" height="34"></a>
    <nav class="site-links" aria-label="Primary">${primary.map(([href, label]) => `<a href="${href}" ${href === active ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    <nav class="header-actions" aria-label="Your account"><a href="/cart" class="account-link">Cart</a><a href="/customer/wallet" class="header-wallet" aria-label="Wallet &amp; top-up">${icon('wallet')}<span>Wallet</span></a><a href="/customer/profile" class="account-link">My Account</a><a href="/order" class="btn loud">Start a print ${icon('arrow-up-right')}</a></nav>
    <details class="mobile-menu"><summary aria-label="Open navigation">Menu ${icon('arrow-down')}</summary><nav aria-label="Mobile navigation">${mobile.map(([href, label]) => `<a href="${href}" ${href === active ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav></details>
  </div></header><nav class="customer-mobile-nav" aria-label="Customer pages">${[['/order', 'Print', 'printer'], ['/stationery', 'Stationery', 'stack'], ['/customer/orders', 'Orders', 'receipt'], ['/customer/profile', 'My Account', 'user-circle']].map(([href, label, glyph]) => `<a href="${href}" ${href === active ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span></a>`).join('')}</nav>`;
}

export function pkPublicFooter() {
  return `<footer class="pk-footer"><div class="pk-footer-grid">
  <div><a class="pk-logo" href="/" aria-label="PrintKarr home"><img class="pk-logo-img pk-logo-white" src="/images/printkarr-logo.png" alt="Printkarr.in" width="140" height="24"><img class="pk-logo-img pk-logo-dark" src="/images/printkarr-logo-dark.png" alt="Printkarr.in" width="140" height="24"></a>
    <p class="muted" style="margin-top:16px;max-width:24rem;font-size:14px;line-height:1.6">Order prints online any time. Delivery across Vapi, Sarigam, Bhilad and Daman, with timing confirmed at checkout. School and college handover across supported local coverage.</p>
    </div>
  <div><h4>PrintKarr</h4><ul><li><a href="/printing-in-vapi">Printing in Vapi</a></li><li><a href="/printing-in-daman">Printing in Daman</a></li><li><a href="/printing-prices">Printing prices</a></li><li><a href="/how-it-works">How it works</a></li><li><a href="/about">Built in Vapi</a></li><li><a href="/blogs">Stories</a></li><li><a href="/contact">Contact</a></li></ul></div>
  <div><h4>Your print desk</h4><ul><li><a href="/order">Start a print</a></li><li><a href="/stationery">Shop stationery</a></li><li><a href="/refer-and-earn">Refer &amp; Earn</a></li><li><a href="/customer/orders">Track your order</a></li><li><a href="/customer/wallet">Wallet / Top-up</a></li><li><a href="/customer/profile">My Account</a></li><li><a href="mailto:team@printkarr.in">team@printkarr.in</a></li></ul></div>
</div><div class="footer-wordmark" aria-hidden="true">PrintKarr.</div><div class="pk-footer-bottom"><p>© ${new Date().getFullYear()} PrintKarr · PrintKarr Technologies Private Limited</p><div style="display:flex;gap:16px"><a href="/terms">Terms &amp; Conditions</a><a href="/privacy">Privacy Policy</a><button class="cookie-preferences" type="button" data-cookie-settings>Cookie preferences</button></div></div></footer>`;
}

export function loginPage(error, googleOn) {
  return `<!DOCTYPE html>
<html lang="en"${festivalAttr()}>
<head>${pkPublicHead('Sign in')}<link rel="stylesheet" href="/quick.css?v=${ASSET_V}"></head>
<body data-design="paper-studio" class="signin-site qk-signin"><div class="pk-page">
${pkPublicHeader()}
<main class="login-wrap customer-signin" id="main"><section class="signin-panel"><p class="eyebrow">YOUR EVERYDAY PRINT DESK</p>
  <h1 class="display rv">Your <em>print desk.</em></h1>
  <p class="muted rv signin-description">Sign in with Google to print, shop stationery, track orders and pay — one saved account, no passwords.</p>
  ${error ? `<p class="login-err" role="alert">${esc(error)}</p>` : ''}
  ${googleOn ? `<a class="login-google" href="/auth/google"><img src="/icons/google.png" width="20" height="20" alt="">Continue with Google</a>` : '<p class="login-err" role="status">Google sign-in is temporarily unavailable. Please try again later.</p>'}
  <p class="signin-note">Only Google sign-in. Your name, mobile and address are saved once, at sign-in.</p>
</section><aside class="signin-visual"><span class="signin-sticker">YOUR NEXT GREAT PRINT</span><img src="/images/paper-studio-hero.webp" width="1100" height="733" alt="Illustrated printer, fresh pages and colourful stationery"><h2>Good to have you<br>at the print desk.</h2><p>School, college, home or office.<br>Prints and stationery, delivered locally.</p></aside>
</main>
${pkPublicFooter()}
</div>
${THEME_SCRIPTS}<script src="/shell.js?v=${ASSET_V}" defer></script>
</body></html>`;
}

// One-time profile capture directly after Google sign-in. Orders never ask for
// name, mobile or address again — checkout reuses the saved default address.
export function completeProfilePage(user, error = null, next = '/customer', localities = []) {
  const phone = String(user.phone || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const zoneName = { vapi: 'Vapi', daman: 'Daman', sarigam: 'Sarigam', bhilad: 'Bhilad' };
  const groups = ['vapi', 'daman', 'sarigam', 'bhilad'].map((zone) => [zone, localities.filter((l) => l.zone === zone)]).filter(([, list]) => list.length);
  return `<!DOCTYPE html>
<html lang="en"${festivalAttr()}>
<head>${pkPublicHead('Finish your account')}<link rel="stylesheet" href="/quick.css?v=${ASSET_V}"></head>
<body data-design="paper-studio" class="signin-site qk-signin"><div class="pk-page">
${pkPublicHeader()}
<main class="qk-onboard" id="main">
  <section class="qk-onboard-card">
    <p class="eyebrow">GOOGLE SIGN-IN COMPLETE</p>
    <h1 class="display">Finish your <em>print desk.</em></h1>
    <p class="qk-muted">We save your name, mobile and delivery address once. Every print and stationery order after this uses them automatically.</p>
    <p class="qk-account"><img src="/icons/google.png" width="16" height="16" alt=""> ${esc(user.email || '')}</p>
    ${error ? `<p class="login-err" role="alert">${esc(error)}</p>` : ''}
    <form class="qk-form" method="POST" action="/account/complete">
      <input type="hidden" name="next" value="${esc(next)}">
      <label>Full name<input name="name" value="${esc(user.name || '')}" required maxlength="60" autocomplete="name"></label>
      <label>Mobile number<input name="phone" type="tel" inputmode="tel" value="${esc(phone)}" required maxlength="20" autocomplete="tel" placeholder="10-digit mobile"></label>
      <label>Delivery address<input name="address" required maxlength="200" autocomplete="street-address" placeholder="Flat / room, building and street"></label>
      <div class="qk-form-row">
        <label>Locality<select name="localityId" required><option value="">Choose your locality</option>${groups.map(([zone, list]) => `<optgroup label="${zoneName[zone]}">${list.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
        <label>PIN code<input name="pin" required inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6" autocomplete="postal-code" placeholder="396191"></label>
      </div>
      <label>Landmark (optional)<input name="landmark" maxlength="100" placeholder="Near the school gate, opposite…"></label>
      <button class="qk-primary" type="submit">Save &amp; start printing →</button>
      <p class="qk-note">Saved for next time. Change it anytime in My Account &amp; addresses.</p>
    </form>
  </section>
</main>
${pkPublicFooter()}
</div>
${THEME_SCRIPTS}<script src="/shell.js?v=${ASSET_V}" defer></script>
</body></html>`;
}

export function loginOtpPage(email, demoCode, mailError, error) {
  const sentNote = demoCode
    ? (mailError
      ? `<div class="card rv" style="margin-top:14px;background:var(--pale)"><b>Couldn't email the code (${esc(mailError)}) — use this one: ${esc(demoCode)}</b></div>`
      : `<div class="card rv" style="margin-top:14px;background:var(--pale)"><b>Email delivery isn't set up on this server yet — your code is ${esc(demoCode)}</b></div>`)
    : `<p class="muted rv" style="margin-top:10px;font-size:13px">Sent to ${esc(email)} just now — check your inbox &amp; spam.</p>`;
  return `<!DOCTYPE html>
<html lang="en"${festivalAttr()}>
<head>
${pkPublicHead('Enter code')}
</head>
<body data-design="paper-studio" class="signin-site"><div class="pk-page">
${pkPublicHeader()}
<main id="main" class="login-wrap" style="max-width:560px">
  <span class="pill rv">Customer login · ${esc(email)}</span>
  <h1 class="display rv" style="font-size:clamp(2rem,6vw,3.4rem);margin-top:16px">The 6-digit<br><em>code.</em></h1>
  ${sentNote}
  ${error ? `<p class="login-err rv" role="alert">${esc(error)}</p>` : ''}
  <form class="card rv" style="margin-top:14px" method="POST" action="/login/code-verify">
    <input type="hidden" name="email" value="${esc(email)}">
    <div class="field"><label for="cc">Code</label><input id="cc" name="code" required inputmode="numeric" autocomplete="one-time-code" placeholder="••••••" maxlength="6" style="font-size:1.6rem;letter-spacing:.4em;text-align:center"></div>
    <button class="btn loud big" type="submit" style="width:100%"><span>Sign in →</span></button>
  </form>
  <p class="muted rv" style="font-size:12px;margin-top:12px"><a class="rowlink" href="/login">← Back to login</a></p>
</main>
${pkPublicFooter()}
</div>
<div class="pk-cart-strip" id="cartStrip" aria-live="polite" aria-label="Cart summary">
  <div class="pk-cart-strip-info">
    <span class="pk-cart-strip-count" id="cartStripCount">0 items</span>
    <span class="pk-cart-strip-price" id="cartStripPrice"></span>
  </div>
  <a href="/cart" class="pk-cart-strip-cta">View Cart &rarr;</a>
</div>
<div class="toast" id="toast"></div>
${THEME_SCRIPTS}<script src="/shell.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}

export function staffLoginPage(role, error, googleOn = false) {
  const title = role === 'rider' ? 'Delivery rider' : 'Shop admin';
  const action = '/' + role + '/login';
  const ssoOnly = role === 'admin' && googleOn;
  return `<!DOCTYPE html>
<html lang="en"${festivalAttr()}>
<head>
${pkPublicHead(title + ' login')}
</head>
<body data-design="paper-studio" class="signin-site"><div class="pk-page">
${pkPublicHeader()}
<main id="main" class="login-wrap" style="max-width:560px">
  <span class="pill rv">Staff access</span>
  <h1 class="display rv" style="font-size:clamp(2rem,6vw,3.6rem);margin-top:16px">${title}<br><em>login.</em></h1>
  ${error ? `<p class="login-err rv" role="alert">${esc(error)}</p>` : ''}
  ${ssoOnly ? `<a class="login-google rv" style="margin-top:18px" href="/auth/google?for=admin"><img src="/icons/google.png" width="20" height="20" alt="">Continue with Google</a><p class="signin-note rv" style="margin-top:14px">Google SSO only · authorized for <strong>printkarrvapi@gmail.com</strong>.</p>` : `<form class="login-form rv" style="margin-top:18px" method="POST" action="${action}">
    <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" required autocomplete="username"></div>
    <div class="field"><label for="password">Password</label><input id="password" name="password" type="password" required autocomplete="current-password"></div>
    <button class="btn loud big" type="submit" style="width:100%"><span>Sign in →</span></button>
  </form>`}
  <p class="muted rv" style="font-size:12px;margin-top:12px">Customer? <a class="rowlink" href="/login">Customer login</a></p>
</main>
${pkPublicFooter()}
</div>
<div class="pk-cart-strip" id="cartStrip" aria-live="polite" aria-label="Cart summary">
  <div class="pk-cart-strip-info">
    <span class="pk-cart-strip-count" id="cartStripCount">0 items</span>
    <span class="pk-cart-strip-price" id="cartStripPrice"></span>
  </div>
  <a href="/cart" class="pk-cart-strip-cta">View Cart &rarr;</a>
</div>
<div class="toast" id="toast"></div>
${THEME_SCRIPTS}<script src="/shell.js?v=${ASSET_V}" defer></script>
</body>
</html>`;
}
