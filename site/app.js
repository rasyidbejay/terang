import { ai, frame, metrics, search, series, start } from './report.js'

const $ = (id) => document.getElementById(id)
const body = $('search-body')
const state = { ...start }
const room = (el) => Math.max(300, Math.round(el.clientWidth))

function draw() {
  state.width = room($('trend'))
  const focus = document.activeElement?.closest?.('#search-body button')
  const same = focus && ['metric', 'by', 'days', 'sort'].map((k) => focus.dataset[k] && `[data-${k}="${focus.dataset[k]}"]`).find(Boolean)
  const open = body.querySelector('details').open
  body.innerHTML = search(state)
  body.querySelector('details').open = open
  if (same) body.querySelector(same).focus()
  watch()
}

body.addEventListener('click', (e) => {
  const { metric, by, days, sort } = e.target.closest('button')?.dataset || {}
  if (metric) state.metric = metric
  else if (by) state.by = by
  else if (days) state.days = Number(days)
  else if (sort) state.sort = sort
  else return
  draw()
})

// The line that follows the pointer, or the arrow keys, and reads out one day
function watch() {
  const box = $('trend')
  const svg = box.querySelector('svg')
  const tip = box.querySelector('.tip')
  const cross = svg.querySelector('.cross')
  const points = series(state.metric, state.days)
  const m = metrics[state.metric]
  const f = frame(state.width)
  const plot = state.width - f.left - f.right
  const path = svg.querySelector('path.now').getAttribute('d').split(/[ML]/).slice(1).map((p) => p.split(' ').map(Number))
  let at = points.length - 1

  const show = (n) => {
    at = Math.min(points.length - 1, Math.max(0, n))
    const [x, y] = path[at]
    const p = points[at]
    cross.setAttribute('visibility', 'visible')
    cross.querySelector('line').setAttribute('x1', x)
    cross.querySelector('line').setAttribute('x2', x)
    cross.querySelector('circle').setAttribute('cx', x)
    cross.querySelector('circle').setAttribute('cy', y)
    tip.replaceChildren(...[[m.show(p.now), p.label], [m.show(p.was), `${p.wasLabel}, before`]].map(([value, label]) => {
      const line = document.createElement('p')
      const strong = document.createElement('strong')
      strong.textContent = value
      line.append(strong, ` ${label}`)
      return line
    }))
    tip.hidden = false
    tip.style.left = `${Math.min(state.width - tip.offsetWidth, Math.max(0, x > state.width / 2 ? x - tip.offsetWidth - 14 : x + 14))}px`
  }
  const hide = () => {
    tip.hidden = true
    cross.setAttribute('visibility', 'hidden')
  }
  svg.addEventListener('pointermove', (e) => show(Math.round(((e.clientX - svg.getBoundingClientRect().left - f.left) / plot) * (points.length - 1))))
  svg.addEventListener('pointerleave', hide)
  svg.addEventListener('focus', () => svg.matches(':focus-visible') && show(at))
  svg.addEventListener('blur', hide)
  svg.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    show(at + step)
  })
}

const drawAi = () => ($('ai-body').innerHTML = ai({ width: room($('ai-trend')) }))
let last = innerWidth
addEventListener('resize', () => {
  if (innerWidth === last) return
  last = innerWidth
  draw()
  drawAi()
})

$('print').addEventListener('click', () => print())

// Marks the section being read in the menu
const links = [...document.querySelectorAll('nav a')]
const heads = links.map((a) => $(a.hash.slice(1)))
const mark = () => {
  const now = heads.findLastIndex((h) => h.getBoundingClientRect().top < innerHeight * 0.35)
  links.forEach((a, i) => (i === Math.max(0, now) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))
}
addEventListener('scroll', mark, { passive: true })

draw()
drawAi()
mark()
