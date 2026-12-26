import { fmt, formatSlope, t } from './i18n.ts'
import { icon } from './icons.ts'
import { curves, derivative, type Curve } from './math.ts'
import type { State } from './panels.ts'

// Every signed step is an exact slider tick and can travel in an existing mp1 code.
export const distances = [1, 0.5, 0.1, 0.05, 0.01] as const
const steps = distances.flatMap((d) => [-d, d])
type PointSettings = Pick<State, 'curve' | 'x' | 'h'>

export function quotientSamples({ curve, x }: Pick<PointSettings, 'curve' | 'x'>) {
  return steps.map((h) => {
    const { secant } = derivative(x, h, curve)
    const value = formatSlope(secant)
    const label = t('sampleLabel', { h: fmt(h), value, q: fmt(x + h) })
    return { h, secant, value, label }
  })
}

// The limit follows from the function's formula, never from matching rounded cells.
export function quotientReason({ curve, x }: Pick<PointSettings, 'curve' | 'x'>) {
  if (curve === 'absolute' && x === 0) return t('sampleCorner')
  if (curve === 'cubic' && x === 0) return t('sampleFlat')
  const { tangent } = derivative(x, 0, curve)
  const key = curve === 'absolute' ? 'sampleBranch' : curve === 'cubic' ? 'sampleCubic' : 'sampleSquare'
  return t(key, { limit: formatSlope(tangent) })
}

export function sampleExample(curve: Curve) {
  return { curve, x: 0, h: -0.1, zoom: 1, panX: 0, panY: 0 }
}

export function sampleKey(h: number, key: string) {
  const i = steps.indexOf(h)
  if (i === -1) return
  const left = i - (i % 2)
  switch (key) {
    case 'ArrowLeft':
      return steps[left]
    case 'ArrowRight':
      return steps[left + 1]
    case 'ArrowUp':
      return steps[i - 2] ?? h
    case 'ArrowDown':
      return steps[i + 2] ?? h
    case 'Home':
      return steps[i % 2]
    case 'End':
      return steps[steps.length - 2 + (i % 2)]
  }
}

export function quotientPanel(open: boolean) {
  const example = (curve: 'absolute' | 'cubic') =>
    `<button data-act="sample-example" data-curve="${curve}" aria-label="${t('sampleExample', { curve: curves[curve] })}">${curves[curve]}</button>`
  const cell = (h: number) =>
    `<td><button data-act="sample" data-h="${h}" aria-describedby="sample-keys"></button></td>`
  return `<section class="card quotients" aria-labelledby="quotient-toggle">
    <button id="quotient-toggle" data-act="quotients" aria-expanded="${open}" aria-controls="quotient-panel">
      ${icon('table')}${t('quotients')}${icon('down', 17)}
    </button>
    <div id="quotient-panel" ${open ? '' : 'hidden'}>
      <div class="sample-context"><span id="sample-function"></span><span id="sample-x"></span><span id="sample-h"></span></div>
      <p id="sample-help"></p>
      <span class="sr" id="sample-keys">${t('sampleKeys')}</span>
      <table id="quotient-table" aria-label="${t('quotients')}">
        <thead><tr><th scope="col">|h|</th>
          <th scope="col">${t('sampleLeft')} <small>h &lt; 0</small></th>
          <th scope="col">${t('sampleRight')} <small>h &gt; 0</small></th>
        </tr></thead>
        <tbody>${distances.map((d) => `<tr><th scope="row">${fmt(d)}</th>${cell(-d)}${cell(d)}</tr>`).join('')}</tbody>
      </table>
      <div class="sample-tools">
        <div role="group" aria-label="${t('sampleAtZero')}"><span>${t('sampleAtZero')}</span>${example('absolute')}${example('cubic')}</div>
        <button data-act="zero-h" title="${t('sampleZero')}" aria-label="${t('sampleZero')}">${icon('reset', 15)}h = 0</button>
      </div>
      <div class="sample-note">
        <div class="quotient-formula">[f(x + h) − f(x)] / h <small>h ≠ 0</small></div>
        <p id="sample-reason"></p>
        <p>${t('sampleCaution')}</p>
      </div>
    </div>
  </section>`
}

export function updateQuotients(panel: HTMLElement, s: PointSettings) {
  const cells = panel.querySelectorAll<HTMLButtonElement>('[data-act=sample]')
  // Keep the same buttons through drags and animation so focus stays on the chosen slope.
  if (panel.dataset.x !== String(s.x) || panel.dataset.curve !== s.curve) {
    panel.dataset.x = String(s.x)
    panel.dataset.curve = s.curve
    panel.querySelector('#sample-function')!.textContent = 'f(x) = ' + curves[s.curve]
    panel.querySelector('#sample-x')!.textContent = 'x = ' + fmt(s.x)
    panel.querySelector('#sample-reason')!.textContent = quotientReason(s)
    quotientSamples(s).forEach(({ value, label }, index) => {
      cells[index].textContent = value
      cells[index].setAttribute('aria-label', label)
    })
  }
  panel.querySelector('#sample-h')!.textContent = 'h = ' + fmt(s.h)
  panel.querySelector('#sample-help')!.textContent = t(s.h === 0 ? 'sampleCoincident' : 'sampleHelp')
  const selected = steps.indexOf(s.h)
  const tabStop = selected >= 0 ? selected : s.h > 0 ? 1 : 0
  cells.forEach((button, index) => {
    button.tabIndex = index === tabStop ? 0 : -1
    button.setAttribute('aria-pressed', String(index === selected))
  })
}
