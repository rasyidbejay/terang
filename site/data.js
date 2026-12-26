// Every number here is made up. The shop, its rivals and all results are invented for this sample report.
// Daily figures come from a fixed seed, so the report is the same on every load, and all totals are
// added up from the same daily rows, so the tables and charts always agree.

export const shop = { name: 'Kedai Payung Hujan', about: 'Umbrellas, raincoats and repairs. Ipoh and online.' }

const DAY = 86400000
const START = Date.UTC(2026, 5, 2)
export const DAYS = 182
export const dateOf = (i) => new Date(START + i * DAY)

function random(seed) {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// [search, page, views a day at the start, at the end, position at the start, at the end, click boost]
const searches = [
  ['kedai payung hujan', '/', 29, 41, 1.2, 1.1, 1.5],
  ['payung hujan', '/umbrellas', 195, 265, 9.2, 5.2, 1],
  ['beli payung online', '/umbrellas', 96, 138, 7.3, 3.8, 1],
  ['windproof umbrella malaysia', '/umbrellas/windproof', 75, 122, 6.9, 2.9, 1.1],
  ['baju hujan motor', '/raincoats/motorcycle', 247, 342, 11.1, 7.1, 1],
  ['motorcycle raincoat', '/raincoats/motorcycle', 109, 128, 9.8, 8.4, 1],
  ['umbrella repair ipoh', '/repair', 21, 31, 2.7, 1.3, 1.2],
  ['cara baiki payung', '/guides/fix-an-umbrella', 44, 118, 13.7, 4.1, 0.8],
  ['how to fix umbrella', '/guides/fix-an-umbrella', 53, 109, 15.1, 6.3, 0.8],
  ['best umbrella for monsoon', '/guides/monsoon', 36, 126, 16.4, 4.6, 0.9],
  ['payung lipat kecil', '/umbrellas/folding', 86, 92, 7.9, 6.6, 1],
  ['golf umbrella malaysia', '/umbrellas/golf', 47, 52, 7.2, 8.8, 1],
  ['payung budak', '/umbrellas/kids', 39, 44, 6.4, 7.9, 1],
  ['raincoat for kids', '/raincoats/kids', 68, 71, 12.2, 11.4, 1],
]

export const rows = searches.map(([query, page, v0, v1, p0, p1, boost], n) => {
  const next = random(n * 101 + 7)
  const days = Array.from({ length: DAYS }, (_, i) => {
    const t = i / (DAYS - 1)
    const ease = t * t * (3 - 2 * t)
    const weekday = dateOf(i).getUTCDay()
    const weekend = weekday === 0 || weekday === 6 ? 1.12 : 1
    const position = Math.max(1, p0 + (p1 - p0) * ease + (next() - 0.5) * 0.9)
    const views = Math.round((v0 + (v1 - v0) * ease) * weekend * (0.82 + next() * 0.36))
    const rate = Math.min(0.55, (0.31 / position ** 0.95) * boost)
    return { views, position, clicks: Math.min(views, Math.round(views * rate * (0.8 + next() * 0.4))) }
  })
  return { query, page, days }
})

export function sum(list, from, to) {
  let clicks = 0
  let views = 0
  let weighted = 0
  for (const row of list)
    for (let i = from; i < to; i++) {
      const d = row.days[i]
      clicks += d.clicks
      views += d.views
      weighted += d.position * d.views
    }
  return { clicks, views, rate: views ? (clicks / views) * 100 : 0, position: views ? weighted / views : 0 }
}

export const ranges = {
  28: { name: 'Last 28 days', days: 28, text: '3 to 30 November 2026', before: 'previous 28 days' },
  91: { name: 'Last 3 months', days: 91, text: '1 September to 30 November 2026', before: 'previous 3 months' },
}

export const devices = [['Phone', 0.74], ['Computer', 0.22], ['Tablet', 0.04]]

// AI answers. L = the answer links to the shop, M = it names the shop, N = neither
export const assistants = ['ChatGPT', 'Gemini', 'Perplexity', 'Claude']
export const months = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']
export const questions = [
  ['Where can I repair an umbrella in Ipoh?', 'LLLM'],
  ['Which umbrella is best for monsoon season?', 'MLLN'],
  ['How do I fix a bent umbrella rib?', 'LLLL'],
  ['Where can I buy a windproof umbrella in Malaysia?', 'MNLM'],
  ['Is it worth repairing an umbrella?', 'NMLN'],
  ['Baju hujan motor yang tahan lama?', 'NLMN'],
  ['Kedai payung di Ipoh?', 'MLLM'],
  ['How long should a good umbrella last?', 'NNLN'],
  ['Best raincoat for motorcycle riders?', 'NNMN'],
  ['Cara baiki payung patah?', 'MLLN'],
  ['Best golf umbrella in Malaysia?', 'NNNN'],
  ['What raincoat size for a 6 year old?', 'NNNN'],
]
const now = (a) => questions.filter(([, r]) => r[a] !== 'N').length
export const history = [
  [0, 1, 2, 3, 5, now(0)],
  [1, 1, 2, 4, 6, now(1)],
  [1, 2, 4, 6, 8, now(2)],
  [0, 0, 1, 2, 3, now(3)],
]
export const answers = questions.length * assistants.length
export const inAnswers = (month) => history.reduce((n, h) => n + h[month], 0)
export const rivals = [
  [shop.name, inAnswers(5)],
  ['Payung Jaya (made up)', 29],
  ['RainMate Store (made up)', 17],
  ['Hujan Gear (made up)', 11],
]

// Google's own limits for a good and a poor score
export const vitals = [
  { name: 'Loading', code: 'LCP', unit: ' s', good: 2.5, poor: 4, phone: 2.1, computer: 1.4 },
  { name: 'Reaction to taps', code: 'INP', unit: ' ms', good: 200, poor: 500, phone: 240, computer: 90 },
  { name: 'Layout movement', code: 'CLS', unit: '', good: 0.1, poor: 0.25, phone: 0.04, computer: 0.02 },
]
export const indexing = { total: 64, indexed: 58, reasons: [['Copy of another page', 3], ['Crawled, not indexed yet', 2], ['Page not found', 1]] }

export const work = [
  ['September', 'Rewrote titles and descriptions on 22 product pages', 'Search'],
  ['September', 'Added product, shop and question data to every page', 'AI answers'],
  ['October', 'Rewrote the umbrella repair guide in English and Malay', 'Search + AI'],
  ['October', 'Merged 9 thin colour pages into their main product', 'Site health'],
  ['November', 'Updated the monsoon buying guide before the rain peaked', 'Search + AI'],
  ['November', 'Cut the size of product photos, so phone pages load faster', 'Site health'],
]
export const next = [
  ['High', 'Fix slow taps on phone product pages', 'The colour picker blocks the page. It is the only speed score that is not good.'],
  ['High', 'Win back golf and kids umbrellas', 'Both slipped down Google. The pages need sizes, prices and real photos.'],
  ['Medium', 'Write a raincoat size guide', 'No assistant shows the shop for size questions, and no page answers them.'],
  ['Medium', 'Point 3 copied pages to the original', 'Google skips them now, so any links to them are wasted.'],
  ['Low', 'Ask repair customers for reviews', 'Assistants often use reviews when they pick a local shop.'],
]
