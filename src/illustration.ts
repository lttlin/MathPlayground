import { diagram } from './diagram.ts'
import { fmt, formatSlope, locale, t } from './i18n.ts'
import { curves, derivative, det, triangle, type Lab, type Point } from './math.ts'
import type { State } from './panels.ts'
import { position, type Diagram } from './plot.ts'

// A 16:9 slide. Coordinates are logical units, independent of device pixel ratio.
export const resolution = { width: 2560, height: 1440 }
type Viewport = { width: number; height: number }
export type Snapshot = { state: State; viewport: Viewport }
const plot = { x: 40, y: 108, width: 760, height: 572, id: 'single', puzzleZoom: 1.18 }
const left = 844,
  right = 1228
const escape = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function text(x: number, y: number, value: string, size: number, color = 'ink', anchor = 'start') {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="var(--${color})" font-weight="700" text-anchor="${anchor}">${escape(value)}</text>`
}
const section = (y: number, title: string) => text(left, y, title, 21, 'muted')
const rule = (y: number) => `<path d="M${left} ${y}H${right}" stroke="var(--border)" stroke-width="2"/>`
const note = (value: string) =>
  `<rect x="${left}" y="604" width="${right - left}" height="58" rx="12" fill="var(--wash)"/>` +
  text((left + right) / 2, 640, value, 18, 'accent', 'middle')
const rounded = (value: number) => Math.abs(+value.toFixed(3) - value) > 1e-10
const relation = (approx: boolean) => (approx ? '≈' : '=')
const point = (name: string, p: Point) => `${name} ${relation(p.some(rounded))} ${position(p)}`

function geometryNotes(s: State) {
  const { a, b } = s
  const { a2, b2, c, c2 } = triangle(a, b)
  let out = section(153, t('lengths'))
  const terms = [
    ['a', a, a2],
    ['b', b, b2],
    ['c', c, c2],
  ] as const
  terms.forEach(([name, n, square], index) => {
    const y = 216 + index * 56
    out +=
      `<g class="${name}">` +
      text(left, y, `${name} ${relation(rounded(n))} ${fmt(n)}`, 28, 'text') +
      text(right, y, `${name}² = ${square}`, 28, 'text', 'end') +
      '</g>'
  })
  out +=
    rule(367) +
    section(420, t('equation')) +
    text(left, 484, 'a² + b² = c²', 38) +
    text(left, 544, `${a2} + ${b2} = ${c2}`, 38, 'accent')
  if (s.rearranging) {
    out += text(left, 598, `${t('progress')}  ·  ${fmt(s.progress * 100)}%`, 19, 'muted')
    out += note(`${t('gap')} = ${c2}`)
  }
  return out
}

function matrixImage(s: State, determinant: number) {
  if (determinant !== 0) return determinant > 0 ? 'positive' : 'negative'
  return s.matrix.every((n) => n === 0) ? 'toPoint' : 'toLine'
}

function algebraNotes(s: State) {
  const [a, b, c, d] = s.matrix
  const determinant = det(s.matrix)
  const sign = matrixImage(s, determinant)
  const swatch =
    determinant !== 0
      ? '<rect x="1068" y="302" width="18" height="18" class="parallelogram"/>'
      : sign === 'toPoint'
        ? '<circle cx="1077" cy="311" r="6" fill="#5581ff"/>'
        : '<path d="M1068 316l18-10" class="collapsed"/>'
  return (
    section(153, t('matrix')) +
    '<g class="a">' +
    text(left, 218, point('u', [a, c]), 30, 'text') +
    '</g>' +
    '<g class="b">' +
    text(left, 274, point('v', [b, d]), 30, 'text') +
    '</g>' +
    '<rect x="844" y="302" width="18" height="18" fill="none" class="original"/>' +
    text(875, 318, t('original'), 17, 'muted') +
    swatch +
    text(1098, 318, t('image'), 17, 'muted') +
    rule(352) +
    section(397, t('det')) +
    text(left, 448, `det A = ${fmt(determinant)}`, 34) +
    section(508, t('area')) +
    text(left, 559, `|det A| = ${fmt(Math.abs(determinant))}`, 34, 'accent') +
    note(t(sign))
  )
}

function calculusNotes(s: State) {
  const { x, h, curve } = s
  const { p, q, secant, tangent } = derivative(x, h, curve)
  function slope(name: 'secant' | 'tangent', n: number | null, y: number) {
    const sample = n === null ? '' : `<path d="M${left} ${y - 7}h36" class="${name}"/>`
    const reading = formatSlope(n)
    return (
      sample + text(left + 48, y, t(name), 21) + text(right, y, reading, n === null ? 21 : 26, 'ink', 'end')
    )
  }
  return (
    section(149, t('curve')) +
    text(left, 206, 'y = ' + curves[curve], 36, 'accent') +
    text(left, 252, `x = ${fmt(x)}  h = ${fmt(h)}`, 24) +
    rule(282) +
    '<g class="a">' +
    text(left, 337, point('P', p), 26, 'text') +
    '</g>' +
    '<g class="b">' +
    text(left, 383, point('Q', q), 26, 'text') +
    '</g>' +
    rule(414) +
    section(459, t('slopes')) +
    slope('secant', secant, 518) +
    slope('tangent', tangent, 574) +
    (tangent === null ? note(t('cornerSlopes')) : note(`f′(${fmt(x)}) = ${fmt(tangent)}`))
  )
}

// Keep mathematical points, without any touch targets or editing affordances.
function points(lab: Lab, data: Diagram) {
  if (lab === 'geometry') return ''
  const [p, q] = data.handles.map((h) => h.point)
  const near = Math.hypot(p[0] - q[0], p[1] - q[1]) < 12
  return data.handles
    .map(
      ({ point: [x, y], color }, i) =>
        `<circle class="${color}" cx="${x}" cy="${y}" r="${near ? (i === 0 ? 8 : 4) : 6}" fill="var(--tone)" stroke="var(--plot)" stroke-width="1.5"/>`,
    )
    .join('')
}

function illustrationPlot(lab: Lab, s: State, viewport?: Viewport, frame = plot) {
  // A cropped view keeps the original viewport's aspect and exact pixel-space pan.
  // With no crop, draw fresh vectors at slide scale even on a small phone.
  // A 760-unit canvas also keeps the puzzle centered without mobile toolbar space.
  const { width, height } = viewport ?? { width: 760, height: (frame.height * 760) / frame.width }
  const scale = Math.min(frame.width / width, frame.height / height)
  const cropped = { zoom: s.zoom, panX: s.panX, panY: s.panY }
  const fit = { zoom: lab === 'geometry' && s.rearranging ? frame.puzzleZoom : 1 }
  const data = diagram(lab, s, { width, height, grid: s.grid, ...(viewport ? cropped : fit) })
  const x = frame.x + (frame.width - width * scale) / 2,
    y = frame.y + (frame.height - height * scale) / 2
  const dots = lab === 'geometry' && s.grid
  const bounds = `x="${frame.x}" y="${frame.y}" width="${frame.width}" height="${frame.height}" rx="20"`
  const singular = lab === 'algebra' && det(s.matrix) === 0
  return `<defs>
    <clipPath id="frame-${frame.id}"><rect ${bounds}/></clipPath>
    <pattern id="dots-${frame.id}" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.15" fill="var(--dot)"/></pattern>
    </defs>
    <g clip-path="url(#frame-${frame.id})">
      <rect width="1280" height="720" fill="var(--plot)"/>
      ${dots ? `<rect width="1280" height="720" fill="url(#dots-${frame.id})"/>` : ''}
      <svg id="${frame.id}" ${singular ? 'class="singular"' : ''} x="${x}" y="${y}" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}" overflow="hidden">
        ${data.svg}${points(lab, data)}
      </svg>
    </g>
    <rect ${bounds} stroke="var(--border)" stroke-width="2" fill="none"/>`
}

// Only draw from lab data. Never copy page markup, addresses or form values.
function slide(lab: Lab, dark: boolean, css: string, plots: string, notes: string, titleY: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${resolution.width}" height="${resolution.height}" viewBox="0 0 1280 720" lang="${locale}" data-theme="${dark ? 'dark' : 'light'}" font-family="Arial, sans-serif">
    <style>${css}
      #drawing .collapsed { opacity: 0.45; }
      #drawing .singular .parallelogram { stroke-width: 5; }
    </style>
    <rect width="1280" height="720" fill="var(--paper)"/>
    ${text(42, titleY, t(`${lab}Title`), 36)}
    ${text(1236, titleY - 4, 'ProofKite', 23, 'accent', 'end')}
    <g id="drawing">${plots}</g>
    ${notes}
  </svg>`
}

