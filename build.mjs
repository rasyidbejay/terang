// Writes site/index.html with the whole report in it, so it can be read without running scripts.
import { readFile, writeFile } from 'node:fs/promises'
import * as r from './site/report.js'

const parts = { overview: r.overview(), search: r.search(r.start), ai: r.ai(r.start), health: r.health(), done: r.done(), plan: r.plan() }
let html = await readFile(new URL('template.html', import.meta.url), 'utf8')
for (const [name, body] of Object.entries(parts)) html = html.replace(`<!--${name}-->`, () => body)
await writeFile(new URL('site/index.html', import.meta.url), html)
console.log('site/index.html written')
