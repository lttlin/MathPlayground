import '@fontsource-variable/manrope'
import './style.css'
import { detect, fmt, languages, locale, setLocale, t, type Key } from './i18n.ts'
import { icon } from './icons.ts'
import { type Curve, snap, triangle, type Lab } from './math.ts'
import { presets } from './labs/algebra.ts'
import { diagram } from './diagram.ts'
import { pointsOverlap } from './plot.ts'
import { comparison, updateComparison } from './comparison.ts'
import { quotientPanel, sampleExample, sampleKey, updateQuotients } from './quotients.ts'
import { pngPanel, previewPng, releasePreview } from './png.ts'
import type { Snapshot } from './illustration.ts'
import {
  controls,
  curvePicker,
  insight,
  initial,
  limits,
  proof,
  reading,
  slider,
  tool,
  toolbar,
  type Param,
} from './panels.ts'
import { freshQuiz, practice, submit } from './practice.ts'
import { experimentCode, readExperiment, type Experiment } from './experiment.ts'

const $ = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector)!
const labs: Lab[] = ['geometry', 'algebra', 'calculus']
const states = { geometry: initial(), algebra: initial(), calculus: initial() }
// Page-lifetime snapshots. Only an explicit comparison export includes one.
const references: Partial<Record<Lab, Snapshot>> = {}
const quizzes = { geometry: freshQuiz(), algebra: freshQuiz(), calculus: freshQuiz() }
const app = $('#app')
const dialog = $<HTMLDialogElement>('dialog')
const root = document.documentElement
let lab: Lab = 'geometry'
let s = states[lab]
let unit = 1
let drawnWidth = 0,
  drawnHeight = 0
let expanded = false
let quotientsOpen = false
const snapshot = (): Snapshot => ({
  state: structuredClone(s),
  viewport: { width: drawnWidth, height: drawnHeight },
})
let anim = 0
let modal: 'proof' | 'practice' | 'share' | 'export' = 'proof'
let drag: { pointer: number; id: string; x: number; y: number; unit: number; start: typeof s } | null = null

function saved(key: string) {
  try {
    return localStorage.getItem('mathplayground.' + key)
  } catch {
    return null
  }
}
function remember(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem('mathplayground.' + key)
    else localStorage.setItem('mathplayground.' + key, value)
  } catch {
    /* private sessions can still switch */
  }
}
let preference = saved('language')
const currentLanguage = () => detect(navigator.languages ?? [], navigator.language, preference)
setLocale(currentLanguage())
function refreshLanguage() {
  const next = currentLanguage()
  if (next === locale) return
  // Translation replaces the controls in the same order, including repeated steppers.
  const panel = dialog.open ? dialog : app
  const controls = () => [...panel.querySelectorAll<HTMLElement>('button, input, select, a, [tabindex]')]
  const active = document.activeElement as HTMLElement
  const index = controls().indexOf(active)
  const fit = dialog.open && modal === 'export' && $<HTMLInputElement>('#png-fit')?.checked
  const compare = dialog.open && modal === 'export' && $<HTMLInputElement>('#png-compare')?.checked
  const code = dialog.open && modal === 'share' ? $<HTMLInputElement>('#experiment') : null
  setLocale(next)
  render()
  if (dialog.open) openDialog(fit, compare)
  if (code) {
    const input = $<HTMLInputElement>('#experiment')
    input.value = code.value
    if (code.getAttribute('aria-invalid') === 'true') {
      input.setAttribute('aria-invalid', 'true')
      $('#code-status').textContent = t('invalidCode')
    }
  }
  const replacement = controls()[index]
  if (replacement?.hidden && modal === 'export') $('#png-status').focus()
  else replacement?.focus({ preventScroll: !dialog.open })
  if (active instanceof HTMLInputElement && active.type === 'text' && replacement instanceof HTMLInputElement)
    replacement.setSelectionRange(
      active.selectionStart,
      active.selectionEnd,
      active.selectionDirection ?? 'none',
    )
}
window.addEventListener('languagechange', refreshLanguage)
root.dataset.theme = saved('theme') === 'dark' ? 'dark' : 'light'

