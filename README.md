# QA Automation

TypeScript + Playwright automation project containing two independent test suites:

1. **UI suite** - End-to-end tests for the Booking.com car rental flow, built with the Page Object Model.
2. **API suite** - REST API tests for `https://api.restful-api.dev/objects`, using Playwright's `APIRequestContext`.

## Prerequisites

- Node.js 18 or higher
- npm 9 or higher
- Internet connectivity (tests hit live public endpoints)

## Installation

```bash
cd automation
npm install
npm run install:browsers
```

`install:browsers` installs the Chromium binary required by Playwright.

## Running Tests

| Command | Description |
| --- | --- |
| `npm test` | Runs both UI and API suites |
| `npm run test:ui` | Runs the UI suite only (Chromium) |
| `npm run test:api` | Runs the API suite only (no browser) |
| `npm run test:report` | Opens the last HTML report |

Useful flags:

```bash
npx playwright test --headed          # run UI suite with a visible browser
npx playwright test --debug           # step through tests with the Playwright Inspector
npx playwright test -g "TC-001"       # run a single test by title grep
```

## Project Structure

```
automation/
├── package.json              npm scripts and dependencies
├── tsconfig.json             TypeScript compiler options (strict)
├── playwright.config.ts      Playwright config: 'ui' and 'api' projects
├── pages/
│   └── CarRentalPage.ts      Page Object for the car rental flow
├── tests/
│   ├── ui/
│   │   └── car-rental.spec.ts   5 UI scenarios (TC-001..TC-005)
│   └── api/
│       └── objects.spec.ts      5 REST scenarios against /objects
└── README.md
```

## Test Coverage

### UI Suite - `tests/ui/car-rental.spec.ts`

Scenarios executed against `https://www.booking.com/cars/index.html` for location `New York`. All dates are computed dynamically relative to the execution day.

- **TC-001** Successful search - enters location, picks a future date range (pickup +30 days, return +33 days), submits, asserts the results page loads with at least one result.
- **TC-002** Filter by car type - performs a search, applies the *Small car* filter (Booking's closest equivalent to "Economy"), asserts the filtered result set is still populated.
- **TC-003** Sort by price low to high - performs a search, sorts by price ascending, asserts all visible prices form a non-decreasing sequence.
- **TC-004** Return date before pickup - sets an inverted date range; passes if the calendar refuses the invalid return date OR a validation message surfaces OR navigation does not proceed. Unexpected errors are surfaced, not swallowed.
- **TC-005** Empty location search - submits without a location, asserts a validation message is shown or navigation does not proceed.

The suite uses the Page Object Model (`pages/CarRentalPage.ts`), stable selectors (`data-testid`, ARIA, role) with graceful text/CSS fallbacks, and handles the cookie consent banner when present.

### API Suite - `tests/api/objects.spec.ts`

Scenarios executed via `APIRequestContext` against `https://api.restful-api.dev`.

- **GET /objects** - asserts 200 and that the response body is a non-empty array whose items expose `id` and `name`.
- **GET /objects/1** - asserts 200 and that the returned object contains `id` and a non-empty `name`.
- **GET /objects/999999** - asserts a 404 or equivalent empty/error response for a non-existent id.
- **POST /objects** - creates a `Test Laptop` payload, asserts 200/201 and that the response echoes the submitted `name` and `data`.
- **DELETE /objects/{id}** - creates an object, deletes it, then re-fetches to confirm the resource is gone.

## Reports and Artifacts

- HTML report is written to `playwright-report/` and can be opened with `npm run test:report`.
- On failure, traces, screenshots and videos are retained under `test-results/`.

## Notes

- Booking.com occasionally shows bot protection, localized variants, or A/B-tested markup. The Page Object uses layered selectors (`data-testid`, then role/text, then legacy attributes) to stay resilient, but UI tests may still be flaky in CI.
- `retries: 1` is configured in `playwright.config.ts` to mitigate transient network and rendering flakiness.
