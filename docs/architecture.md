# Unit Price Comparison Calculator — Architecture decisions

## ADR-01 — Run the calculator in the browser

The app uses React, TypeScript, and Vite to serve a single page. The shopper supplies both prices and quantities on one screen, and every calculation can run locally. Vite provides the development setup and produces files suitable for static hosting. This design requires no backend.

## ADR-02 — Keep comparison rules in plain TypeScript

React passes the selected category and both product entries to the comparison module, including raw price and quantity text and the selected units. The module owns validation, unit conversion, rate comparison, and savings calculation. A separate formatter turns exact rates and savings into display text. See the [comparison module](../src/calculator/compare.ts), [validation rules](../src/calculator/validation.ts), and [formatter](../src/calculator/format.ts).

The module returns one of three outcomes. React renders the outcome it receives.

| Outcome | Meaning for the shopper |
| --- | --- |
| Incomplete | Required input is missing and there is no comparison to display. |
| Invalid | An entry breaks a validation rule. This outcome takes precedence if another field is blank. Field-specific errors identify what needs correcting and the comparison stays hidden. |
| Ready | Both entries are valid. The result includes the two prices on a common unit basis, the winner or tie, and the saving. |

This gives the interface and the tests one source for the rules. A test can compare 500 g with 1.2 kg, or check a quantity just beyond the maximum, without rendering a form.

## ADR-03 — Store entries in local React state and derive the result

Keep the category, each selected unit, and each field’s raw input text in local React state. Raw text preserves what the shopper is typing, including an empty field or an extra decimal place that needs correcting. Derive the comparison from the current entries on each edit so a stale winner cannot survive an invalid edit.

Handle a category change in one form update. Keep both price entries, clear both quantities, and set both units to the new default (g, mL, or item). The resulting incomplete entries clear the old comparison as required by **US-01-AC03**.

## ADR-04 — Compare exact rates and round for display

Parse validated decimal inputs as scaled integers using `bigint`. The three-decimal input limit makes this possible without losing precision. Convert both quantities to a common unit and compare their price-to-quantity ratios by cross multiplication. Even within the accepted input range, the products of scaled integers can exceed JavaScript’s safe integer range for `number`.

Calculate savings from the exact rates, using the higher rate as the denominator. Apply rounding when formatting the result. This preserves true ties and lets the display distinguish near-ties according to **US-02-AC03**.

## ADR-05 — Test the rules and form interactions independently

Use Vitest for the plain TypeScript module. Cover compatible unit conversions, equal rates, swapped products, percentage savings, near-ties, input precision, and the inclusive boundaries for measured quantities, counts, and prices.

The React Testing Library suite exercises the form in jsdom, including category changes, removal and restoration of results, keyboard navigation, and field-specific errors. Test names refer to the [acceptance criterion IDs](user-stories.md). Chrome checks also verified that the selected category’s checkmark stays visible in forced-colors mode after focus moves to a price field.
