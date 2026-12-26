import { add, mul, type Point } from './math.ts'
import { fmt, locale, rounded } from './i18n.ts'

export type Handle = { id: string; point: Point; color: string; label: string }
export function pointsOverlap([p, q]: Handle[]) {
  return Math.hypot(p.point[0] - q.point[0], p.point[1] - q.point[1]) < 12
}

export type Diagram = { svg: string; overlay?: string; desc: string; handles: Handle[]; unit: number }
export interface Size {
  width: number
  height: number
  zoom: number
  grid: boolean
  panX?: number
  panY?: number
}
export const line = (a: Point, b: Point, style: string) => `<path d="M${a}L${b}" class="${style}"/>`
export const polygon = (points: Point[], style: string) =>
  `<polygon points="${points.join(' ')}" class="${style}"/>`
export const label = ([x, y]: Point, value: string, style = '', size = 14) =>
  `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${size}" class="${style}">${value}</text>`
export const position = ([x, y]: Point, yDigits = 3) =>
  `(${fmt(x)}${locale === 'es' ? '; ' : ', '}${fmt(y, yDigits)})`

export function point(name: string, p: Point) {
  // A small nonzero ordinate can otherwise look like a horizontal secant.
  const digits = Math.abs(p[1]) < 0.001 ? 9 : 3
  const sign = rounded(p[0]) || rounded(p[1], digits) ? '≈' : '='
  return `${name} ${sign} ${position(p, digits)}`
}

// Cartesian coordinates for both plots. Keep x and y at the same scale.
export function plane(size: Size, center: Point, unit: number, showGrid = true) {
  const { width: w, height: h } = size
  const toPx = ([x, y]: Point): Point => [
    (size.panX ?? 0) + w / 2 + unit * (x - center[0]),
    (size.panY ?? 0) + h / 2 - unit * (y - center[1]),
  ]
  const [ox, oy] = toPx([0, 0])
  // Below a narrow legend, restart the y-axis where its arrow is visible.
  const top = w < 630 && ox < 315 ? 58 : 0
  let grid = '',
    axes = ''
  for (let i = Math.ceil(-ox / unit); i <= (w - ox) / unit; i++) {
    const [x] = toPx([i, 0])
    if (i === 0) continue
    grid += line([x, 0], [x, h], 'gridline')
    if (x > 12 && x < w - 38 && (unit > 32 || i % 2 === 0))
      axes += label([x, oy + 16], fmt(i), 'axisText', 12)
  }
  for (let i = Math.ceil((oy - h) / unit); i <= oy / unit; i++) {
    const [, y] = toPx([0, i])
    if (i === 0) continue
    grid += line([0, y], [w, y], 'gridline')
    if (y > top + 38 && y < h - (ox < 185 ? 60 : 15) && (unit > 32 || i % 2 === 0))
      axes += label([ox - 16, y], fmt(i), 'axisText', 12)
  }
  axes += line([0, oy], [w - 6, oy], 'axis') + line([ox, h], [ox, top + 6], 'axis')
  axes += polygon(
    [
      [w - 5, oy],
      [w - 14, oy - 4],
      [w - 14, oy + 4],
    ],
    'axisTip',
  )
  axes += polygon(
    [
      [ox, top + 5],
      [ox - 4, top + 14],
      [ox + 4, top + 14],
    ],
    'axisTip',
  )
  axes += label([w - 20, oy + 17], 'x', 'variable', 16) + label([ox - 16, top + 18], 'y', 'variable', 16)
  axes += label([ox - 13, oy + 16], '0', 'axisText', 12)
  return { toPx, axes, grid: showGrid ? grid : '' }
}

export function arrow(start: Point, end: Point, color: string) {
  const delta = add(end, mul(start, -1))
  const length = Math.hypot(...delta)
  if (!length) return ''
  const d = mul(delta, Math.min(1 / length, 1 / 25))
  const normal: Point = [-d[1], d[0]]
  const base = add(end, mul(d, -22))
  return (
    line(start, end, 'vector ' + color) +
    polygon([add(end, mul(d, -8)), add(base, mul(normal, 6)), add(base, mul(normal, -6))], color + ' head')
  )
}
