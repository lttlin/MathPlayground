import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  triangle,
  squares,
  add,
  puzzle,
  transform,
  det,
  derivative,
  grade,
  snap,
  type Matrix,
  type Point,
} from '../src/math.ts'
import { detect, languages, messages, setLocale, t, fmt, type Locale, type Key } from '../src/i18n.ts'
import { freshQuiz, submit } from '../src/practice.ts'
import { geometry } from '../src/labs/geometry.ts'
import { algebra } from '../src/labs/algebra.ts'
import { calculus } from '../src/labs/calculus.ts'

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`)
const cross = ([x, y]: Point, [a, b]: Point) => x * b - y * a
const dot = ([x, y]: Point, [a, b]: Point) => x * a + y * b
const area = (vertices: Point[]) =>
  Math.abs(vertices.reduce((sum, p, i) => sum + cross(p, vertices[(i + 1) % vertices.length]), 0)) / 2

// For convex polygons, interiors are disjoint if some edge normal separates them.
function separated(left: Point[], right: Point[]) {
  return [left, right].some((poly) =>
    poly.some(([x, y], i) => {
      const [u, v] = poly[(i + 1) % poly.length]
      const project = (p: Point) => dot([y - v, u - x], p)
      const l = left.map(project),
        r = right.map(project)
      return Math.max(...l) <= Math.min(...r) + 1e-9 || Math.max(...r) <= Math.min(...l) + 1e-9
    }),
  )
}
const small = { width: 292, height: 385, zoom: 1, grid: true }

test('all 64 triangles have perpendicular equal square edges and exact square areas', () => {
  for (let a = 1; a <= 8; a++)
    for (let b = 1; b <= 8; b++) {
      const data = triangle(a, b)
      near(data.c ** 2, a * a + b * b)
      squares(a, b).forEach(([o, u, v], i) => {
        near(dot(u, v), 0)
        near(dot(u, u), dot(v, v))
        near(area([o, add(o, u), add(add(o, u), v), add(o, v)]), [a * a, b * b, data.c2][i])
      })
      const graph = geometry(small, a, b, false, 0)
      assert.doesNotMatch(graph.svg, /NaN|Infinity/)
    }
})

test('every puzzle tick preserves four triangles inside the boundary without overlap', () => {
  for (let a = 1; a <= 8; a++)
    for (let b = 1; b <= 8; b++)
      for (let tick = 0; tick <= 100; tick++) {
        const n = a + b
        const pieces = puzzle(a, b, tick / 100)
        for (const p of pieces) {
          near(area(p), (a * b) / 2)
          for (const [x, y] of p) assert.ok(x >= 0 && y >= 0 && x <= n && y <= n)
        }
        near(n * n - pieces.reduce((total, p) => total + area(p), 0), a * a + b * b)
        if (tick === 0)
          pieces.push([
            [a, 0],
            [n, a],
            [b, n],
            [0, b],
          ])
        if (tick === 100)
          pieces.push(
            [
              [0, 0],
              [a, 0],
              [a, a],
              [0, a],
            ],
            [
              [a, a],
              [n, a],
              [n, n],
              [a, n],
            ],
          )
        pieces.forEach((p, i) =>
          pieces.slice(i + 1).forEach((q) => assert.ok(separated(p, q), `${a},${b} at ${tick}%`)),
        )
      }
})

test('all 6,561 selectable matrices preserve linearity and area scale |det|', () => {
  for (let i = 0; i < 9 ** 4; i++) {
    const mat = [0, 1, 2, 3].map((k) => (Math.floor(i / 9 ** k) % 9) / 2 - 2) as Matrix
    const u = transform(mat, [1, 0]),
      v = transform(mat, [0, 1])
    const far = transform(mat, [1, 1])
    assert.deepEqual(far, add(u, v))
    near(cross(u, v), det(mat))
    near(area([[0, 0], u, far, v]), Math.abs(det(mat)))
    if (i % 47 === 0 || !det(mat)) assert.doesNotMatch(algebra(small, mat).svg, /NaN|Infinity/)
  }
})

test('signed increments on both sides, coincident points and boundary values', () => {
  for (let i = -15; i <= 15; i++)
    for (let j = -150; j <= 150; j++) {
      const x = i / 10,
        h = j / 100
      const { p, q, tangent, secant } = derivative(x, h)
      near(tangent, 2 * x)
      if (h) {
        near(secant!, (q[1] - p[1]) / h)
        near(secant! - tangent, h)
      } else assert.equal(secant, null)
      if (Math.abs(j) === 150 || Math.abs(j) <= 1)
        assert.doesNotMatch(calculus(small, x, h).svg, /NaN|Infinity/)
    }
  assert.equal(snap(100, 1, 8, 1), 8)
  assert.equal(snap(-10, -1.5, 1.5, 0.01), -1.5)
  assert.equal(snap(0.1 + 0.2, -1.5, 1.5, 0.01), 0.3)
})

test('numeric grading handles localized input, rejects invalid input and scores once', () => {
  for (const raw of ['−3', ' -3 ', '－３', '-3.00']) assert.equal(grade('calculus', 1, raw), 'correct')
  assert.equal(grade('calculus', 0, '4,5'), 'correct')
  for (const raw of ['NaN', 'Infinity', '1e1', '2/3', '0x0', '1,1,1'])
    assert.equal(grade('algebra', 2, raw), 'invalid')
  assert.equal(grade('algebra', 2, '  '), 'blank')
  const q = freshQuiz()
  for (const input of ['10', '7', '12']) {
    q.input = input
    submit('geometry', q)
    assert.equal(q.result, input === '7' ? 'incorrect' : 'correct')
    submit('geometry', q)
  }
  assert.equal(q.score, 2)
  assert.equal(q.index, 3)
})

test('language preference order, regional and script variants, saved preference and fallback', () => {
  for (const tag of ['zh', 'zh-CN', 'zh-SG', 'zh_hans', 'zh-Hans-TW', 'zh-MY'])
    assert.equal(detect([tag]), 'zh-Hans')
  for (const tag of ['zh-TW', 'ZH-hk', 'zh-MO', 'zh-Hant-CN', 'zh-Hant'])
    assert.equal(detect([tag]), 'zh-Hant')
  for (const [tag, lang] of [
    ['en-GB', 'en'],
    ['ko-KR', 'ko'],
    ['es-419', 'es'],
    ['ja-JP', 'ja'],
  ])
    assert.equal(detect(['fr', tag, 'zh-TW']), lang)
  assert.equal(detect(['fr', 'ja', 'es'], 'es', 'ko'), 'ko')
  assert.equal(detect(['!', 'fr'], 'ko-KR', 'bogus'), 'ko')
  assert.equal(detect([], undefined), 'en')
  assert.equal(detect(['de', 'id'], 'ru'), 'en')
})

test('all six dictionaries match English keys and interpolation tokens', () => {
  const tokens = (str: string) => [...str.matchAll(/\{\w+\}/g)].map((match) => match[0]).sort()
  assert.equal(Object.keys(languages).length, 6)
  for (const lang of Object.keys(languages) as Locale[]) {
    const dict = messages[lang]
    assert.deepEqual(Object.keys(dict).sort(), Object.keys(messages.en).sort())
    for (const key of Object.keys(messages.en) as Key[]) {
      assert.ok(dict[key]?.trim(), lang + ' ' + key)
      assert.deepEqual(tokens(dict[key]!), tokens(messages.en[key]!), lang + ' ' + key)
      if (lang !== 'en') assert.notEqual(dict[key], messages.en[key], lang + ' ' + key)
    }
  }
})

test('a missing or blank string falls back to English before interpolation', () => {
  const original = messages.es.score
  try {
    setLocale('es')
    assert.equal(fmt(-1.5), '−1,5')
    for (const value of [undefined, ' ']) {
      messages.es.score = value
      assert.equal(t('score', { n: 2, total: 3 }), 'You got 2 out of 3 right.')
    }
  } finally {
    messages.es.score = original
    setLocale('en')
  }
})

test('cubic and absolute-value slopes agree with difference quotients, including all crossings', () => {
  for (const curve of ['absolute', 'cubic'] as const) {
    for (let i = -15; i <= 15; i++) {
      for (let j = -150; j <= 150; j++) {
        const x = i / 10,
          h = j / 100
        const { p, q, tangent, secant } = derivative(x, h, curve)
        if (h) near(secant!, (q[1] - p[1]) / h)
        else assert.equal(secant, null)
        if (curve === 'absolute' && x === 0) assert.equal(tangent, null)
        else near(tangent!, curve === 'absolute' ? Math.sign(x) : x * x)
        if (Math.abs(j) <= 1 || Math.abs(j) === 150) {
          const diagram = calculus(small, x, h, curve)
          assert.doesNotMatch(diagram.svg, /NaN|Infinity|undefined/)
          assert.equal(diagram.svg.includes('class="tangent"'), tangent !== null)
          assert.equal(diagram.svg.includes('class="secant"'), h !== 0)
          for (const {
            point: [px, py],
          } of diagram.handles) {
            assert.ok(px >= 20 && px <= small.width - 20 && py >= 24 && py <= small.height - 24)
          }
        }
      }
    }
  }
  assert.equal(derivative(0, -0.01, 'absolute').secant, -1)
  assert.equal(derivative(0, 0.01, 'absolute').secant, 1)
  assert.equal(derivative(0, 0, 'cubic').tangent, 0)
})
