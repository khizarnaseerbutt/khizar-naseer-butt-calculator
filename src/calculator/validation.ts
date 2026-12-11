export const measurements = {
  weight: {
    basis: 'kg',
    units: [{ symbol: 'g', perBasis: 1000n }, { symbol: 'kg', perBasis: 1n }],
  },
  volume: {
    basis: 'litre',
    units: [{ symbol: 'mL', perBasis: 1000n }, { symbol: 'L', perBasis: 1n }],
  },
  count: {
    basis: 'item',
    units: [{ symbol: 'item', perBasis: 1n }],
  },
} as const

export type Category = keyof typeof measurements
export type ProductId = 'A' | 'B'
export type ProductInput = { price: string; quantity: string; unit: string }
export type Ratio = { numerator: bigint; denominator: bigint }

type Problem = { kind: 'missing' | 'invalid'; message: string }
export type FieldIssue = Problem & { product: ProductId; field: keyof ProductInput }

const scale = 1000n
const maxScaled = 1_000_000n * scale
const decimalSyntax = /^-?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/

function readAmount(raw: string, field: 'price' | 'quantity', wholeItems: boolean): bigint | Problem {
  const text = raw.trim()
  if (!text) return { kind: 'missing', message: `Enter a ${field}.` }

  if (!decimalSyntax.test(text)) {
    const message = wholeItems
      ? 'Enter a whole number of items, for example 6.'
      : 'Enter a number such as 4.50. Use a decimal point for fractions.'
    return { kind: 'invalid', message }
  }

  const rangeMessage = wholeItems
    ? 'Enter a whole number of items from 1 to 1,000,000.'
    : `Enter a ${field} from 0.001 to 1,000,000.`
  if (text.startsWith('-')) return { kind: 'invalid', message: rangeMessage }

  const [integer = '', fraction = ''] = text.replaceAll(',', '').split('.')
  if (wholeItems && /[1-9]/.test(fraction)) {
    return { kind: 'invalid', message: rangeMessage }
  }
  if (!wholeItems && fraction.length > 3) {
    return { kind: 'invalid', message: 'Use at most three decimal places.' }
  }

  const digits = integer.replace(/^0+/, '')
  if (digits.length > 7) return { kind: 'invalid', message: rangeMessage }
  const thousandths = wholeItems ? 0n : BigInt(fraction.padEnd(3, '0'))
  const value = BigInt(digits || '0') * scale + thousandths
  if (value === 0n || value > maxScaled) return { kind: 'invalid', message: rangeMessage }
  return value
}

type ProductCheck = { rate: Ratio } | { issues: FieldIssue[] }

export function validateProduct(category: Category, product: ProductId, input: ProductInput): ProductCheck {
  const price = readAmount(input.price, 'price', false)
  const quantity = readAmount(input.quantity, 'quantity', category === 'count')
  const symbol = input.unit.trim()
  const unit = measurements[category].units.find(candidate => candidate.symbol === symbol)
  if (typeof price === 'bigint' && typeof quantity === 'bigint' && unit) {
    // Both amounts use thousandths, so their scale cancels in the ratio.
    return { rate: { numerator: price * unit.perBasis, denominator: quantity } }
  }

  const issues: FieldIssue[] = []
  if (typeof price !== 'bigint') issues.push({ product, field: 'price', ...price })
  if (typeof quantity !== 'bigint') issues.push({ product, field: 'quantity', ...quantity })
  if (!unit) {
    const choices = measurements[category].units.map(candidate => candidate.symbol).join(' or ')
    issues.push({
      product, field: 'unit', kind: symbol ? 'invalid' : 'missing',
      message: `Choose ${choices} for this comparison.`,
    })
  }
  return { issues }
}