function header() {
  const dark = root.dataset.theme === 'dark'
  return `<header><div class="top wrap">
    <div class="brand"><img src="./mark.svg" alt="">ProofKite</div>
    <nav aria-label="${t('experiments')}">${labs.map((id) => `<button data-act="lab" data-lab="${id}" aria-pressed="${id === lab}">${icon(id)}${t(id)}</button>`).join('')}</nav>
    <div class="prefs"><label class="locale">${icon('globe', 19)}<span>${languages[locale]}</span>${icon('down', 15)}
      <select aria-label="${t('language')}" id="language">
        <option value="auto">${t('autoLanguage')}</option>${Object.entries(languages)
          .map(
            ([id, name]) =>
              `<option lang="${id}" value="${id}" ${preference === id ? 'selected' : ''}>${name}</option>`,
          )
          .join('')}</select></label>
      ${tool('theme', dark ? 'sun' : 'moon', t(dark ? 'light' : 'dark'))}
    </div></div></header>`
}

function render() {
  drag = null
  $('#reference-status').textContent = ''
  root.lang = locale
  root.classList.toggle('expanded', expanded)
  const title = t(`${lab}Title`)
  document.title = title + ' · ProofKite'
  const first: Key = lab === 'geometry' ? 'lengths' : lab === 'algebra' ? 'matrix' : 'points'
  const second: Key = lab === 'geometry' ? 'equation' : lab === 'algebra' ? 'det' : 'slopes'
  const puzzle = lab === 'geometry' && s.rearranging
  const reference = references[lab]
  const pinButton = `<button class="action pin-button" data-act="pin" aria-label="${t('pin')}" title="${t('pin')}">${icon('pin', 18)}<span>${t('pin')}</span></button>`
  const exportButton = `<button class="action png-button" data-act="export" aria-label="${t('exportPng')}" title="${t('exportPng')}">${icon('download', 18)}<span>PNG</span></button>`
  app.innerHTML =
    header() +
    `<main class="wrap">
    <div class="lead"><div><h1>${title}</h1><p>${t(puzzle ? 'slide' : `${lab}Intro`)}</p></div>
      <div class="buttons">${reference ? '' : pinButton}${expanded ? '' : exportButton}${tool('share', 'link', t('share'))}<button class="action" data-act="reset">${icon('reset', 18)}${t('reset')}</button>
      <button class="action primary" data-act="practice">${icon('practice', 18)}${t('practice')}</button></div>
    </div>
    ${reference && !expanded ? comparison(lab, reference.state) : ''}
    <div class="workspace">
      <section id="stage" class="card ${lab}" aria-label="${title}">
        <div id="plot"><svg id="drawing" role="img"></svg><div id="handles"></div></div>
        ${toolbar(lab, s)}
        ${tool('expand', expanded ? 'shrink' : 'expand', t(expanded ? 'shrink' : 'expand'))}
        ${puzzle ? `<div class="timeline"><button class="icon" data-act="play"></button><span>c²</span>${slider('progress', t('progress'), 'c')}<span>a² + b²</span></div>` : ''}
        <div class="zoom">${tool('out', 'minus', t('zoomOut'))}<button data-act="fit" aria-label="${t('fit')}" title="${t('fit')}"></button>${tool('in', 'plus', t('zoomIn'))}</div>
        ${expanded ? tool('export', 'download', t('exportPng')) : ''}
        ${tool('grid', 'grid', t('grid'))}
      </section>
      <aside>
        ${lab === 'calculus' ? quotientPanel(quotientsOpen) : ''}
        <div class="inspector card">
          <section><h2>${icon('sliders')}${t(first)}${lab === 'calculus' ? curvePicker(s) : ''}</h2>${controls(lab)}</section>
          <section><h2>${icon('formula')}${t(second)}</h2><div id="reading" aria-live="polite"></div></section>
        </div>
        <section class="insight"><div class="bulb">${icon('bulb', 22)}</div>
          <div><h2>${t('why')}</h2><p id="why"></p><button data-act="proof">${t('proof')}${icon('arrow', 17)}</button></div>
        </section>
      </aside>
    </div><span class="sr" id="keys">${t('keyboard')}</span>
  </main>`
  observer.disconnect()
  observer.observe($('#stage'))
  update()
}

