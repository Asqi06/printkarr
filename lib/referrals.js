import crypto from 'node:crypto';
import { creditWallet, campaignConfig } from './campus.js';

// New referral rewards are print credit. Existing cash balances and payouts
// remain in their legacy ledger so earned money is never reclassified.

export function getConfig(db) {
  const d = {
    enabled: true,
    friendOff: 20,
    friendMinOrder: 0,
    minTopup: 99,
    rulesVersion: 2,
    milestones: [
      { n: 3, bonus: 50 },
      { n: 5, bonus: 100 }
    ],
    repeatStages: [
      { orderN: 2, minOrder: 49, friendBonus: 10, referrerBonus: 10 },
      { orderN: 3, minOrder: 49, friendBonus: 15, referrerBonus: 15 },
      { orderN: 5, minOrder: 49, friendBonus: 20, referrerBonus: 20 }
    ],
    minWithdrawal: 50,
    monthlyCap: 500
  };
  const old = db.referralConfig;
  if (old && !old.rulesVersion) {
    if (old.friendMinOrder === 79) old.friendMinOrder = 0;
    if (old.referrerCredit === 20) old.referrerCredit = 25;
    if (JSON.stringify(old.milestones) === JSON.stringify([{ n: 3, bonus: 10 }, { n: 5, bonus: 25 }, { n: 10, bonus: 75 }])) old.milestones = d.milestones;
  }
  db.referralConfig = { ...d, ...(old || {}) };
  db.referralConfig.referrerCredit ??= db.referralConfig.referrerCash ?? 25;
  if (!Array.isArray(db.referralConfig.milestones)) {
    db.referralConfig.milestones = d.milestones;
  }
  if (!Array.isArray(db.referralConfig.repeatStages)) {
    db.referralConfig.repeatStages = d.repeatStages;
  }
  return db.referralConfig;
}

const CODE_ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function genCode(db) {
  const used = new Set(
    db.users.map((u) => u.referralCode).concat((db.referrals || []).map((r) => r.code), (db.coupons || []).map((c) => c.code))
  );
  let code;
  do { code = Array.from({ length: 6 }, () => CODE_ALPHA[crypto.randomInt(CODE_ALPHA.length)]).join(''); } while (used.has(code));
  return code;
}

export function codeFor(db, user) {
  if (!user.referralCode) {
    user.referralCode = genCode(db);
    user.referralMilestones ||= [];
  }
  return user.referralCode;
}

export function findReferrer(db, code) {
  const c = String(code || '').trim().toUpperCase();
  if (!c) return null;
  return db.users.find((u) => u.referralCode === c) || null;
}

export function firstOrder(db, customerId) {
  return !db.orders.some((o) => o.customerId === customerId && o.status !== 'CANCELLED');
}

// Link once before the first paid order; eligibility is checked after both required activities.
export function validateReferral(db, user, code, qualifyingAmount) {
  const cfg = getConfig(db);
  if (!cfg.enabled) return { ok: false, error: 'Referrals are paused right now.' };
  const referrer = findReferrer(db, code);
  if (!referrer) return { ok: false, error: 'Unknown referral code.' };
  if (referrer.id === user.id) return { ok: false, error: "You can't refer yourself." };
  if ((db.referrals || []).some((r) => r.refereeId === user.id && r.status !== 'void')) return { ok: false, error: 'A referral is already linked to your account.' };
  if (db.orders.some((o) => o.customerId === user.id && o.paymentStatus === 'paid' && !['CANCELLED', 'REFUNDED'].includes(o.status))) return { ok: false, error: 'Link a referral before your first paid order.' };
  if (!Number.isFinite(Number(qualifyingAmount)) || Number(qualifyingAmount) < 0) return { ok: false, error: 'Invalid qualifying amount.' };
  return { ok: true, referrer };
}

