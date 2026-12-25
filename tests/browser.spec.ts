import { test, expect, type Page } from '@playwright/test'
import { languages, messages, type Locale, type Key } from '../src/i18n.ts'
import { answers, type Lab } from '../src/math.ts'

const labs: Lab[] = ['geometry', 'algebra', 'calculus']
const action = (page: Page, name: string) => page.locator(`[data-act="${name}"]`).first()
const selectLab = (page: Page, name: Lab) => page.locator(`[data-lab="${name}"]`).click()
async function center(page: Page, id: string) {
  const box = await page.locator(id).boundingBox()
  if (!box) throw Error('Missing ' + id)
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
async function drag(page: Page, id: string, dx: number, dy: number) {
  const { x, y } = await center(page, id)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 8 })
  await page.mouse.up()
}

test('navigator.languages, language fallback, manual override and state on switch', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { get: () => ['de-CH', 'zh-Hant-CN', 'ja'] })
    Object.defineProperty(navigator, 'language', { get: () => 'ko' })
  })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant')
  await page.locator('#handle-a').press('ArrowUp')
  await page.locator('#language').selectOption('ja')
  await expect(page.locator('#a')).toHaveValue('4')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja')
  await expect(page.locator('#language')).toHaveValue('ja')
  await page.locator('#language').selectOption('auto')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant')
  expect(await page.evaluate(() => localStorage.getItem('mathplayground.language'))).toBeNull()
})
for (const [tag, expected] of [
  ['fr-FR', 'en'],
  ['en-GB', 'en'],
  ['zh-CN', 'zh-Hans'],
  ['zh-SG', 'zh-Hans'],
  ['zh-Hans', 'zh-Hans'],
  ['zh-TW', 'zh-Hant'],
  ['zh-HK', 'zh-Hant'],
  ['zh-MO', 'zh-Hant'],
  ['ja-JP', 'ja'],
  ['es-MX', 'es'],
  ['ko-KR', 'ko'],
]) {
  test('detect ' + tag, async ({ browser }) => {
    const page = await browser.newPage({ locale: tag })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', expected)
    await page.context().close()
  })
}

test('last browser preference and disabled storage', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { get: () => ['fr-FR'] })
    Object.defineProperty(navigator, 'language', { get: () => 'es-419' })
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('disabled')
      },
    })
  })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await page.locator('#language').selectOption('ko')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko')
})

