import {
  createWallet,
  createWalletTransaction,
  getWallet,
  updateWalletBalance,
  type DbEnv,
} from './db';
import { todayInIST } from './compliance';

export const REFERRAL_RULES = {
  minTopupInr: 99,
  minOrderInr: 40,
  monthlyCapInr: 500,
  stages: [
    { stage: 0, label: '₹99+ Wallet Top-Up', referrerReward: 0, refereeReward: 15 },
    { stage: 1, label: '1st Delivered Print (₹40+)', referrerReward: 15, refereeReward: 5 },
    { stage: 2, label: '2nd Delivered Print (₹40+)', referrerReward: 20, refereeReward: 5 },
    { stage: 3, label: '3rd Delivered Print (₹40+)', referrerReward: 25, refereeReward: 5 },
  ],
  maxPerFriendReferrer: 60,
  maxPerFriendReferee: 30,
} as const;

export interface ReferralTier {
  id: string;
  name: string;
  badge: string;
  minQualified: number;
  nextAt: number | null;
  progressPct: number;
}

const TIERS = [
  { id: 'starter', name: 'Campus Starter', badge: 'Level 1', minQualified: 0, nextAt: 1 },
  { id: 'buddy', name: 'Print Buddy', badge: 'Level 2', minQualified: 1, nextAt: 3 },
  { id: 'ambassador', name: 'Print Ambassador', badge: 'Level 3', minQualified: 3, nextAt: 6 },
  { id: 'legend', name: 'Vapi Print Legend', badge: 'Max Level', minQualified: 6, nextAt: null },
] as const;

export function computeReferralTier(qualifiedCount: number): ReferralTier {
  const safe = Math.max(0, Math.floor(qualifiedCount));
  let current: (typeof TIERS)[number] = TIERS[0];
  for (const t of TIERS) {
    if (safe >= t.minQualified) current = t;
  }
  const progressPct = current.nextAt === null
    ? 100
    : Math.min(100, Math.round(((safe - current.minQualified) / Math.max(1, current.nextAt - current.minQualified)) * 100));
  return {
    id: current.id,
    name: current.name,
    badge: current.badge,
    minQualified: current.minQualified,
    nextAt: current.nextAt,
    progressPct,
  };
}

export function normalizeReferralCode(raw: unknown): string {
  const cleaned = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  return cleaned.length >= 3 && cleaned.length <= 24 ? cleaned : '';
}

export function buildReferralShareMessage(shareUrl: string): string {
  return `Print PDFs, notes & admit cards in Vapi/Daman with PrintKarr (24x7 delivery, B&W Print 1 Get 1 Free till 20 Dec!). Use my link & recharge ₹99+ to unlock ₹15 instant bonus + ₹15 more across your first 3 prints: ${shareUrl}`;
}

export function evaluateNextStageReward(opts: {
  stage0Paid: boolean;
  stage1Paid: boolean;
  stage2Paid: boolean;
  stage3Paid: boolean;
  deliveredOrdersCount: number;
  monthlyReferrerEarned: number;
}): Array<{ stage: 1 | 2 | 3; referrerReward: number; refereeReward: number }> {
  if (!opts.stage0Paid) return [];
  const unlocks: Array<{ stage: 1 | 2 | 3; referrerReward: number; refereeReward: number }> = [];
  let runningMonth = Math.max(0, opts.monthlyReferrerEarned);

  const checks: Array<{ stage: 1 | 2 | 3; paid: boolean; neededOrders: number }> = [
    { stage: 1, paid: opts.stage1Paid, neededOrders: 1 },
    { stage: 2, paid: opts.stage2Paid, neededOrders: 2 },
    { stage: 3, paid: opts.stage3Paid, neededOrders: 3 },
  ];

  for (const c of checks) {
    if (c.paid || opts.deliveredOrdersCount < c.neededOrders) continue;
    const rule = REFERRAL_RULES.stages[c.stage];
    const remainingCap = Math.max(0, REFERRAL_RULES.monthlyCapInr - runningMonth);
    const allowedReferrer = Math.min(rule.referrerReward, remainingCap);
    runningMonth += allowedReferrer;
    unlocks.push({
      stage: c.stage,
      referrerReward: allowedReferrer,
      refereeReward: rule.refereeReward,
    });
  }
  return unlocks;
}

