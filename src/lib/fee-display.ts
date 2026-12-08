/**
 * US dollars per 1 unit. Mid-market, 7 Dec 2026.
 * EUR/GBP/NGN: ExchangeRate-API via centreforenergy.org (USD/EUR 0.9242, USD/GBP 0.7703, USD/NGN 1363.64).
 * CAD/AED kept for schools priced in those currencies (ECB-style: 1 CAD ≈ 0.72 USD, 1 AED = 1/3.6725 USD).
 */
const USD_PER_UNIT: Record<string, number> = {
  USD: 1,
  EUR: 1 / 0.9242,
  GBP: 1 / 0.7703,
  NGN: 1 / 1363.64,
  CAD: 0.72,
  AED: 1 / 3.6725,
};

export const FEE_CURRENCIES = ['USD', 'EUR', 'GBP', 'NGN'] as const;
export type FeeCurrency = (typeof FEE_CURRENCIES)[number];

const SYMBOL: Record<FeeCurrency, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  NGN: '₦',
};

export function feeAmountUsd(school: {
  feeCurrency?: string | null;
  feeLo?: number | null;
  feeHi?: number | null;
  feeUsdLo?: number | null;
  feeUsdHi?: number | null;
}): { lo: number; hi: number } | null {
  const cur = (school.feeCurrency ?? '').toUpperCase();
  const rate = USD_PER_UNIT[cur];
  if (school.feeLo != null && school.feeLo > 0 && rate) {
    const hi = school.feeHi != null && school.feeHi > 0 ? school.feeHi : school.feeLo;
    return { lo: school.feeLo * rate, hi: hi * rate };
  }
  if (school.feeUsdLo != null && school.feeUsdLo > 0) {
    const hi =
      school.feeUsdHi != null && school.feeUsdHi > 0
        ? school.feeUsdHi
        : school.feeUsdLo;
    return { lo: school.feeUsdLo, hi };
  }
  return null;
}

export function convertUsd(amountUsd: number, to: FeeCurrency): number {
  return amountUsd / USD_PER_UNIT[to];
}

export function amountToUsd(amount: number, from: FeeCurrency): number {
  return Math.round(amount * USD_PER_UNIT[from]);
}

export function formatMoney(amount: number, currency: FeeCurrency): string {
  const digits = currency === 'NGN' ? 0 : amount >= 100 ? 0 : 0;
  return `${SYMBOL[currency]}${Math.round(amount).toLocaleString('en-GB', {
    maximumFractionDigits: digits,
  })}`;
}

export function formatSchoolFeeIn(
  school: {
    feeCurrency?: string | null;
    feeLo?: number | null;
    feeHi?: number | null;
    feeUsdLo?: number | null;
    feeUsdHi?: number | null;
    tuitionPeriod?: string | null;
  },
  currency: FeeCurrency,
): string {
  const usd = feeAmountUsd(school);
  if (!usd) return 'Fee not published';
  const lo = convertUsd(usd.lo, currency);
  const hi = convertUsd(usd.hi, currency);
  const period = school.tuitionPeriod ? ` / ${school.tuitionPeriod}` : '';
  if (Math.round(lo) === Math.round(hi)) {
    return `${formatMoney(lo, currency)}${period}`;
  }
  return `${formatMoney(lo, currency)}–${formatMoney(hi, currency)}${period}`;
}