export function createReferral(db, { referrerId, refereeId, orderId, code, friendDiscount, sourceKind, sourceId }) {
  db.referrals ||= [];
  const existing = (db.referrals || []).find((r) => r.refereeId === refereeId && r.status !== 'void');
  if (existing) return existing;
  const cfg = getConfig(db);
  const now = new Date().toISOString();
  const r = {
    id: 'REF-' + crypto.randomUUID(),
    referrerId, refereeId, orderId: orderId || null, code, friendDiscount,
    sourceKind: sourceKind || 'order', sourceId: sourceId || orderId || null,
    status: 'pending', createdAt: now, qualifiedAt: null,
    policy: 'topup-order', minTopup: cfg.minTopup, minOrder: cfg.friendMinOrder,
    friendCredit: cfg.friendOff, referrerCredit: cfg.referrerCredit, validityDays: campaignConfig(db).bonusValidityDays
  };
  db.referrals.push(r);
  return r;
}

export function voidPendingForOrder(db, orderId) {
  for (const r of (db.referrals || [])) {
    if (r.orderId === orderId && r.status === 'pending' && r.policy !== 'topup-order') r.status = 'void';
  }
}

export function cashWalletOf(db, customerId) {
  db.cashWallets ||= [];
  let w = db.cashWallets.find((x) => x.customerId === customerId);
  if (!w) { w = { customerId, balance: 0 }; db.cashWallets.push(w); }
  return w;
}

export function monthKey(at) {
  return new Date(at || Date.now()).toISOString().slice(0, 7);
}

export function monthEarned(db, customerId, at) {
  const k = monthKey(at);
  const legacy = (db.cashTx || [])
    .filter((t) => t.customerId === customerId && t.kind === 'credit' && monthKey(t.at) === k)
    .reduce((s, t) => s + t.amount, 0);
  const credit = (db.walletTx || [])
    .filter((t) => t.customerId === customerId && t.source === 'referral' && t.amount > 0 && monthKey(t.at) === k)
    .reduce((s, t) => s + t.amount, 0);
  return legacy + credit;
}

function creditPrint(db, customerId, amount, label, at, validityDays) {
  creditWallet(db, customerId, amount, label, { source: 'referral', at: Date.parse(at) || Date.now(), validityDays: validityDays ?? campaignConfig(db).bonusValidityDays });
  db.notifications ||= [];
  db.notifications.push({
    id: `NT-${crypto.randomUUID()}`,
    customerId, orderId: null, text: label, at: at || new Date().toISOString(), read: false
  });
}

function hasQualifyingTopup(db, customerId, minTopup) {
  return (db.walletTx || []).some((t) => t.customerId === customerId && t.kind === 'credit' && (t.source === 'topup' || /top-up|added/i.test(t.label || '') && !/bonus/i.test(t.label || '')) && t.amount >= minTopup);
}

function deliveredPrintGroups(db, customerId) {
  const groups = new Map();
  const orders = (db.orders || [])
    .filter((o) => o.customerId === customerId && o.status === 'DELIVERED' && o.paymentStatus === 'paid' && o.total > 0)
    .sort((a, b) => (a.history?.find((h) => h.to === 'DELIVERED')?.at || a.updatedAt || a.createdAt || '').localeCompare(b.history?.find((h) => h.to === 'DELIVERED')?.at || b.updatedAt || b.createdAt || ''));
  for (const o of orders) {
    const key = o.purchaseId || o.id;
    if (!groups.has(key)) {
      const purchase = o.purchaseId ? (db.purchases || []).find((p) => p.id === o.purchaseId) : null;
      groups.set(key, { key, total: purchase ? Number(purchase.total || 0) : Number(o.total || 0), orderIds: [o.id] });
    } else {
      groups.get(key).orderIds.push(o.id);
    }
  }
  return [...groups.values()];
}

