import { add, derivative, type Point } from '../math.ts'
import { t, fmt } from '../i18n.ts'
import { line, label, plane, position, type Diagram, type Size } from '../plot.ts'

export function calculus(size: Size, x: number, h: number): Diagram {
  const { width, height, zoom } = size
  const { p, q, tangent, secant } = derivative(x, h)
  const top = Math.max(3.6, p[1] + 0.6, q[1] + 0.6)
  const unit = Math.max(12, Math.min((width - 46) / (2 * Math.sqrt(top)), (height - 112) / (top + 1))) * zoom
  const { toPx, axes, grid } = plane(size, [0, (top - 1) / 2], unit, size.grid)
  const P = toPx(p),
    Q = toPx(q)
  const L = width / unit + Math.abs(x)
  const through = (m: number, dx: number): Point => toPx([p[0] + dx, p[1] + dx * m])
  // A quadratic Bézier with this control point represents the parabola exactly.
  let svg =
    grid +
    axes +
    `<path class="parabola" d="M${toPx([-L, L * L])}Q${toPx([0, -L * L])} ${toPx([L, L * L])}"/>`
  svg += line(through(tangent, -L), through(tangent, L), 'tangent')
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
    desc: t('calculusDesc', { p: position(p), q: position(q), slope: fmt(tangent) }),
    handles: [
      { id: 'x', point: P, color: 'a', label: t('base') + ' ' + fmt(x) },
      { id: 'h', point: Q, color: 'b', label: t('offset') + ' ' + fmt(h) },
    ],
  }
}
