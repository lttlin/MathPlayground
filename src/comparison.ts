import { fmt, formatSlope, t } from './i18n.ts'
import { icon } from './icons.ts'
import { curves, derivative, det, triangle, type Lab } from './math.ts'
import type { State } from './panels.ts'
import { position } from './plot.ts'

type Measurement = [id: string, label: string, value: string]
export function measurements(lab: Lab, s: State): Measurement[] {
  if (lab === 'geometry') {
    const { a2, b2, c2 } = triangle(s.a, s.b)
    return [
      ['mode', t('mode'), s.rearranging ? `${t('rearrange')} ${fmt(100 * s.progress)}%` : t('squares')],
      ['legs', '(a, b)', position([s.a, s.b])],
      ['a2', 'a²', fmt(a2)],
      ['b2', 'b²', fmt(b2)],
      ['c2', 'c²', fmt(c2)],
    ]
  }
  if (lab === 'algebra') {
    const [a, b, c, d] = s.matrix
    const n = det(s.matrix)
    const direction =
      n > 0 ? 'preserved' : n < 0 ? 'reversed' : s.matrix.every((v) => v === 0) ? 'pointImage' : 'lineImage'
    return [
      ['u', 'u', position([a, c])],
      ['v', 'v', position([b, d])],
      ['det', 'det A', fmt(n)],
      ['area', '|det A|', fmt(Math.abs(n))],
      ['orientation', t('orientation'), t(direction)],
    ]
  }
  const { x, h, curve } = s
  const { secant, tangent } = derivative(x, h, curve)
  return [
    ['curve', 'f(x)', curves[curve]],
    ['x', 'x', fmt(x)],
    ['h', 'h', fmt(h)],
    ['secant', t('secant'), formatSlope(secant)],
    ['tangent', t('tangent'), formatSlope(tangent)],
  ]
}

export function comparison(lab: Lab, reference: State) {
  const rows = measurements(lab, reference).map(
    ([id, label, value]) =>
      `<tr data-metric="${id}"><th scope="row">${label}</th><td data-current></td><td data-reference>${value}</td></tr>`,
  )
  const button = (action: 'restore' | 'replace' | 'clear') => {
    const hint = t(`${action}Hint`)
    return `<button class="action" data-act="${action}" title="${hint}" aria-label="${hint}">${icon(action === 'clear' ? 'close' : action, 17)}${t(action)}</button>`
  }
  return `<section id="comparison" class="card" aria-label="${t('compare')}">
    <table>
      <thead><tr><th scope="col">${t('compare')}</th><th scope="col">${t('current')}</th>
        <th scope="col">${icon('pin', 15)}${t('reference')}</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>
    <div class="compare-actions">
      ${button('restore')}${button('replace')}${button('clear')}
    </div>
  </section>`
}

export function updateComparison(table: HTMLElement, lab: Lab, s: State) {
  for (const [id, , value] of measurements(lab, s)) {
    const cell = table.querySelector<HTMLElement>(`[data-metric="${id}"] [data-current]`)!
    if (cell.textContent === value) continue
    cell.textContent = value
    cell.classList.toggle('changed', value !== cell.nextElementSibling!.textContent)
  }
}