test('geometry handles, stepper limits, grid, zoom, proof, puzzle and reset', async ({ page }) => {
  await page.goto('/')
  await drag(page, '#handle-a', 0, -80)
  expect(Number(await page.locator('#a').inputValue())).toBeGreaterThan(3)
  await page.locator('#b').press('End')
  await expect(page.locator('[data-act=more][data-id=b]')).toBeDisabled()
  await page.locator('#a').press('Home')
  await expect(page.locator('#length')).toHaveText('≈ 8.062')
  await expect(page.locator('.numeric .c')).toHaveText('65')
  await action(page, 'in').click()
  await expect(action(page, 'fit')).toHaveText('110%')
  await expect(action(page, 'fit')).toHaveAccessibleName('110% · ' + messages.en.fit)
  await action(page, 'grid').click()
  await expect(page.locator('.tileLine')).toHaveCount(0)
  await action(page, 'expand').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('aside')).toBeVisible()
  await action(page, 'proof').click()
  await expect(page.locator('dialog')).toContainText('a² + b² = c²')
  await page.keyboard.press('Escape')
  await action(page, 'rearrange').click()
  await expect(page.locator('.piece')).toHaveCount(4)
  await expect(page.locator('.tile.c')).toHaveCount(1)
  await action(page, 'play').click()
  await expect(page.locator('#progress')).toHaveValue('1')
  await expect(page.locator('.tile')).toHaveCount(2)
  await page.locator('#progress').press('Home')
  await expect(page.locator('.tile.c')).toHaveCount(1)
  await action(page, 'reset').click()
  await expect(page.locator('#length')).toHaveText('5')
  await expect(page.locator('#handle-b')).toBeVisible()
})
test('matrix, singularity, reflection, keyboard handles and preserved parameters', async ({ page }) => {
  await page.goto('/')
  await selectLab(page, 'algebra')
  await drag(page, '#handle-u', -64, 0)
  await expect(page.locator('#entry0')).toHaveText('1')
  await page.locator('#handle-v').press('ArrowUp')
  await expect(page.locator('#entry3')).toHaveText('2')
  await expect(page.locator('#reading .metric strong')).toHaveText('1.75')
  await page.locator('[data-preset=collapse]').click()
  await expect(page.locator('.collapsed')).toHaveCount(1)
  await expect(page.locator('#reading .metric strong')).toHaveText('0')
  await page.locator('[data-preset=reflect]').click()
  await expect(page.locator('.expression strong')).toHaveText('−1')
  await selectLab(page, 'calculus')
  await selectLab(page, 'algebra')
  await expect(page.locator('.sign')).toHaveText('Orientation reversed')
  await action(page, 'reset').click()
  await expect(page.locator('.expression strong')).toHaveText('2')
})
test('secant drag, left-hand limit and undefined slope at h = 0', async ({ page }) => {
  await page.goto('/')
  await selectLab(page, 'calculus')
  await drag(page, '#handle-h', -50, 0)
  expect(Number(await page.locator('#h').inputValue())).toBeLessThan(1)
  await page.locator('#h').press('Home')
  await expect(page.locator('#reading strong.b')).toHaveText('−0.5')
  await page.locator('#handle-x').press('ArrowLeft')
  await expect(page.locator('#reading strong.a')).toHaveText('0.8')
  await action(page, 'limit').click()
  await expect(page.locator('#reading strong.b')).toHaveText('Undefined')
  await expect(page.locator('#drawing .secant')).toHaveCount(0)
  await expect(page.locator('#why')).toContainText('coincide')
  await action(page, 'reset').click()
  await expect(page.locator('#h')).toHaveValue('1')

  await page.locator('#curve').selectOption('cubic')
  await expect(page.locator('#reading strong.a')).toHaveText('0.25')
  await expect(page.locator('#drawing .cubic')).toHaveCount(1)
  await expect(page.locator('#reading strong.b')).toHaveText('1.083')
  await action(page, 'proof').click()
  await expect(page.locator('dialog')).toContainText(messages.en.cubicProof2!)
  await page.keyboard.press('Escape')

  await page.locator('#curve').selectOption('absolute')
  for (let i = 0; i < 5; i++) await page.locator('#x').press('ArrowLeft')
  await expect(page.locator('#reading strong.a')).toHaveText('Undefined')
  await expect(page.locator('#drawing .tangent')).toHaveCount(0)
  await expect(page.locator('#reading strong.b')).toHaveText('1')
  await page.locator('#h').press('Home')
  await expect(page.locator('#reading strong.b')).toHaveText('−1')
  await expect(page.locator('#why')).toHaveText(messages.en.corner!)
  await action(page, 'limit').click()
  await expect(page.locator('#reading strong.b')).toHaveText('Undefined')
  await expect(page.locator('#drawing .secant, #drawing .tangent')).toHaveCount(0)
  await page.locator('#language').selectOption('zh-Hans')
  await expect(page.locator('#curve')).toHaveValue('absolute')
  await expect(page.locator('#why')).toHaveText(messages['zh-Hans'].corner!)
  await action(page, 'reset').click()
  await expect(page.locator('#curve')).toHaveValue('square')
})

test('touchscreen drag on a narrow viewport', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
    locale: 'en-US',
  })
  const page = await context.newPage()
  await page.goto('/')
  const session = await context.newCDPSession(page)
  const { x, y } = await center(page, '#handle-b')
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 50, y }] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.locator('#b')).toHaveValue('6')
  await page.locator('[data-act=less][data-id=b]').tap()
  await expect(page.locator('#b')).toHaveValue('5')
  await action(page, 'rearrange').tap()
  const puzzle = await center(page, '.scrub')
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [puzzle] })
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: puzzle.x + 75, y: puzzle.y }],
  })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  expect(Number(await page.locator('#progress').inputValue())).toBeGreaterThan(0.4)
  await context.close()
})

