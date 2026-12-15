// Referral views — customer Refer & Earn tracker + admin referrals console.
import { layout, esc, icon } from './views.js';
import { offerActive, describePrintOffer } from '../public/print-pricing.js';

const rs = (n) => '₹' + (Math.round(n * 100) / 100);

export function activeOfferBannerText(pricing) {
  const offer = (pricing?.printOffers || []).find((o) => offerActive(o));
  if (!offer) return '';
  const summary = offer.tagline || describePrintOffer(offer);
  return offer.endsOn ? `${summary} · valid till ${offer.endsOn}` : summary;
}

function stepItem(done, active, label) {
  const cls = done ? 'done' : active ? 'now' : '';
  return `<li class="${cls}">${icon(done ? 'check' : active ? 'arrow-right' : 'clock')}<span>${esc(label)}</span></li>`;
}

export function referralsPage(user, { cfg, code, stats, credit, cash, payouts, shareText, progress, myStatus, origin = 'https://printkarr.in' }) {
  const prog = progress || {
    joined: stats?.joined || 0,
    qualified: stats?.qualified || 0,
    earned: stats?.earned || 0,
    monthEarned: 0,
    monthlyCap: cfg.monthlyCap || 500,
    tier: (stats?.qualified || 0) >= 5 ? 'Print Ambassador' : (stats?.qualified || 0) >= 3 ? 'Campus Circle' : (stats?.qualified || 0) >= 1 ? 'Active Sharer' : 'Starter',
    nextMilestone: (cfg.milestones || []).find((m) => (stats?.qualified || 0) < m.n) || null,
    friends: []
  };
  const inviteUrl = `${origin}/r/${encodeURIComponent(code)}`;
  const waShare = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const stages = cfg.repeatStages || [];

  const ms = (cfg.milestones || []).map((m) => {
    const hit = prog.qualified >= m.n;
    const left = Math.max(0, m.n - prog.qualified);
    return `<div style="margin-bottom:12px">
      <div class="sumrow"><span>${hit ? 'Unlocked' : `${left} friend${left === 1 ? '' : 's'} to go`} · ${m.n} qualified referrals</span><span class="ref-num"><strong>+${rs(m.bonus)} print credit</strong></span></div>
      <progress class="pk-progress" value="${Math.min(m.n, prog.qualified)}" max="${m.n}" aria-label="${m.n} referrals milestone"></progress>
    </div>`;
  }).join('');

  const friendRows = prog.friends.map((f) => {
    const s1 = true;
    const s2 = f.toppedUp;
    const s3 = f.status === 'qualified' || f.status === 'capped';
    const s4 = f.repeatAwarded.length > 0;
    const nextHint = !s2
      ? `Waiting for ${f.name} to add ${rs(f.minTopup)}+ to wallet`
      : !s3
        ? `Wallet funded · waiting for 1st delivered paid print`
        : f.nextStage
          ? `Next bonus at print #${f.nextStage.orderN} (${rs(f.nextStage.minOrder)}+): +${rs(f.nextStage.referrerBonus)} you, +${rs(f.nextStage.friendBonus)} ${f.name}`
          : 'All referral stages completed';
    const reminderText = !s2
      ? `Hey ${f.name}, PrintKarr pe mera link use karke ₹${f.minTopup}+ wallet top-up aur 1st print complete karoge toh tumhe ₹${cfg.friendOff} print credit milega: ${inviteUrl}`
      : `Hey ${f.name}, tumhara PrintKarr wallet ready hai — apna 1st print order complete hote hi ₹${cfg.friendOff} bonus credit unlock ho jayega: ${origin}/customer/orders/new`;
    return `<article class="ref-friend">
      <div class="ref-friend-head">
        <div><strong>${esc(f.name)}</strong><p class="ref-kicker">${esc(nextHint)}</p></div>
        <span class="ref-friend-earned">+${rs(f.earnedFromFriend)} earned</span>
      </div>
      <ol class="ref-track" aria-label="Progress for ${esc(f.name)}">
        ${stepItem(s1, false, 'Joined link')}
        ${stepItem(s2, !s2, `Wallet ${rs(f.minTopup)}+`)}
        ${stepItem(s3, s2 && !s3, '1st print delivered')}
        ${stepItem(s4, s3 && !s4 && stages.length > 0, s4 ? `${f.deliveredOrders} prints done` : 'Repeat prints')}
      </ol>
      ${!s3 ? `<div class="action-row" style="margin:0"><a class="rowlink" href="https://wa.me/?text=${encodeURIComponent(reminderText)}" target="_blank" rel="noopener">Send reminder on WhatsApp ${icon('arrow-up-right')}</a></div>` : ''}
    </article>`;
  }).join('');

  const myTracker = myStatus ? `<section class="card" style="margin-bottom:24px" aria-labelledby="my-invite-title">
    <div class="ref-tier-head">
      <div><p class="ref-kicker">Your invite progress</p><h2 id="my-invite-title" style="margin:4px 0 0">Invited by ${esc(myStatus.referrerName)} (${esc(myStatus.code)})</h2></div>
      <span class="ref-friend-earned">${myStatus.earned > 0 ? `${rs(myStatus.earned)} unlocked` : `${rs(myStatus.friendCredit)} waiting`}</span>
    </div>
    <ol class="ref-track" aria-label="Your referral checklist">
      ${stepItem(true, false, 'Invite linked')}
      ${stepItem(myStatus.toppedUp, !myStatus.toppedUp, `Top up ${rs(myStatus.minTopup)}+`)}
      ${stepItem(myStatus.status === 'qualified' || myStatus.status === 'capped', myStatus.toppedUp && myStatus.status === 'pending', `1st print (${rs(myStatus.friendCredit)})`)}
      ${stepItem(myStatus.deliveredOrders >= 2, myStatus.status === 'qualified' && !!myStatus.nextStage, myStatus.nextStage ? `Print #${myStatus.nextStage.orderN} (+${rs(myStatus.nextStage.friendBonus)})` : 'All bonuses unlocked')}
    </ol>
    ${!myStatus.toppedUp ? `<div class="action-row" style="margin-top:12px"><a class="btn sun" href="/customer/wallet">Top up ${rs(myStatus.minTopup)}+ to unlock</a></div>` : myStatus.status === 'pending' ? `<div class="action-row" style="margin-top:12px"><a class="btn sun" href="/customer/orders/new">Place your 1st print</a></div>` : ''}
  </section>` : '';

  const rows = payouts.map((p) =>
    `<div class="sumrow"><span>${rs(p.amount)} to ${esc(p.upiId)} · ${esc(p.status)}${p.decidedAt ? ` · ${esc(new Date(p.decidedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }))}` : ''}</span></div>`
  ).join('') || '<p class="muted">No withdrawals yet</p>';

  return layout({
    title: 'Refer & Earn',
    user,
    extraCss: '/customer.css',
    active: '/customer/referrals',
    body: `<div class="page-heading">
      <p class="ref-kicker">Print sharing and rewards</p>
      <h1>Share PrintKarr.<br><em>Earn print credit together.</em></h1>
      <p>Share your invite link with friends and family. Every stage pays out as spendable print credit after a real wallet top-up and delivered print order.</p>
    </div>
    ${myTracker}
    <div class="referral-layout">
      <section class="card ref-pass" aria-labelledby="invite-pass-title">
        <div class="ref-tier-head">
          <p class="ref-kicker" id="invite-pass-title">Your referral code and invite link</p>
          <span class="ref-tier-badge">${icon('users')} <span>${esc(prog.tier)}</span></span>
        </div>
        <p class="referral-code ref-num" id="ref-code-val" style="margin:0">${esc(code)}</p>
        <div class="ref-link-box"><span id="ref-link-val">${esc(inviteUrl)}</span></div>
        <div class="action-row" style="margin:0">
          <span class="copy-wrap">
            <button class="btn" type="button" data-copy-target="ref-link-val" data-copy-label="Invite link copied">Copy invite link</button>
            <button class="btn ghost" type="button" data-copy-code="${esc(code)}" data-copy-label="Code copied">Copy code</button>
            <span class="copy-status" role="status"></span>
          </span>
          <a class="btn loud" href="${waShare}" target="_blank" rel="noopener">Share on WhatsApp ${icon('arrow-up-right')}</a>
        </div>
        <p class="field-hint" style="margin:0">Friends who open your link have the invite saved automatically when they sign in with Google, top up their wallet, or order.</p>
      </section>
      <section class="card" aria-labelledby="how-earn-title">
        <h2 id="how-earn-title" style="margin-top:0">Gradual reward ladder</h2>
        <table class="ref-stage-table">
          <thead><tr><th>Milestone</th><th>Requirement</th><th>Friend</th><th>You</th></tr></thead>
          <tbody>
            <tr><td>1st print</td><td>Wallet ${rs(cfg.minTopup ?? 99)}+ top-up &amp; 1st delivered print</td><td>+${rs(cfg.friendOff)}</td><td>+${rs(cfg.referrerCredit)}</td></tr>
            ${stages.map((s) => `<tr><td>Print #${s.orderN}</td><td>Delivered print of ${rs(s.minOrder)}+</td><td>+${rs(s.friendBonus)}</td><td>+${rs(s.referrerBonus)}</td></tr>`).join('')}
          </tbody>
        </table>
        <p class="field-hint" style="margin-top:16px">Rewards arrive as non-withdrawable print credit after delivery is completed. Monthly limit per account: ${rs(cfg.monthlyCap)}.</p>
      </section>
    </div>

    <h2 class="h-sec">Your progress</h2>
    <div class="grid c3">
      <section class="card stat"><div class="v ref-num">${prog.joined}</div><div class="k">Friends joined</div></section>
      <section class="card stat"><div class="v ref-num">${prog.qualified}</div><div class="k">Qualified referrals</div></section>
      <section class="card stat"><div class="v ref-num">${rs(prog.earned)}</div><div class="k">Print credit earned</div></section>
    </div>

    <div class="grid c2" style="margin-top:20px">
      <section class="card" aria-labelledby="milestones-title">
        <h2 id="milestones-title" style="margin-top:0">Milestone bonuses</h2>
        ${ms || '<p class="muted">No extra milestones at the moment</p>'}
        <div class="sumrow" style="margin-top:8px"><span>This month vs cap</span><span class="ref-num">${rs(prog.monthEarned)} / ${rs(prog.monthlyCap)}</span></div>
        <progress class="pk-progress" value="${Math.min(prog.monthlyCap, prog.monthEarned)}" max="${Math.max(1, prog.monthlyCap)}" aria-label="Monthly referral cap"></progress>
        <p class="field-hint">Print wallet balance: <span class="ref-num">${rs(credit.balance)}</span></p>
      </section>
      <section class="card" aria-labelledby="tracker-title">
        <h2 id="tracker-title" style="margin-top:0">Friends and family tracker</h2>
        ${friendRows ? `<div class="ref-friends">${friendRows}</div>` : '<p class="muted">Share your invite link above. Once someone signs in through your link, each step from wallet recharge to repeat prints appears here.</p>'}
      </section>
    </div>

    ${cash.balance > 0 || payouts.length ? `<section class="card" style="margin-top:24px"><h2>Previous cash earnings · ${rs(cash.balance)}</h2>${cash.balance >= cfg.minWithdrawal ? `<form method="POST" action="/customer/referrals/withdraw" class="pack-payment"><div class="field"><label for="referral-upi">UPI ID or mobile number</label><input id="referral-upi" name="upiId" required maxlength="60" placeholder="name@upi"></div><div class="field"><label for="referral-amount">Amount · minimum ${rs(cfg.minWithdrawal)}</label><input id="referral-amount" name="amount" type="number" min="1" max="${cash.balance}" value="${Math.min(cash.balance, cfg.minWithdrawal)}" required></div><button class="btn loud" type="submit">Request withdrawal</button></form>` : ''}${rows}</section>` : ''}`
  });
}

export function adminReferralsPage(user, { cfg, referrals, users, payouts }) {
  const name = (id) => (users.find((u) => u.id === id) || {}).name || id;
  const rtrs = referrals.map((r) =>
    `<tr><td class="mono">${esc(r.code)}</td><td>${esc(name(r.referrerId))}</td><td>${esc(name(r.refereeId))}</td>
     <td>${r.sourceKind === 'pack' ? 'pack ' : r.sourceKind === 'topup' ? 'top-up ' : r.sourceKind === 'link' ? 'link ' : ''}<span class="mono">${esc(r.orderId || r.sourceId || '')}</span></td><td>${esc(r.status)}${(r.repeatAwarded || []).length ? ` · repeat #${r.repeatAwarded.join(', #')}` : ''}</td><td class="ref-num"><b>${rs((r.friendCredit ?? r.friendDiscount ?? 0) + (r.friendRepeatEarned || 0))}</b></td></tr>`
  ).join('') || `<tr><td colspan="6" class="muted">No referrals yet.</td></tr>`;
  const ptrs = payouts.map((p) =>
    `<tr><td class="mono">${esc(p.id)}</td><td>${esc(name(p.customerId))}</td><td><b>${rs(p.amount)}</b></td>
     <td class="mono">${esc(p.upiId)}</td><td>${esc(p.status)}</td>
     <td>${p.status === 'requested'
       ? `<form method="POST" action="/admin/referrals/payouts/${esc(p.id)}/pay" style="display:inline"><button class="rowlink" type="submit">mark paid</button></form> · <form method="POST" action="/admin/referrals/payouts/${esc(p.id)}/reject" style="display:inline"><button class="rowlink" type="submit">reject</button></form>`
       : `<span class="mono" style="font-size:11px">${esc(p.decidedAt || '')}</span>`}</td></tr>`
  ).join('') || `<tr><td colspan="6" class="muted">No withdrawals requested.</td></tr>`;
  const num = (k, label) => `<div class="field"><label for="rf-${k}">${label}</label><input id="rf-${k}" name="${k}" type="number" min="0" value="${cfg[k]}"></div>`;
  const repeatStr = (cfg.repeatStages || []).map((s) => `${s.orderN}:${s.minOrder}:${s.friendBonus}:${s.referrerBonus}`).join(', ');
  return layout({
    title: 'Referrals', user, extraCss: '/customer.css', active: '/admin/referrals',
    body: `
    <div class="page-heading"><p class="eyebrow rv">Referrals · give ${rs(cfg.friendOff)} credit, get ${rs(cfg.referrerCredit)} print credit</p>
    <h1 class="display rv">Paid by <em>word of mouth.</em></h1></div>
    <form class="card rv" style="margin-top:18px" method="POST" action="/admin/referrals/config">
      <p class="eyebrow">Offer settings</p>
      <label class="pick" style="margin:10px 0"><input type="checkbox" name="enabled" value="1" ${cfg.enabled ? 'checked' : ''}> Program live</label>
      <div class="grid c3">${num('friendOff', 'Friend credit ₹')}${num('minTopup', 'Required wallet top-up ₹')}${num('friendMinOrder', 'First paid order minimum ₹')}</div>
      <div class="grid c3">${num('referrerCredit', 'Referrer print credit ₹')}${num('minWithdrawal', 'Previous cash withdrawal minimum ₹')}${num('monthlyCap', 'Monthly cap ₹/person')}</div>
      <div class="grid c2">
        <div class="field"><label for="milestones">Friend-count milestones (count:bonus)</label><input id="milestones" name="milestones" value="${cfg.milestones.map((m) => `${m.n}:${m.bonus}`).join(', ')}"><small class="field-hint">Example: 3:50, 5:100. Leave blank to disable milestones.</small></div>
        <div class="field"><label for="repeatStages">Gradual repeat-print stages (orderN:minOrder:friend₹:referrer₹)</label><input id="repeatStages" name="repeatStages" value="${esc(repeatStr)}"><small class="field-hint">Example: 2:49:10:10, 3:49:15:15, 5:49:20:20. Leave blank to disable repeat rewards.</small></div>
      </div>
      <button class="btn loud" type="submit"><span>Save →</span></button>
    </form>
    <h2 class="h-sec rv">Previous cash payouts — pay from your UPI app, then mark paid</h2>
    <div class="tblwrap rv"><table class="tbl"><thead><tr><th>ID</th><th>Student</th><th>₹</th><th>UPI</th><th>Status</th><th></th></tr></thead><tbody>${ptrs}</tbody></table></div>
    <h2 class="h-sec rv">Referrals</h2>
    <div class="tblwrap rv"><table class="tbl"><thead><tr><th>Code</th><th>Referrer</th><th>Friend</th><th>Source</th><th>Status</th><th>Friend credit</th></tr></thead><tbody>${rtrs}</tbody></table></div>`
  });
}

export function sharePromptDialog({
  id = 'pk-share-prompt',
  promptKey = 'share',
  autoOpen = false,
  kind = 'order',
  share = {},
  activeOfferText = '',
  ctaHref = '/customer/orders/new',
  ctaLabel = 'Start another print'
} = {}) {
  if (share?.enabled === false) return '';
  const friendOff = share?.friendOff ?? 20;
  const minTopup = share?.minTopup ?? 99;
  const referrerCredit = share?.referrerCredit ?? 25;
  const repeatTotal = share?.repeatReferrerTotal ?? 45;
  const code = share?.code || '';
  const shareUrl = share?.url || 'https://printkarr.in/refer-and-earn';
  const isPublic = kind === 'public';
  const kicker = kind === 'purchase' || kind === 'order'
    ? 'Order confirmed · Share & earn'
    : kind === 'wallet'
      ? 'Wallet loaded · Share with friends'
      : 'Print offer · Share & save';
  const heading = isPublic
    ? (activeOfferText ? 'Claim today’s print deal.<br><em>Give ' + rs(friendOff) + ' to friends.</em>' : 'Print smarter.<br><em>Share &amp; earn print credit.</em>')
    : 'Share the print desk.<br><em>Earn ' + rs(referrerCredit + repeatTotal) + ' per friend.</em>';
  const desc = code
    ? `Send your personal link. Your friend gets ${rs(friendOff)} after a ${rs(minTopup)}+ wallet top-up and 1st delivered print, and you earn ${rs(referrerCredit)} plus up to ${rs(repeatTotal)} across repeat orders.`
    : `Order prints in Vapi and Daman directly online, or sign in to share a personal invite link worth ${rs(friendOff)} for friends and up to ${rs(referrerCredit + repeatTotal)} for you.`;
  const message = code
    ? `PrintKarr pe notes ya PDFs print karwa rahe ho?${activeOfferText ? ' Abhi ' + activeOfferText + ' chal raha hai.' : ''} Mere invite link se join karo (${shareUrl}): ₹${minTopup}+ wallet top-up + 1st print par tumhe ₹${friendOff} extra print credit milega.`
    : `PrintKarr pe notes ya PDFs print karwa rahe ho?${activeOfferText ? ' Abhi ' + activeOfferText + ' chal raha hai.' : ''} Rates aur delivery check karo: ${shareUrl}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(message)}`;
  const urlInputId = `${id}-url`;

  return `<dialog class="wallet-prompt pk-share-dialog" id="${esc(id)}" closedby="any" data-share-prompt data-prompt-key="${esc(promptKey)}" ${autoOpen ? 'data-auto-open="once"' : ''} aria-labelledby="${esc(id)}-title" aria-describedby="${esc(id)}-desc">
    <button type="button" class="wallet-prompt-close" data-dialog-close="${esc(id)}" aria-label="Close share prompt">×</button>
    <div class="wallet-prompt-art">
      ${icon('gift')}
      <p>${activeOfferText ? esc(activeOfferText) : 'Two-sided print rewards for classmates and family.'}</p>
      <div class="wallet-prompt-credit">
        <span>Friend unlocks <b class="ref-num">${rs(friendOff)}</b></span>
        <span>You earn <strong class="ref-num">${rs(referrerCredit)}</strong><em class="pk-share-sub">+ up to ${rs(repeatTotal)} on repeat prints</em></span>
      </div>
    </div>
    <div class="wallet-prompt-copy">
      <p class="ref-kicker">${esc(kicker)}</p>
      <h2 id="${esc(id)}-title">${heading}</h2>
      <p id="${esc(id)}-desc">${esc(desc)}</p>
      <ol class="pk-share-steps">
        ${activeOfferText ? `<li><strong>Live now:</strong> ${esc(activeOfferText)}</li>` : ''}
        <li><strong>Friend gets <span class="ref-num">${rs(friendOff)}</span>:</strong> Top up <span class="ref-num">${rs(minTopup)}+</span> and complete 1st print</li>
        <li><strong>You earn <span class="ref-num">${rs(referrerCredit)} + ${rs(repeatTotal)}</span>:</strong> Unlocked gradually on repeat prints</li>
      </ol>
      <div class="pk-share-url-row">
        <input id="${esc(urlInputId)}" class="pk-share-url-input" type="text" readonly value="${esc(shareUrl)}" aria-label="Share link">
        <div class="copy-wrap">
          <button type="button" class="btn ghost small" data-copy-target="${esc(urlInputId)}" data-copy-label="Link copied">Copy link</button>
          <span class="copy-status" role="status"></span>
        </div>
      </div>
      <div class="pk-share-actions">
        <a class="btn sun" href="${esc(waHref)}" target="_blank" rel="noopener">Share on WhatsApp</a>
        <button type="button" class="btn ghost small" data-native-share data-share-title="PrintKarr Offer &amp; Invite" data-share-text="${esc(message)}" data-share-url="${esc(shareUrl)}" hidden>Share via apps</button>
      </div>
      <a class="btn loud big" href="${esc(ctaHref)}">${esc(ctaLabel)} ${icon('arrow-up-right')}</a>
      ${!code ? `<a class="wallet-prompt-later pk-share-alt-link" href="/login?next=${encodeURIComponent('/customer/referrals')}">Get my personal ₹${referrerCredit} invite link →</a>` : `<button type="button" class="wallet-prompt-later" data-dialog-close="${esc(id)}">Maybe later</button>`}
    </div>
  </dialog>`;
}

export function publicOfferBar({ activeOfferText = '', targetId = 'pk-public-share-dialog', share = {} } = {}) {
  const friendOff = share?.friendOff ?? 20;
  const referrerTotal = (share?.referrerCredit ?? 25) + (share?.repeatReferrerTotal ?? 45);
  return `<section class="pk-offer-bar" aria-label="Active print offer and referral shortcut">
    <div class="pk-offer-bar-copy">
      <p class="ref-kicker">${activeOfferText ? 'Active print offer' : 'Refer & earn'}</p>
      <p>${activeOfferText ? `<strong>${esc(activeOfferText)}</strong> · ` : ''}Give friends <span class="ref-num">${rs(friendOff)}</span> print credit and earn up to <span class="ref-num">${rs(referrerTotal)}</span></p>
    </div>
    <div class="pk-offer-bar-actions">
      <a class="btn loud small" href="/order">Order now ${icon('arrow-up-right')}</a>
      <button type="button" class="btn sun small" data-dialog-open="${esc(targetId)}">Share &amp; earn</button>
    </div>
  </section>`;
}

export function publicOfferSharePill({ activeOfferText = '', targetId = 'pk-public-share-dialog', enabled = true } = {}) {
  if (!enabled) return '';
  return `<aside class="pk-share-pill" data-share-pill data-pill-key="public-offer-v1" hidden aria-label="Print offer and referral shortcut">
    <span class="pk-pill-label">${activeOfferText ? esc(activeOfferText.split(' · ')[0]) : 'Share & earn up to ₹70'}</span>
    <button type="button" class="btn sun small" data-dialog-open="${esc(targetId)}">Claim &amp; share</button>
    <button type="button" class="pk-pill-close" data-pill-dismiss aria-label="Dismiss shortcut">×</button>
  </aside>`;
}
