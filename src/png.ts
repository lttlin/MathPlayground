import css from './diagram.css?inline'
import { icon } from './icons.ts'
import { locale, t } from './i18n.ts'
import { illustration, resolution } from './illustration.ts'
import type { Lab } from './math.ts'
import type { State } from './panels.ts'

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

export function pngPanel(zoomed: boolean) {
  return `<h2 id="dialog-title">${t('exportPng')}</h2>
    <div class="png-frame">
      <img hidden id="png-preview" alt="">
      <p role="status" id="png-status" tabindex="-1"></p>
    </div>
    <p class="png-info">${t('pngInfo')}</p>
    <div class="png-actions">
      <span>${resolution.width} × ${resolution.height}</span>
      ${zoomed ? `<label><input type="checkbox" id="png-fit">${t('pngFit')}</label>` : ''}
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
  s: State,
  dark: boolean,
  viewport: { width: number; height: number },
) {
  const preview = dialog.querySelector<HTMLImageElement>('#png-preview')!
  const status = dialog.querySelector<HTMLElement>('#png-status')!
  const retry = dialog.querySelector<HTMLButtonElement>('#png-retry')!
  const download = dialog.querySelector<HTMLAnchorElement>('#png-download')!
  const fit = dialog.querySelector<HTMLInputElement>('#png-fit')
  const variant = lab === 'geometry' && s.rearranging ? '-puzzle' : lab === 'calculus' ? '-' + s.curve : ''
  download.download = `MathPlayground-${lab}${variant}-${locale}.png`
  preview.alt = t(`${lab}Title`)

  async function prepare() {
    releasePreview()
    const id = generation
    status.textContent = t('pngPending')
    if (document.activeElement === retry) status.focus()
    download.hidden = retry.hidden = preview.hidden = true
    download.removeAttribute('href')
    preview.removeAttribute('src')
    try {
      const crop = fit && !fit.checked ? viewport : undefined
      const png = await rasterize(illustration(lab, s, dark, css, crop))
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
  void prepare()
}