test('experiment codes restore the selected lab without exposing the address or practice data', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value: string) => {
          document.body.dataset.copied = value
        },
      },
    })
  })
  await page.goto('/?classroom=example#mp1/geometry/5/6/puzzle/0.35')
  await expect(page.locator('#a')).toHaveValue('5')
  await expect(page.locator('#b')).toHaveValue('6')
  await expect(page.locator('#progress')).toHaveValue('0.35')
  await page.locator('#language').selectOption('zh-Hant')
  await action(page, 'practice').click()
  await page.locator('#answer').fill('87')
  await page.keyboard.press('Escape')
  await action(page, 'share').click()
  const input = page.locator('#experiment')
  await expect(input).toBeFocused()
  await action(page, 'copy').click()
  await expect(page.locator('body')).toHaveAttribute('data-copied', '#mp1/geometry/5/6/puzzle/0.35')
  await expect(page.locator('#code-status')).toHaveText(messages['zh-Hant'].copied!)
  await input.fill('#mp1/calculus/absolute/0/-0.5')
  await input.press('Enter')
  await expect(page.locator('#curve')).toHaveValue('absolute')
  await expect(page.locator('#x')).toHaveValue('0')
  await expect(page.locator('#h')).toHaveValue('-0.5')
  await expect(action(page, 'share')).toBeFocused()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant')
  await page.evaluate(() => {
    location.hash = '#mp1/algebra/1/2/0.5/1'
  })
  await expect(page.locator('[data-preset=collapse]')).toHaveAttribute('aria-pressed', 'true')
  await selectLab(page, 'geometry')
  await action(page, 'practice').click()
  await expect(page.locator('#answer')).toHaveValue('87')
})

