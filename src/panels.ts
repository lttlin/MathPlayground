import { icon, type Icon } from './icons.ts'
import { t, fmt, type Key } from './i18n.ts'
import { curves, type Curve, derivative, det, triangle, type Lab, type Matrix } from './math.ts'
import { presets } from './labs/algebra.ts'

export function initial() {
  return {
    a: 3,
    b: 4,
    rearranging: false,
    progress: 0,
    matrix: [1.5, 0.5, 0.5, 1.5] as Matrix,
    curve: 'square' as Curve,
    x: 0.5,
    h: 1,
    grid: true,
    zoom: 1,
    panX: 0,
    panY: 0,
  }
}
export type State = ReturnType<typeof initial>
export const limits = {
  a: [1, 8, 1],
  b: [1, 8, 1],
  x: [-1.5, 1.5, 0.1],
  h: [-1.5, 1.5, 0.01],
  progress: [0, 1, 0.01],
  matrix: [-2, 2, 0.5],
} as const
export type Param = 'a' | 'b' | 'x' | 'h' | 'progress'
export const tool = (action: string, name: Icon, label: string, extra = '') =>
  `<button type="button" class="icon" data-act="${action}" title="${label}" aria-label="${label}" ${extra}>${icon(name)}</button>`

export function toolbar(lab: Lab, s: State) {
  if (lab === 'geometry')
    return `<div class="segments">
    ${(['squares', 'rearrange'] as const)
      .map(
        (key, i) =>
          `<button data-act="${key}" aria-pressed="${s.rearranging === !!i}">${icon(key, 17)}${t(key)}</button>`,
      )
      .join('')}</div>`
  const names: Key[] = lab === 'algebra' ? ['original', 'image'] : ['secant', 'tangent']
  return `<div class="legend">${lab === 'calculus' ? `<span>y = ${curves[s.curve]}</span>` : ''}${names
    .map((name) => `<span><i class="${name}"></i>${t(name)}</span>`)
    .join('')}</div>`
}

export function slider(id: Param, title: string, color: string) {
  const [min, max, step] = limits[id]
  const input = `<input type="range" aria-label="${title}" id="${id}" min="${min}" max="${max}" step="${step}">`
  if (id === 'progress') return input
  const symbol = `<i class="math ${color}">${id}</i>`
  return `<div class="control ${color}">
    <div class="row"><label for="${id}">${title.replace(new RegExp('\\b' + id + '\\b'), symbol)}</label>
    <div class="stepper">${tool('less', 'minus', t('stepDown', { name: title }), `data-id="${id}"`)}
    <output for="${id}" id="${id}-value"></output>
    ${tool('more', 'plus', t('stepUp', { name: title }), `data-id="${id}"`)}</div></div>${input}</div>`
}

export function controls(lab: Lab) {
  if (lab === 'geometry')
    return (
      slider('a', t('leg', { name: 'a' }), 'a') +
      slider('b', t('leg', { name: 'b' }), 'b') +
      `<div class="row hyp">${t('hypotenuse')} <i class="math c">c</i><output id="length"></output></div>`
    )
  if (lab === 'calculus')
    return (
      slider('x', t('base'), 'a') +
      slider('h', t('offset'), 'b') +
      '<button class="action soft" data-act="limit" id="limit"></button>'
    )
  return `<div class="columns">${['u', 'v']
    .map(
      (name, col) =>
        `<div class="column ${col ? 'b' : 'a'}"><i class="math">${name}</i>
    ${['x', 'y']
      .map((axis, row) => {
        const idx = col + row * 2
        const label = t('coordinate', { name, axis })
        return `<div class="stepper">
        ${tool('less', 'minus', t('stepDown', { name: label }), `data-idx="${idx}"`)}
        <output id="entry${idx}" aria-label="${label}"></output>
        ${tool('more', 'plus', t('stepUp', { name: label }), `data-idx="${idx}"`)}</div>`
      })
      .join('')}</div>`,
    )
    .join('')}</div><div class="presets" role="group" aria-label="${t('example')}">${Object.keys(presets)
    .map((key) => `<button data-act="preset" data-preset="${key}">${t(key as Key)}</button>`)
    .join('')}</div>`
}

