import { test } from 'node:test'
import assert from 'node:assert/strict'
import { experimentCode, readExperiment } from '../src/experiment.ts'
import { initial, type State } from '../src/panels.ts'
import { type Lab, type Matrix } from '../src/math.ts'

function roundTrip(lab: Lab, state: State) {
  const code = experimentCode(lab, state)
  const result = readExperiment(code)
  assert.ok(result, code)
  assert.equal(result.lab, lab)
  assert.deepEqual(result.state, state)
}

test('all side lengths and puzzle positions round trip', () => {
  for (let a = 1; a <= 8; a++) {
    for (let b = 1; b <= 8; b++) {
      roundTrip('geometry', { ...initial(), a, b })
      for (let i = 0; i <= 100; i++) {
        roundTrip('geometry', { ...initial(), a, b, rearranging: true, progress: i / 100 })
      }
    }
  }
})

test('all 6,561 matrices retain every entry in row order', () => {
  for (let i = 0; i < 9 ** 4; i++) {
    const matrix = [3, 2, 1, 0].map((n) => ((Math.floor(i / 9 ** n) % 9) - 4) / 2) as Matrix
    roundTrip('algebra', { ...initial(), matrix })
  }
})

test('every curve, point and signed increment including zero round trips', () => {
  for (const curve of ['square', 'cubic', 'absolute'] as const)
    for (let x = -15; x <= 15; x++)
      for (let h = -150; h <= 150; h++) roundTrip('calculus', { ...initial(), curve, x: x / 10, h: h / 100 })
})

test('only the current mathematical parameters are portable', () => {
  const s = {
    ...initial(),
    progress: 0.8,
    h: -0.25,
    zoom: 2,
    panX: 150,
    grid: false,
    answer: 'private',
    address: 'https://example.org/demo',
    language: 'es',
    score: 5,
  }
  assert.equal(experimentCode('geometry', s), '#mp1/geometry/3/4/squares')
  assert.equal(experimentCode('algebra', s), '#mp1/algebra/1.5/0.5/0.5/1.5')
  assert.equal(experimentCode('calculus', s), '#mp1/calculus/square/0.5/-0.25')
  assert.deepEqual(readExperiment('#mp1/geometry/3/4/squares')?.state, initial())
})

test('rejects unsupported versions, addresses, extra fields and invalid ticks', () => {
  for (const raw of [
    '',
    '#mp1',
    '#mp2/geometry/3/4/squares',
    'https://example.org/#mp1/geometry/3/4/squares',
    '#mp1/geometry/3/4/squares/0',
    '#mp1/geometry/0/4/squares',
    '#mp1/geometry/8/9/squares',
    '#mp1/geometry/2.5/4/squares',
    '#mp1/geometry/3/4/puzzle',
    '#mp1/geometry/3/4/puzzle/1.1',
    '#mp1/algebra/0/1/2',
    '#mp1/algebra/0/1/2/0.25',
    '#mp1/algebra///1/1',
    '#mp1/algebra/0/1/2/3',
    '#mp1/calculus/constructor/1/1',
    '#mp1/calculus/absolute/0/Infinity',
    '#mp1/calculus/cubic/0.01/1',
    '#mp1/calculus/square/1e0/-0.5',
    '#mp1/calculus/square/1/0.001',
    '#mp1/calculus/square/1/0?color=red',
    '#mp1/calculus/square/1/0/extra',
    '#mp1/calculus/absolute/0/2',
    '#mp1/' + 'a'.repeat(500),
  ])
    assert.equal(readExperiment(raw), null, raw)
})
