function decimalParts(value: string) {
  const [whole, fraction = ''] = value.split('.')
  return {
    coefficient: BigInt(`${whole}${fraction}`),
    scale: fraction.length,
  }
}

function renderDecimal(coefficient: bigint, scale: number) {
  const raw = coefficient.toString().padStart(scale + 1, '0')
  if (scale === 0) return raw

  const whole = raw.slice(0, -scale)
  const fraction = raw.slice(-scale).replace(/0+$/, '')
  return fraction ? `${whole}.${fraction}` : whole
}

export function multiplyDecimals(left: string, right: string) {
  const a = decimalParts(left)
  const b = decimalParts(right)
  return renderDecimal(a.coefficient * b.coefficient, a.scale + b.scale)
}

export function addDecimals(left: string, right: string) {
  const a = decimalParts(left)
  const b = decimalParts(right)
  const maxScale = Math.max(a.scale, b.scale)

  const aScaled = a.coefficient * BigInt(10) ** BigInt(maxScale - a.scale)
  const bScaled = b.coefficient * BigInt(10) ** BigInt(maxScale - b.scale)

  return renderDecimal(aScaled + bScaled, maxScale)
}

/** Returns -1 when left < right, 0 when equal, and 1 when left > right. */
export function compareDecimals(left: string, right: string): -1 | 0 | 1 {
  const a = decimalParts(left)
  const b = decimalParts(right)
  const maxScale = Math.max(a.scale, b.scale)

  const aScaled = a.coefficient * BigInt(10) ** BigInt(maxScale - a.scale)
  const bScaled = b.coefficient * BigInt(10) ** BigInt(maxScale - b.scale)

  if (aScaled < bScaled) return -1
  if (aScaled > bScaled) return 1
  return 0
}

/** Compare decimal strings by value rather than formatting (2.7 === 2.700). */
export function decimalsEqual(left: string, right: string) {
  return compareDecimals(left, right) === 0
}

/** Subtract right from left, clamping at '0' when right >= left. */
export function subtractDecimalsClamped(left: string, right: string) {
  const a = decimalParts(left)
  const b = decimalParts(right)
  const maxScale = Math.max(a.scale, b.scale)

  const aScaled = a.coefficient * BigInt(10) ** BigInt(maxScale - a.scale)
  const bScaled = b.coefficient * BigInt(10) ** BigInt(maxScale - b.scale)

  if (aScaled <= bScaled) return '0'
  return renderDecimal(aScaled - bScaled, maxScale)
}

/** Divide two decimal strings with half-up rounding at `precision` decimal places. */
export function divideDecimals(dividend: string, divisor: string, precision = 6) {
  if (!Number.isSafeInteger(precision) || precision < 0) {
    throw new Error('Precision must be a non-negative integer.')
  }

  const a = decimalParts(dividend)
  const b = decimalParts(divisor)
  if (b.coefficient <= BigInt(0)) throw new Error('Divisor must be greater than zero.')
  if (a.coefficient === BigInt(0)) return '0'

  const shift = precision + b.scale - a.scale
  const numerator =
    shift >= 0 ? a.coefficient * BigInt(10) ** BigInt(shift) : a.coefficient
  const denominator =
    shift >= 0 ? b.coefficient : b.coefficient * BigInt(10) ** BigInt(-shift)

  const quotient = (numerator * BigInt(2) + denominator) / (denominator * BigInt(2))
  return renderDecimal(quotient, precision)
}

export function divideDecimalByInteger(value: string, divisor: number, precision = 12) {
  if (!Number.isSafeInteger(divisor) || divisor <= 0)
    throw new Error('Divisor must be a positive integer.')

  const input = decimalParts(value)
  const expanded = input.coefficient * BigInt(10) ** BigInt(precision)
  const quotient = expanded / BigInt(divisor)
  return renderDecimal(quotient, input.scale + precision)
}
