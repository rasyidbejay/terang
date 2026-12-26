import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { parseHTML } from 'linkedom'
import { analyse, readable } from '../analyse.js'
import { blank, ready } from '../samples.js'

const run = (html) => analyse(parseHTML(html).document)
const check = (html, name) => run(html).checks.find((c) => c.name === name)
const page = (body, head = '') => `<!doctype html><html lang="en"><head>${head}</head><body>${body}</body></html>`

test('the blank sample has nothing to read, even with a noscript message', () => {
  assert.equal(run(blank).wordCount, 0)
  assert.equal(check(blank, 'Text to read').pass, false)
})

test('the ready sample passes every check', () => {
  assert.deepEqual(run(ready).checks.filter((c) => !c.pass), [])
})

test('text comes out in order, without scripts or hidden parts', () => {
  const { document } = parseHTML(page('<h1>Hi <em>there</em></h1><script>no()</script><div>One<p>Two</p>Three</div><p hidden>no</p>'))
  assert.deepEqual(readable(document), [
    { tag: 'h1', text: 'Hi there' },
    { tag: 'div', text: 'One' },
    { tag: 'p', text: 'Two' },
    { tag: 'div', text: 'Three' },
  ])
})

test('broken structured data fails, and @graph types are found', () => {
  const ld = (json) => page('', `<script type="application/ld+json">${json}</script>`)
  assert.equal(check(ld('{oops'), 'Structured data').found, 'Cannot be read')
  assert.equal(check(ld('{"@graph":[{"@type":"Person"},{"@type":"WebSite"}]}'), 'Structured data').found, 'Person, WebSite')
})

test('noindex, empty links and missing alt text are caught', () => {
  assert.equal(check(page('', '<meta name="robots" content="noindex">'), 'Allowed in search').pass, false)
  assert.equal(check(page('<a href="#">x</a><a href="javascript:void(0)">y</a>'), 'Links to follow').pass, false)
  assert.equal(check(page('<img src="a.jpg"><img src="b.jpg" alt="">'), 'Image descriptions').found, '1 of 2')
})

test('Terang itself can be read without scripts', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  assert.equal(check(html, 'Text to read').pass, true)
  assert.equal(check(html, 'One main heading').pass, true)
})
