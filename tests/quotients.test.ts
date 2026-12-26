import { test } from 'node:test'
import assert from 'node:assert/strict'
import { measurements } from '../src/comparison.ts'
import { experimentCode, readExperiment } from '../src/experiment.ts'
import { fmt, languages, setLocale, t, type Locale } from '../src/i18n.ts'
import { comparisonIllustration, illustration } from '../src/illustration.ts'
import { calculus } from '../src/labs/calculus.ts'
import { derivative, snap } from '../src/math.ts'
import { initial, limits, reading } from '../src/panels.ts'
import { pointsOverlap } from '../src/plot.ts'
import {
  distances,
  quotientPanel,
  quotientReason,
  quotientSamples,
  sampleExample,
  sampleKey,
  updateQuotients,
} from '../src/quotients.ts'

const size = { width: 292, height: 385, zoom: 1, grid: true }
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`)

test('each x tick on all three curves agrees with the definition, plotted P and Q, and mp1 codes', () => {
  const functions = { square: (u: number) => u ** 2, cubic: (u: number) => u ** 3 / 3, absolute: Math.abs }
  assert.deepEqual(distances, [1, 0.5, 0.1, 0.05, 0.01])
  for (const curve of ['square', 'cubic', 'absolute'] as const) {
    const f = functions[curve]
    for (let tick = -15; tick <= 15; tick++) {
      const x = tick / 10
      const samples = quotientSamples({ curve, x })
      assert.deepEqual(
        samples.map((s) => s.h),
        distances.flatMap((d) => [-d, d]),
      )
      for (const { h, secant, value } of samples) {
        assert.equal(snap(h, ...limits.h), h)
        assert.ok(secant !== null)
        near(secant, (f(x + h) - f(x)) / h)
        const shown = Number(value.replace('≈ ', '').replace('−', '-'))
        assert.ok(Number.isFinite(shown))
        assert.equal(shown === 0, Math.abs(secant) < 1e-10)
        assert.equal(value.startsWith('≈'), Math.abs(shown - secant) > 1e-10)
        const plot = calculus(size, x, h, curve)
        const [p, q] = plot.handles.map((handle) => handle.point)
        near((q[0] - p[0]) / plot.unit, h)
        near((p[1] - q[1]) / (q[0] - p[0]), secant)
        assert.ok(q[0] > 0 && q[0] < size.width && q[1] > 0 && q[1] < size.height)
        const state = { ...initial(), curve, x, h }
        assert.deepEqual(readExperiment(experimentCode('calculus', state)), { lab: 'calculus', state })
        assert.equal(measurements('calculus', state).find(([id]) => id === 'secant')![2], value)
      }
    }
  }
})

test('a corner, a secant crossing it and a true zero slope are different cases', () => {
  const corner = sampleExample('absolute')
  assert.ok(quotientSamples(corner).every((s) => s.secant === Math.sign(s.h)))
  assert.equal(quotientReason(corner), t('sampleCorner'))
  assert.equal(derivative(0, corner.h, corner.curve).tangent, null)
  const away = { curve: corner.curve, x: 0.1 }
  near(quotientSamples(away).find((s) => s.h === -0.5)!.secant!, -0.6)
  assert.equal(quotientReason(away), t('sampleBranch', { limit: 1 }))
  assert.equal(quotientSamples({ ...away, x: -0.5 }).find((s) => s.h === 1)!.value, '0')
  assert.equal(quotientSamples(initial()).find((s) => s.h === -1)!.value, '0')
  assert.equal(quotientReason(initial()), t('sampleSquare', { limit: 1 }))
})

test('both sides of the cubic at zero approach zero through strictly positive values', () => {
  const cubic = sampleExample('cubic')
  const rows = quotientSamples(cubic)
  assert.equal(quotientReason(cubic), t('sampleFlat'))
  assert.equal(quotientReason({ ...cubic, x: -1.5 }), t('sampleCubic', { limit: '2.25' }))
  const expected = ['≈ 0.333', '≈ 0.083', '≈ 0.003333', '≈ 0.000833', '≈ 0.000033']
  assert.deepEqual(
    rows.map((s) => s.value),
    expected.flatMap((v) => [v, v]),
  )
  for (const { h, secant } of rows) {
    assert.ok(secant !== null && secant > 0)
    near(secant, h ** 2 / 3)
    const plot = calculus(size, 0, h, 'cubic')
    assert.equal(pointsOverlap(plot.handles), Math.abs(h) <= 0.1)
    assert.match(plot.svg, /class="secant"/)
  }
  const atZero = derivative(0, 0, cubic.curve)
  assert.equal(atZero.secant, null)
  assert.equal(atZero.tangent, 0)
  const coincident = calculus(size, 0, 0, 'cubic')
  assert.ok(pointsOverlap(coincident.handles))
  assert.doesNotMatch(coincident.svg, /class="secant"/)
  assert.match(coincident.svg, /class="tangent"/)
})

test('keyboard changes side or distance without wrapping or capturing unrelated keys', () => {
  for (const h of distances) {
    assert.equal(sampleKey(h, 'ArrowLeft'), -h)
    assert.equal(sampleKey(-h, 'ArrowRight'), h)
    assert.equal(sampleKey(-h, 'Home'), -1)
    assert.equal(sampleKey(h, 'End'), 0.01)
  }
  assert.equal(sampleKey(-0.1, 'ArrowDown'), -0.05)
  assert.equal(sampleKey(0.1, 'ArrowUp'), 0.5)
  assert.equal(sampleKey(-0.01, 'ArrowDown'), -0.01)
  assert.equal(sampleKey(1, 'ArrowUp'), 1)
  assert.equal(sampleKey(0, 'ArrowLeft'), undefined)
  for (const key of ['Escape', 'Enter', 'Tab', ' ']) assert.equal(sampleKey(0.1, key), undefined)
})

test('changing x or h updates labels, clears stale selections and leaves one tab stop', () => {
  assert.match(quotientPanel(false), /id="quotient-panel" hidden/)
  const html = quotientPanel(true)
  assert.match(html, /aria-expanded="true" aria-controls="quotient-panel"/)
  assert.doesNotMatch(html, /id="quotient-panel" hidden/)
  // Minimal write targets for the updater, in the order defined by the template.
  const fields = Object.fromEntries(
    [...html.matchAll(/id="(sample-\w+)"/g)].map((m) => ['#' + m[1], { textContent: '' }]),
  )
  const cells = [...html.matchAll(/data-act="sample" data-h="([^"]+)"/g)].map((m) => ({
    h: Number(m[1]),
    textContent: '',
    tabIndex: 0,
    attrs: new Map<string, string>(),
    setAttribute(key: string, value: string) {
      this.attrs.set(key, value)
    },
  }))
  const panel = {
    dataset: {},
    querySelector: (name: string) => fields[name],
    querySelectorAll: () => cells,
  } as unknown as HTMLElement
  const state = { ...initial(), grid: false, zoom: 2, panX: 50, panY: -50 }
  Object.assign(state, sampleExample('absolute'))
  assert.deepEqual([state.grid, state.zoom, state.panX, state.panY], [false, 1, 0, 0])
  assert.equal(experimentCode('calculus', state), '#mp1/calculus/absolute/0/-0.1')
  for (const h of [-0.1, 0.1, 0, 0.37, -1.5, 0.01]) {
    state.h = h
    updateQuotients(panel, state)
    assert.equal(fields['#sample-h'].textContent, 'h = ' + fmt(h))
    assert.equal(fields['#sample-help'].textContent, t(h === 0 ? 'sampleCoincident' : 'sampleHelp'))
    const selected = cells.filter((c) => c.attrs.get('aria-pressed') === 'true')
    assert.deepEqual(
      selected.map((c) => c.h),
      [-0.1, 0.1, 0.01].includes(h) ? [h] : [],
    )
    assert.equal(cells.filter((c) => c.tabIndex === 0).length, 1)
    if (selected.length) assert.equal(selected[0].tabIndex, 0)
  }
  for (const curve of ['absolute', 'square', 'cubic'] as const) {
    for (const x of [0, -1.5, 1.5]) {
      Object.assign(state, { curve, x })
      const before = structuredClone(state)
      updateQuotients(panel, state)
      assert.deepEqual(state, before)
      assert.equal(fields['#sample-reason'].textContent, quotientReason(state))
      assert.deepEqual(
        cells.map((c) => [c.h, c.textContent, c.attrs.get('aria-label')]),
        quotientSamples(state).map((s) => [s.h, s.value, s.label]),
      )
    }
  }
})

test('six locales agree on tiny slopes and nonzero Q, keeping table UI out of image data', () => {
  const ref = { state: { ...initial(), ...sampleExample('absolute') }, viewport: size }
  try {
    for (const lang of Object.keys(languages) as Locale[]) {
      setLocale(lang)
      const html = quotientPanel(true)
      assert.doesNotMatch(html, /\{\w+\}/)
      for (const key of [
        'quotients',
        'sampleLeft',
        'sampleRight',
        'sampleKeys',
        'sampleZero',
        'sampleCaution',
      ] as const)
        assert.ok(html.includes(t(key)))
      for (const h of [-0.01, 0.01]) {
        const state = { ...initial(), ...sampleExample('cubic'), h }
        const before = structuredClone({ ref, state })
        const sample = quotientSamples(state).find((s) => s.h === h)!
        assert.equal(sample.value, lang === 'es' ? '≈ 0,000033' : '≈ 0.000033')
        assert.ok(sample.label.includes(sample.value) && sample.label.includes(fmt(h)))
        const sign = h < 0 ? '−' : ''
        const q =
          lang === 'es' ? `Q ≈ (${sign}0,01; ${sign}0,000000333)` : `Q ≈ (${sign}0.01, ${sign}0.000000333)`
        assert.ok(calculus(size, state.x, h, state.curve).desc.includes(q))
        assert.ok(reading('calculus', state).includes(sample.value))
        const single = illustration('calculus', state, false, '')
        assert.ok(single.includes(q))
        const pair = comparisonIllustration('calculus', ref, { state, viewport: size }, true, '')
        assert.ok(pair.includes(t('cornerSlopes')))
        for (const image of [single, pair]) {
          assert.ok(image.includes(sample.value))
          assert.ok(!image.includes(t('quotients')))
          assert.doesNotMatch(image, /sample-example|quotient-panel|#mp1/)
        }
        assert.equal(experimentCode('calculus', state), '#mp1/calculus/cubic/0/' + h)
        assert.deepEqual({ ref, state }, before)
      }
    }
  } finally {
    setLocale('en')
  }
})
