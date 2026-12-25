import { expect, test, type Page, type TestInfo } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { languages, messages, type Locale } from '../src/i18n.ts'

const action = (page: Page, name: string) => page.locator(`[data-act="${name}"]`)
const preview = (page: Page) => page.locator('#png-preview')
const download = (page: Page) => page.locator('#png-download')

async function openExport(page: Page) {
  await action(page, 'export').click()
  await expect(preview(page)).toBeVisible()
  await expect(download(page)).toHaveAttribute('href', /^blob:/)
}

async function save(page: Page, info: TestInfo, name: string, touch = false) {
  const pending = page.waitForEvent('download')
  if (touch) await download(page).tap()
  else await download(page).click()
  const file = await pending
  expect(file.suggestedFilename()).toMatch(/^MathPlayground-[a-zA-Z-]+\.png$/)
  const path = info.outputPath(name + '.png')
  await file.saveAs(path)
  const bytes = await readFile(path)
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([2560, 1440])
  const chunks = []
  for (let i = 8; i < bytes.length; i += bytes.readUInt32BE(i) + 12) {
    chunks.push(bytes.toString('ascii', i + 4, i + 8))
  }
  expect(chunks).toContain('IDAT')
  expect(chunks.at(-1)).toBe('IEND')
  expect(chunks.filter((k) => ['eXIf', 'tEXt', 'iTXt', 'zTXt'].includes(k))).toEqual([])
  expect(await preview(page).getAttribute('src')).toBe(await download(page).getAttribute('href'))
  return bytes
}

// Probe the PNG pixels rather than the underlying SVG or a browser-specific font snapshot.
async function colors(page: Page) {
  return preview(page).evaluate(async (node) => {
    const image = node as HTMLImageElement
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const rgb = (i: number) => (data[i] << 16) + (data[i + 1] << 8) + data[i + 2]
    const paper = rgb(0)
    let transparent = 0,
      title = 0,
      readings = 0,
      overflow = 0
    const graph: Record<number, number> = {}
    for (let y = 0; y < height; y += 2)
      for (let x = 0; x < width; x += 2) {
        const i = (y * width + x) * 4
        const color = rgb(i)
        if (data[i + 3] !== 255) transparent++
        if (color !== paper) {
          if (y < 180 && x < 1500) title++
          if (y > 216 && x > 1640) readings++
          if (x > 2520 || y > 1400) overflow++
        }
        if (x > 80 && x < 1600 && y > 216 && y < 1360) graph[color] = (graph[color] ?? 0) + 1
      }
    return {
      paper,
      transparent,
      title,
      readings,
      overflow,
      orange: graph[0xffb092] ?? 0,
      green: graph[0x81e1bf] ?? 0,
      blue: graph[0x97baff] ?? 0,
      tangent: graph[0xf47b4d] ?? 0,
      secant: graph[0x0aa482] ?? 0,
      curve: graph[0x507afd] ?? 0,
      vector: graph[0xf8784a] ?? 0,
      image: graph[0x5581ff] ?? 0,
    }
  })
}

