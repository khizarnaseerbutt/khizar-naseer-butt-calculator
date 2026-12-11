// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { App } from './App'

afterEach(cleanup)

function pack(id: 'A' | 'B') {
  const card = within(screen.getByRole('region', { name: `Product ${id}` }))
  return {
    price: card.getByRole('textbox', { name: 'Price' }),
    quantity: card.getByRole('textbox', { name: 'Quantity' }),
    unit: card.getByRole('combobox', { name: 'Unit' }),
  }
}

function openCalculator() {
  const user = userEvent.setup()
  render(<App />)
  return user
}

async function enterRiceExample(user: ReturnType<typeof userEvent.setup>) {
  await user.type(pack('A').price, '450')
  await user.type(pack('A').quantity, '500')
  await user.type(pack('B').price, '850')
  await user.type(pack('B').quantity, '1.2')
  await user.selectOptions(pack('B').unit, 'kg')
}

describe('shopper interactions', () => {
  it('US-01-AC01/AC02 starts with empty weight entries and compatible units', () => {
    openCalculator()
    expect(screen.getByRole('radio', { name: 'Weight' })).toBeChecked()
    for (const id of ['A', 'B'] as const) {
      const { price, quantity, unit } = pack(id)
      expect(price).toHaveValue('')
      expect(quantity).toHaveValue('')
      expect(price).not.toHaveAttribute('aria-invalid', 'true')
      expect(quantity).not.toHaveAttribute('aria-invalid', 'true')
      expect(price).toHaveAttribute('inputmode', 'decimal')
      expect(quantity).toHaveAttribute('inputmode', 'decimal')
      expect(unit).toHaveValue('g')
      expect(within(unit).getAllByRole('option').map(option => option.textContent)).toEqual(['g', 'kg'])
    }
    expect(screen.getByRole('status')).toHaveTextContent('Enter both prices and quantities')
  })

  it('US-01-AC04/US-02-AC02 compares the shelf labels and updates the winner on edit', async () => {
    const user = openCalculator()
    await enterRiceExample(user)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Product B is 21.3% cheaper per kg.')
    expect(status).toHaveTextContent('900.00 per kg')
    expect(status).toHaveTextContent('708.33 per kg')
    await user.clear(pack('A').price)
    await user.type(pack('A').price, '250')
    expect(status).toHaveTextContent('Product A is 29.4% cheaper per kg.')
  })

  it('US-01-AC03 retains prices and resets quantities, units, errors, and results on category change', async () => {
    const user = openCalculator()
    await enterRiceExample(user)
    await user.click(screen.getByRole('radio', { name: 'Volume' }))
    const a = pack('A')
    const b = pack('B')
    expect(a.price).toHaveValue('450')
    expect(b.price).toHaveValue('850')
    for (const entry of [a, b]) {
      expect(entry.quantity).toHaveValue('')
      expect(entry.quantity).not.toHaveAttribute('aria-invalid', 'true')
      expect(entry.unit).toHaveValue('mL')
      expect(within(entry.unit).getAllByRole('option').map(option => option.textContent)).toEqual(['mL', 'L'])
    }
    const status = screen.getByRole('status')
    expect(status).not.toHaveTextContent(/cheaper|708\.33/)
    expect(screen.getByText(/Six 250 mL cartons/)).toBeVisible()
    await user.type(a.quantity, '450')
    await user.selectOptions(b.unit, 'L')
    await user.type(b.quantity, '0.85')
    expect(status).toHaveTextContent('Same unit price.')
    expect(within(status).getAllByText('1000.00')).toHaveLength(2)
    await user.click(screen.getByRole('radio', { name: 'Weight' }))
    expect(pack('B').unit).toHaveValue('g')
    expect(screen.queryByText('Same unit price.')).not.toBeInTheDocument()
  })

  it.each([
    ['0', 'Enter a price from 0.001 to 1,000,000.'],
    ['1000000.001', 'Enter a price from 0.001 to 1,000,000.'],
    ['10.0001', 'Use at most three decimal places.'],
    ['free', 'Enter a number such as 4.50. Use a decimal point for fractions.'],
    ['4,50', 'Enter a number such as 4.50. Use a decimal point for fractions.'],
  ])('US-03-AC01/AC03/AC04 hides stale results and recovers from price %s', async (invalid, message) => {
    const user = openCalculator()
    await enterRiceExample(user)
    const { price } = pack('B')
    const status = screen.getByRole('status')
    await user.clear(price)
    expect(status).not.toHaveTextContent(/cheaper|900\.00|708\.33/)
    expect(price).toHaveAccessibleDescription('Enter a price.')
    await user.type(price, invalid)
    expect(price).toHaveAttribute('aria-invalid', 'true')
    expect(price).toHaveAccessibleDescription(message)
    expect(status).toHaveTextContent('Check the highlighted entries')
    await user.clear(price)
    await user.type(price, '850')
    expect(price).not.toHaveAttribute('aria-invalid', 'true')
    expect(pack('A').quantity).toHaveValue('500')
    expect(pack('B').unit).toHaveValue('kg')
    expect(status).toHaveTextContent('Product B is 21.3% cheaper per kg.')
  })

  it('US-03-AC02 accepts whole items and keeps the count keyboard and unit consistent', async () => {
    const user = openCalculator()
    await user.click(screen.getByRole('radio', { name: 'Item count' }))
    const a = pack('A')
    const b = pack('B')
    expect(a.quantity).toHaveAttribute('inputmode', 'numeric')
    expect(a.price).toHaveAttribute('inputmode', 'decimal')
    expect(b.unit).toHaveValue('item')
    expect(b.unit).toBeDisabled()
    await user.type(a.price, '3')
    await user.type(a.quantity, '1.5')
    await user.type(b.price, '5')
    await user.type(b.quantity, '2')
    expect(a.quantity).toHaveAccessibleDescription('Enter a whole number of items from 1 to 1,000,000.')
    await user.clear(a.quantity)
    await user.type(a.quantity, '1')
    expect(screen.getByRole('status')).toHaveTextContent('Product B is 16.7% cheaper per item.')
  })

  it('US-02-AC03 shows distinct near-tie rates and the small saving in the form', async () => {
    const user = openCalculator()
    for (const [id, price] of [['A', '10.001'], ['B', '10.002']] as const) {
      const entry = pack(id)
      await user.selectOptions(entry.unit, 'kg')
      await user.type(entry.price, price)
      await user.type(entry.quantity, '1')
    }
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Product A is less than 0.1% cheaper per kg.')
    expect(status).toHaveTextContent('10.001 per kg')
    expect(status).toHaveTextContent('10.002 per kg')
  })

  it('US-02-AC03 describes a 99.95% saving on a positive-priced item', async () => {
    const user = openCalculator()
    await user.click(screen.getByRole('radio', { name: 'Item count' }))
    for (const [id, price] of [['A', '20'], ['B', '0.01']] as const) {
      await user.type(pack(id).price, price)
      await user.type(pack(id).quantity, '1')
    }
    expect(screen.getByRole('status')).toHaveTextContent('Product B is more than 99.9% cheaper per item.')
  })

  it('US-01-AC02 marks the selected category visibly after focus leaves the selector', async () => {
    const user = openCalculator()
    for (const name of ['Weight', 'Volume', 'Item count']) {
      const category = screen.getByRole('radio', { name })
      await user.click(category)
      await user.tab()
      const marker = screen.getByText('✓')
      expect(marker).toBeVisible()
      expect(marker.closest('label')?.control).toBe(category)
      expect(category).toBeChecked()
      expect(category).not.toHaveFocus()
    }
  })

  it('US-01-AC02 lets the shopper select a category and enter a price with the keyboard', async () => {
    const user = openCalculator()
    await user.tab()
    expect(screen.getByRole('radio', { name: 'Weight' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'Volume' })).toBeChecked()
    await user.tab()
    expect(pack('A').price).toHaveFocus()
    await user.keyboard('4.50')
    expect(pack('A').price).toHaveValue('4.50')
  })
})