// Called when an order reaches DELIVERED. Credits the base and any newly-hit
// milestone or repeat-stage bonuses, all under the monthly cap. Idempotent per order.
export function qualifyForOrder(db, order) {
  const out = { credited: 0, bonuses: [], capped: false };
  if (!order || order.status !== 'DELIVERED' || order.paymentStatus !== 'paid') return out;
  const cfg = getConfig(db);
  if (!cfg.enabled) return out;
  const ref = (db.referrals || []).find((r) => r.status === 'pending' && (r.policy === 'topup-order' ? r.refereeId === order.customerId : r.orderId === order.id));
  if (ref?.policy === 'topup-order') {
    const firstPaid = db.orders.filter((o) => o.customerId === order.customerId && o.paymentStatus === 'paid' && o.total > 0 && !['CANCELLED', 'REFUNDED'].includes(o.status))
      .sort((a, b) => (a.history?.find((h) => h.to === 'CONFIRMED')?.at || a.createdAt || '').localeCompare(b.history?.find((h) => h.to === 'CONFIRMED')?.at || b.createdAt || ''))[0];
    const toppedUp = hasQualifyingTopup(db, order.customerId, ref.minTopup);
    if (firstPaid?.id !== order.id || !toppedUp || order.total <= 0 || order.total < ref.minOrder) return out;
    ref.orderId = order.id;
    ref.completedAt = new Date().toISOString();
    return awardReferralCredit(db, ref, `order #${order.id} collected`);
  }
  if (ref) return awardReferralCredit(db, ref, `order #${order.id} collected`);

  const qRef = (db.referrals || []).find((r) => r.status === 'qualified' && r.policy === 'topup-order' && r.refereeId === order.customerId);
  if (!qRef || !cfg.repeatStages?.length || !hasQualifyingTopup(db, order.customerId, qRef.minTopup)) return out;
  const oKey = order.purchaseId || order.id;
  if ((qRef.repeatOrderIds || []).includes(oKey)) return out;
  const groups = deliveredPrintGroups(db, order.customerId);
  const idx = groups.findIndex((g) => g.key === oKey);
  if (idx < 1) return out;
  const orderNumber = idx + 1;
  const group = groups[idx];
  const stage = cfg.repeatStages.find((s) => !(qRef.repeatAwarded || []).includes(s.orderN) && orderNumber >= s.orderN && group.total >= (s.minOrder || 0));
  if (!stage) return out;
  qRef.repeatOrderIds ||= [];
  qRef.repeatOrderIds.push(oKey);
  qRef.repeatAwarded ||= [];
  qRef.repeatAwarded.push(stage.orderN);
  const now = new Date().toISOString();
  if (stage.friendBonus > 0) {
    creditPrint(db, qRef.refereeId, stage.friendBonus, `Print order #${stage.orderN} referral bonus (₹${stage.friendBonus})`, now, qRef.validityDays);
    qRef.friendRepeatEarned = Math.round(((qRef.friendRepeatEarned || 0) + stage.friendBonus) * 100) / 100;
  }
  const room = Math.max(0, cfg.monthlyCap - monthEarned(db, qRef.referrerId, now));
  const given = Math.min(stage.referrerBonus || 0, room);
  if (given > 0) {
    creditPrint(db, qRef.referrerId, given, `Referral repeat bonus — friend's print #${stage.orderN} (₹${given})`, now, qRef.validityDays);
    qRef.referrerRepeatEarned = Math.round(((qRef.referrerRepeatEarned || 0) + given) * 100) / 100;
  }
  return { credited: given, bonuses: [], capped: room < (stage.referrerBonus || 0), stage: stage.orderN };
}

