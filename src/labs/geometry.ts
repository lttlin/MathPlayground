import { add, mul, triangle, squares, puzzle, type Point } from '../math.ts'
import { t } from '../i18n.ts'
import { polygon, label, line, type Diagram, type Size } from '../plot.ts'

export function geometry(size: Size, a: number, b: number, rearranging: boolean, progress: number): Diagram {
  const { width, height, zoom, grid } = size
  const { a2, b2, c2 } = triangle(a, b)
  const desc = t('geometryDesc', { a, b, aa: a2, bb: b2, cc: c2 })
  // Leave room for the second row of controls on narrow puzzle canvases.
  const stacked = width <= 650
  const center: Point = [
    width / 2 + (size.panX ?? 0),
    height / 2 + (size.panY ?? 0) - (rearranging && stacked ? 28 : 0),
  ]
  const n = a + b
  const extent = rearranging ? n : n + Math.max(a, b)
  const narrow = width < 560
  const available = rearranging
    ? Math.min(width - 54, height - (stacked ? 184 : 160))
    : Math.min(width - (narrow ? 34 : 90), height - (width < 700 ? 134 : 68))
  const unit = (Math.max(56, available) * zoom) / extent
  const mid: Point = rearranging ? [n / 2, n / 2] : [b / 2, -a / 2]
  const px = (p: Point): Point => add(center, mul(add(p, mul(mid, -1)), unit))

  function square(base: Point, u: Point, v: Point, index: number) {
    const color = ['a', 'b', 'c'][index]
    const area = [a2, b2, c2][index]
    const side = Math.sqrt(area)
    const points = [base, add(base, u), add(add(base, u), v), add(base, v)].map(px)
    let body = polygon(points, 'tile ' + color)
    if (grid) {
      for (let i = 1; i < side; i++) {
        const x = add(base, mul(u, i / side)),
          y = add(base, mul(v, i / side))
        body +=
          line(px(x), px(add(x, v)), 'tileLine ' + color) + line(px(y), px(add(y, u)), 'tileLine ' + color)
      }
    }
    body += polygon(points, 'tileEdge ' + color)
    const span = side * unit
    const short = span < 64
    const text = short ? String(area) : `<tspan class="math">${color}²</tspan> = ${area}`
    return (
      body +
      label(
        px(add(base, mul(add(u, v), 0.5))),
        text,
        'areaLabel ' + color,
        short ? Math.min(18, span * 0.48) : Math.min(width > 520 ? 24 : 19, span * 0.205),
      )
    )
  }

  let svg = ''
  if (rearranging) {
    svg += polygon(
      [
        [0, 0],
        [n, 0],
        [n, n],
        [0, n],
      ].map((p) => px(p as Point)),
      'frame',
    )
    if (progress === 0) svg += square([a, 0], [b, a], [-a, b], 2)
    if (progress === 1) {
      svg += square([0, 0], [a, 0], [0, a], 0)
      svg += square([a, a], [b, 0], [0, b], 1)
    }
    puzzle(a, b, progress).forEach((points, i) => {
      svg += polygon(points.map(px), 'piece piece' + i)
    })
    svg += polygon(
      [
        [0, 0],
        [n, 0],
        [n, n],
        [0, n],
      ].map((p) => px(p as Point)),
      'scrub',
    )
    return { svg, unit, desc: t('slide') + ' ' + desc, handles: [] }
  }
  squares(a, b).forEach(([o, u, v], i) => {
    svg += square(o, u, v, i)
  })
  const O = px([0, 0]),
    A = px([0, -a]),
    B = px([b, 0])
  svg += polygon([O, A, B], 'triangle')
  const r = Math.min(15, unit * Math.min(a, b) * 0.19)
  svg += `<path class="angle" d="M${O[0]} ${O[1] - r}h${r}v${r}"/>`
  const space = Math.min(a, b) * unit
  const font = Math.min(width < 500 ? 17 : 22, space * 0.2)
  const pad = font * 0.85
  if (space >= 54) {
    svg += label(add(px([0, -a / 2]), [pad, 0]), 'a', 'variable', font)
    svg += label(add(px([b / 2, 0]), [0, -pad]), 'b', 'variable', font)
    svg += label(add(px([b / 2, -a / 2]), mul([-a, b], pad / Math.sqrt(c2))), 'c', 'variable', font)
  }
  return {
    svg,
    desc,
    unit,
    handles: [
      { id: 'a', point: A, color: 'a', label: t('leg', { name: 'a' }) + ' ' + a },
      { id: 'b', point: B, color: 'b', label: t('leg', { name: 'b' }) + ' ' + b },
    ],
  }
}
