export type Point = [number, number]
export type Matrix = [number, number, number, number]
export type Lab = 'geometry' | 'algebra' | 'calculus'

export const add = ([x, y]: Point, [u, v]: Point): Point => [x + u, y + v]
export const mul = ([x, y]: Point, t: number): Point => [x * t, y * t]
export function snap(value: number, min: number, max: number, step: number) {
  const ticks = Math.round((value - min) / step)
  return +Math.min(max, Math.max(min, min + step * ticks)).toFixed(8)
}

export function triangle(a: number, b: number) {
  return { a2: a * a, b2: b * b, c2: a * a + b * b, c: Math.hypot(a, b) }
}

// SVG coordinates. Each square starts at a vertex and spans two perpendicular edges.
export function squares(a: number, b: number): [Point, Point, Point][] {
  return [
    [
      [0, 0],
      [-a, 0],
      [0, -a],
    ],
    [
      [0, 0],
      [b, 0],
      [0, b],
    ],
    [
      [0, -a],
      [b, a],
      [a, -b],
    ],
  ]
}

// Slide the bottom left triangle across the central gap first. The two
// remaining translations then run inside disjoint strips of width a and b.
export function puzzle(a: number, b: number, progress: number): Point[][] {
  const n = a + b
  const first = Math.min(1, 2 * progress)
  const second = Math.max(0, 2 * progress - 1)
  const corners: Point[] = [
    [0, second * a],
    [n, 0],
    [n - second * b, n],
    [first * a, n - first * b],
  ]
  const legs: Point[] = [
    [a, 0],
    [0, a],
    [-a, 0],
    [0, -a],
  ]
  return corners.map((corner, i) => [
    corner,
    add(corner, legs[i]),
    add(corner, mul(legs[(i + 1) % 4], b / a)),
  ])
}

export function transform([a, b, c, d]: Matrix, [x, y]: Point): Point {
  return [a * x + b * y, c * x + d * y]
}
export const det = ([a, b, c, d]: Matrix) => a * d - b * c

export const curves = { square: 'x²', cubic: 'x³/3', absolute: '|x|' } as const
export type Curve = keyof typeof curves
type Slopes = { p: Point; q: Point; secant: number | null; tangent: number | null }

export function derivative(x: number, h: number): Slopes & { tangent: number }
export function derivative(x: number, h: number, curve: Curve): Slopes
export function derivative(x: number, h: number, curve: Curve = 'square'): Slopes {
  const q = x + h
  // Simplified difference quotients avoid subtracting nearly equal values.
  // At h = 0 there is no secant, even when its limiting slope exists.
  if (curve === 'cubic') {
    return {
      p: [x, x ** 3 / 3],
      q: [q, q ** 3 / 3],
      secant: h === 0 ? null : x * x + x * h + (h * h) / 3,
      tangent: x * x,
    }
  }
  if (curve === 'absolute') {
    const sameSide = x * q >= 0
    return {
      p: [x, Math.abs(x)],
      q: [q, Math.abs(q)],
      secant: h === 0 ? null : sameSide ? Math.sign(x || q) : (Math.abs(q) - Math.abs(x)) / h,
      tangent: x === 0 ? null : Math.sign(x),
    }
  }
  return {
    p: [x, x * x],
    q: [q, q * q],
    secant: h === 0 ? null : 2 * x + h,
    tangent: 2 * x,
  }
}

export const answers = {
  geometry: [triangle(6, 8).c, triangle(3, 7).c2, Math.sqrt(13 ** 2 - 5 ** 2)],
  algebra: [Math.abs(det([2, 1, 0, 3])), det([0, 1, 1, 0]), det([1, 2, -1, -2])],
  calculus: [
    derivative(2, 0.5).secant!,
    derivative(-1.5, 0).tangent,
    derivative(1, -0.25).secant!,
    derivative(-1.5, 0, 'cubic').tangent!,
    derivative(0, -0.1, 'absolute').secant!,
  ],
}

export function grade(lab: Lab, index: number, input: string) {
  const raw = input.trim().normalize('NFKC').replace('−', '-').replace(',', '.')
  if (!raw) return 'blank'
  if (!/^[+\-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || !Number.isFinite(Number(raw))) return 'invalid'
  return Math.abs(Number(raw) - answers[lab][index]) < 1e-8 ? 'correct' : 'incorrect'
}