function draw() {
  const stage = $('#stage')
  const size = { width: stage.clientWidth, height: stage.clientHeight, grid: s.grid, zoom: s.zoom }
  drawnWidth = size.width
  drawnHeight = size.height
  const plot = $('#plot')
  const maxX = (size.width * Math.max(0, s.zoom - 1)) / 2,
    maxY = (size.height * Math.max(0, s.zoom - 1)) / 2
  s.panX = Math.max(-maxX, Math.min(s.panX, maxX))
  s.panY = Math.max(-maxY, Math.min(s.panY, maxY))
  const view = { ...size, panX: s.panX, panY: s.panY }
  const data = diagram(lab, s, view)
  unit = data.unit
  plot.classList.toggle('pannable', s.zoom > 1)
  plot.classList.toggle('close-points', lab === 'calculus' && pointsOverlap(data.handles))
  stage.classList.toggle('dotted', lab === 'geometry' && s.grid)
  const drawing = $('#drawing')
  drawing.setAttribute('aria-label', data.desc)
  drawing.innerHTML = data.svg + (data.overlay ?? '')
  for (const { id, point, color, label } of data.handles) {
    let handle = $<HTMLButtonElement>('#handle-' + id)
    if (!handle) {
      handle = document.createElement('button')
      handle.className = 'handle ' + color + ' ' + id
      handle.id = 'handle-' + id
      handle.dataset.handle = id
      handle.setAttribute('aria-describedby', 'keys')
      $('#handles').append(handle)
    }
    handle.style.left = point[0] + 'px'
    handle.style.top = point[1] + 'px'
    if (id !== 'u' && id !== 'v') {
      const key = id as Param
      const [min, max] = limits[key]
      handle.setAttribute('role', 'slider')
      handle.setAttribute('aria-valuenow', String(s[key]))
      handle.setAttribute('aria-valuemin', String(min))
      handle.setAttribute('aria-valuemax', String(max))
      handle.setAttribute('aria-orientation', id === 'a' ? 'vertical' : 'horizontal')
    }
    handle.setAttribute('aria-label', label)
    handle.title = label + '. ' + t('keyboard')
  }
  const fit = $('[data-act=fit]')
  fit.textContent = Math.round(s.zoom * 100) + '%'
  fit.setAttribute('aria-label', fit.textContent + ' · ' + t('fit'))
  $<HTMLButtonElement>('[data-act=out]').disabled = s.zoom <= 0.6
  $<HTMLButtonElement>('[data-act=in]').disabled = s.zoom >= 2
  $('[data-act=grid]').setAttribute('aria-pressed', String(s.grid))
}

function update() {
  document.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((input) => {
    const id = input.id as Param
    const [min, max] = limits[id]
    input.value = String(s[id])
    input.setAttribute('aria-valuetext', fmt(s[id]))
    input.style.setProperty('--progress', (100 * (s[id] - min)) / (max - min) + '%')
    if (id !== 'progress') $('#' + id + '-value').textContent = fmt(s[id])
  })
  document.querySelectorAll<HTMLButtonElement>('[data-id],[data-idx]').forEach((btn) => {
    const id = btn.dataset.id as Param | undefined
    const [min, max] = limits[id ?? 'matrix']
    const val = id ? s[id] : s.matrix[Number(btn.dataset.idx)]
    btn.disabled = btn.dataset.act === 'less' ? val <= min : val >= max
  })
  if (lab === 'geometry') {
    const { c } = triangle(s.a, s.b)
    $('#length').textContent = (Number.isInteger(c) ? '' : '≈ ') + fmt(c)
    if (s.rearranging) {
      const play = $('[data-act=play]')
      play.setAttribute('aria-label', t(anim ? 'pause' : s.progress === 1 ? 'reverse' : 'play'))
      play.innerHTML = icon(anim ? 'pause' : 'play', 16)
    }
  } else if (lab === 'algebra') {
    s.matrix.forEach((val, i) => ($('#entry' + i).textContent = fmt(val)))
    document.querySelectorAll<HTMLElement>('[data-preset]').forEach((btn) => {
      btn.setAttribute(
        'aria-pressed',
        String(String(s.matrix) === String(presets[btn.dataset.preset as keyof typeof presets])),
      )
    })
  } else {
    $('#limit').textContent = t(s.h === 0 ? 'separate' : 'limit')
    if (quotientsOpen) updateQuotients($('#quotient-panel'), s)
  }
  $('#reading').innerHTML = reading(lab, s)
  $('#why').textContent = t(insight(lab, s))
  if (references[lab] && !expanded) updateComparison($('#comparison'), lab, s)
  draw()
}
// The first observation also fires after every panel rebuild. Preserve
// drag targets when the current layout was already painted at this size.
const observer = new ResizeObserver(() => {
  const stage = $('#stage')
  if (stage.clientWidth !== drawnWidth || stage.clientHeight !== drawnHeight) draw()
})