// Shared print-credit award: monthly cap, base credit, milestone bonuses. Idempotent
// per referral (only pending records pay out).
export function awardReferralCredit(db, ref, contextLabel) {
  const out = { credited: 0, bonuses: [], capped: false };
  if (!ref || ref.status !== 'pending') return out;
  const cfg = getConfig(db);
  if (!cfg.enabled) return out;
  const now = new Date().toISOString();
  const room = () => Math.max(0, cfg.monthlyCap - monthEarned(db, ref.referrerId, now));
  if (ref.policy === 'topup-order' && !ref.completedAt) return out;
  if (room() <= 0) {
    if (ref.policy === 'topup-order' && ref.friendCredit > 0) creditPrint(db, ref.refereeId, ref.friendCredit, `Friend referral credit (₹${ref.friendCredit})`, now, ref.validityDays);
    ref.status = 'capped';
    return { ...out, capped: true };
  }
  if (ref.policy === 'topup-order' && ref.friendCredit > 0) creditPrint(db, ref.refereeId, ref.friendCredit, `Friend referral credit (₹${ref.friendCredit})`, now, ref.validityDays);
  const base = Math.min(ref.referrerCredit ?? cfg.referrerCredit, room());
  if (base > 0) creditPrint(db, ref.referrerId, base, `Referral print credit — ${contextLabel} (₹${base})`, now, ref.validityDays);
  out.credited = base;
  ref.status = 'qualified';
  ref.qualifiedAt = now;
  const referrer = db.users.find((u) => u.id === ref.referrerId);
  if (!referrer) return out;
  referrer.referralMilestones ||= [];
  const count = db.referrals.filter((r) => r.referrerId === ref.referrerId && r.status === 'qualified').length;
  for (const m of cfg.milestones) {
    if (count >= m.n && !referrer.referralMilestones.includes(m.n) && room() >= m.bonus) {
      creditPrint(db, ref.referrerId, m.bonus, `Referral milestone print credit — ${count} friends (+₹${m.bonus})`, now, ref.validityDays);
      referrer.referralMilestones.push(m.n);
      out.bonuses.push({ n: m.n, bonus: m.bonus });
    }
  }
  return out;
}

// Preserve legacy pending pack rewards; new referrals require a top-up and completed order.
export function qualifyForPack(db, sub) {
  if (!sub) return { credited: 0, bonuses: [], capped: false };
  const ref = (db.referrals || []).find((r) => r.sourceId === sub.id && r.status === 'pending');
  if (!ref) return { credited: 0, bonuses: [], capped: false };
  if (ref.policy === 'topup-order') return { credited: 0, bonuses: [], capped: false };
  return awardReferralCredit(db, ref, `pack ${sub.packName || sub.packId} secured`);
}

export function qualifyForTopup(db, txId, customerId) {
  const tx = (db.walletTx || []).find((t) => t.id === txId && t.customerId === customerId && t.source === 'topup');
  const ref = (db.referrals || []).find((r) => r.status === 'pending' && (r.policy === 'topup-order' ? !!tx && r.refereeId === customerId : r.sourceId === txId));
  if (!ref || ref.refereeId !== customerId) return { credited: 0, bonuses: [], capped: false };
  if (ref.policy === 'topup-order') {
    const order = db.orders.find((o) => o.customerId === customerId && o.status === 'DELIVERED' && o.paymentStatus === 'paid' && o.total > 0);
    return qualifyForOrder(db, order);
  }
  return awardReferralCredit(db, ref, 'wallet top-up');
}

// Discount off the chargeable printing amount (after pack + coupon).
export function referralDiscountFor(db, subtotal, packDiscount, couponDiscount) {
  const cfg = getConfig(db);
  if (cfg.rulesVersion === 2) return 0;
  return Math.min(cfg.friendOff, Math.max(0, Math.round((subtotal - packDiscount - couponDiscount) * 100) / 100));
}

export function validUpiId(v) {
  const s = String(v || '').trim();
  if (/^[6-9]\d{9}$/.test(s)) return s; // pay to mobile number
  if (/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(s) && s.length <= 60) return s;
  return null;
}

