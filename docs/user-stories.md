# Unit Price Comparison Calculator — User stories

The first version supports the [Shopper (ROLE-01)](app-roles.md) and their [two shopping decisions](jobs-to-be-done.md). On one mobile-friendly screen, the shopper compares exactly two similar products. For multipacks, a short hint explains which quantity to enter, for example “For six 250 mL cartons, enter 1.5 L to compare by volume.” Barcode scanning, saved comparisons, and discount calculations are outside the first version.

## Verification

On 11 December 2026, all three stories passed final verification from a clean copy of the submission files. Each criterion below passed in Chrome at a 320-pixel viewport on both the development server and the production build. The automated suite also passed all 83 tests. See the [calculator tests](../src/calculator/compare.test.ts) and [UI interaction tests](../src/App.test.tsx).

## US-01 — Compare two products on the same basis

**As a** shopper, **I want to** see what the same amount of each product costs, **so that** I can choose the better value across brands or pack sizes.

Supports **JOB-01**. Estimate **1.5 points**. **Status — Implemented.**

| Criterion | Given | When | Then | Verification |
| --- | --- | --- | --- | --- |
| US-01-AC01 | The shopper has two packs priced in the same currency. | The shopper enters or edits Product A or Product B. | Each product accepts its own price, quantity, and unit. Each price field is labeled “Price”. The calculator uses no currency selector, symbol, or conversion. | Passed |
| US-01-AC02 | The shopper is comparing two products. | The shopper selects weight, volume, or item count. | The category applies to both products. For weight, each product independently offers g or kg and results are per kg. For volume, each offers mL or L and results are per litre. For count, quantities are whole items and results are per item. Only compatible units are available. | Passed |
| US-01-AC03 | The shopper has entered pack details. | The shopper changes the measurement category. | The calculator keeps both prices, clears both quantities, resets both units to the new default (g for weight, mL for volume, item for count), and removes any previous comparison. A new result appears once both entries are valid. | Passed |
| US-01-AC04 | The shopper is comparing two packs. | The shopper completes or edits either entry and both entries are valid. | The comparison shows both unit prices and identifies the cheaper product. Equal underlying rates display “Same unit price.” For example, 500 mL at 100 and 1 L at 200 each display 200.00 per litre. | Passed |

## US-02 — Judge whether the savings matter

**As a** shopper, **I want to** know how much cheaper one product is per unit, **so that** I can decide whether the savings are enough to change what I buy.

Supports **JOB-02**. Estimate **1 point**. **Status — Implemented.**

| Criterion | Given | When | Then | Verification |
| --- | --- | --- | --- | --- |
| US-02-AC01 | Two valid products have different unit prices. | The shopper compares them in either order. | The saving equals `100 × (higher unit price − lower unit price) / higher unit price`. Swapping A and B changes the winning label and preserves the percentage. | Passed |
| US-02-AC02 | The shopper selects weight. | The shopper enters 450 for 500 g as Product A and 850 for 1.2 kg as Product B. | The comparison shows 900.00 per kg for A, 708.33 per kg for B, and “Product B is 21.3% cheaper per kg.” | Passed |
| US-02-AC03 | Both product entries are valid. | The calculator determines the winner and saving and formats the result. | It uses unrounded rates to determine the winner and saving. Unit prices normally display to two decimal places and savings to one. Distinct rates that round to the same displayed price show enough digits to distinguish them. For two 1 kg packs priced at 10.001 and 10.002, both prices remain distinct and the first pack wins. A positive saving below 0.1% reads “less than 0.1% cheaper.” A saving that rounds to 100.0% reads “more than 99.9% cheaper.” | Passed |

## US-03 — Correct an invalid or incomplete entry

**As a** shopper, **I want to** know which entry needs correcting, **so that** I can fix it and trust the comparison.

Supports **JOB-01** and **JOB-02**. Estimate **1 point**. **Status — Implemented.**

| Criterion | Given | When | Then | Verification |
| --- | --- | --- | --- | --- |
| US-03-AC01 | The shopper is entering a price, weight, or volume. | The calculator validates the value before unit conversion. | It accepts values from 0.001 through 1,000,000 inclusive with at most three decimal places. It rejects values outside that range or precision without silently rounding them. For example, 0.0009 exceeds the precision limit and 1,000,000.001 exceeds the maximum. | Passed |
| US-03-AC02 | The shopper selects item count. | The shopper enters a quantity for either product. | The calculator accepts only whole numbers from 1 through 1,000,000 inclusive. It accepts 1 and 1,000,000 and rejects 0, 1.5, and 1,000,001. | Passed |
| US-03-AC03 | The shopper is entering or editing the two packs. | A required field is blank or an entry is zero, negative, nonnumeric, or otherwise invalid. | The calculator withholds the comparison and immediately removes any previous result. | Passed |
| US-03-AC04 | A field contains an invalid entry. | The calculator detects the error. | It identifies the affected field and explains how to correct it, for example “Enter a whole number of items from 1 to 1,000,000.” Once the shopper corrects the field and all entries are valid, the comparison returns with the other entries preserved. | Passed |

## Original delivery estimate

One point represents one hour. The three stories total **3.5 hours**, including tests for each story’s acceptance criteria. The estimate included another **0.5 hour** for a complete shopping example on a phone-sized screen and brief instructions for running the app and its tests. The **4-hour total** is the upper end of the 2–4 hour project target.
