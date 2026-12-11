export interface CurrencyOption {
  code: string;
  name: string;
  symbol: string;
  region: string;
  usdRate: number;
  recommendedHighValue: number;
  recommendedAvgRtoCost: number;
}

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  {
    code: 'PKR',
    name: 'Pakistani Rupee',
    symbol: 'Rs',
    region: 'Pakistan',
    usdRate: 278,
    recommendedHighValue: 15000,
    recommendedAvgRtoCost: 350,
  },
  {
    code: 'AED',
    name: 'UAE Dirham',
    symbol: 'AED',
    region: 'United Arab Emirates',
    usdRate: 3.67,
    recommendedHighValue: 500,
    recommendedAvgRtoCost: 25,
  },
  {
    code: 'SAR',
    name: 'Saudi Riyal',
    symbol: 'SAR',
    region: 'Saudi Arabia',
    usdRate: 3.75,
    recommendedHighValue: 500,
    recommendedAvgRtoCost: 28,
  },
  {
    code: 'INR',
    name: 'Indian Rupee',
    symbol: '₹',
    region: 'India',
    usdRate: 84,
    recommendedHighValue: 5000,
    recommendedAvgRtoCost: 120,
  },
  {
    code: 'BDT',
    name: 'Bangladeshi Taka',
    symbol: '৳',
    region: 'Bangladesh',
    usdRate: 120,
    recommendedHighValue: 6000,
    recommendedAvgRtoCost: 130,
  },
  {
    code: 'EGP',
    name: 'Egyptian Pound',
    symbol: 'EGP',
    region: 'Egypt',
    usdRate: 49,
    recommendedHighValue: 3500,
    recommendedAvgRtoCost: 85,
  },
  {
    code: 'MAD',
    name: 'Moroccan Dirham',
    symbol: 'MAD',
    region: 'Morocco',
    usdRate: 10,
    recommendedHighValue: 1000,
    recommendedAvgRtoCost: 45,
  },
  {
    code: 'TRY',
    name: 'Turkish Lira',
    symbol: '₺',
    region: 'Turkey',
    usdRate: 34.5,
    recommendedHighValue: 3500,
    recommendedAvgRtoCost: 95,
  },
  {
    code: 'IDR',
    name: 'Indonesian Rupiah',
    symbol: 'Rp',
    region: 'Indonesia',
    usdRate: 15800,
    recommendedHighValue: 1500000,
    recommendedAvgRtoCost: 25000,
  },
  {
    code: 'MYR',
    name: 'Malaysian Ringgit',
    symbol: 'RM',
    region: 'Malaysia',
    usdRate: 4.45,
    recommendedHighValue: 450,
    recommendedAvgRtoCost: 15,
  },
  {
    code: 'PHP',
    name: 'Philippine Peso',
    symbol: '₱',
    region: 'Philippines',
    usdRate: 58,
    recommendedHighValue: 5000,
    recommendedAvgRtoCost: 160,
  },
  {
    code: 'VND',
    name: 'Vietnamese Dong',
    symbol: '₫',
    region: 'Vietnam',
    usdRate: 25300,
    recommendedHighValue: 2500000,
    recommendedAvgRtoCost: 35000,
  },
  {
    code: 'NGN',
    name: 'Nigerian Naira',
    symbol: '₦',
    region: 'Nigeria',
    usdRate: 1650,
    recommendedHighValue: 80000,
    recommendedAvgRtoCost: 3500,
  },
  {
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    region: 'Global / US',
    usdRate: 1,
    recommendedHighValue: 150,
    recommendedAvgRtoCost: 12,
  },
  {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    region: 'Europe',
    usdRate: 0.92,
    recommendedHighValue: 150,
    recommendedAvgRtoCost: 10,
  },
  {
    code: 'GBP',
    name: 'British Pound',
    symbol: '£',
    region: 'United Kingdom',
    usdRate: 0.79,
    recommendedHighValue: 120,
    recommendedAvgRtoCost: 9,
  },
];

export function getCurrencyMeta(code: string): CurrencyOption {
  const upper = (code || 'PKR').toUpperCase();
  return (
    SUPPORTED_CURRENCIES.find((c) => c.code === upper) ?? {
      code: upper,
      name: upper,
      symbol: upper,
      region: 'Custom',
      usdRate: 1,
      recommendedHighValue: 150,
      recommendedAvgRtoCost: 12,
    }
  );
}

export function formatMoney(amount: number, currencyCode: string): string {
  const meta = getCurrencyMeta(currencyCode);
  return `${meta.symbol} ${amount.toLocaleString()}`;
}

export function convertMoney(
  amount: number,
  fromCode: string,
  toCode: string,
): number {
  const from = getCurrencyMeta(fromCode);
  const to = getCurrencyMeta(toCode);
  if (from.code === to.code) {
    return Math.max(1, Math.round(amount));
  }
  const usdValue = amount / from.usdRate;
  return Math.max(1, Math.round(usdValue * to.usdRate));
}

export function resolveCurrencyThresholds(
  currentHighValue: number,
  currentAvgRto: number,
  fromCode: string,
  toCode: string,
): { highValueThreshold: number; avgRtoCost: number } {
  const from = getCurrencyMeta(fromCode);
  const to = getCurrencyMeta(toCode);
  if (from.code === to.code) {
    return {
      highValueThreshold: Math.max(1, Math.round(currentHighValue)),
      avgRtoCost: Math.max(1, Math.round(currentAvgRto)),
    };
  }

  const highValueThreshold =
    Math.round(currentHighValue) === from.recommendedHighValue
      ? to.recommendedHighValue
      : convertMoney(currentHighValue, from.code, to.code);

  const avgRtoCost =
    Math.round(currentAvgRto) === from.recommendedAvgRtoCost
      ? to.recommendedAvgRtoCost
      : convertMoney(currentAvgRto, from.code, to.code);

  return { highValueThreshold, avgRtoCost };
}