export function referralProgress(db, customerId) {
  const cfg = getConfig(db);
  const mine = (db.referrals || []).filter((r) => r.referrerId === customerId && r.status !== 'void')
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const qualified = mine.filter((r) => r.status === 'qualified').length;
  const earned = (db.walletTx || []).filter((t) => t.customerId === customerId && t.source === 'referral' && t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const monthTotal = monthEarned(db, customerId);
  const tiers = [
    { min: 0, name: 'Starter' },
    { min: 1, name: 'Active Sharer' },
    { min: 3, name: 'Campus Circle' },
    { min: 5, name: 'Print Ambassador' },
    { min: 10, name: 'Print Champion' }
  ];
  const tier = [...tiers].reverse().find((t) => qualified >= t.min)?.name || 'Starter';
  const nextMilestone = (cfg.milestones || []).find((m) => qualified < m.n) || null;
  const friends = mine.map((r) => {
    const u = (db.users || []).find((x) => x.id === r.refereeId);
    const firstName = String(u?.name || 'Friend').trim().split(/\s+/)[0].slice(0, 24) || 'Friend';
    const toppedUp = hasQualifyingTopup(db, r.refereeId, r.minTopup ?? cfg.minTopup);
    const deliveredOrders = deliveredPrintGroups(db, r.refereeId).length;
    const baseEarned = r.status === 'qualified' ? (r.referrerCredit ?? cfg.referrerCredit) : 0;
    const repeatEarned = r.referrerRepeatEarned || 0;
    const nextStage = r.status !== 'qualified'
      ? null
      : (cfg.repeatStages || []).find((s) => !(r.repeatAwarded || []).includes(s.orderN)) || null;
    return {
      id: r.id,
      name: firstName,
      joinedAt: r.createdAt,
      status: r.status,
      minTopup: r.minTopup ?? cfg.minTopup,
      toppedUp,
      deliveredOrders,
      repeatAwarded: r.repeatAwarded || [],
      nextStage,
      earnedFromFriend: Math.round((baseEarned + repeatEarned) * 100) / 100
    };
  });
  return {
    joined: mine.length,
    qualified,
    earned: Math.round(earned * 100) / 100,
    monthEarned: Math.round(monthTotal * 100) / 100,
    monthlyCap: cfg.monthlyCap,
    tier,
    nextMilestone,
    friends
  };
}

export function myReferralStatus(db, customerId) {
  const cfg = getConfig(db);
  const ref = (db.referrals || []).find((r) => r.refereeId === customerId && r.status !== 'void');
  if (!ref) return null;
  const referrer = (db.users || []).find((u) => u.id === ref.referrerId);
  const referrerName = String(referrer?.name || 'a friend').trim().split(/\s+/)[0].slice(0, 24) || 'a friend';
  const minTopup = ref.minTopup ?? cfg.minTopup;
  const toppedUp = hasQualifyingTopup(db, customerId, minTopup);
  const deliveredOrders = deliveredPrintGroups(db, customerId).length;
  const nextStage = ref.status === 'qualified'
    ? (cfg.repeatStages || []).find((s) => !(ref.repeatAwarded || []).includes(s.orderN)) || null
    : null;
  return {
    referrerName,
    code: ref.code,
    status: ref.status,
    minTopup,
    friendCredit: ref.friendCredit ?? cfg.friendOff,
    toppedUp,
    deliveredOrders,
    nextStage,
    earned: Math.round(((ref.status === 'qualified' || ref.status === 'capped' ? (ref.friendCredit ?? cfg.friendOff) : 0) + (ref.friendRepeatEarned || 0)) * 100) / 100
  };
}

export function shareSummary(db, user, origin = 'https://printkarr.in') {
  const cfg = getConfig(db);
  const repeatReferrerTotal = (cfg.repeatStages || []).reduce((n, s) => n + (Number(s.referrerBonus) || 0), 0);
  const u = user?.role === 'customer' ? (db.users || []).find((x) => x.id === user.id) || user : null;
  const code = u ? codeFor(db, u) : '';
  return {
    enabled: !!cfg.enabled,
    code,
    url: code ? `${origin}/r/${encodeURIComponent(code)}` : `${origin}/refer-and-earn`,
    friendOff: cfg.friendOff,
    minTopup: cfg.minTopup,
    referrerCredit: cfg.referrerCredit,
    repeatReferrerTotal
  };
}