export async function ensureUserReferralCode(env: DbEnv, userId: string): Promise<string> {
  const row = await env.DB.prepare('SELECT referral_code FROM users WHERE id = ?').bind(userId).first<{ referral_code?: string }>();
  const existing = normalizeReferralCode(row?.referral_code);
  if (existing) return existing;

  const generated = `PK${crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()}`;
  await env.DB.prepare('UPDATE users SET referral_code = ?, updated_at = ? WHERE id = ?')
    .bind(generated, new Date().toISOString(), userId)
    .run();
  return generated;
}

export async function attachReferralFromCode(
  env: DbEnv,
  refereeId: string,
  rawCode: string | null | undefined
): Promise<{ attached: boolean; reason?: string }> {
  const code = normalizeReferralCode(rawCode);
  if (!code || !refereeId) return { attached: false, reason: 'invalid_code' };

  const already = await env.DB.prepare('SELECT id FROM referrals WHERE referee_id = ? LIMIT 1').bind(refereeId).first();
  if (already) return { attached: false, reason: 'already_referred' };

  const referrer = await env.DB.prepare(
    'SELECT id, referral_code FROM users WHERE UPPER(referral_code) = ? AND is_deleted = 0 LIMIT 1'
  ).bind(code).first<{ id: string; referral_code: string }>();

  if (!referrer) return { attached: false, reason: 'referrer_not_found' };
  if (referrer.id === refereeId) return { attached: false, reason: 'self_referral' };

  const now = new Date().toISOString();
  const id = `REF-${crypto.randomUUID().slice(0, 10).toUpperCase()}`;
  await env.DB.prepare(
    `INSERT OR IGNORE INTO referrals (id, referrer_id, referee_id, referral_code, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'pending', ?, ?)`
  ).bind(id, referrer.id, refereeId, normalizeReferralCode(referrer.referral_code) || code, now, now).run();

  return { attached: true };
}

async function creditReferralWallet(
  env: DbEnv,
  customerId: string,
  amount: number,
  dedupeKey: string,
  referralCode: string,
  description: string
): Promise<boolean> {
  if (amount <= 0) return false;
  const dup = await env.DB.prepare('SELECT id FROM wallet_transactions WHERE order_id = ? AND customer_id = ? LIMIT 1')
    .bind(dedupeKey, customerId)
    .first();
  if (dup) return false;

  await createWallet(env, customerId);
  await updateWalletBalance(env, customerId, amount);
  const w = await getWallet(env, customerId);
  await createWalletTransaction(env, {
    customer_id: customerId,
    type: 'referral',
    amount,
    balance_after: Math.round(Number(w?.balance || 0) * 100) / 100,
    order_id: dedupeKey,
    referral_code: referralCode,
    description,
  });
  return true;
}

export async function processReferralOnWalletTopup(
  env: DbEnv,
  customerId: string,
  paidAmount: number,
  paymentRef: string
): Promise<{ rewarded: boolean; bonus: number }> {
  if (!env?.DB || !customerId || paidAmount < REFERRAL_RULES.minTopupInr) {
    return { rewarded: false, bonus: 0 };
  }

  const ref = await env.DB.prepare(
    'SELECT * FROM referrals WHERE referee_id = ? LIMIT 1'
  ).bind(customerId).first<any>();
  if (!ref || Number(ref.stage_0_paid) === 1) {
    return { rewarded: false, bonus: 0 };
  }

  const welcomeBonus = REFERRAL_RULES.stages[0].refereeReward;
  const now = new Date().toISOString();
  const credited = await creditReferralWallet(
    env,
    customerId,
    welcomeBonus,
    `REF-S0-${ref.id}`,
    String(ref.referral_code || ''),
    `Referral welcome bonus on ₹${paidAmount} wallet top-up (${paymentRef})`
  );

  await env.DB.prepare(
    `UPDATE referrals
     SET status = CASE WHEN status = 'pending' THEN 'qualified' ELSE status END,
         qualifying_topup_amount = CASE WHEN qualifying_topup_amount < ? THEN ? ELSE qualifying_topup_amount END,
         qualifying_topup_at = COALESCE(qualifying_topup_at, ?),
         stage_0_paid = 1,
         referee_reward_total = referee_reward_total + ?,
         updated_at = ?
     WHERE id = ? AND stage_0_paid = 0`
  ).bind(paidAmount, paidAmount, now, credited ? welcomeBonus : 0, now, ref.id).run();

  return { rewarded: credited, bonus: credited ? welcomeBonus : 0 };
}

