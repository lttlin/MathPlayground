import css from './diagram.css?inline'
import { icon } from './icons.ts'
import { locale, t } from './i18n.ts'
import { comparisonIllustration, illustration, resolution, type Snapshot } from './illustration.ts'
import type { Lab } from './math.ts'

async function rasterize(svg: string) {
  const source = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  const canvas = document.createElement('canvas')
  try {
    const image = new Image()
    image.src = source
    await image.decode()
    canvas.width = resolution.width
    canvas.height = resolution.height
    const context = canvas.getContext('2d')
    if (!context) throw Error('Canvas unavailable')
    context.drawImage(image, 0, 0)
    const file = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!file || file.type !== 'image/png' || !file.size) throw Error('PNG encoding failed')
    return file
  } finally {
    URL.revokeObjectURL(source)
    canvas.width = canvas.height = 0
  }
}

export function pngPanel(zoomed: boolean, reference?: Snapshot) {
  const modes = reference
    ? `<fieldset class="png-modes">
        <legend class="sr">${t('pngMode')}</legend>
        <label><input type="radio" name="png-mode" id="png-single" checked>${t('pngSingle')}</label>
        <label><input type="radio" name="png-mode" id="png-compare">${t('pngCompare')}</label>
      </fieldset>`
    : `<p class="png-hint">${icon('pin', 16)}${t('pngPinHint')}</p>`
  return `<h2 id="dialog-title">${t('exportPng')}</h2>
    ${modes}
    <div class="png-frame">
      <img hidden id="png-preview" alt="">
      <p role="status" id="png-status" tabindex="-1"></p>
    </div>
    <p class="png-info">${t('pngInfo')}</p>
    <div class="png-actions">
      <span>${resolution.width} × ${resolution.height}</span>
      ${zoomed || (reference && reference.state.zoom !== 1) ? '<label><input type="checkbox" id="png-fit"><span></span></label>' : ''}
      <button hidden class="action" id="png-retry">${icon('reset', 18)}${t('pngRetry')}</button>
      <a hidden class="action primary" id="png-download">${icon('download', 18)}${t('downloadPng')}</a>
    </div>`
}

let fileUrl: string | null = null
let generation = 0
export function releasePreview() {
  generation++
  if (fileUrl) URL.revokeObjectURL(fileUrl)
  fileUrl = null
}

export function previewPng(
  dialog: HTMLDialogElement,
  lab: Lab,
  current: Snapshot,
  dark: boolean,
  reference?: Snapshot,
) {
  const preview = dialog.querySelector<HTMLImageElement>('#png-preview')!
  const status = dialog.querySelector<HTMLElement>('#png-status')!
  const retry = dialog.querySelector<HTMLButtonElement>('#png-retry')!
  const download = dialog.querySelector<HTMLAnchorElement>('#png-download')!
  const fit = dialog.querySelector<HTMLInputElement>('#png-fit')
  const compare = dialog.querySelector<HTMLInputElement>('#png-compare')
  const { state: s, viewport } = current
  const variant = lab === 'geometry' && s.rearranging ? '-puzzle' : lab === 'calculus' ? '-' + s.curve : ''

  async function prepare() {
    releasePreview()
    const id = generation
    const pinned = compare?.checked ? reference : undefined
    const title = t(`${lab}Title`)
    preview.alt = pinned ? t('pngCompareAlt', { title }) : title
    download.download = `ProofKite-${lab}${pinned ? '-comparison' : variant}-${locale}.png`
    if (fit) {
      fit.parentElement!.hidden = !pinned && s.zoom === 1
      fit.nextElementSibling!.textContent = t(pinned ? 'pngFitBoth' : 'pngFit')
    }
    status.textContent = t('pngPending')
    if (document.activeElement === retry) status.focus()
    download.hidden = retry.hidden = preview.hidden = true
    download.removeAttribute('href')
    preview.removeAttribute('src')
    try {
      const crop = s.zoom !== 1 && !fit?.checked ? viewport : undefined
      const svg = pinned
        ? comparisonIllustration(lab, pinned, current, dark, css, fit?.checked)
        : illustration(lab, s, dark, css, crop)
      const png = await rasterize(svg)
      // A language change, a closed dialog or a new crop can supersede a pending render.
      if (id !== generation || !dialog.open) return
      fileUrl = URL.createObjectURL(png)
      preview.src = download.href = fileUrl
      preview.hidden = download.hidden = false
      if (document.activeElement === status) download.focus()
      status.textContent = ''
    } catch {
      if (id !== generation || !dialog.open) return
      status.textContent = t('pngFailed')
      retry.hidden = false
      if (document.activeElement === status) retry.focus()
    }
  }
  retry.onclick = prepare
  if (fit) fit.onchange = prepare
  for (const mode of dialog.querySelectorAll<HTMLInputElement>('[name=png-mode]')) mode.onchange = prepare
  void prepare()
}