function sharePanel() {
  return `<h2 id="dialog-title">${t('share')}</h2>
    <p id="code-help">${t('codeHelp')}</p>
    <label class="sr" for="experiment">${t('share')}</label>
    <input id="experiment" type="text" dir="ltr" autocomplete="off" spellcheck="false"
      autocapitalize="none" aria-describedby="code-help code-status" maxlength="100">
    <p role="status" id="code-status"></p>
    <div class="buttons">
      <button class="action" data-act="apply">${t('applyCode')}</button>
      <button class="action primary" data-act="copy">${t('copyCode')}</button>
    </div>`
}

function restore(experiment: Experiment) {
  stop()
  if (dialog.open) dialog.close()
  lab = experiment.lab
  s = states[lab]
  Object.assign(s, experiment.state, { grid: s.grid })
  render()
}

async function useCode(copy: boolean) {
  const input = $<HTMLInputElement>('#experiment')
  const message = $('#code-status')
  const parsed = readExperiment(input.value.trim())
  if (!parsed) {
    input.setAttribute('aria-invalid', 'true')
    message.textContent = t('invalidCode')
    input.focus()
    input.select()
    return
  }
  if (!copy) {
    restore(parsed)
    $('[data-act=share]').focus({ preventScroll: true })
    return
  }
  const code = experimentCode(parsed.lab, parsed.state)
  input.value = code
  try {
    await navigator.clipboard.writeText(code)
    if (input.value === code) message.textContent = t('copied')
  } catch {
    if (!input.isConnected || !dialog.open || input.value !== code) return
    input.focus()
    input.select()
    message.textContent = t('copyManual')
  }
}

dialog.addEventListener('close', () => {
  if (dialog.open) return
  // Native focus restoration cannot reach an opener replaced during a language change.
  if (dialog.contains(document.activeElement) || document.activeElement === document.body)
    $(`[data-act="${modal}"]`)?.focus({ preventScroll: true })
  if (modal === 'export') {
    releasePreview()
    dialog.replaceChildren()
  }
})

function openDialog(fit = false, compare = false) {
  releasePreview()
  dialog.setAttribute('aria-labelledby', 'dialog-title')
  dialog.innerHTML =
    tool('close', 'close', t('close')) +
    (modal === 'export'
      ? pngPanel(s.zoom !== 1, references[lab])
      : modal === 'share'
        ? sharePanel()
        : modal === 'practice'
          ? practice(lab, quizzes[lab])
          : proof(lab, s.curve))
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  if (modal === 'export') {
    if (fit) $<HTMLInputElement>('#png-fit').checked = true
    if (compare) $<HTMLInputElement>('#png-compare').checked = true
    previewPng(dialog, lab, snapshot(), root.dataset.theme === 'dark', references[lab])
    return
  }
  if (modal === 'share') {
    const code = $<HTMLInputElement>('#experiment')
    code.value = experimentCode(lab, s)
    code.focus()
    code.select()
    return
  }
  const input = $<HTMLInputElement>('#answer')
  if (input) {
    input.value = quizzes[lab].input
    if (input.readOnly) $('#quiz button').focus()
    else input.focus()
  } else dialog.querySelector<HTMLButtonElement>('.action, .icon')?.focus()
}

function stop() {
  cancelAnimationFrame(anim)
  anim = 0
}
function animate(id: 'progress' | 'h', target: number) {
  const start = performance.now(),
    from = s[id]
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 1
    : id === 'progress'
      ? 1800
      : 1150
  function frame(now: number) {
    const k = Math.min(1, Math.max(0, (now - start) / duration))
    const [min, max, step] = limits[id]
    s[id] = snap(from + (target - from) * (k * k * (3 - 2 * k)), min, max, step)
    anim = k === 1 ? 0 : requestAnimationFrame(frame)
    update()
  }
  anim = requestAnimationFrame(frame)
}