export function illustration(lab: Lab, s: State, dark: boolean, css: string, viewport?: Viewport) {
  const readings = { geometry: geometryNotes, algebra: algebraNotes, calculus: calculusNotes }
  return slide(lab, dark, css, illustrationPlot(lab, s, viewport), readings[lab](s), 69)
}

// Two equal panels on one classroom slide. Keep annotations outside each clip,
// so even a close crop leaves the parameters and measurements readable.
const panel = { width: 584, height: 398, y: 124, puzzleZoom: 1.28 }
function comparisonNotes(lab: Lab, s: State, side: 'reference' | 'current', x: number, cropped: boolean) {
  const center = (offset: number, y: number, value: string, size: number, color = 'ink') =>
    text(x + offset, y, value, size, color, 'middle')
  const zoom = cropped ? `  ·  ${fmt(100 * s.zoom)}%` : ''
  const heading = (detail: string) =>
    text(x + 4, 104, t(side) + zoom, 24, side === 'current' ? 'accent' : 'ink') +
    text(x + panel.width - 4, 104, detail, 19, 'muted', 'end')
  const band = `<rect x="${x}" y="585" width="${panel.width}" height="82" rx="14" fill="var(--wash)"/>`
  if (lab === 'geometry') {
    const { a, b } = s
    const { a2, b2, c, c2 } = triangle(a, b)
    const mode = s.rearranging ? `${t('rearrange')} · ${fmt(s.progress * 100)}%` : t('squares')
    return (
      heading(mode) +
      center(96, 561, `a = ${a}`, 24) +
      center(270, 561, `b = ${b}`, 24) +
      center(461, 561, `c ${relation(rounded(c))} ${fmt(c)}`, 24) +
      band +
      center(292, 618, 'a² + b² = c²', 22, 'muted') +
      center(292, 652, `${a2} + ${b2} = ${c2}`, 30, 'accent') +
      (s.rearranging ? center(292, 696, `${t('gap')} = ${c2}`, 19, 'muted') : '')
    )
  }
  if (lab === 'algebra') {
    const [a, b, c, d] = s.matrix
    const n = det(s.matrix)
    return (
      heading(t(matrixImage(s, n))) +
      center(146, 561, point('u', [a, c]), 23) +
      center(438, 561, point('v', [b, d]), 23) +
      band +
      center(146, 618, t('det'), 19, 'muted') +
      center(438, 618, t('area'), 19, 'muted') +
      center(146, 652, `det A = ${fmt(n)}`, 26, 'accent') +
      center(438, 652, `|det A| = ${fmt(Math.abs(n))}`, 26, 'accent')
    )
  }
  const { x: base, h, curve } = s
  const { secant, tangent } = derivative(base, h, curve)
  function slope(name: 'secant' | 'tangent', value: number | null, offset: number) {
    const sample = value === null ? '' : `<path d="M${x + offset - 19} 586h38" class="${name}"/>`
    return (
      sample +
      center(offset, 618, t(name), 19, 'muted') +
      center(offset, 652, formatSlope(value), value === null ? 22 : 26, 'accent')
    )
  }
  return (
    heading('y = ' + curves[curve]) +
    center(146, 561, `x = ${fmt(base)}`, 23) +
    center(438, 561, `h = ${fmt(h)}`, 23) +
    band +
    slope('secant', secant, 146) +
    slope('tangent', tangent, 438) +
    (tangent === null ? center(292, 696, t('cornerSlopes'), 19, 'muted') : '')
  )
}

export function comparisonIllustration(
  lab: Lab,
  reference: Snapshot,
  current: Snapshot,
  dark: boolean,
  css: string,
  fit = false,
) {
  const sides = { reference, current }
  let plots = ''
  let notes = '<path d="M40 70H1240" stroke="var(--border)" stroke-width="2"/>'
  for (const id of ['reference', 'current'] as const) {
    const { state, viewport } = sides[id]
    const x = id === 'reference' ? 40 : 656
    const cropped = !fit && state.zoom !== 1
    plots += illustrationPlot(lab, state, cropped ? viewport : undefined, { ...panel, x, id })
    notes += comparisonNotes(lab, state, id, x, cropped)
  }
  return slide(lab, dark, css, plots, notes, 52)
}
