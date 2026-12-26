// Turns the data into HTML. Used by build.mjs, so the page is readable without scripts, and by app.js in the browser.
import * as d from './data.js'

const full = (n) => Math.round(n).toLocaleString('en')
const day = (i, opts = { day: 'numeric', month: 'short' }) => d.dateOf(i).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' })

export const metrics = {
  clicks: { name: 'Clicks', color: '#1a73e8', show: full },
  views: { name: 'Impressions', color: '#9334e6', show: full },
  rate: { name: 'Click rate', color: '#00796b', show: (n) => `${n.toFixed(1)}%` },
  position: { name: 'Average position', color: '#c5500a', show: (n) => n.toFixed(1), lowIsGood: true },
}

const span = (days) => ({ from: d.DAYS - days, to: d.DAYS, back: d.DAYS - days * 2 })
const both = (list, days) => {
  const { from, to, back } = span(days)
  return { now: d.sum(list, from, to), was: d.sum(list, back, from) }
}

// "+12%" for amounts, "3.1 places up" for position
function change(key, now, was) {
  const diff = now[key] - was[key]
  if (Math.abs(diff) < 0.05) return '<span class="change">No change</span>'
  const good = metrics[key].lowIsGood ? diff < 0 : diff > 0
  let text = `${diff > 0 ? '+' : '−'}${Math.abs((diff / was[key]) * 100).toFixed(0)}%`
  if (key === 'rate') text = `${diff > 0 ? '+' : '−'}${Math.abs(diff).toFixed(1)} points`
  if (key === 'position') text = `${Math.abs(diff).toFixed(1)} ${diff < 0 ? 'better' : 'worse'}`
  return `<span class="change ${good ? 'up' : 'down'}"><i aria-hidden="true">${(key === 'position' ? diff < 0 : diff > 0) ? '▲' : '▼'}</i> ${text}</span>`
}

function ticks(max) {
  const step = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000].find((s) => max / s <= 4)
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step)
}

export function series(key, days) {
  const { from, to, back } = span(days)
  const at = (i) => d.sum(d.rows, i, i + 1)[key]
  const points = []
  for (let i = from; i < to; i++) points.push({ i, label: day(i), now: at(i), was: at(back + i - from), wasLabel: day(back + i - from) })
  return points
}

export const frame = (width) => ({ width, height: width < 560 ? 250 : 300, left: 46, right: 14, top: 14, bottom: 30 })

export function trend(key, days, width) {
  const m = metrics[key]
  const f = frame(width)
  const points = series(key, days)
  const marks = ticks(Math.max(...points.flatMap((p) => [p.now, p.was])))
  const max = marks.at(-1)
  const x = (n) => f.left + (n / (points.length - 1)) * (width - f.left - f.right)
  // Position 1 is the best, so that axis runs downwards
  const y = (v) => (m.lowIsGood ? f.top + (v / max) * (f.height - f.top - f.bottom) : f.height - f.bottom - (v / max) * (f.height - f.top - f.bottom))
  const line = (get) => points.map((p, n) => `${n ? 'L' : 'M'}${x(n).toFixed(1)} ${y(get(p)).toFixed(1)}`).join('')
  const every = Math.ceil(points.length / (width < 560 ? 3 : 6))
  const end = points.at(-1)
  const base = f.height - f.bottom
  return `<svg viewBox="0 0 ${width} ${f.height}" width="100%" tabindex="0" role="img" aria-label="${m.name} by day, with the ${d.ranges[days].before} for comparison. Use the arrow keys to read each day.">
    ${marks.map((v) => `<line class="grid" x1="${f.left}" x2="${width - f.right}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${f.left - 8}" y="${y(v) + 4}" text-anchor="end">${key === 'rate' ? `${v}%` : full(v) === '0' && m.lowIsGood ? '' : v % 1 ? v : full(v)}</text>`).join('')}
    ${points.map((p, n) => (n % every === 0 ? `<text class="tick" x="${x(n)}" y="${f.height - 8}" text-anchor="${n ? 'middle' : 'start'}">${p.label}</text>` : '')).join('')}
    <path d="${line((p) => p.was)}" class="was"/>
    ${m.lowIsGood ? '' : `<path d="${line((p) => p.now)}L${x(points.length - 1)} ${base}L${f.left} ${base}Z" fill="${m.color}" opacity=".1"/>`}
    <path d="${line((p) => p.now)}" class="now" stroke="${m.color}"/>
    <circle cx="${x(points.length - 1)}" cy="${y(end.now)}" r="5" fill="${m.color}" class="dot"/>
    <g class="cross" visibility="hidden"><line y1="${f.top}" y2="${base}"/><circle r="5" fill="${m.color}" class="dot"/></g>
  </svg>`
}

