import { describe, expect, it } from 'vitest';
import {
  computeReferralTier,
  evaluateNextStageReward,
  normalizeReferralCode,
  REFERRAL_RULES,
} from './referrals';

describe('fair gradual referral engine', () => {
  it('normalizes referral codes safely and rejects invalid tokens', () => {
    expect(normalizeReferralCode('  pk-99ab ')).toBe('PK-99AB');
    expect(normalizeReferralCode('a')).toBe('');
    expect(normalizeReferralCode('!!@@')).toBe('');
  });

  it('unlocks gradual stages only after ₹99+ top-up and delivered paid orders, respecting monthly ₹500 cap', () => {
    // Before top-up: zero unlocks even if orders exist
    expect(
      evaluateNextStageReward({
        stage0Paid: false,
        stage1Paid: false,
        stage2Paid: false,
        stage3Paid: false,
        deliveredOrdersCount: 2,
        monthlyReferrerEarned: 0,
      })
    ).toEqual([]);

    // After top-up + 1 delivered order: Stage 1 pays ₹15 referrer, ₹5 friend
    expect(
      evaluateNextStageReward({
        stage0Paid: true,
        stage1Paid: false,
        stage2Paid: false,
        stage3Paid: false,
        deliveredOrdersCount: 1,
        monthlyReferrerEarned: 0,
      })
    ).toEqual([{ stage: 1, referrerReward: 15, refereeReward: 5 }]);

    // Monthly cap protection: when referrer already earned ₹490 this month, Stage 3 (₹25) is capped to ₹10
    expect(
      evaluateNextStageReward({
        stage0Paid: true,
        stage1Paid: true,
        stage2Paid: true,
        stage3Paid: false,
        deliveredOrdersCount: 3,
        monthlyReferrerEarned: REFERRAL_RULES.monthlyCapInr - 10,
      })
    ).toEqual([{ stage: 3, referrerReward: 10, refereeReward: 5 }]);
  });

  it('computes gamified tiers cleanly from qualified friend counts', () => {
    expect(computeReferralTier(0).name).toBe('Campus Starter');
    expect(computeReferralTier(1).name).toBe('Print Buddy');
    expect(computeReferralTier(3).name).toBe('Print Ambassador');
    expect(computeReferralTier(6).name).toBe('Vapi Print Legend');
    expect(computeReferralTier(6).progressPct).toBe(100);
  });
});
