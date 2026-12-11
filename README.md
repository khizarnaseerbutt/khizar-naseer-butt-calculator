# Unit Price Comparison Calculator

A mobile-friendly web app for grocery shoppers comparing two similar products. Choose weight, volume, or item count and enter the price and pack quantity from each shelf label. The comparison updates as you type and shows which product costs less per kg, per litre, or per item. This works for different pack sizes and for two brands selling the same quantity.

For example, consider two bags of rice priced in the same currency.

| Pack | Price | Price per kg |
| --- | ---: | ---: |
| 500 g | 450 | 900.00 |
| 1.2 kg | 850 | 708.33 |

The 1.2 kg bag costs more at checkout and **21.3% less per kg**. Seeing both figures lets the shopper decide whether the saving per kg is worth the extra spend today.

## Why we chose this project

Shelf labels often use different quantities and units. Choosing between these two bags requires converting grams to kilograms and working out what the same amount of rice would cost. The shopper already has every input on the labels, so one screen can answer the question in the aisle. The arithmetic also gives us concrete examples against which to test the result. That makes the project small enough to build, test, and document within our 2–4 hour target.

## Assumptions for a comparison

- **Products and prices.** The shopper chooses exactly two products they consider comparable. Each price covers the entire pack, and both prices use the same currency. The calculator uses the numbers as entered, without a currency selector, symbol, or exchange rate.
- **Quantities and units.** Both products share one measurement category. Each pack can use g or kg for weight, mL or L for volume, or a whole item count. For a multipack, the shopper enters the total quantity on the chosen basis. Six 250 mL cartons count as 1.5 L when comparing by volume, or six items when comparing by carton.
- **Input limits.** Each price, weight, or volume accepts 0.001 through 1,000,000 inclusive, with up to three decimal places. The limits apply in the entered unit, before conversion. Item counts accept whole numbers from 1 through 1,000,000 inclusive.
- **Meaning of better value.** The lower unit price wins. Savings are the difference between the two unit prices divided by the higher unit price, expressed as a percentage. Equal rates display “Same unit price.” The shopper decides how much brand preference or pack size matters to their purchase.
- **Precision.** The comparison uses exact rates. Unit prices normally display to two decimal places and savings to one. Near-ties show enough digits to distinguish the rates. A positive saving below 0.1% reads “less than 0.1% cheaper.” A saving that rounds to 100.0% reads “more than 99.9% cheaper.”
- **Edits.** A comparison requires two complete, valid entries. Clearing a required field or entering an invalid value removes the old result. Changing category keeps both prices, clears both quantities, and resets the units to g, mL, or item.

## Limitations

The calculator compares two packs at a time within one measurement category. It accepts a decimal point and optional comma-separated thousands, so enter `4.50` for four and a half and `1,000` for one thousand. Item counts such as `1.0` represent whole items. For a discounted pack, enter the price you would actually pay. Barcode scanning, discount calculations, currency conversion, and saved comparisons are outside the scope of this version.

## Installation and startup

Use Node.js 22.12 or later in the 22.x series, Node.js 24.x, or Node.js 26 or later, with npm. The clean installation was verified with Node.js 22.23.1 and npm 10.9.8. Run the following commands from the project root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose a category, then enter both packs’ prices and quantities and select their units. The result appears as soon as both entries are valid. Press Ctrl+C in the terminal to stop the server.

## Tests and production build

Run these commands from the project root. If the development server is running, use a second terminal.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the calculator and UI interaction tests once. |
| `npm run test:watch` | In an interactive terminal, rerun affected tests when a file changes. |
| `npm run typecheck` | Check TypeScript types. |
| `npm run build` | Type-check and build the static app in `dist/`. |
| `npm run preview` | Serve the production build locally after building. Open the URL printed by Vite. |

The final clean-directory run passed **83 automated tests** (70 calculator tests and 13 UI interaction tests). All **11 acceptance criteria** passed in Chrome at a 320-pixel viewport against both the development server and the production build. See the [verified user stories](docs/user-stories.md).

## AI tools and model used

OpenAI Codex, using the `gpt-6.2-astra` model, assisted with scoping, architecture, implementation, test writing, code review, and documentation. The project author made the product decisions and manually tested 13 scenarios. The app itself runs locally in the browser and computes comparisons with TypeScript and exact integer arithmetic. It requires no AI service or API key.

## Project documents

- [App roles](docs/app-roles.md) defines the shopper and what they can do.
- [Jobs to be done](docs/jobs-to-be-done.md) describes the two purchase decisions the app supports.
- [User stories](docs/user-stories.md) records the acceptance criteria, boundary cases, and estimates.
- [Architecture decisions](docs/architecture.md) explains the browser-only design, calculation rules, and test strategy.