const weekly = (key, days) => {
  const { from, to, back } = span(days)
  const out = []
  for (let i = from; i < to; i += 7)
    out.push(`<tr><td>${day(i)} to ${day(Math.min(i + 6, to - 1))}</td><td>${metrics[key].show(d.sum(d.rows, i, Math.min(i + 7, to))[key])}</td><td>${metrics[key].show(d.sum(d.rows, back + i - from, back + Math.min(i + 7, to) - from)[key])}</td></tr>`)
  return `<table class="plain"><thead><tr><th>Week</th><th>This period</th><th>Before</th></tr></thead><tbody>${out.join('')}</tbody></table>`
}

function groups(by) {
  if (by === 'query') return d.rows.map((r) => ({ name: r.query, list: [r] }))
  return [...new Set(d.rows.map((r) => r.page))].map((page) => ({ name: page, list: d.rows.filter((r) => r.page === page) }))
}

export function table({ by, days, sort }) {
  const list = groups(by).map((g) => ({ name: g.name, ...both(g.list, days) }))
  list.sort((a, b) => (sort === 'position' ? a.now.position - b.now.position : b.now[sort] - a.now[sort]))
  const top = Math.max(...list.map((r) => r.now.clicks))
  const head = (key) => `<th aria-sort="${sort === key ? (key === 'position' ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${key}">${key === 'position' ? 'Position' : metrics[key].name}${sort === key ? '<i aria-hidden="true"> ↓</i>' : ''}</button></th>`
  return `<table class="data"><thead><tr><th>${by === 'query' ? 'Search' : 'Page'}</th>${['clicks', 'views', 'rate', 'position'].map(head).join('')}<th>Position change</th></tr></thead><tbody>${list
    .map(
      (r) => `<tr><th scope="row">${r.name}<i class="bar" style="width:${((r.now.clicks / top) * 100).toFixed(1)}%"></i></th><td>${full(r.now.clicks)}</td><td>${full(r.now.views)}</td><td>${metrics.rate.show(r.now.rate)}</td><td>${r.now.position.toFixed(1)}</td><td>${change('position', r.now, r.was)}</td></tr>`,
    )
    .join('')}</tbody></table>`
}

const bands = [['Top 3', 0, 3, '#0842a0'], ['4 to 10', 3, 10, '#1a73e8'], ['11 and lower', 10, 999, '#c4c7c5']]
function ranks(days) {
  const count = (which) => bands.map(([, a, b]) => d.rows.filter((r) => { const p = both([r], days)[which].position; return p > a && p <= b }).length)
  const row = (name, list) => `<div class="split"><span>${name}</span><div>${list.map((n, i) => (n ? `<b style="flex:${n};background:${bands[i][3]};color:${i === 2 ? '#1f1f1f' : '#fff'}" title="${bands[i][0]}: ${n} searches">${n}</b>` : '')).join('')}</div></div>`
  return `${row('Before', count('was'))}${row('Now', count('now'))}<ul class="key">${bands.map((b) => `<li><i style="background:${b[3]}"></i>${b[0]}</li>`).join('')}</ul>`
}

const hbar = (name, value, max, text, color = '#1a73e8') => `<div class="hbar"><span>${name}</span><div><i style="width:${(value / max) * 100}%;background:${color}"></i><b>${text}</b></div></div>`