test('bad codes do not change the current experiment and denied clipboard access selects the code', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw new Error('denied')
        },
      },
    })
  })
  await page.goto('/#mp1/algebra/0/1/2/3')
  await expect(page.locator('#a')).toHaveValue('3')
  await page.setViewportSize({ width: 320, height: 650 })
  for (const lang of Object.keys(languages) as Locale[]) {
    await page.locator('#language').selectOption(lang)
    await action(page, 'share').click()
    const input = page.locator('#experiment')
    await expect(page.locator('#dialog-title')).toHaveText(messages[lang].share!)
    await action(page, 'copy').click()
    await expect(page.locator('#code-status')).toHaveText(messages[lang].copyManual!)
    await expect(input).toBeFocused()
    expect(
      await input.evaluate(
        (el: HTMLInputElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length,
      ),
    ).toBe(true)
    await input.fill('#mp1/geometry/9/0/squares')
    await action(page, 'apply').click()
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(page.locator('#code-status')).toHaveText(messages[lang].invalidCode!)
    expect(await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(page.locator('#a')).toHaveValue('3')
    await expect(page.locator('#b')).toHaveValue('4')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('browser shortcuts leave zoom, readings and shared parameters intact', async ({ page }) => {
  await page.goto('/#mp1/calculus/absolute/0/-0.5')
  await action(page, 'in').click()
  const handle = page.locator('#handle-h')
  const before = await center(page, '#handle-h')
  await action(page, 'fit').press('Meta+ArrowRight')
  expect((await center(page, '#handle-h')).x).toBe(before.x)
  await handle.press('Control+End')
  await handle.press('Meta+ArrowLeft')
  await handle.press('Alt+ArrowUp')
  await expect(page.locator('#h')).toHaveValue('-0.5')
  await handle.press('Shift+ArrowRight')
  await expect(page.locator('#h')).toHaveValue('-0.4')
  await expect(page.locator('#reading strong.b')).toHaveText('−1')
  await expect(page.locator('#drawing .tangent')).toHaveCount(0)
  await action(page, 'share').press('Enter')
  await expect(page.locator('#experiment')).toHaveValue('#mp1/calculus/absolute/0/-0.4')
})

test('held Enter cannot apply a code, reopen a dialog or skip feedback', async ({ page }) => {
  const holdEnter = async () => {
    await page.keyboard.down('Enter')
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
  }
  await page.goto('/')
  await action(page, 'in').click()
  await action(page, 'share').focus()
  await holdEnter()
  await expect(page.locator('#experiment')).toBeFocused()
  await expect(action(page, 'fit')).toHaveText('110%')
  await page.locator('#experiment').fill('#mp1/algebra/1/2/0.5/1')
  await holdEnter()
  await expect(action(page, 'share')).toBeFocused()
  await expect(page.locator('.collapsed')).toHaveCount(1)
  await expect(page.locator('.expression strong')).toHaveText('0')
  await action(page, 'practice').press('Enter')
  await page.locator('#answer').fill(String(answers.algebra[0]))
  await holdEnter()
  await expect(page.locator('.correct p')).toHaveText(messages.en.algebraA1!)
  await page.keyboard.press('Enter')
  await expect(page.locator('.problem')).toHaveText(messages.en.algebraQ2!)
})

test('a browser language change preserves keyboard editing and code validation', async ({ page }) => {
  const change = (tag: string) =>
    page.evaluate((tag) => {
      Object.defineProperty(navigator, 'languages', { configurable: true, get: () => [tag] })
      window.dispatchEvent(new Event('languagechange'))
    }, tag)
  await page.goto('/')
  await page.locator('#handle-a').focus()
  await change('ja')
  await expect(page.locator('#handle-a')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await action(page, 'share').press('Enter')
  const code = page.locator('#experiment')
  await expect(code).toHaveValue('#mp1/geometry/4/4/squares')
  await code.fill('#mp1/geometry/9/4/squares')
  await code.press('Enter')
  await change('es')
  await expect(code).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#code-status')).toHaveText(messages.es.invalidCode!)
  await expect(code).toBeFocused()
  await page.keyboard.insertText('#mp1/geometry/5/4/squares')
  await expect(code).toHaveValue('#mp1/geometry/5/4/squares')
  await expect(page.locator('#code-status')).toBeEmpty()
  await action(page, 'apply').focus()
  await change('ko')
  await expect(action(page, 'apply')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(action(page, 'share')).toBeFocused()
  await expect(page.locator('#a')).toHaveValue('4')
})

for (const modal of ['share', 'export']) {
  test('opening ' + modal + ' ends an active drag before taking the snapshot', async ({ page }) => {
    await page.goto('/')
    const { x, y } = await center(page, '#handle-a')
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 40, { steps: 3 })
    const a = await page.locator('#a').inputValue()
    expect(Number(a)).toBeGreaterThan(3)
    await action(page, modal).press('Enter')
    if (modal === 'share')
      await expect(page.locator('#experiment')).toHaveValue(`#mp1/geometry/${a}/4/squares`)
    else await expect(page.locator('#png-preview')).toBeVisible()
    await page.mouse.move(x, y - 150, { steps: 3 })
    await page.mouse.up()
    await page.keyboard.press('Escape')
    await expect(page.locator('#a')).toHaveValue(a)
    await expect(page.locator('.numeric .c')).toHaveText(String(Number(a) ** 2 + 16))
  })
}

test('invalid answers, retry, feedback localization and in-progress answers', async ({ page }) => {
  await page.goto('/')
  await action(page, 'practice').click()
  await page.locator('#answer').press('Enter')
  await expect(page.locator('.blank')).toBeVisible()
  await page.locator('#answer').fill('not a number')
  await expect(page.locator('#feedback')).toBeEmpty()
  await page.locator('#answer').press('Enter')
  await expect(page.locator('.invalid')).toBeVisible()
  await page.locator('#answer').fill('9')
  await expect(page.locator('#answer')).toHaveAttribute('aria-invalid', 'false')
  await expect(page.locator('#feedback')).toBeEmpty()
  await page.keyboard.press('Escape')
  await page.locator('#language').selectOption('zh-Hans')
  await action(page, 'practice').click()
  await expect(page.locator('#answer')).toHaveValue('9')
  await expect(page.locator('#feedback')).toBeEmpty()
  await page.locator('#answer').press('Enter')
  await expect(page.locator('.incorrect')).toContainText(messages['zh-Hans'].geometryA1!)
  await page.keyboard.press('Escape')
  await page.locator('#language').selectOption('es')
  await action(page, 'practice').click()
  await expect(page.locator('.incorrect')).toContainText(messages.es.geometryA1!)
})

for (const lang of Object.keys(languages) as Locale[]) {
  test(lang + ' mobile lessons, eleven questions, feedback and score', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto('/')
    await page.locator('#language').selectOption(lang)
    const dict = messages[lang]
    for (const lab of labs) {
      await selectLab(page, lab)
      await expect(page.locator('h1')).toHaveText(dict[`${lab}Title`]!)
      await expect(page.locator('#why')).toHaveText(dict[`${lab}Why`]!)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      await action(page, 'proof').click()
      await expect(page.locator('dialog')).toContainText(dict[`${lab}Proof1`]!)
      await page.keyboard.press('Escape')
      if (lab === 'calculus') {
        for (const curve of ['cubic', 'absolute'] as const) {
          await page.locator('#curve').selectOption(curve)
          await expect(page.locator('#why')).toHaveText(dict[`${curve}Why`]!)
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
          await action(page, 'proof').click()
          await expect(page.locator('dialog')).toContainText(dict[`${curve}Proof2`]!)
          expect(await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
          await page.keyboard.press('Escape')
        }
      }
      await action(page, 'practice').click()
      for (const [i, answer] of answers[lab].entries()) {
        await expect(page.locator('.problem')).toHaveText(dict[(lab + 'Q' + (i + 1)) as Key]!)
        await page.locator('#answer').fill(String(answer).replace('.', lang === 'es' ? ',' : '.'))
        await page.locator('#quiz button').click()
        await expect(page.locator('.correct p')).toHaveText(dict[(lab + 'A' + (i + 1)) as Key]!)
        expect(await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
        await page.locator('#quiz button').click()
      }
      const total = answers[lab].length
      await expect(page.locator('.complete strong')).toHaveText(total + ' / ' + total)
      await action(page, 'retry').click()
      await expect(page.locator('#answer')).toHaveValue('')
      await page.keyboard.press('Escape')
    }
    expect(errors).toEqual([])
  })
}

test('Spanish variable typography and puzzle scrubbing clear the toolbar on narrow screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/')
  await page.locator('#language').selectOption('es')
  await expect(page.locator('label[for=a]')).toHaveText('Cateto a')
  await expect(page.locator('label[for=a] i')).toHaveText('a')
  expect(await page.locator('label[for=a]').evaluate((el) => el.lastElementChild === el.lastChild)).toBe(true)
  await action(page, 'rearrange').click()
  const square = await page.locator('.frame').boundingBox()
  const toolbar = await page.locator('.timeline').boundingBox()
  expect(square!.y + square!.height).toBeLessThan(toolbar!.y)
  await drag(page, '.scrub', 80, 0)
  const value = Number(await page.locator('#progress').inputValue())
  expect(value).toBeGreaterThan(0.45)
  expect(value).toBeLessThan(0.6)
  await page.locator('#language').selectOption('ko')
  await expect(page.locator('#progress')).toHaveValue(String(value))
  await page.locator('#progress').press('End')
  await expect(page.locator('.areaLabel.b')).toHaveText('b² = 16')
})

test('dark theme, keyboard zoom panning, matrix zero and control focus', async ({ page }) => {
  await page.goto('/')
  await action(page, 'theme').click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.locator('#handle-b').press('Home')
  await expect(page.locator('#handle-b')).toHaveAttribute('aria-valuenow', '1')
  await page.locator('#handle-b').press('End')
  await expect(page.locator('#b')).toHaveValue('8')
  await selectLab(page, 'algebra')
  await action(page, 'in').click()
  const before = await center(page, '#handle-v')
  await action(page, 'fit').press('ArrowRight')
  expect((await center(page, '#handle-v')).x).toBeLessThan(before.x)
  await action(page, 'fit').click()
  for (const [index, count] of [3, 1, 1, 3].entries()) {
    for (let n = 0; n < count; n++) await page.locator(`[data-act=less][data-idx="${index}"]`).click()
  }
  await expect(page.locator('#reading .metric strong')).toHaveText('0')
  await page.locator('#handle-u').press('ArrowUp')
  await expect(page.locator('#entry2')).toHaveText('0.5')
  await expect(page.locator('#handle-u')).toBeFocused()
})
