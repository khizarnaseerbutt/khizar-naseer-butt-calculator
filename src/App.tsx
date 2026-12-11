import { useState } from 'react'
import { compareProducts } from './calculator/compare'
import type { Comparison } from './calculator/compare'
import { formatComparison } from './calculator/format'
import { measurements } from './calculator/validation'
import type { Category, FieldIssue, ProductId, ProductInput } from './calculator/validation'

const categories = [
  { value: 'weight', label: 'Weight' },
  { value: 'volume', label: 'Volume' },
  { value: 'count', label: 'Item count' },
] as const

const multipackHints: Record<Category, string> = {
  weight: 'For multipacks, enter the total weight. Four 250 g packs add up to 1 kg.',
  volume: 'For multipacks, enter the total volume. Six 250 mL cartons add up to 1.5 L.',
  count: 'For multipacks, enter the total item count. Two packs of six eggs add up to 12 items.',
}

function newPack(category: Category, price = ''): ProductInput {
  return { price, quantity: '', unit: measurements[category].units[0].symbol }
}

type AmountFieldProps = {
  id: string
  label: string
  value: string
  inputMode: 'decimal' | 'numeric'
  placeholder: string
  issue?: FieldIssue
  onChange: (value: string) => void
}

function AmountField({ id, label, value, inputMode, placeholder, issue, onChange }: AmountFieldProps) {
  const [touched, setTouched] = useState(false)
  const message = touched || issue?.kind === 'invalid' ? issue?.message : undefined
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id} type="text" inputMode={inputMode} autoComplete="off" required
        placeholder={placeholder} value={value}
        aria-invalid={message ? true : undefined}
        aria-describedby={message ? `${id}-error` : undefined}
        onBlur={() => setTouched(true)}
        onChange={event => { setTouched(true); onChange(event.target.value) }}
      />
      {message && <small id={`${id}-error`} className="field-error">{message}</small>}
    </div>
  )
}

type ProductCardProps = {
  id: ProductId
  category: Category
  pack: ProductInput
  issues: FieldIssue[]
  onChange: (field: keyof ProductInput, value: string) => void
}

function ProductCard({ id, category, pack, issues, onChange }: ProductCardProps) {
  const units = measurements[category].units
  const priceIssue = issues.find(issue => issue.product === id && issue.field === 'price')
  const quantityIssue = issues.find(issue => issue.product === id && issue.field === 'quantity')
  return (
    <section className="product" aria-labelledby={`product-${id}`}>
      <h2 id={`product-${id}`}>Product {id}</h2>
      <div className="pack-fields">
        <AmountField
          id={`price-${id}`} label="Price" value={pack.price} inputMode="decimal"
          placeholder="e.g. 4.50" issue={priceIssue} onChange={value => onChange('price', value)}
        />
        <AmountField
          key={category} id={`quantity-${id}`} label="Quantity" value={pack.quantity}
          inputMode={category === 'count' ? 'numeric' : 'decimal'} placeholder="e.g. 6"
          issue={quantityIssue} onChange={value => onChange('quantity', value)}
        />
        <div className="field">
          <label htmlFor={`unit-${id}`}>Unit</label>
          <select
            id={`unit-${id}`} value={pack.unit} disabled={units.length === 1}
            onChange={event => onChange('unit', event.target.value)}
          >
            {units.map(unit => <option key={unit.symbol} value={unit.symbol}>{unit.symbol}</option>)}
          </select>
        </div>
      </div>
    </section>
  )
}

function ComparisonPanel({ result }: { result: Comparison }) {
  const ready = result.status === 'ready' ? formatComparison(result) : undefined
  return (
    <section className="comparison" aria-labelledby="result-heading">
      <h2 id="result-heading">Comparison</h2>
      <div role="status" aria-live="polite" aria-atomic="true">
        {result.status === 'ready' && ready ? (
          <>
            <p className="summary">{ready.summary}</p>
            <dl className="rates">
              {(['A', 'B'] as const).map(id => (
                <div key={id}>
                  <dt>Product {id}</dt>
                  <dd><strong>{ready.unitPrices[id]}</strong> per {result.basis}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="pending">{result.status === 'invalid'
            ? 'Check the highlighted entries to compare these products.'
            : 'Enter both prices and quantities to see the better value.'}</p>
        )}
      </div>
    </section>
  )
}

export function App() {
  const [form, setForm] = useState(() => ({
    category: 'weight' as Category, A: newPack('weight'), B: newPack('weight'),
  }))
  const result = compareProducts(form.category, form.A, form.B)
  const issues = result.status === 'ready' ? [] : result.issues

  function changeCategory(category: Category) {
    setForm(current => ({
      category, A: newPack(category, current.A.price), B: newPack(category, current.B.price),
    }))
  }

  function updatePack(id: ProductId, field: keyof ProductInput, value: string) {
    setForm(current => ({ ...current, [id]: { ...current[id], [field]: value } }))
  }

  return (
    <main>
      <header className="intro">
        <div className="calculator-mark" aria-hidden="true"><i /><span /></div>
        <div>
          <h1>Unit price calculator</h1>
          <p>Compare two grocery packs to see which costs less per unit.</p>
        </div>
      </header>
      <fieldset className="category">
        <legend>Compare by</legend>
        <div className="choices">
          {categories.map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio" name="category" value={value} checked={form.category === value}
                onChange={() => changeCategory(value)}
              />
              <span className="choice-label">
                {form.category === value && <span aria-hidden="true">✓</span>}
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="products">
        {(['A', 'B'] as const).map(id => (
          <ProductCard key={id} id={id} category={form.category} pack={form[id]} issues={issues}
            onChange={(field, value) => updatePack(id, field, value)} />
        ))}
      </div>
      <p className="hint">{multipackHints[form.category]}</p>
      <ComparisonPanel result={result} />
    </main>
  )
}