export function reading(lab: Lab, s: State) {
  if (lab === 'geometry') {
    const { a2, b2, c2 } = triangle(s.a, s.b)
    const row = (items: (number | string)[], name: string) =>
      `<div class="equality ${name}"><span class="a">${items[0]}</span>+<span class="b">${items[1]}</span>=<span class="c">${items[2]}</span></div>`
    return row(['a²', 'b²', 'c²'], 'math') + row([a2, b2, c2], 'numeric')
  }
  if (lab === 'algebra') {
    const d = det(s.matrix)
    const [a, b, c, e] = s.matrix.map((n) => (n < 0 ? '(' + fmt(n) + ')' : fmt(n)))
    return `<div class="expression">${a} × ${e} − ${b} × ${c} = <strong>${fmt(d)}</strong></div>
      <div class="row metric">${t('area')} <strong>${fmt(Math.abs(d))}</strong></div>
      <div class="sign">${t(d > 0 ? 'positive' : d < 0 ? 'negative' : 'zero')}</div>`
  }
  const { secant, tangent } = derivative(s.x, s.h, s.curve)
  const formulas = {
    square: ['2x + h', '2x'],
    cubic: ['x² + xh + h²/3', 'x²'],
    absolute: ['Δy / h', 'x / |x|'],
  }[s.curve]
  const slope = (key: Key, formula: string, value: number | null, color: string) =>
    `<div class="row metric"><span>${t(key)} ${value === null ? '' : `<small>${formula}</small>`}</span><strong class="${color}">${value === null ? t('undefined') : fmt(value)}</strong></div>`
  return slope('secant', formulas[0], secant, 'b') + slope('tangent', formulas[1], tangent, 'a')
}

export function curvePicker(s: State) {
  return `<select id="curve" aria-label="${t('curve')}">${Object.entries(curves)
    .map(([key, f]) => `<option value="${key}" ${key === s.curve ? 'selected' : ''}>y = ${f}</option>`)
    .join('')}</select>`
}

export function insight(lab: Lab, s: State): Key {
  if (lab !== 'calculus') return `${lab}Why`
  if (s.curve === 'absolute') return s.x === 0 ? 'corner' : 'absoluteWhy'
  if (s.curve === 'cubic') return s.h === 0 ? 'cubicLimit' : 'cubicWhy'
  return s.h === 0 ? 'atLimit' : 'calculusWhy'
}

const proofs = {
  cubic: ['[(x + h)³ − x³] / (3h) = x² + xh + h²/3', 'f′(x) = x²'],
  absolute: ['x = 0, Δy / h = |h| / h', 'f′₋(0) = −1 ≠ 1 = f′₊(0)'],
  geometry: ['(a + b)² − 4 × ab/2 = c²', 'a² + b² = c²'],
  algebra: ['A(x, y) = (ax + by, cx + dy)', 'det A = ad − bc'],
  calculus: ['[(x + h)² − x²] / h = (2xh + h²) / h', 'f′(x) = lim<sub>h → 0</sub> (2x + h) = 2x'],
}
export function proof(lab: Lab, curve: Curve = 'square') {
  const topic = lab === 'calculus' && curve !== 'square' ? curve : lab
  return `<h2 id="dialog-title">${t('why')}</h2><h3>${t((lab + 'Title') as Key)}</h3>
    <p>${t((lab + 'Proof1') as Key)}</p>
    <div class="expression">${proofs[topic][0]}</div>
    <p>${t((topic + 'Proof2') as Key)}</p>
    <div class="expression">${proofs[topic][1]}</div>`
}
