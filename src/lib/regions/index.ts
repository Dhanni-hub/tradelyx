/** Regional settings: Nigeria is the only enabled billing region today. */
export const REGION_CATALOG = {
  NG: {
    countryCode: "NG",
    countryName: "Nigeria",
    locale: "en-NG",
    timeZone: "Africa/Lagos",
    billing: { enabled: true, currency: "NGN", provider: "PAYSTACK" },
  },
} as const;

export type LaunchRegion = (typeof REGION_CATALOG)[keyof typeof REGION_CATALOG];
export const DEFAULT_REGION = REGION_CATALOG.NG;
export const BILLING_CURRENCY = DEFAULT_REGION.billing.currency;

export function getLaunchRegion(countryCode: string | null | undefined): LaunchRegion | null {
  if (!countryCode) return null;
  return REGION_CATALOG[countryCode.trim().toUpperCase() as keyof typeof REGION_CATALOG] ?? null;
}

/** Format an amount expressed in ISO 4217 minor units. */
export function formatMinorCurrency(amountMinor: number, currency: string, locale: string = DEFAULT_REGION.locale): string {
  if (!Number.isFinite(amountMinor)) throw new Error("Currency amount must be finite");
  const formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
  const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  return formatter.format(amountMinor / 10 ** fractionDigits);
}

export function formatMajorCurrency(amount: number, currency: string, locale: string = DEFAULT_REGION.locale): string {
  if (!Number.isFinite(amount)) throw new Error("Currency amount must be finite");
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
}

export function formatRegionalDate(value: Date | string | number, options: Intl.DateTimeFormatOptions = {}, preferences: { locale?: string | null; timeZone?: string | null; countryCode?: string | null } = {}): string {
  const region = getLaunchRegion(preferences.countryCode);
  const unsupportedRegion = Boolean(preferences.countryCode && !region);
  const locale = preferences.locale || region?.locale || (unsupportedRegion ? "en" : DEFAULT_REGION.locale);
  const timeZone = preferences.timeZone || region?.timeZone || (unsupportedRegion ? "UTC" : DEFAULT_REGION.timeZone);
  return new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(new Date(value));
}
