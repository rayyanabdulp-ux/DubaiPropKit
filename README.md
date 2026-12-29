# DubaiPropKit

A dependency-free, open-source toolkit for modeling Dubai property acquisition, rental economics, mortgage repayments, and off-plan installment schedules.

Built for property professionals, investors, and developers who need transparent, repeatable calculations rather than proprietary spreadsheets.

## Try it locally

Requires Node.js 20 or later. No install step or external packages.

```sh
npm run dev
```

Open the printed local URL. Change assumptions and see results instantly. The investment and payment schedule tools can export CSV.

To deploy the web app, upload the repository to GitHub, configure GitHub Pages to serve the root of the default branch, and wait for deployment. The app runs entirely in the browser; it has no account, server-side data collection, or API dependency.

## Use the library

Import the framework-independent calculation functions directly:

```js
import { acquisitionCosts, rentalAnalysis } from './src/calculators.js';

const costs = acquisitionCosts({
  price: 2_500_000,
  registrationRate: 4,
  brokerageRate: 2,
  brokerageTaxRate: 5,
  adminFees: 5_000
});

const result = rentalAnalysis({
  price: costs.price,
  annualRent: 165_000,
  vacancyRate: 5,
  serviceCharges: 18_000,
  managementRate: 5,
  maintenance: 4_000,
  acquisitionFees: costs.totalFees
});

console.log(result.netYield);
```

All rates are percentage points (4 means 4%). Use one consistent currency for a calculation. Returned numbers are unrounded; round only for display or settlement reconciliation.

### Calculation model

| Function | Description |
|---|---|
| `acquisitionCosts` | Separates registration, brokerage, tax on brokerage, administrative fees, other fees and total acquisition cost. |
| `rentalAnalysis` | Gross yield (annual headline rent ÷ price), net yield (net operating income ÷ total acquisition cost), cash-on-cash return (after debt service ÷ initial cash invested) and break-even rent. |
| `mortgagePayment` | Fixed-rate fully amortizing loan payment, total payments and nominal interest. Handles 0% interest. |
| `paymentPlan` | Converts each percentage into an amount, validates total share, and reports any unassigned balance. |

The UI's example inputs are placeholders, not regulatory quotes or market facts. Use actual contract amounts, service charges, rates and lender terms. The mortgage model excludes lender-specific fees, changing rates, and insurance; rent analysis excludes appreciation, income tax, and resale costs. Cash-on-cash is unavailable when the starting cash investment is zero.

## Testing

```sh
npm test
```

Automated tests cover arithmetic, invalid inputs, zero-interest loans, negative cash flow, and complete/incomplete payment plans.

## Project roadmap

- [ ] Add transparent property-sale proceeds and exit-cost calculator
- [ ] Add monthly dates and outstanding balances to payment schedules
- [ ] Add yearly cash flow and scenario comparisons
- [ ] Add Arabic translations and AED formatting options
- [ ] Add accessibility and browser integration tests
- [ ] Collect verified examples with source dates for jurisdiction-specific assumptions

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Contributions welcome: correctness fixes, reproducible examples, documentation, localization, and accessibility. Please avoid uploading client information or property documents containing personal data.

## License

MIT. See [LICENSE](LICENSE).
