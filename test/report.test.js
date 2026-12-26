import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as d from '../site/data.js'
import { search, series, start, table } from '../site/report.js'

test('daily clicks in the chart add up to the total', () => {
  for (const days of [28, 91]) {
    const total = d.sum(d.rows, d.DAYS - days, d.DAYS).clicks
    assert.equal(series('clicks', days).reduce((n, p) => n + p.now, 0), total)
    assert.ok(search({ ...start, days }).includes(total.toLocaleString('en')))
  }
})

test('searches and pages add up to the same clicks', () => {
  const clicks = (by) => [...table({ ...start, by }).matchAll(/<\/th><td>([\d,]+)<\/td>/g)].reduce((n, m) => n + Number(m[1].replace(',', '')), 0)
  assert.equal(clicks('query'), clicks('page'))
})

test('the report covers 91 days ending 30 November, after an equal period', () => {
  assert.equal(d.dateOf(d.DAYS - 1).toISOString().slice(0, 10), '2026-11-30')
  assert.equal(d.dateOf(d.DAYS - 91).toISOString().slice(0, 10), '2026-09-01')
  assert.equal(d.DAYS, 182)
})

test('AI history and indexing totals match their details', () => {
  assert.equal(d.inAnswers(5), d.questions.flatMap(([, r]) => [...r]).filter((s) => s !== 'N').length)
  assert.equal(d.indexing.reasons.reduce((n, [, v]) => n + v, 0), d.indexing.total - d.indexing.indexed)
})

test('the built page has the whole report and says the data is an example', async () => {
  const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8')
  assert.ok(!/<!--\w+-->/.test(html))
  for (const text of ['examples, not real results', 'umbrella repair ipoh', 'Next steps']) assert.ok(html.includes(text), text)
  assert.equal(html.match(/<h1/g).length, 1)
})
