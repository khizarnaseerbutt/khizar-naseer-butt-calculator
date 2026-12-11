import { measurements, validateProduct } from './validation'
import type { Category, FieldIssue, ProductId, ProductInput, Ratio } from './validation'

export type ReadyComparison = {
  status: 'ready'
  basis: (typeof measurements)[Category]['basis']
  unitPrices: Record<ProductId, Ratio>
  winner: ProductId | 'tie'
  savingPercent: Ratio
}

export type Comparison =
  | { status: 'incomplete' | 'invalid'; issues: FieldIssue[] }
  | ReadyComparison

export function compareProducts(category: Category, a: ProductInput, b: ProductInput): Comparison {
  const first = validateProduct(category, 'A', a)
  const second = validateProduct(category, 'B', b)
  if ('issues' in first || 'issues' in second) {
    const issues = [
      ...('issues' in first ? first.issues : []),
      ...('issues' in second ? second.issues : []),
    ]
    return {
      status: issues.some(issue => issue.kind === 'invalid') ? 'invalid' : 'incomplete',
      issues,
    }
  }

  // Express both rates over the same denominator. It then cancels out
  // of (higher - lower) / higher when computing the percentage saving.
  const aNumerator = first.rate.numerator * second.rate.denominator
  const bNumerator = second.rate.numerator * first.rate.denominator
  const higher = aNumerator >= bNumerator ? aNumerator : bNumerator
  const lower = aNumerator >= bNumerator ? bNumerator : aNumerator
  let winner: ReadyComparison['winner'] = 'tie'
  if (aNumerator < bNumerator) winner = 'A'
  if (bNumerator < aNumerator) winner = 'B'

  return {
    status: 'ready',
    basis: measurements[category].basis,
    unitPrices: { A: first.rate, B: second.rate },
    winner,
    savingPercent: { numerator: (higher - lower) * 100n, denominator: higher },
  }
}
