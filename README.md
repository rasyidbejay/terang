# Terang

A sample SEO and GEO report, in one page.

**All data is made up.** The shop, its rivals and every result are invented. No search engine or AI assistant was measured.

## What is in it

- Google search: clicks, impressions, click rate and position, with two date ranges
- Searches and pages, which can be sorted
- AI answers: 12 questions checked across four assistants
- Site health: speed scores and pages in Google
- Work done and next steps

## How it works

- `site/data.js`: the made-up data. Totals are added up from the same daily rows, so charts and tables agree
- `site/report.js`: turns the data into HTML and charts
- `site/app.js`: filters, sorting and the chart reader
- `build.mjs`: writes the whole report into `site/index.html`, so it can be read without running scripts

There are no libraries.

```sh
npm test       # build and test
npm start      # open it locally
```
