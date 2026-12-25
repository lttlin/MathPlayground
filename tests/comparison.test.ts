import { test } from 'node:test'
import assert from 'node:assert/strict'
import { measurements } from '../src/comparison.ts'
import { languages, setLocale, t, type Locale } from '../src/i18n.ts'
import { illustration } from '../src/illustration.ts'
import { initial, reading, type State } from '../src/panels.ts'
import type { Lab, Matrix } from '../src/math.ts'

function values(lab: Lab, params: Partial<State>) {
  const rows = measurements(lab, { ...initial(), ...params })
  return Object.fromEntries(rows.map(([id, , value]) => [id, value]))
}

test('puzzle readings keep the square areas at every tick including both endpoints', () => {
  for (let i = 0; i <= 100; i++) {
    const result = values('geometry', { a: 1, b: 8, rearranging: true, progress: i / 100 })
    assert.deepEqual(result, { mode: `Rearrange ${i}%`, legs: '(1, 8)', a2: '1', b2: '64', c2: '65' })
  }
  assert.equal(values('geometry', { progress: 1 }).mode, 'Squares')
})

test('column order, orientation and unsigned area distinguish reflections, segments and points', () => {
  const cases: [Matrix, string, string, string][] = [
    [[-2, 2, -2, -2], '8', '8', 'Preserved'],
    [[2, -2, -2, -2], '−8', '8', 'Reversed'],
    [[1, 2, 0.5, 1], '0', '0', 'None (segment)'],
    [[0, 0, 0, 0], '0', '0', 'None (point)'],
  ]
  for (const [matrix, det, area, orientation] of cases) {
    const result = values('algebra', { matrix })
    assert.deepEqual([result.det, result.area, result.orientation], [det, area, orientation])
  }
  const columns = values('algebra', { matrix: [1, 2, 0.5, 1] })
  assert.deepEqual([columns.u, columns.v], ['(1, 0.5)', '(2, 1)'])
})

test('both sides of the corner, coincident points and a horizontal tangent use distinct readings', () => {
  for (const h of [-0.01, 0, 0.01]) {
    const corner = values('calculus', { curve: 'absolute', x: 0, h })
    assert.equal(corner.tangent, t('undefined'))
    assert.equal(corner.secant, h < 0 ? '−1' : h > 0 ? '1' : t('undefined'))
    const cubic = values('calculus', { curve: 'cubic', x: 0, h })
    assert.equal(cubic.tangent, '0')
    assert.equal(cubic.secant, h === 0 ? t('undefined') : '≈ 0.000033')
  }
  assert.equal(values('calculus', { curve: 'absolute', x: -0.5, h: 1 }).secant, '0')
})

test('comparison, live readings and exported slopes agree on tiny increments in every locale', () => {
  const s: State = { ...initial(), curve: 'cubic', x: 0, h: 0.01 }
  try {
    for (const lang of Object.keys(languages) as Locale[]) {
      setLocale(lang)
      const value = lang === 'es' ? '≈ 0,000033' : '≈ 0.000033'
      assert.equal(values('calculus', s).secant, value)
      assert.ok(reading('calculus', s).includes(value))
      assert.ok(illustration('calculus', s, false, '').includes(value))
      assert.equal(values('calculus', { x: 0, h: 0, curve: 'absolute' }).tangent, t('undefined'))
    }
  } finally {
    setLocale('en')
  }
})
