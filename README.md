# 13-Week Cash Flow

The CFO's favourite tool: a rolling 13-week cash forecast that flags your tightest week.

**Live demo: [essa-shakeel.github.io/thirteen-week-cash-flow/](https://essa-shakeel.github.io/thirteen-week-cash-flow/)**

[![13-Week Cash Flow screenshot](assets/preview.png)](https://essa-shakeel.github.io/thirteen-week-cash-flow/)

[![tests](https://github.com/Essa-Shakeel/thirteen-week-cash-flow/actions/workflows/test.yml/badge.svg)](https://github.com/Essa-Shakeel/thirteen-week-cash-flow/actions/workflows/test.yml) ![license: MIT](https://img.shields.io/badge/license-MIT-blue) ![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen)

Tool #71 of **[Finance 100](https://github.com/Essa-Shakeel/finance-100)**: 100 free, open-source money tools by [Essa Shakeel](https://www.essashakeel.com). Category: Business & Freelance.

## Features

- Rolling 13-week table of receipts, payments, net flow and ending cash
- Weekly, every-2-weeks, monthly and one-off items, with day-31 handling for short months
- Flags every week that ends below your minimum cash and names the tightest week
- Line chart of ending cash against the minimum
- Saves your items in your browser and exports the table to CSV

## How it works

Each item lands in the weeks its schedule hits. Ending cash for a week is `opening cash + receipts - payments`, carried forward week to week. The tightest week is the lowest ending cash. Weeks below the minimum are those where ending cash is under the floor you set.

The full method, assumptions and limits are on the page under **How it works**.

## Run it locally

No build step and no dependencies. It is plain HTML, CSS and JavaScript modules.

```bash
git clone https://github.com/Essa-Shakeel/thirteen-week-cash-flow.git
cd thirteen-week-cash-flow
npx serve .            # or: python -m http.server 8000
```

Then open the URL it prints. Browsers block JavaScript modules on `file://`, so you need a local server rather than double-clicking `index.html`.

## Tests

```bash
node --test "test/*.test.mjs"
```

All the math lives in `js/calc.js` as pure functions with unit tests in `test/`. `js/app.js` connects them to the page, and GitHub Actions runs the tests on every push.

```
index.html        page and inputs
js/calc.js        the finance math (pure, tested)
js/app.js         UI wiring
js/fin.js         shared finance helpers (PMT, NPV, IRR, ...)
js/ui.js          formatting, forms, CSV, local storage
js/chart.js       tiny canvas charts, no libraries
test/             node:test unit tests
```

## Privacy

Everything runs in your browser. No accounts, no tracking, no server: nothing you type leaves your device.

## Disclaimer

This is an educational tool, not financial, tax, legal or investment advice. Check the results against official sources or a qualified professional before you make decisions.

## Contributing

Issues and pull requests are welcome. Keep the zero-dependency approach and add a test for any change to `js/calc.js`.

## License

[MIT](LICENSE) © 2026 [Essa Shakeel](https://www.essashakeel.com)