test('offline PNG is opaque, proportional and identical after practice or an address change', async ({
  page,
}, info) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const requests: string[] = []
  page.on('request', (r) => {
    // Changing the synthetic address also triggers Chrome's own favicon lookup.
    if (r.resourceType() === 'other' && r.url() === new URL('/mark.svg', page.url()).href) return
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  await page.context().setOffline(true)
  await openExport(page)
  const first = await save(page, info, 'squares')
  const m = await colors(page)
  expect(m.paper).toBe(0xffffff)
  expect(m.transparent).toBe(0)
  expect(m.orange).toBeGreaterThan(12000)
  expect(Math.abs(m.orange / m.green - 9 / 16)).toBeLessThan(0.05)
  expect(Math.abs((m.orange + m.green) / m.blue - 1)).toBeLessThan(0.09)
  await page.keyboard.press('Escape')
  await action(page, 'practice').click()
  await page.locator('#answer').fill('12345')
  await page.locator('#answer').press('Enter')
  await expect(page.locator('.incorrect')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.evaluate(() => history.replaceState(null, '', '?synthetic=CLASSROOM#fixture'))
  await openExport(page)
  const second = await save(page, info, 'after-practice')
  expect(first.equals(second)).toBe(true)
  await page.keyboard.press('Escape')
  await action(page, 'practice').click()
  await expect(page.locator('#answer')).toHaveValue('12345')
  await expect(page.locator('.incorrect')).toBeVisible()
  expect(requests).toEqual([])
})

test('dark absolute-value corner, coincident points and cubic curve have the right line colors', async ({
  page,
}, info) => {
  await page.goto('/#mp1/calculus/absolute/0/0')
  await action(page, 'theme').click()
  await openExport(page)
  const corner = await colors(page)
  expect(corner.paper).toBe(0x1c2437)
  expect(corner.curve).toBeGreaterThan(1000)
  expect(corner.secant + corner.tangent).toBe(0)
  await save(page, info, 'corner')
  await page.keyboard.press('Escape')
  await page.locator('#h').press('Home')
  await openExport(page)
  const left = await colors(page)
  expect(left.secant).toBeGreaterThan(500)
  expect(left.tangent).toBe(0)
  await page.keyboard.press('Escape')
  await page.locator('#curve').selectOption('cubic')
  await openExport(page)
  const cubic = await colors(page)
  expect(cubic.tangent).toBeGreaterThan(400)
  expect(cubic.secant).toBeGreaterThan(400)
  await save(page, info, 'cubic')
})

test('a private reference and a practice draft change neither the code nor a cropped PNG', async ({
  page,
}, info) => {
  const current = '#mp1/calculus/absolute/0/-0.5'
  await page.goto('/' + current)
  await action(page, 'in').click()
  await openExport(page)
  const before = await save(page, info, 'current')
  await page.keyboard.press('Escape')
  await page.goto('/#mp1/calculus/cubic/1.5/0.25')
  await expect(page.locator('#curve')).toHaveValue('cubic')
  await action(page, 'pin').click()
  await action(page, 'practice').click()
  await page.locator('#answer').fill('321.123')
  await page.keyboard.press('Escape')
  await page.goto('/' + current)
  await expect(page.locator('[data-metric=curve] [data-reference]')).toHaveText('x³/3')
  await action(page, 'in').click()
  await action(page, 'share').click()
  await expect(page.locator('#experiment')).toHaveValue(current)
  await page.keyboard.press('Escape')
  await openExport(page)
  const after = await save(page, info, 'with-reference')
  expect(before.equals(after)).toBe(true)
  await page.keyboard.press('Escape')
  await action(page, 'restore').click()
  await expect(page.locator('#curve')).toHaveValue('cubic')
  await action(page, 'practice').click()
  await expect(page.locator('#answer')).toHaveValue('321.123')
})

test('collapsed matrix and zero matrix stay visibly distinct', async ({ page }, info) => {
  await page.goto('/#mp1/algebra/1/2/0.5/1')
  await openExport(page)
  const line = await colors(page)
  expect(line.image).toBeGreaterThan(200)
  await save(page, info, 'line')
  await page.goto('/#mp1/algebra/0/0/0/0')
  await expect(page.locator('dialog')).toBeHidden()
  await openExport(page)
  const point = await colors(page)
  expect(point.image).toBeLessThan(40)
  expect(point.vector).toBeGreaterThan(40)
  await save(page, info, 'point')
})

test('current crop and full diagram preserve original zoom, pan, grid and keyboard focus', async ({
  page,
}, info) => {
  await page.goto('/#mp1/geometry/5/5/puzzle/0.5')
  await action(page, 'grid').click()
  await action(page, 'expand').click()
  await action(page, 'in').click()
  await action(page, 'fit').press('ArrowRight')
  const frame = await page.locator('.piece0').getAttribute('points')
  await action(page, 'export').press('Enter')
  await expect(preview(page)).toBeVisible()
  const cropped = await save(page, info, 'crop')
  const old = await preview(page).getAttribute('src')
  await page.locator('#png-fit').check()
  await expect(preview(page)).toBeVisible()
  await expect(preview(page)).not.toHaveAttribute('src', old!)
  const full = await save(page, info, 'full')
  expect(cropped.equals(full)).toBe(false)
  await page.keyboard.down('Escape')
  await expect(page.locator('dialog')).toBeHidden()
  await page.keyboard.down('Escape')
  await page.keyboard.up('Escape')
  await expect(action(page, 'export')).toBeFocused()
  await expect(page.locator('aside')).toBeHidden()
  await expect(action(page, 'fit')).toHaveText('110%')
  await expect(action(page, 'grid')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('#progress')).toHaveValue('0.5')
  expect(await page.locator('.piece0').getAttribute('points')).toBe(frame)
})

test('a PNG encoding failure offers a localized retry and never exposes a stale download', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('#language').selectOption('ja')
  await page.evaluate(() => {
    const original = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      HTMLCanvasElement.prototype.toBlob = original
      callback(null)
    }
  })
  await action(page, 'export').click()
  await expect(page.locator('#png-status')).toHaveText(messages.ja.pngFailed!)
  await expect(download(page)).toBeHidden()
  await expect(page.locator('#png-retry')).toHaveText(messages.ja.pngRetry!)
  await page.locator('#png-retry').press('Enter')
  await expect(preview(page)).toBeVisible()
  await expect(download(page)).toBeFocused()
  await expect(download(page)).toHaveAttribute('download', 'MathPlayground-geometry-ja.png')
})