export async function processReferralOnOrderDelivered(env: DbEnv, orderId: string): Promise<void> {
  if (!env?.DB || !orderId) return;
  const order = await env.DB.prepare(
    'SELECT id, customer_id, status, payment_status, total FROM orders WHERE id = ? LIMIT 1'
  ).bind(orderId).first<{ id: string; customer_id: string; status: string; payment_status: string; total: number }>();

  if (!order || order.status !== 'DELIVERED' || order.payment_status !== 'paid') return;
  if (Number(order.total || 0) < REFERRAL_RULES.minOrderInr) return;

  const ref = await env.DB.prepare('SELECT * FROM referrals WHERE referee_id = ? LIMIT 1')
    .bind(order.customer_id)
    .first<any>();
  if (!ref || Number(ref.stage_0_paid) !== 1) return;

  const countRow = await env.DB.prepare(
    `SELECT COUNT(*) AS c FROM orders
     WHERE customer_id = ? AND status = 'DELIVERED' AND payment_status = 'paid' AND total >= ? AND is_deleted = 0`
  ).bind(order.customer_id, REFERRAL_RULES.minOrderInr).first<{ c: number }>();
  const deliveredCount = Number(countRow?.c || 0);

  const monthPrefix = todayInIST().slice(0, 7);
  const monthRow = await env.DB.prepare(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM wallet_transactions
     WHERE customer_id = ? AND type = 'referral' AND amount > 0 AND substr(created_at, 1, 7) = ?`
  ).bind(ref.referrer_id, monthPrefix).first<{ total: number }>();
  const monthlyEarned = Number(monthRow?.total || 0);

  const unlocks = evaluateNextStageReward({
    stage0Paid: Number(ref.stage_0_paid) === 1,
    stage1Paid: Number(ref.stage_1_paid) === 1,
    stage2Paid: Number(ref.stage_2_paid) === 1,
    stage3Paid: Number(ref.stage_3_paid) === 1,
    deliveredOrdersCount: deliveredCount,
    monthlyReferrerEarned: monthlyEarned,
  });

  if (unlocks.length === 0) {
    if (deliveredCount !== Number(ref.delivered_orders_count || 0)) {
      await env.DB.prepare('UPDATE referrals SET delivered_orders_count = ?, updated_at = ? WHERE id = ?')
        .bind(deliveredCount, new Date().toISOString(), ref.id).run();
    }
    return;
  }

  let addedReferrer = 0;
  let addedReferee = 0;
  let s1 = Number(ref.stage_1_paid || 0);
  let s2 = Number(ref.stage_2_paid || 0);
  let s3 = Number(ref.stage_3_paid || 0);

  for (const u of unlocks) {
    const code = String(ref.referral_code || '');
    if (u.referrerReward > 0) {
      const ok = await creditReferralWallet(
        env,
        ref.referrer_id,
        u.referrerReward,
        `REF-S${u.stage}-R-${ref.id}`,
        code,
        `Referral Stage ${u.stage} reward (friend completed print #${u.stage})`
      );
      if (ok) addedReferrer += u.referrerReward;
    }
    if (u.refereeReward > 0) {
      const ok = await creditReferralWallet(
        env,
        ref.referee_id,
        u.refereeReward,
        `REF-S${u.stage}-F-${ref.id}`,
        code,
        `Friend print #${u.stage} loyalty bonus (referral stage ${u.stage})`
      );
      if (ok) addedReferee += u.refereeReward;
    }
    if (u.stage === 1) s1 = 1;
    if (u.stage === 2) s2 = 1;
    if (u.stage === 3) s3 = 1;
  }

  await env.DB.prepare(
    `UPDATE referrals
     SET status = 'rewarded',
         delivered_orders_count = ?,
         stage_1_paid = ?,
         stage_2_paid = ?,
         stage_3_paid = ?,
         referrer_reward_total = referrer_reward_total + ?,
         referee_reward_total = referee_reward_total + ?,
         updated_at = ?
     WHERE id = ?`
  ).bind(deliveredCount, s1, s2, s3, addedReferrer, addedReferee, new Date().toISOString(), ref.id).run();
}

