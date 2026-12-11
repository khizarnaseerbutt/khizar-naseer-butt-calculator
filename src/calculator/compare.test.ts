import { describe, expect, it } from 'vitest'
import { compareProducts } from './compare'
import { formatComparison } from './format'
import type { Category, ProductInput } from './validation'

function pack(price: string, quantity = '1', unit = 'kg'): ProductInput {
  return { price, quantity, unit }
}

function compareValid(category: Category, a: ProductInput, b: ProductInput) {
  const result = compareProducts(category, a, b)
  if (result.status !== 'ready') throw new Error(JSON.stringify(result.issues))
  return { result, display: formatComparison(result) }
}

describe('US-01-AC01/AC02/AC04 — compare on a common basis', () => {
  it.each([
    ['weight', pack('2', '125', 'g'), pack('16'), 'kg', '16.00'],
    ['volume', pack('100', '500', 'mL'), pack('200', '1', 'L'), 'litre', '200.00'],
    ['count', pack('6', '4', 'item'), pack('9', '6', 'item'), 'item', '1.50'],
  ] as const)('recognizes equivalent packs by %s', (category, a, b, basis, price) => {
    const { result, display } = compareValid(category, a, b)
    expect(result).toMatchObject({ basis, winner: 'tie' })
    expect(display).toEqual({
      unitPrices: { A: price, B: price }, saving: '0.0%', summary: 'Same unit price.',
    })
  })

  it('compares same-size packs from different brands', () => {
    const { result, display } = compareValid('weight', pack('60', '500', 'g'), pack('64', '500', 'g'))
    expect(result.winner).toBe('A')
    expect(display.unitPrices).toEqual({ A: '120.00', B: '128.00' })
  })

  it.each([
    ['weight', 'g', 'L'], ['volume', 'L', 'kg'], ['count', 'item', 'mL'], ['weight', 'kg', 'lb'],
  ] as const)('rejects incompatible or unknown units in %s', (category, valid, invalid) => {
    const result = compareProducts(category, pack('1', '1', valid), pack('1', '1', invalid))
    expect(result).toMatchObject({
      status: 'invalid', issues: [{ product: 'B', field: 'unit', kind: 'invalid' }],
    })
    expect(result).not.toHaveProperty('winner')
  })
})

describe('US-02-AC01/AC02/AC03 — savings and display precision', () => {
  const small = pack('450', '500', 'g')
  const large = pack('850', '1.2', 'kg')

  it('reproduces the documented grocery example', () => {
    const { result, display } = compareValid('weight', small, large)
    expect(result.winner).toBe('B')
    expect(display).toEqual({
      unitPrices: { A: '900.00', B: '708.33' },
      saving: '21.3%', summary: 'Product B is 21.3% cheaper per kg.',
    })
  })

  it('preserves the saving when A and B are swapped', () => {
    const original = compareValid('weight', small, large)
    const swapped = compareValid('weight', large, small)
    expect(swapped.result.winner).toBe('A')
    expect(swapped.display.unitPrices).toEqual({ A: '708.33', B: '900.00' })
    expect(swapped.result.savingPercent).toEqual(original.result.savingPercent)
  })

  it('distinguishes close rates that would tie at two decimal places', () => {
    const { result, display } = compareValid('weight', pack('10.001'), pack('10.002'))
    expect(result.winner).toBe('A')
    expect(display.unitPrices).toEqual({ A: '10.001', B: '10.002' })
    expect(display.summary).toBe('Product A is less than 0.1% cheaper per kg.')
  })

  it('compares rates whose integer cross products differ by just one near 10^18', () => {
    const a = pack('999999.998', '999999.999')
    const b = pack('999999.999', '1000000')
    const { result, display } = compareValid('weight', a, b)
    expect(result.winner).toBe('A')
    expect(display.unitPrices).toEqual({ A: '0.999999998999999999', B: '0.999999999000000000' })
    expect(display.saving).toBe('less than 0.1%')
  })

  it.each([
    ['99.901', 'less than 0.1%'], ['99.900', '0.1%'], ['99.850', '0.2%'],
    ['0.100', '99.9%'], ['0.051', '99.9%'],
    ['0.050', 'more than 99.9%'], ['0.049', 'more than 99.9%'],
  ])('formats the exact saving for %s versus 100', (price, saving) => {
    expect(compareValid('weight', pack(price), pack('100')).display.saving).toBe(saving)
  })

  it('rounds recurring and half-cent rates for display', () => {
    const { display } = compareValid('count', pack('1', '3', 'item'), pack('2.01', '2', 'item'))
    expect(display.unitPrices).toEqual({ A: '0.33', B: '1.01' })
  })

  it('keeps a positive unit price visible at the smallest supported rate', () => {
    const cheapest = pack('0.001', '1000000')
    const { display } = compareValid('weight', cheapest, cheapest)
    expect(display.unitPrices.A).toBe('0.000000001')
    expect(display.summary).toBe('Same unit price.')
  })
})