test.describe('small touchscreens', () => {
  test.use({ viewport: { width: 320, height: 660 }, hasTouch: true, isMobile: true })
  const examples = [
    'geometry/5/5/puzzle/0.47',
    'calculus/absolute/0/0',
    'algebra/0/0/0/0',
    'calculus/cubic/-1.5/-1.5',
    'geometry/1/8/squares',
    'algebra/1/2/0.5/1',
  ]
  for (const [index, lang] of (Object.keys(languages) as Locale[]).entries()) {
    test(lang + ' localized PNG preview and actual download', async ({ page }, info) => {
      await page.goto('/#mp1/' + examples[index])
      await page.locator('#language').selectOption(lang)
      if (index % 2) await action(page, 'theme').tap()
      const rows = await page
        .locator('.lead button')
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
      expect(new Set(rows).size).toBe(1)
      await action(page, 'export').tap()
      await expect(page.locator('#dialog-title')).toHaveText(messages[lang].exportPng!)
      await expect(page.locator('.png-info')).toHaveText(messages[lang].pngInfo!)
      await expect(download(page)).toHaveText(messages[lang].downloadPng!)
      await expect(preview(page)).toBeVisible()
      expect(await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
      await expect(download(page)).toBeInViewport()
      const data = await colors(page)
      expect(data.title).toBeGreaterThan(500)
      expect(data.readings).toBeGreaterThan(3000)
      expect(data.transparent + data.overflow).toBe(0)
      await save(page, info, lang, true)
      await preview(page).screenshot({ path: info.outputPath('small-preview.png') })
    })
  }
})

test('a browser language change rebuilds the preview and retains the full-diagram choice', async ({
  page,
}) => {
  await page.goto('/#mp1/calculus/absolute/0/-0.5')
  await action(page, 'in').click()
  await openExport(page)
  await page.locator('#png-fit').press('Space')
  const change = (tag: string) =>
    page.evaluate((tag) => {
      Object.defineProperty(navigator, 'languages', { configurable: true, get: () => [tag] })
      window.dispatchEvent(new Event('languagechange'))
    }, tag)
  await change('zh-HK')
  await expect(page.locator('#dialog-title')).toHaveText(messages['zh-Hant'].exportPng!)
  await expect(page.locator('#png-fit')).toBeChecked()
  await expect(page.locator('#png-fit')).toBeFocused()
  await expect(preview(page)).toHaveAttribute('alt', messages['zh-Hant'].calculusTitle!)
  await expect(download(page)).toHaveAttribute('download', 'MathPlayground-calculus-absolute-zh-Hant.png')
  await expect(download(page)).toHaveAttribute('href', /^blob:/)
  await page.keyboard.press('Tab')
  await expect(download(page)).toBeFocused()
  await change('es')
  await expect(download(page)).toHaveAttribute('download', 'MathPlayground-calculus-absolute-es.png')
  await expect(download(page)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(action(page, 'export')).toBeFocused()
  await expect(page.locator('#h')).toHaveValue('-0.5')
})

test('a delayed render cannot override the next experiment, and temporary URLs are revoked', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => {
    const create = URL.createObjectURL.bind(URL)
    const revoke = URL.revokeObjectURL.bind(URL)
    const live = new Set<string>()
    URL.createObjectURL = (data) => {
      const url = create(data)
      live.add(url)
      return url
    }
    URL.revokeObjectURL = (url) => {
      revoke(url)
      live.delete(url)
    }
    const encode = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
      HTMLCanvasElement.prototype.toBlob = encode
      encode.call(
        this,
        (blob) => {
          document.addEventListener('finish-first-png', () => callback(blob), { once: true })
          document.body.dataset.encoded = 'yes'
        },
        ...args,
      )
    }
    document.addEventListener('count-urls', () => (document.body.dataset.live = String(live.size)))
  })
  await action(page, 'export').click()
  await expect(page.locator('body')).toHaveAttribute('data-encoded', 'yes')
  await expect(download(page)).toBeHidden()
  await page.keyboard.press('Escape')
  await page.locator('[data-lab="algebra"]').click()
  await openExport(page)
  const current = await download(page).getAttribute('href')
  await page.evaluate(() => document.dispatchEvent(new Event('finish-first-png')))
  await expect(download(page)).toHaveAttribute('href', current!)
  await page.keyboard.press('Escape')
  await expect(preview(page)).toHaveCount(0)
  await page.evaluate(() => document.dispatchEvent(new Event('count-urls')))
  await expect(page.locator('body')).toHaveAttribute('data-live', '0')
})
