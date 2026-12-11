export type PlanId = 'free' | 'growth' | 'scale';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  targetAudience: string;
  monthlyPriceUsd: number;
  monthlyOrderQuota: number;
  summary: string;
  features: string[];
}

export const SAAS_PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Starter Free',
    targetAudience: 'For early-stage COD stores',
    monthlyPriceUsd: 0,
    monthlyOrderQuota: 100,
    summary: 'Core risk scoring & 1-tap verification up to 100 orders/month.',
    features: [
      '100 scored COD orders / month',
      '9-signal explainable risk engine',
      '1-tap buyer OTP & address repair',
      'RTO phone blacklist & CSV export',
    ],
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    targetAudience: 'For scaling D2C brands',
    monthlyPriceUsd: 29,
    monthlyOrderQuota: 2500,
    summary: 'High-volume checkout scoring, custom order tags & audit logs.',
    features: [
      '2,500 scored COD orders / month',
      'Automated + custom workflow tags',
      'Tag-filtered courier CSV manifests',
      'Full team action audit trail',
    ],
  },
  scale: {
    id: 'scale',
    name: 'Scale',
    targetAudience: 'For high-volume fulfillment ops',
    monthlyPriceUsd: 99,
    monthlyOrderQuota: 25000,
    summary: 'Enterprise order capacity and priority webhook throughput.',
    features: [
      '25,000 scored COD orders / month',
      'Custom risk & high-value thresholds',
      'Priority webhook ingestion pipeline',
      'Unlimited blacklist & audit retention',
    ],
  },
};