document.addEventListener('change', (e) => {
  const target = e.target as HTMLSelectElement
  if (target.id === 'curve') {
    stop()
    s.curve = target.value as Curve
    s.panX = s.panY = 0
    s.zoom = 1
    render()
    $('#curve').focus({ preventScroll: true })
    return
  }
  if (target.id !== 'language') return
  preference = target.value === 'auto' ? null : target.value
  remember('language', preference)
  refreshLanguage()
  $('#language').focus()
})
document.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement
  if (input.id === 'experiment') {
    input.removeAttribute('aria-invalid')
    $('#code-status').textContent = ''
  }
  if (input.id === 'answer') {
    const quiz = quizzes[lab]
    quiz.input = input.value
    if (quiz.result === 'blank' || quiz.result === 'invalid') {
      quiz.result = null
      input.setAttribute('aria-invalid', 'false')
      $('#feedback').replaceChildren()
    }
  }
  if (input.type === 'range') {
    stop()
    s[input.id as Param] = input.valueAsNumber
    update()
  }
})
dialog.addEventListener('submit', (e) => {
  e.preventDefault()
  submit(lab, quizzes[lab])
  openDialog()
})
document.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('[data-act]')
  if (!btn) return
  const { act, id, idx, preset } = btn.dataset
  const running = !!anim
  if (!['grid', 'fit', 'in', 'out', 'quotients'].includes(act ?? '')) stop()
  switch (act) {
    case 'lab':
      lab = btn.dataset.lab as Lab
      s = states[lab]
      break
    case 'theme':
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
      remember('theme', root.dataset.theme)
      break
    case 'reset':
      Object.assign(s, initial())
      if (lab === 'calculus') quotientsOpen = false
      break
    case 'pin':
    case 'replace':
    case 'restore':
    case 'clear': {
      if (act === 'clear') delete references[lab]
      else if (act === 'restore') {
        const reference = references[lab]
        if (reference) Object.assign(s, structuredClone(reference.state))
      } else references[lab] = snapshot()
      render()
      const next = act === 'pin' ? 'restore' : act === 'clear' ? 'pin' : act
      $(`[data-act="${next}"]`).focus({ preventScroll: e.detail !== 0 })
      const feedback = { pin: 'pinned', replace: 'replaced', restore: 'restored', clear: 'cleared' } as const
      $('#reference-status').textContent = t(feedback[act])
      return
    }
    case 'expand':
      expanded = !expanded
      break
    case 'squares':
    case 'rearrange':
      s.rearranging = act === 'rearrange'
      s.panX = s.panY = 0
      s.zoom = 1
      break
    case 'play':
      if (!running) animate('progress', s.progress === 1 ? 0 : 1)
      update()
      return
    case 'limit':
      animate('h', s.h === 0 ? 1 : 0)
      return
    case 'quotients':
      quotientsOpen = !quotientsOpen
      btn.setAttribute('aria-expanded', String(quotientsOpen))
      $('#quotient-panel').hidden = !quotientsOpen
      if (quotientsOpen) updateQuotients($('#quotient-panel'), s)
      return
    case 'sample':
    case 'zero-h':
      s.h = act === 'zero-h' ? 0 : Number(btn.dataset.h)
      update()
      return
    case 'sample-example':
      Object.assign(s, sampleExample(btn.dataset.curve as Curve))
      render()
      $(`[data-act=sample-example][data-curve="${s.curve}"]`).focus({ preventScroll: true })
      return
    case 'preset':
      s.matrix = [...presets[preset as keyof typeof presets]]
      update()
      return
    case 'less':
    case 'more': {
      const sign = act === 'less' ? -1 : 1
      if (id) {
        const key = id as Param
        const [lo, hi, step] = limits[key]
        s[key] = snap(s[key] + sign * step, lo, hi, step)
      } else s.matrix[Number(idx)] = snap(s.matrix[Number(idx)] + sign * 0.5, ...limits.matrix)
      update()
      return
    }
    case 'grid':
      s.grid = !s.grid
      draw()
      return
    case 'fit':
    case 'in':
    case 'out':
      s.zoom = act === 'fit' ? 1 : snap(s.zoom + (act === 'in' ? 0.1 : -0.1), 0.6, 2, 0.1)
      draw()
      return
    case 'apply':
    case 'copy':
      void useCode(act === 'copy')
      return
    case 'export':
    case 'share':
    case 'proof':
    case 'practice':
      modal = act
      if (drag) {
        const plot = $('#plot')
        if (plot.hasPointerCapture(drag.pointer)) plot.releasePointerCapture(drag.pointer)
        drag = null
      }
      update()
      openDialog()
      return
    case 'close':
      dialog.close()
      return
    case 'retry':
      quizzes[lab] = freshQuiz()
      openDialog()
      return
  }
  render()
  if (e.detail === 0 || expanded) {
    $(act === 'lab' ? `[data-lab="${lab}"]` : `[data-act="${act}"]`)?.focus()
  }
})

function move(id: string, start: typeof s, dx: number, dy: number) {
  if (id === 'u' || id === 'v') {
    const col = id === 'u' ? 0 : 1
    s.matrix[col] = snap(start.matrix[col] + dx, ...limits.matrix)
    s.matrix[col + 2] = snap(start.matrix[col + 2] + dy, ...limits.matrix)
  } else {
    const key = id as Param
    const [lo, hi, step] = limits[key]
    s[key] = snap(start[key] + (id === 'a' ? dy : dx), lo, hi, step)
  }
  update()
}