export function search({ metric, by, days, sort, width }) {
  const { now, was } = both(d.rows, days)
  const range = d.ranges[days]
  return `
  <div class="filters"><div class="pills" role="group" aria-label="Date range">${Object.values(d.ranges).reverse().map((r) => `<button type="button" data-days="${r.days}" aria-pressed="${r.days === days}">${r.name}</button>`).join('')}</div><p>${range.text}, compared with the ${range.before}</p></div>
  <div class="card flush">
    <div class="metrics" role="group" aria-label="Choose what the chart shows">${Object.entries(metrics).map(([key, m]) => `<button type="button" data-metric="${key}" aria-pressed="${key === metric}" style="--c:${m.color}"><span>${m.name}</span><strong>${m.show(now[key])}</strong>${change(key, now, was)}</button>`).join('')}</div>
    <div class="chart" id="trend">${trend(metric, days, width)}<div class="tip" hidden></div></div>
    <ul class="key lines"><li><i style="background:${metrics[metric].color}"></i>This period</li><li><i class="dash"></i>Before</li></ul>
    <details><summary>Show weekly numbers</summary><div class="scroll">${weekly(metric, days)}</div></details>
  </div>
  <div class="card">
    <div class="row"><h3>What brings people in</h3><div class="pills" role="group" aria-label="Group by">${[['query', 'Searches'], ['page', 'Pages']].map(([k, n]) => `<button type="button" data-by="${k}" aria-pressed="${k === by}">${n}</button>`).join('')}</div></div>
    <div class="scroll">${table({ by, days, sort })}</div>
  </div>
  <div class="two">
    <div class="card"><h3>Where the ${d.rows.length} searches rank</h3>${ranks(days)}</div>
    <div class="card"><h3>Clicks by device</h3>${d.devices.map(([n, share]) => hbar(n, share, 1, `${Math.round(share * 100)}%`)).join('')}</div>
  </div>`
}

const state = { L: ['Linked', 'link'], M: ['Named', 'named'], N: ['Missing', 'none'] }
const aiColors = ['#1a73e8', '#e8710a', '#12a4af', '#d93025']

