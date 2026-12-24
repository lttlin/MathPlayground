import { add, curves, derivative, type Curve, type Point } from '../math.ts'
import { t, fmt } from '../i18n.ts'
import { line, label, plane, position, type Diagram, type Size } from '../plot.ts'

export function calculus(size: Size, x: number, h: number, curve: Curve = 'square'): Diagram {
  const { width, height, zoom } = size
  const { p, q, tangent, secant } = derivative(x, h, curve)
  const top = Math.max(curve === 'cubic' ? 1.9 : 3.6, p[1] + 0.6, q[1] + 0.6)
  const bottom = curve === 'cubic' ? Math.min(-1.9, p[1] - 0.6, q[1] - 0.6) : -1
  const halfWidth = Math.max(1.9, Math.abs(q[0]), Math.abs(x))
  const unit = Math.max(12, Math.min((width - 50) / (2 * halfWidth), (height - 112) / (top - bottom))) * zoom
  const { toPx, axes, grid } = plane(size, [0, (top + bottom) / 2], unit, size.grid)
  const P = toPx(p),
    Q = toPx(q)
  const L = width / unit + Math.abs(x)
  const through = (m: number, dx: number): Point => toPx([p[0] + dx, p[1] + dx * m])
  // Each curve is exact. The cubic's Bézier control points follow the endpoint derivatives.
  const r = Math.cbrt(3 * (height / unit + Math.max(top, -bottom) + Math.abs(size.panY ?? 0) / unit))
  const v = r ** 3 / 3
  const d =
    curve === 'cubic'
      ? `M${toPx([-r, -v])}C${toPx([-r / 3, v])} ${toPx([r / 3, -v])} ${toPx([r, v])}`
      : curve === 'absolute'
        ? `M${toPx([-L, L])}L${toPx([0, 0])}L${toPx([L, L])}`
        : `M${toPx([-L, L * L])}Q${toPx([0, -L * L])} ${toPx([L, L * L])}`
  let svg = grid + axes + `<path class="curve ${curve}" d="${d}"/>`
  if (tangent !== null) svg += line(through(tangent, -L), through(tangent, L), 'tangent')
  if (secant !== null) {
    svg += line(through(secant, -L), through(secant, L), 'secant')
    const joint: Point = [Q[0], P[1]]
    svg += line(P, joint, 'rise') + line(joint, Q, 'rise')
    if (Math.abs(h * unit) > 48 && Math.abs(Q[1] - P[1]) > 20)
      svg += label([(P[0] + Q[0]) / 2, P[1] + (Q[1] < P[1] ? 15 : -15)], 'h', 'variable halo', 18)
  }
  const sign = h < 0 ? -1 : 1
  svg += label(add(P, [h === 0 ? -32 : -20 * sign, -16]), h === 0 ? 'P = Q' : 'P', 'variable a halo', 18)
  if (h !== 0) svg += label(add(Q, [20 * sign, -16]), 'Q', 'variable b halo', 18)
  return {
    svg,
    unit,
    desc: t('calculusDesc', {
      curve: curves[curve],
      p: position(p),
      q: position(q),
      slope: tangent === null ? t('undefined') : fmt(tangent),
    }),
    handles: [
      { id: 'x', point: P, color: 'a', label: t('base') + ' ' + fmt(x) },
      { id: 'h', point: Q, color: 'b', label: t('offset') + ' ' + fmt(h) },
    ],
  }
}
