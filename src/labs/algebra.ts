import { add, mul, transform, det, type Matrix, type Point } from '../math.ts'
import { t, fmt } from '../i18n.ts'
import { polygon, line, label, plane, arrow, position, type Diagram, type Size } from '../plot.ts'

export const presets = {
  shear: [1, 1, 0, 1],
  rotate: [0, -1, 1, 0],
  reflect: [-1, 0, 0, 1],
  collapse: [1, 2, 0.5, 1],
} satisfies Record<string, Matrix>

export function algebra(size: Size, matrix: Matrix): Diagram {
  const { width, height, zoom } = size
  const u = transform(matrix, [1, 0]),
    v = transform(matrix, [0, 1]),
    far = add(u, v)
  const determinant = det(matrix)
  const bound = Math.max(2.65, Math.abs(far[0]) + 0.5, Math.abs(far[1]) + 0.5)
  const unit = (Math.max(20, Math.min(width - 36, height - 88)) * zoom) / (2 * bound)
  const { toPx, axes, grid } = plane(size, [0, 0], unit, size.grid)
  const O = toPx([0, 0]),
    U = toPx(u),
    V = toPx(v)
  let svg = grid
  if (determinant && size.grid) {
    // Invert the visible rectangle to enumerate the grid lines that reach it.
    const [a, b, c, d] = matrix
    const spanX = width + 2 * Math.abs(size.panX ?? 0)
    const spanY = height + 2 * Math.abs(size.panY ?? 0)
    const nx = (Math.abs(d) * spanX + Math.abs(b) * spanY) / (2 * unit * Math.abs(determinant))
    const ny = (Math.abs(c) * spanX + Math.abs(a) * spanY) / (2 * unit * Math.abs(determinant))
    for (let i = -Math.floor(nx); i <= nx; i++) {
      svg += line(toPx(transform(matrix, [i, -ny])), toPx(transform(matrix, [i, ny])), 'mapped')
    }
    for (let j = -Math.floor(ny); j <= ny; j++) {
      svg += line(toPx(transform(matrix, [-nx, j])), toPx(transform(matrix, [nx, j])), 'mapped')
    }
  } else if (!determinant && size.grid) {
    const dir = Math.hypot(...u) ? u : v
    const reach = ((width + height) * 2) / unit
    svg += line(toPx(mul(dir, -reach)), toPx(mul(dir, reach)), 'collapsed')
  }
  svg += polygon([O, U, toPx(far), V], 'parallelogram') + axes
  svg += polygon([O, toPx([1, 0]), toPx([1, 1]), toPx([0, 1])], 'original')
  svg += arrow(O, U, 'a') + arrow(O, V, 'b')
  svg +=
    label(add(U, [17, -17]), 'u', 'variable a halo', 21) +
    label(add(V, [-17, -17]), 'v', 'variable b halo', 21)
  return {
    svg,
    unit,
    desc: t('algebraDesc', { u: position(u), v: position(v), area: fmt(Math.abs(determinant)) }),
    handles: [
      { id: 'u', point: U, color: 'a', label: 'u ' + position(u) },
      { id: 'v', point: V, color: 'b', label: 'v ' + position(v) },
    ],
  }
}