describe('US-03-AC01 — decimal input limits in the entered unit', () => {
  for (const field of ['price', 'quantity'] as const) {
    it.each(['0.001', '999999.999', '1000000', '1,000,000.000'])(
      `accepts ${field} %s`, value => {
        expect(compareProducts('weight', { ...pack('1'), [field]: value }, pack('1')).status).toBe('ready')
      },
    )

    it.each(['0', '-1', '1000000.001', '1000001', '0.0009', '1.0000', 'NaN', 'Infinity', '1e3', '.', '1.2.3', '1,00'])(
      `rejects ${field} %s without rounding or partial parsing`, value => {
        const result = compareProducts('weight', pack('1'), { ...pack('1'), [field]: value })
        expect(result).toMatchObject({ status: 'invalid', issues: [{ product: 'B', field, kind: 'invalid' }] })
      },
    )
  }

  it('applies the limit before converting litres and millilitres', () => {
    const { display } = compareValid('volume', pack('1000000', '0.001', 'mL'), pack('1', '1000000', 'L'))
    expect(display.unitPrices).toEqual({ A: '1000000000000.000000', B: '0.000001' })
  })

  it('accepts ordinary decimal shorthand, surrounding whitespace, and grouped thousands', () => {
    const { display } = compareValid('weight', pack(' 1,200.50 ', '.5'), pack('2401.', '01'))
    expect(display.summary).toBe('Same unit price.')
    expect(display.unitPrices.A).toBe('2401.00')
  })
})

describe('US-03-AC02 — whole-item quantities', () => {
  it.each(['1', '1.0', '1,000,000'])('accepts a whole count of %s', quantity => {
    const item = pack('0.125', quantity, 'item')
    expect(compareProducts('count', item, item).status).toBe('ready')
  })

  it.each(['0', '-1', '0.001', '1.5', '1000001'])('rejects an item count of %s', quantity => {
    const result = compareProducts('count', pack('1', quantity, 'item'), pack('2', '1', 'item'))
    expect(result).toMatchObject({
      status: 'invalid',
      issues: [{ product: 'A', field: 'quantity', message: 'Enter a whole number of items from 1 to 1,000,000.' }],
    })
  })
})

describe('US-03-AC03/AC04 — incomplete entries, errors, and correction', () => {
  it.each([
    ['volume', 'L', '1.2.3', 'Enter a number such as 4.50. Use a decimal point for fractions.'],
    ['count', 'item', '1,5', 'Enter a whole number of items, for example 6.'],
  ] as const)('gives a format hint for malformed %s quantities', (category, unit, quantity, message) => {
    const result = compareProducts(category, pack('1', quantity, unit), pack('1', '1', unit))
    expect(result).toMatchObject({
      status: 'invalid', issues: [{ product: 'A', field: 'quantity', message }],
    })
  })

  it.each(['price', 'quantity', 'unit'] as const)('identifies an empty %s and withholds the result', field => {
    const result = compareProducts('weight', { ...pack('8'), [field]: '   ' }, pack('10'))
    expect(result).toMatchObject({
      status: 'incomplete', issues: [{ product: 'A', field, kind: 'missing' }],
    })
    expect(result).not.toHaveProperty('unitPrices')
  })

  it('reports fields on both packs when invalid and missing entries coexist', () => {
    const result = compareProducts('weight', pack('1.0001', '', 'L'), pack('free', '1'))
    expect(result).toMatchObject({
      status: 'invalid',
      issues: [
        { product: 'A', field: 'price', message: 'Use at most three decimal places.' },
        { product: 'A', field: 'quantity', kind: 'missing' },
        { product: 'A', field: 'unit', message: 'Choose g or kg for this comparison.' },
        { product: 'B', field: 'price', kind: 'invalid' },
      ],
    })
  })

  it('drops the old winner after a bad edit and derives the new winner after correction', () => {
    const a = Object.freeze(pack('8'))
    const b = Object.freeze(pack('10'))
    expect(compareValid('weight', a, b).result.winner).toBe('A')
    for (const price of ['', '0', 'text']) {
      expect(compareProducts('weight', { ...a, price }, b)).not.toHaveProperty('winner')
    }
    expect(compareValid('weight', { ...a, price: '12' }, b).result.winner).toBe('B')
  })
})