export function aiTrend(width) {
  const f = { ...frame(width), right: 96 }
  const max = d.questions.length
  const x = (n) => f.left + (n / 5) * (width - f.left - f.right)
  const y = (v) => f.height - f.bottom - (v / max) * (f.height - f.top - f.bottom)
  // Keep the names at the line ends apart
  const ends = d.history.map((h, a) => ({ a, y: y(h[5]) })).sort((p, q) => p.y - q.y)
  ends.forEach((e, i) => { if (i) e.y = Math.max(e.y, ends[i - 1].y + 18) })
  const lift = Math.max(0, ends.at(-1).y - (f.height - f.bottom))
  return `<svg viewBox="0 0 ${width} ${f.height}" width="100%" role="img" aria-label="Questions where each assistant names or links to the shop, June to November. The same numbers are in the table below.">
    ${[0, 3, 6, 9, 12].map((v) => `<line class="grid" x1="${f.left}" x2="${width - f.right}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${f.left - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
    ${d.months.map((m, n) => `<text class="tick" x="${x(n)}" y="${f.height - 8}" text-anchor="middle">${m}</text>`).join('')}
    ${d.history.map((h, a) => `<path class="now" stroke="${aiColors[a]}" d="${h.map((v, n) => `${n ? 'L' : 'M'}${x(n)} ${y(v)}`).join('')}"/>${h.map((v, n) => `<g class="hit"><title>${d.assistants[a]}, ${d.months[n]}: ${v} of ${max}</title><circle cx="${x(n)}" cy="${y(v)}" r="13" fill="transparent"/><circle class="dot" cx="${x(n)}" cy="${y(v)}" r="5" fill="${aiColors[a]}"/></g>`).join('')}`).join('')}
    ${ends.map((e) => `<text class="end" x="${x(5) + 14}" y="${e.y - lift + 5}">${d.assistants[e.a]}</text>`).join('')}
  </svg>`
}

export function ai({ width }) {
  const max = d.rivals[1][1] > d.rivals[0][1] ? d.rivals[1][1] : d.rivals[0][1]
  return `
  <div class="card"><h3>Questions where the shop shows up, out of ${d.questions.length}</h3>
    <div class="chart" id="ai-trend">${aiTrend(width)}</div>
    <details><summary>Show monthly numbers</summary><div class="scroll"><table class="plain"><thead><tr><th>Assistant</th>${d.months.map((m) => `<th>${m}</th>`).join('')}</tr></thead><tbody>${d.history.map((h, a) => `<tr><td>${d.assistants[a]}</td>${h.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>
  </div>
  <div class="card"><h3>What each assistant said in November</h3>
    <div class="scroll"><table class="data answers"><thead><tr><th>Question</th>${d.assistants.map((a) => `<th>${a}</th>`).join('')}</tr></thead><tbody>${d.questions.map(([q, r]) => `<tr><th scope="row">${q}</th>${[...r].map((s) => `<td><span class="tag ${state[s][1]}">${state[s][0]}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>
  </div>
  <div class="card"><h3>Who shows up, out of ${d.answers} answers</h3>${d.rivals.map(([n, v], i) => hbar(n, v, max, v, i ? '#9aa0a6' : '#1a73e8')).join('')}</div>`
}

const score = (v, x) => (x <= v.good ? ['Good', 'good'] : x <= v.poor ? ['Needs work', 'warn'] : ['Poor', 'bad'])
export function health() {
  const { total, indexed, reasons } = d.indexing
  return `<div class="card"><h3>Speed for real visitors</h3><div class="vitals">${d.vitals
    .map((v) => `<div><h4>${v.name} <small>${v.code}</small></h4>${[['Phone', v.phone], ['Computer', v.computer]].map(([n, x]) => {
      const [text, kind] = score(v, x)
      const end = v.poor * 1.25
      return `<div class="vital"><p><span>${n}</span><b>${x}${v.unit}</b><em class="${kind}">${text}</em></p><div class="gauge"><i style="width:${(v.good / end) * 100}%"></i><i style="width:${((v.poor - v.good) / end) * 100}%"></i><i style="width:${((end - v.poor) / end) * 100}%"></i><u style="left:${(x / end) * 100}%"></u></div></div>`
    }).join('')}<p class="limit">Good is ${v.good}${v.unit} or less</p></div>`).join('')}</div></div>
  <div class="card"><h3>${indexed} of ${total} pages are in Google</h3><div class="meter" role="img" aria-label="${indexed} of ${total} pages indexed"><i style="width:${(indexed / total) * 100}%"></i></div>
    <div class="scroll"><table class="plain"><thead><tr><th>Why the other ${total - indexed} are not</th><th>Pages</th></tr></thead><tbody>${reasons.map(([r, n]) => `<tr><td>${r}</td><td>${n}</td></tr>`).join('')}</tbody></table></div></div>`
}

export function overview() {
  const { now, was } = both(d.rows, 91)
  const grew = Math.round((now.clicks / was.clicks - 1) * 100)
  const tile = (name, value, note, go) => `<a class="tile" href="#${go}"><span>${name}</span><strong>${value}</strong><small>${note}</small></a>`
  return `<h1>Google clicks grew ${grew}% as the rain came in.</h1>
  <p class="lead">${d.shop.name} earned ${full(now.clicks)} clicks from Google between September and November. It now shows up in ${d.inAnswers(5)} of ${d.answers} AI test answers, up from ${d.inAnswers(2)} in August.</p>
  <div class="tiles">
    ${tile('Clicks from Google', full(now.clicks), `${full(was.clicks)} in the 3 months before`, 'search')}
    ${tile('Average position', now.position.toFixed(1), `${was.position.toFixed(1)} before. Lower is better`, 'search')}
    ${tile('Shown in AI answers', `${d.inAnswers(5)} of ${d.answers}`, `${d.inAnswers(2)} in August`, 'ai')}
    ${tile('Pages in Google', `${d.indexing.indexed} of ${d.indexing.total}`, `${d.indexing.total - d.indexing.indexed} need a fix`, 'health')}
  </div>
  <div class="two brief">
    <div class="card"><h2>Working well</h2><ul><li>The repair guide brings in people who search in English and in Malay.</li><li>The monsoon guide was updated early and climbed as the rain started.</li><li>Perplexity links to the shop more than any other assistant.</li></ul></div>
    <div class="card"><h2>Needs attention</h2><ul><li>Golf and kids umbrellas slipped down Google.</li><li>Phone pages are slow to react to taps.</li><li>No assistant shows the shop for raincoat sizes.</li></ul></div>
  </div>`
}

export const done = () => `<div class="card"><ul class="log">${d.work.map(([m, t, k]) => `<li><span>${m}</span><p>${t}</p><em>${k}</em></li>`).join('')}</ul></div>`
export const plan = () => `<div class="card"><ol class="plan">${d.next.map(([p, t, w]) => `<li><em class="${p.toLowerCase()}">${p}</em><div><h3>${t}</h3><p>${w}</p></div></li>`).join('')}</ol></div>`

export const start = { metric: 'clicks', by: 'query', days: 91, sort: 'clicks', width: 960 }