app.addEventListener('pointerdown', (e) => {
  const plot = $('#plot')
  if (!plot.contains(e.target as Node) || drag || e.button !== 0) return
  const target = e.target as HTMLElement
  const id = target.classList.contains('scrub') ? 'progress' : (target.dataset.handle ?? 'pan')
  if (id === 'pan' && s.zoom <= 1) return
  stop()
  plot.setPointerCapture(e.pointerId)
  drag = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, unit, start: structuredClone(s) }
})
app.addEventListener('pointermove', (e) => {
  if (drag?.pointer !== e.pointerId) return
  const { id, x, y, unit, start } = drag
  if (id === 'pan') {
    s.panX = start.panX + e.clientX - x
    s.panY = start.panY + e.clientY - y
    draw()
  } else if (id === 'progress') {
    const distance = Math.min(300, (start.a + start.b) * unit * 0.75)
    move(id, start, (e.clientX - x) / distance, 0)
  } else move(id, start, (e.clientX - x) / unit, (y - e.clientY) / unit)
})
app.addEventListener('lostpointercapture', (e) => {
  if (drag?.pointer === e.pointerId) {
    drag = null
    update()
  }
})
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return
  const target = e.target as HTMLElement
  // A held key can follow focus into the dialog, the next question or back to the opener.
  if (
    e.repeat &&
    e.key === 'Enter' &&
    (dialog.open ||
      target.dataset.act === modal ||
      target.matches('#comparison button, [data-act=pin], .quotients button'))
  ) {
    e.preventDefault()
    return
  }
  if (dialog.open) {
    if (e.key === 'Enter' && target.id === 'experiment') {
      e.preventDefault()
      void useCode(false)
    }
    return
  }
  if (e.key === 'Escape' && expanded && !e.repeat) {
    expanded = false
    render()
    $('[data-act=expand]').focus()
    return
  }
  if (e.key === 'Escape' && quotientsOpen && !e.repeat && target.closest('.quotients')) {
    e.preventDefault()
    const toggle = $('#quotient-toggle')
    toggle.click()
    toggle.focus()
    return
  }
  if (target.dataset.act === 'sample') {
    const next = sampleKey(Number(target.dataset.h), e.key)
    if (next !== undefined) {
      e.preventDefault()
      const cell = $(`[data-act=sample][data-h="${next}"]`)
      cell.focus()
      cell.click()
      return
    }
  }
  if (expanded && e.key === 'Tab') {
    const buttons = $('#stage').querySelectorAll<HTMLElement>('button:enabled,input')
    const end = buttons.length - 1
    if (target === buttons[e.shiftKey ? 0 : end]) {
      e.preventDefault()
      buttons[e.shiftKey ? end : 0].focus()
    }
  }
  if (target.matches('[data-act=fit]') && s.zoom > 1 && e.key.startsWith('Arrow')) {
    e.preventDefault()
    if (e.key === 'ArrowRight') s.panX -= 30
    if (e.key === 'ArrowLeft') s.panX += 30
    if (e.key === 'ArrowDown') s.panY -= 30
    if (e.key === 'ArrowUp') s.panY += 30
    draw()
    return
  }
  const id = target.dataset.handle
  if (id && id !== 'u' && id !== 'v' && ['Home', 'End'].includes(e.key)) {
    e.preventDefault()
    stop()
    const key = id as Param
    s[key] = limits[key][e.key === 'Home' ? 0 : 1]
    update()
    return
  }
  if (!id || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
  e.preventDefault()
  stop()
  const vector = id === 'u' || id === 'v'
  const step = limits[vector ? 'matrix' : (id as Param)][2] * (e.shiftKey ? (id === 'h' ? 10 : 2) : 1)
  const delta = (e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : -1) * step
  move(
    id,
    s,
    vector && ['ArrowUp', 'ArrowDown'].includes(e.key) ? 0 : delta,
    vector && ['ArrowLeft', 'ArrowRight'].includes(e.key) ? 0 : delta,
  )
})
window.addEventListener('hashchange', () => {
  const next = readExperiment(location.hash)
  if (next) restore(next)
})
const firstExperiment = readExperiment(location.hash)
if (firstExperiment) restore(firstExperiment)
else render()
