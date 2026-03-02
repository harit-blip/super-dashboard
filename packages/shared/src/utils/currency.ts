const CURRENCY_FORMATS: Record<string, { locale: string; symbol: string }> = {
  USD: { locale: 'en-US', symbol: '$' },
  EUR: { locale: 'de-DE', symbol: '€' },
  GBP: { locale: 'en-GB', symbol: '£' },
  CAD: { locale: 'en-CA', symbol: 'CA$' },
  AUD: { locale: 'en-AU', symbol: 'A$' },
};

export function formatCurrency(amount: number, currency: string = 'USD'): string {
  const fmt = CURRENCY_FORMATS[currency] ?? { locale: 'en-US', symbol: currency };
  return new Intl.NumberFormat(fmt.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompactCurrency(amount: number, currency: string = 'USD'): string {
  const fmt = CURRENCY_FORMATS[currency] ?? { locale: 'en-US', symbol: currency };
  return new Intl.NumberFormat(fmt.locale, {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount);
}
