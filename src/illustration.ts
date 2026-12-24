import { diagram } from './diagram.ts'
import { fmt, locale, t } from './i18n.ts'
import { curves, derivative, det, triangle, type Lab, type Point } from './math.ts'
import type { State } from './panels.ts'
import { position, type Diagram } from './plot.ts'

// A 16:9 slide. Coordinates are logical units, independent of device pixel ratio.
export const resolution = { width: 2560, height: 1440 }
const plot = { width: 760, height: 572 }
type Viewport = { width: number; height: number }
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

function algebraNotes(s: State) {
  const [a, b, c, d] = s.matrix
  const determinant = det(s.matrix)
  const collapsed = s.matrix.every((n) => n === 0) ? 'toPoint' : 'toLine'
  const sign = determinant === 0 ? collapsed : determinant > 0 ? 'positive' : 'negative'
  const swatch =
    determinant !== 0
      ? '<rect x="1068" y="302" width="18" height="18" class="parallelogram"/>'
      : collapsed === 'toPoint'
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
    const reading = n === null ? t('undefined') : (rounded(n) ? '≈ ' : '') + fmt(n)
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

function illustrationPlot(lab: Lab, s: State, viewport?: Viewport) {
  // A cropped view keeps the original viewport's aspect and exact pixel-space pan.
  // With no crop, draw fresh vectors at slide scale even on a small phone.
  const { width, height } = viewport ?? plot
  const scale = Math.min(plot.width / width, plot.height / height)
  const cropped = { zoom: s.zoom, panX: s.panX, panY: s.panY }
  const fit = { zoom: lab === 'geometry' && s.rearranging ? 1.18 : 1 }
  const data = diagram(lab, s, { width, height, grid: s.grid, ...(viewport ? cropped : fit) })
  const x = 40 + (plot.width - width * scale) / 2,
    y = 108 + (plot.height - height * scale) / 2
  const dots = lab === 'geometry' && s.grid
  return `<defs>
    <clipPath id="frame"><rect x="40" y="108" width="${plot.width}" height="${plot.height}" rx="20"/></clipPath>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.15" fill="var(--dot)"/></pattern>
    </defs>
    <g clip-path="url(#frame)">
      <rect width="1280" height="720" fill="var(--plot)"/>
      ${dots ? '<rect width="1280" height="720" fill="url(#dots)"/>' : ''}
      <svg id="drawing" x="${x}" y="${y}" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}" overflow="hidden">
        ${data.svg}${points(lab, data)}
      </svg>
    </g>
    <rect x="40" y="108" width="${plot.width}" height="${plot.height}" rx="20" stroke="var(--border)" stroke-width="2" fill="none"/>`
}

// Only a lab, its numeric state, the built-in palette and locale enter the file.
// Never serialize page DOM, links, share codes, form values or quiz state.
export function illustration(lab: Lab, s: State, dark: boolean, css: string, viewport?: Viewport) {
  const readings = { geometry: geometryNotes, algebra: algebraNotes, calculus: calculusNotes }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${resolution.width}" height="${resolution.height}" viewBox="0 0 1280 720" lang="${locale}" data-theme="${dark ? 'dark' : 'light'}" font-family="Arial, sans-serif">
    <style>${css}
      #drawing .collapsed { opacity: 0.45; }
      ${lab === 'algebra' && det(s.matrix) === 0 ? '#drawing .parallelogram { stroke-width: 5; }' : ''}
    </style>
    <rect width="1280" height="720" fill="var(--paper)"/>
    ${text(42, 69, t(`${lab}Title`), 36)}
    ${text(1236, 65, 'MathPlayground', 23, 'accent', 'end')}
    ${illustrationPlot(lab, s, viewport)}
    ${readings[lab](s)}
  </svg>`
}