export async function getCustomerReferralDashboard(env: DbEnv, userId: string, siteUrl = 'https://printkarr.in') {
  const code = await ensureUserReferralCode(env, userId);
  const cleanSite = siteUrl.replace(/\/$/, '');
  const shareUrl = `${cleanSite}/r/${encodeURIComponent(code)}`;
  const shareMessage = buildReferralShareMessage(shareUrl);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const rowsRes = await env.DB.prepare(
    `SELECT r.*, COALESCE(u.name, 'Friend') AS referee_name
     FROM referrals r
     LEFT JOIN users u ON u.id = r.referee_id
     WHERE r.referrer_id = ?
     ORDER BY r.created_at DESC
     LIMIT 50`
  ).bind(userId).all().catch(() => ({ results: [] }));

  const friends = ((rowsRes.results || []) as any[]).map((r) => {
    const stagesDone = Number(r.stage_0_paid || 0) + Number(r.stage_1_paid || 0) + Number(r.stage_2_paid || 0) + Number(r.stage_3_paid || 0);
    return {
      id: String(r.id),
      name: String(r.referee_name || 'Friend').split(' ')[0],
      status: String(r.status || 'pending'),
      topupDone: Number(r.stage_0_paid || 0) === 1,
      deliveredOrders: Number(r.delivered_orders_count || 0),
      stagesDone,
      totalStages: 4,
      earned: Number(r.referrer_reward_total || 0),
      joinedAt: String(r.created_at || '').slice(0, 10),
    };
  });

  const monthPrefix = todayInIST().slice(0, 7);
  const monthRow = await env.DB.prepare(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM wallet_transactions
     WHERE customer_id = ? AND type = 'referral' AND amount > 0 AND substr(created_at, 1, 7) = ?`
  ).bind(userId, monthPrefix).first<{ total: number }>().catch(() => ({ total: 0 }));

  const invitedBy = await env.DB.prepare(
    `SELECT r.referral_code, r.stage_0_paid, r.delivered_orders_count, r.referee_reward_total
     FROM referrals r WHERE r.referee_id = ? LIMIT 1`
  ).bind(userId).first<any>().catch(() => null);

  const qualifiedCount = friends.filter((f) => f.topupDone).length;
  const totalEarned = friends.reduce((s, f) => s + f.earned, 0);
  const tier = computeReferralTier(qualifiedCount);

  return {
    code,
    shareUrl,
    shareMessage,
    whatsappUrl,
    tier,
    monthlyEarned: Math.round(Number(monthRow?.total || 0) * 100) / 100,
    monthlyCap: REFERRAL_RULES.monthlyCapInr,
    stats: {
      totalInvited: friends.length,
      qualifiedCount,
      totalEarned: Math.round(totalEarned * 100) / 100,
      potentialRemaining: friends.reduce((s, f) => s + Math.max(0, REFERRAL_RULES.maxPerFriendReferrer - f.earned), 0),
    },
    friends,
    invitedBy: invitedBy
      ? {
          code: String(invitedBy.referral_code || ''),
          topupDone: Number(invitedBy.stage_0_paid || 0) === 1,
          deliveredOrders: Number(invitedBy.delivered_orders_count || 0),
          earned: Number(invitedBy.referee_reward_total || 0),
        }
      : null,
  };
}
