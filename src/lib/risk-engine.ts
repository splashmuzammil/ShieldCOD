import type { RiskReason } from '../db/schema.ts';

export interface RiskEvaluationInput {
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  amount: number;
  itemsCount: number;
  isBlacklisted: boolean;
  blacklistRtoCount: number;
  recentOrdersCount24h: number;
  previousConfirmedCount: number;
  highValueThreshold: number;
  autoApproveBelow: number;
  autoHoldAbove: number;
}

export interface RiskEvaluationResult {
  score: number;
  level: 'low' | 'medium' | 'high';
  recommendedStatus: 'approved' | 'pending_verification' | 'flagged';
  reasons: RiskReason[];
  autoTags: string[];
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    return digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length === 11) {
    // Common local 11-digit mobile format -> normalize consistently
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export function evaluateOrderRisk(
  input: RiskEvaluationInput,
): RiskEvaluationResult {
  const reasons: RiskReason[] = [];
  let rawScore = 0;

  const normalized = normalizePhone(input.customerPhone);
  const addr = input.shippingAddress.trim();
  const addrLower = addr.toLowerCase();
  const nameLower = input.customerName.trim().toLowerCase();
  const cityLower = input.city.trim().toLowerCase();

  // 1. Blacklist match
  if (input.isBlacklisted) {
    const extraRtoPoints = Math.min(20, Math.max(0, input.blacklistRtoCount - 1) * 5);
    const pts = 60 + extraRtoPoints;
    rawScore += pts;
    reasons.push({
      code: 'BLACKLISTED_PHONE',
      label: `Phone previously flagged for ${input.blacklistRtoCount} RTO(s)`,
      points: pts,
    });
  }

  // 2. 24-hour order velocity
  if (input.recentOrdersCount24h >= 2) {
    rawScore += 30;
    reasons.push({
      code: 'VELOCITY_SPIKE',
      label: `${input.recentOrdersCount24h} orders from this phone in the last 24h`,
      points: 30,
    });
  } else if (input.recentOrdersCount24h === 1) {
    rawScore += 15;
    reasons.push({
      code: 'REPEAT_24H',
      label: 'Multiple COD checkouts within 24 hours',
      points: 15,
    });
  }

  // 3. Invalid or synthetic phone number patterns
  const repeatedDigitRegex = /(\d)\1{5,}/;
  if (
    normalized.length < 8 ||
    repeatedDigitRegex.test(normalized) ||
    normalized.endsWith('123456') ||
    normalized.endsWith('000000')
  ) {
    rawScore += 40;
    reasons.push({
      code: 'SUSPICIOUS_PHONE',
      label: 'Dummy, repeated-digit, or malformed phone pattern',
      points: 40,
    });
  }

  // 4. Address quality & gibberish check
  const gibberishKeywords = ['asdf', 'qwerty', 'test', 'fake', 'dummy', 'xxxx', 'none', 'n/a'];
  const hasGibberish = gibberishKeywords.some((kw) => addrLower.includes(kw));
  const hasAddressStructure =
    /\d/.test(addr) ||
    /(house|flat|apt|street|st\.|road|rd|block|sector|phase|lane|avenue|plot|chowk|colony|town)/i.test(
      addr,
    );

  if (hasGibberish || addr.length < 12) {
    rawScore += 25;
    reasons.push({
      code: 'WEAK_ADDRESS',
      label: hasGibberish
        ? 'Address contains test or placeholder text'
        : 'Address too short for courier dispatch (< 12 chars)',
      points: 25,
    });
  } else if (!hasAddressStructure) {
    rawScore += 15;
    reasons.push({
      code: 'VAGUE_ADDRESS',
      label: 'Missing house, street, or block number details',
      points: 15,
    });
  }

  // 5. Missing city
  if (cityLower.length < 2) {
    rawScore += 15;
    reasons.push({
      code: 'MISSING_CITY',
      label: 'Destination city is missing or incomplete',
      points: 15,
    });
  }

  // 6. Suspicious customer name
  if (
    nameLower.length < 3 ||
    /\d/.test(nameLower) ||
    ['test', 'user', 'asdf', 'fake', 'demo', 'abc'].some((w) =>
      nameLower.includes(w),
    )
  ) {
    rawScore += 20;
    reasons.push({
      code: 'SUSPICIOUS_NAME',
      label: 'Customer name looks like a test or placeholder entry',
      points: 20,
    });
  }

  // 7. High-value first-time COD order
  if (
    input.amount >= input.highValueThreshold &&
    input.previousConfirmedCount === 0
  ) {
    rawScore += 20;
    reasons.push({
      code: 'HIGH_VALUE_FIRST_ORDER',
      label: `First-time COD order above ${input.highValueThreshold.toLocaleString()} threshold`,
      points: 20,
    });
  }

  // 8. Large multi-item cart anomaly for unverified buyer
  if (input.itemsCount >= 5 && input.previousConfirmedCount === 0) {
    rawScore += 10;
    reasons.push({
      code: 'BULK_FIRST_CART',
      label: `High item quantity (${input.itemsCount} items) from unverified buyer`,
      points: 10,
    });
  }

  // 9. Returning verified customer trust bonus
  if (input.previousConfirmedCount >= 1) {
    rawScore -= 25;
    reasons.push({
      code: 'TRUSTED_BUYER',
      label: `Returning buyer (${input.previousConfirmedCount} prior verified order${
        input.previousConfirmedCount > 1 ? 's' : ''
      })`,
      points: -25,
    });
  }

  const score = Math.max(0, Math.min(100, rawScore));

  let level: 'low' | 'medium' | 'high';
  let recommendedStatus: 'approved' | 'pending_verification' | 'flagged';

  if (score >= input.autoHoldAbove) {
    level = 'high';
    recommendedStatus = 'flagged';
  } else if (score <= input.autoApproveBelow) {
    level = 'low';
    recommendedStatus = 'approved';
  } else {
    level = 'medium';
    recommendedStatus = 'pending_verification';
  }

  const autoTags: string[] = [];
  const codes = new Set(reasons.map((r) => r.code));
  if (codes.has('BLACKLISTED_PHONE')) autoTags.push('Repeat RTO Risk');
  if (codes.has('VELOCITY_SPIKE') || codes.has('REPEAT_24H')) {
    autoTags.push('Velocity Alert');
  }
  if (codes.has('HIGH_VALUE_FIRST_ORDER')) autoTags.push('High-Value COD');
  if (
    codes.has('WEAK_ADDRESS') ||
    codes.has('VAGUE_ADDRESS') ||
    codes.has('MISSING_CITY')
  ) {
    autoTags.push('Address Check');
  }
  if (codes.has('TRUSTED_BUYER')) autoTags.push('Returning Buyer');
  if (recommendedStatus === 'approved' && autoTags.length === 0) {
    autoTags.push('Fast-Track Dispatch');
  }

  return {
    score,
    level,
    recommendedStatus,
    reasons,
    autoTags,
  };
}
