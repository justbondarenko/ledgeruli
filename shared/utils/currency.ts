export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GEL: '₾',
}

const moneyFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** The number alone, without a symbol, to two decimal places. */
export function formatAmount(amount: string | number): string {
  const numericAmount = typeof amount === 'string' ? Number(amount) : amount
  return Number.isNaN(numericAmount) ? '0.00' : moneyFormatter.format(numericAmount)
}

export function formatCurrency(amount: string | number, currency: string): string {
  const currencySymbol = CURRENCY_SYMBOLS[currency] || currency
  return `${currencySymbol} ${formatAmount(amount)}`
}

const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

/**
 * Overview tiles trade precision for space only once a figure reaches six
 * integer digits. Five-digit values remain exact and readable at a glance.
 */
/** The abbreviated number alone, without a symbol. */
export function formatCompactAmount(amount: string | number): string {
  const numericAmount = typeof amount === 'string' ? Number(amount) : amount
  if (Number.isNaN(numericAmount)) return '0'
  return Math.abs(numericAmount) < 100_000
    ? moneyFormatter.format(numericAmount)
    : compactFormatter.format(numericAmount)
}

export function formatCompactCurrency(amount: string | number, currency: string): string {
  const currencySymbol = CURRENCY_SYMBOLS[currency] || currency
  return `${currencySymbol} ${formatCompactAmount(amount)}`
}
