import type { ReadyComparison } from './compare'
import type { Ratio } from './validation'

function roundHalfUp(value: Ratio, places: number): bigint {
  const scaled = value.numerator * 10n ** BigInt(places)
  return (scaled + value.denominator / 2n) / value.denominator
}

function decimalText(rounded: bigint, places: number): string {
  const digits = rounded.toString().padStart(places + 1, '0')
  return `${digits.slice(0, -places)}.${digits.slice(-places)}`
}

export function formatComparison(result: ReadyComparison) {
  const { unitPrices, winner, savingPercent } = result
  let places = 2
  let a = roundHalfUp(unitPrices.A, places)
  let b = roundHalfUp(unitPrices.B, places)
  // Valid prices are positive. Preserve that fact and distinguish near-ties.
  while (a === 0n || b === 0n || (winner !== 'tie' && a === b)) {
    places += 1
    a = roundHalfUp(unitPrices.A, places)
    b = roundHalfUp(unitPrices.B, places)
  }

  const savingTenths = roundHalfUp(savingPercent, 1)
  let saving = `${decimalText(savingTenths, 1)}%`
  if (winner !== 'tie' && savingPercent.numerator * 10n < savingPercent.denominator) {
    saving = 'less than 0.1%'
  } else if (savingTenths === 1000n) {
    saving = 'more than 99.9%'
  }
  const summary = winner === 'tie'
    ? 'Same unit price.'
    : `Product ${winner} is ${saving} cheaper per ${result.basis}.`
  return { unitPrices: { A: decimalText(a, places), B: decimalText(b, places) }, saving, summary }
}
