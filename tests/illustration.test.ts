import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { comparisonIllustration, illustration, type Snapshot } from '../src/illustration.ts'
import { diagram } from '../src/diagram.ts'
import { initial } from '../src/panels.ts'
import { messages, languages, setLocale, t, type Locale } from '../src/i18n.ts'
import { det, type Matrix } from '../src/math.ts'

const css = readFileSync(new URL('../src/diagram.css', import.meta.url), 'utf8')

function shot(values: Partial<Snapshot['state']>, width = 820, height = 600): Snapshot {
  return { state: { ...initial(), ...values }, viewport: { width, height } }
}

function side(svg: string, name: 'reference' | 'current') {
  const start = svg.indexOf(`<svg id="${name}"`)
  assert.ok(start >= 0)
  return svg.slice(start, svg.indexOf('</svg>', start))
}

test('comparison renders two exact independent viewports and can fit both without changing either', () => {
  const reference = shot(
    { zoom: 1.9, panX: 60, panY: -51, grid: false, rearranging: true, progress: 0.35 },
    290,
    385,
  )
  const current = shot({ zoom: 1.4, panX: -120, panY: 40, a: 8, b: 1 }, 1260, 710)
  const before = structuredClone({ reference, current })
  const svg = comparisonIllustration('geometry', reference, current, false, css)
  for (const name of ['reference', 'current'] as const) {
    const { state, viewport } = before[name]
    const { grid, zoom, panX, panY } = state
    const expected = diagram('geometry', state, { ...viewport, grid, zoom, panX, panY })
    assert.ok(side(svg, name).includes(expected.svg))
  }
  assert.match(svg, /9 \+ 16 = 25/)
  assert.match(svg, /64 \+ 1 = 65/)
  assert.match(svg, /Rearrange · 35%/)
  assert.match(svg, /Uncovered area = 25/)
  assert.match(svg, /url\(#dots-current\)/)
  assert.doesNotMatch(svg, /url\(#dots-reference\)|scrub/)
  const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  assert.equal(new Set(ids).size, ids.length)
  const fit = comparisonIllustration('geometry', reference, current, false, css, true)
  assert.doesNotMatch(fit, /190%|140%|viewBox="0 0 (290|1260) /)
  assert.match(fit, /Rearrange · 35%/)
  assert.deepEqual({ reference, current }, before)
})

test('each panel uses its own matrix rank, direction, vectors and signed area', () => {
  const line = shot({ matrix: [1, 2, 0.5, 1] })
  const point = shot({ matrix: [0, 0, 0, 0] })
  const reflection = shot({ matrix: [-1, 0, 0, 1] })
  const singular = comparisonIllustration('algebra', line, point, true, css)
  assert.match(singular, /The square maps to a line segment/)
  assert.match(singular, /The square maps to a point/)
  assert.match(singular, /u = \(1, 0.5\)/)
  assert.match(singular, /v = \(2, 1\)/)
  assert.match(side(singular, 'reference'), /class="vector [ab]"/)
  assert.doesNotMatch(side(singular, 'current'), /class="vector [ab]"/)
  const mixed = comparisonIllustration('algebra', line, reflection, true, css)
  assert.match(side(mixed, 'reference'), /class="singular"/)
  assert.doesNotMatch(side(mixed, 'current'), /singular|collapsed/)
  assert.match(mixed, /det A = −1/)
  assert.match(mixed, /\|det A\| = 1/)
  assert.match(mixed, /Orientation reversed/)
  assert.doesNotMatch(mixed, /Infinity|NaN/)
})

test('all locales distinguish the corner from a zero derivative and exclude unrelated data', () => {
  const ref = shot({ curve: 'absolute', x: 0, h: 0 })
  const current = shot({ curve: 'cubic', x: 0, h: 0.01 })
  const extra = { name: 'EXAMPLE_NAME', answer: 'EXAMPLE_ANSWER', score: 'EXAMPLE_SCORE', address: '#mp1/' }
  try {
    for (const lang of Object.keys(languages) as Locale[]) {
      setLocale(lang)
      const svg = comparisonIllustration('calculus', ref, current, true, css)
      assert.equal(
        comparisonIllustration(
          'calculus',
          { ...ref, state: { ...ref.state, ...extra } },
          { ...current, state: { ...current.state, ...extra } },
          true,
          css,
        ),
        svg,
      )
      assert.match(svg, /data-theme="dark"/)
      for (const key of ['reference', 'current', 'cornerSlopes', 'secant', 'tangent'] as const)
        assert.ok(svg.includes(t(key)), lang + ' ' + key)
      assert.match(side(svg, 'reference'), /curve absolute/)
      assert.doesNotMatch(side(svg, 'reference'), /class="(?:tangent|secant)"/)
      assert.match(side(svg, 'current'), /curve cubic/)
      assert.match(side(svg, 'current'), /class="tangent"/)
      assert.match(side(svg, 'current'), /class="secant"/)
      assert.equal(svg.split('>' + t('undefined') + '<').length - 1, 2)
      assert.ok(svg.includes(lang === 'es' ? '≈ 0,000033' : '≈ 0.000033'))
      assert.doesNotMatch(svg, /EXAMPLE_|#mp1|href=|<image|<foreignObject|<script|data-act|NaN|Infinity/)
    }
  } finally {
    setLocale('en')
  }
})

test('portable slide uses local vector primitives with no editor, links or quiz fields', () => {
  const s = {
    ...initial(),
    address: 'https://example.org/test',
    answer: 'secret-example',
    score: 'quiz-score-flag',
    grid: false,
  }
  assert.doesNotMatch(css, /@import|url\(/i)
  for (const lab of ['geometry', 'algebra', 'calculus'] as const) {
    const svg = illustration(lab, s, true, css)
    assert.match(svg, /width="2560" height="1440"/)
    assert.ok(
      svg.includes(
        t(lab === 'geometry' ? 'geometryTitle' : lab === 'algebra' ? 'algebraTitle' : 'calculusTitle'),
      ),
    )
    assert.doesNotMatch(
      svg,
      /example\.org|secret-example|quiz-score-flag|#mp1|href=|<image|<foreignObject|<script|data-act|aria-label|scrub|class="(?:gridline|mapped|tileLine [abc])"|url\(#dots\)/,
    )
    const changed = { ...s, address: 'other', answer: 'changed', score: 'empty' }
    assert.equal(illustration(lab, changed, true, css), svg)
  }
})

test('a cropped export keeps the complete plotted geometry, increment, zoom and pan at the chosen frame', () => {
  const viewport = { width: 353, height: 402 }
  const s = { ...initial(), a: 8, b: 1, zoom: 1.4, panX: -51, panY: 40, h: -0.01 }
  for (const lab of ['geometry', 'algebra', 'calculus'] as const) {
    const svg = illustration(lab, s, false, css, viewport)
    const current = diagram(lab, s, { ...viewport, grid: s.grid, zoom: s.zoom, panX: s.panX, panY: s.panY })
    assert.ok(svg.includes(current.svg))
    assert.ok(svg.includes('viewBox="0 0 353 402"'))
    assert.notEqual(illustration(lab, s, false, css), svg)
  }
})

test('squares, area equation, puzzle frames and uncovered area at both ends and during translation', () => {
  for (const [a, b] of [
    [1, 8],
    [8, 1],
    [3, 4],
    [8, 8],
  ]) {
    for (const progress of [0, 0.23, 0.5, 0.99, 1]) {
      const s = { ...initial(), a, b, progress, rearranging: true }
      const svg = illustration('geometry', s, false, css)
      assert.equal(svg.match(/class="piece piece/g)?.length, 4)
      assert.equal(svg.match(/class="tile [abc]"/g)?.length ?? 0, progress === 0 ? 1 : progress === 1 ? 2 : 0)
      assert.ok(svg.includes(`${progress * 100}%`))
      assert.ok(svg.includes(`${a * a} + ${b * b} = ${a * a + b * b}`))
      assert.ok(svg.includes(`Uncovered area = ${a * a + b * b}`))
      assert.doesNotMatch(svg, /scrub|NaN|Infinity/)
    }
  }
  const svg = illustration('geometry', { ...initial(), a: 1, b: 8 }, false, css)
  assert.ok(svg.includes('c ≈ 8.062'))
})

test('distinguish reflection, zero matrix, rank-one images and spans of opposite vectors', () => {
  for (const matrix of [
    [0, 0, 0, 0],
    [0, 0, 1, 0],
    [1, 2, 0.5, 1],
    [1, -1, 1, -1],
    [1, 1, 0, 1],
    [-1, 0, 0, 1],
  ] as Matrix[]) {
    const svg = illustration('algebra', { ...initial(), matrix }, false, css)
    const d = det(matrix)
    assert.ok(svg.includes(`det A = ${d < 0 ? '−' : ''}${Math.abs(d)}`))
    assert.ok(svg.includes(`|det A| = ${Math.abs(d)}`))
    assert.ok(
      svg.includes(
        t(d < 0 ? 'negative' : d > 0 ? 'positive' : matrix.every((v) => v === 0) ? 'toPoint' : 'toLine'),
      ),
    )
    assert.doesNotMatch(svg, /NaN|Infinity/)
  }
})

test('undefined slopes never draw lines, rounded slopes use approximation and the corner reports both sides', () => {
  for (const curve of ['absolute', 'square', 'cubic'] as const) {
    for (const x of [-1.5, 0, 1.5])
      for (const h of [-1.5, -0.01, 0, 0.01, 1.5]) {
        const svg = illustration('calculus', { ...initial(), x, h, curve }, true, css)
        const corner = curve === 'absolute' && x === 0
        assert.equal(svg.includes('class="secant"'), h !== 0)
        assert.equal(svg.includes('class="tangent"'), !corner)
        assert.equal(svg.includes(t('cornerSlopes')), corner)
        assert.equal(svg.match(/>Undefined</g)?.length ?? 0, Number(corner) + Number(h === 0))
        assert.equal(svg.includes('P = Q'), h === 0)
        assert.doesNotMatch(svg, /NaN|Infinity/)
      }
  }
  const cubic = illustration('calculus', { ...initial(), curve: 'cubic', x: 0, h: 1 }, false, css)
  assert.ok(cubic.includes('Q ≈ (1, 0.333)'))
  assert.ok(cubic.includes('≈ 0.333'))
})

test('localized slide headings, notes, decimal separators and missing-key fallback', () => {
  try {
    for (const lang of Object.keys(languages) as Locale[]) {
      setLocale(lang)
      const svg = illustration('calculus', { ...initial(), curve: 'absolute', x: 0, h: -0.5 }, false, css)
      for (const key of ['calculusTitle', 'curve', 'secant', 'tangent', 'cornerSlopes', 'undefined'] as const)
        assert.ok(svg.includes(t(key)), lang + ' ' + key)
      assert.ok(svg.includes(lang === 'es' ? 'Q = (−0,5; 0,5)' : 'Q = (−0.5, 0.5)'))
      assert.ok(svg.includes(`lang="${lang}"`))
    }
    setLocale('es')
    const backup = messages.es.cornerSlopes
    try {
      delete messages.es.cornerSlopes
      const fallback = illustration('calculus', { ...initial(), curve: 'absolute', x: 0 }, false, css)
      assert.ok(fallback.includes(messages.en.cornerSlopes!))
    } finally {
      messages.es.cornerSlopes = backup
    }
  } finally {
    setLocale('en')
  }
})

test('corner offset label stays clear of the origin tick in a slide', () => {
  const graphic = illustration('calculus', { ...initial(), curve: 'absolute', x: 0, h: -0.5 }, false, css)
  const yOf = (name: string) => {
    const match = graphic.match(new RegExp('<text [^>]* y="([^"]+)"[^>]*>' + name + '</text>'))
    assert.ok(match)
    return Number(match[1])
  }
  assert.ok(yOf('h') - yOf('0') >= 20)
})
