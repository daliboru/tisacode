import { button, expect, heading, shot, start, test } from './setup'
import { guide } from '../../lib/guide/guidance'
import { fixture } from '../fixtures'
import { sampleAccess, sampleIdea } from '../../lib/guide/worksheet'

test('dictation needs an explicit start, stop and transcript review, with typed fallback', async ({
  page,
}) => {
  await page.addInitScript(() => {
    class Recognition {
      onresult?: (event: unknown) => void
      onend?: () => void
      start() {
        document.body.dataset.listening = 'yes'
        this.onresult?.({ results: [[{ transcript: 'test speech' }]] })
      }
      stop() {
        document.body.dataset.listening = 'no'
        this.onend?.()
      }
      abort() {
        this.stop()
      }
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: Recognition })
  })
  await page.goto('/')
  const field = page.getByRole('textbox', { name: /trying to make/ })
  await field.fill('First idea')
  await button(page, 'Dictate').click()
  await expect(page.getByText(/browser may send audio/)).toBeVisible()
  expect(await page.locator('body').getAttribute('data-listening')).toBeNull()
  await button(page, 'Start dictation').click()
  await expect(button(page, 'Add to draft')).toBeDisabled()
  await button(page, 'Stop dictation').click()
  const transcript = page.getByLabel('Review transcript')
  await expect(transcript).toHaveValue('test speech')
  await transcript.fill('corrected speech')
  await button(page, 'Add to draft').click()
  await expect(field).toHaveValue('First idea corrected speech')
  expect(await page.locator('body').getAttribute('data-listening')).toBe('no')
  await expect(page).toHaveURL(/\/$/)
})

test('voice unavailable, editable example and no content in page URL or outgoing analytics', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', request => requests.push(request.url() + ' ' + request.postData()))
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined })
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined })
  })
  await page.goto('/')
  await expect(button(page, 'Dictate')).toHaveCount(0)
  await button(page, /Fix a product/).click()
  const field = page.getByRole('textbox', { name: /trying to make/ })
  await expect(field).toHaveValue(/first lesson/)
  await field.fill('PrivateTopic721 <script>alert(1)</script>')
  await button(page, 'Find my first step').click()
  await button(page, 'Give me your best take now').click()
  await expect(page.getByLabel('Editable draft')).toHaveValue(/PrivateTopic721/)
  expect(requests.every(r => !r.includes('PrivateTopic721'))).toBe(true)
  expect(page.url()).toMatch(/\/guide$/)
})

test('microphone refusal leaves the typed draft available', async ({ page }) => {
  await page.addInitScript(() => {
    class Recognition {
      onerror?: () => void
      start() {
        this.onerror?.()
      }
      abort() {}
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: Recognition })
  })
  await page.goto('/')
  const field = page.getByRole('textbox', { name: /trying to make/ })
  await field.fill('Keep my first sentence.')
  await button(page, 'Dictate').click()
  await button(page, 'Start dictation').click()
  await expect(page.getByText(/Dictation unavailable/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(field).toHaveValue('Keep my first sentence.')
  await button(page, 'Find my first step').click()
  await expect(heading(page)).toContainText(/Who/)
})

test('late availability cannot silently switch a private worksheet draft to live advice', async ({
  page,
}) => {
  let resolve!: () => void
  const ready = new Promise<void>(done => {
    resolve = done
  })
  let calls = 0
  await page.route('**/api/guide', async route => {
    if (route.request().method() === 'POST') calls++
    await ready
    return route.fulfill({ json: { available: true, provider: 'deepseek' } })
  })
  await page.goto('/')
  const response = page.waitForResponse('**/api/guide')
  await expect(button(page, 'Find my first step')).toBeEnabled()
  await page.getByRole('textbox', { name: /trying to make/ }).fill('A private worksheet draft')
  resolve()
  await response
  await button(page, 'Find my first step').click()
  await expect(page.getByText('Self-guided worksheet', { exact: true })).toBeVisible()
  await expect(page.getByText('Switch this project to live advice')).toBeVisible()
  expect(calls).toBe(0)
})

for (const [provider, name] of [
  ['openai', 'OpenAI'],
  ['deepseek', 'DeepSeek'],
] as const) {
  test(`${name} is disclosed on each live turn and receives bounded context only on submit`, async ({
    page,
  }) => {
    let fail = true
    const turns: string[] = []
    await page.route('**/api/guide', async route => {
      if (route.request().method() === 'GET')
        return route.fulfill({ json: { available: true, provider } })
      expect(route.request().headers()['x-guide-provider']).toBe(provider)
      turns.push(route.request().postData() ?? '')
      if (fail) return route.fulfill({ status: 429, json: { error: 'limited' } })
      const record = await guide(
        route.request().postDataJSON(),
        { ...fixture, id: provider },
        new AbortController().signal,
      )
      return route.fulfill({ json: record })
    })
    await page.goto('/')
    const notice = page.getByText(`go to ${name}`)
    await expect(notice).toBeVisible()
    const field = page.getByRole('textbox', { name: /trying to make/ })
    await field.pressSequentially(sampleIdea)
    expect(turns).toHaveLength(0)
    await button(page, 'Find my first step').click()
    await expect(
      page.getByRole('paragraph').filter({ hasText: /reached its usage limit/ }),
    ).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: /usage limit/ })).toHaveAttribute(
      'aria-live',
      'polite',
    )
    await expect(page.locator('main blockquote').first()).toContainText(sampleIdea)
    await expect(page.getByText('Worked sample', { exact: true })).toHaveCount(0)
    await expect(notice).toBeVisible()
    fail = false
    await button(page, 'Try again').click()
    await page.getByLabel('Your answer').fill(sampleAccess)
    await expect(notice).toBeVisible()
    await button(page, 'Continue').click()
    await page.getByLabel('Editable draft').fill('secret offer')
    await button(page, 'I tried it').click()
    await page.getByLabel('What did you see?').fill('One player paid.')
    await expect(notice).toBeVisible()
    await button(page, 'Review my result').click()
    await expect(heading(page)).toContainText(/club.*pay/)
    expect(turns).toHaveLength(4)
    expect(turns[3]).not.toContain('secret offer')
    expect(turns[3]).toContain('One player paid')
    expect(new Set(turns.map(t => JSON.parse(t).requestId)).size).toBe(4)
    await page.getByText('Review or correct your entries').click()
    await button(page, 'Correct result').click()
    await expect(notice).toBeVisible()
    expect(turns).toHaveLength(4)
  })
}

test('a changed provider requires an explicit retry and keeps the pending draft', async ({
  page,
}) => {
  const requests: string[] = []
  await page.route('**/api/guide', async route => {
    const request = route.request()
    if (request.method() === 'GET')
      return route.fulfill({ json: { available: true, provider: 'openai' } })
    requests.push(request.headers()['x-guide-provider'])
    if (requests.length === 1)
      return route.fulfill({
        status: 412,
        json: { error: 'provider_changed', provider: 'deepseek' },
      })
    const record = await guide(
      request.postDataJSON(),
      { ...fixture, id: 'deepseek' },
      new AbortController().signal,
    )
    return route.fulfill({ json: record })
  })
  await page.goto('/')
  await expect(page.getByText(/go to OpenAI/)).toBeVisible()
  await page.getByRole('textbox', { name: /trying to make/ }).fill(sampleIdea)
  await button(page, 'Find my first step').click()
  await expect(page.getByText(/go to DeepSeek/)).toBeVisible()
  await expect(page.locator('main blockquote').first()).toContainText(sampleIdea)
  await expect(button(page, 'Use self-guided worksheet')).toBeVisible()
  await shot(page, 'provider-change')
  expect(requests).toEqual(['openai'])
  await button(page, 'Try again').click()
  await expect(page.getByLabel('Your answer')).toBeVisible()
  expect(requests).toEqual(['openai', 'deepseek'])
})

test('a saved project names the current provider on mobile and stays idle on refresh', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  let provider: 'deepseek' | 'openai' = 'deepseek'
  const requests: string[] = []
  await page.route('**/api/guide', async route => {
    const request = route.request()
    if (request.method() === 'GET') return route.fulfill({ json: { available: true, provider } })
    requests.push(request.headers()['x-guide-provider'])
    const record = await guide(
      request.postDataJSON(),
      { ...fixture, id: provider },
      new AbortController().signal,
    )
    return route.fulfill({ json: record })
  })
  await page.goto('/guide')
  await expect(page.getByText(/go to DeepSeek/)).toBeVisible()
  await page.getByRole('textbox', { name: /trying to make/ }).fill(sampleIdea)
  await shot(page, 'deepseek')
  await button(page, 'Find my first step').click()
  await expect(page.getByLabel('Your answer')).toBeVisible()
  await button(page, 'Save on device').click()
  await expect(page.getByText('Saved here')).toBeVisible()
  provider = 'openai'
  await page.reload()
  await expect(page.getByText(/go to OpenAI/)).toBeVisible()
  await page.getByLabel('Your answer').fill(sampleAccess)
  expect(requests).toEqual(['deepseek'])
  await button(page, 'Continue').click()
  await expect(heading(page)).toContainText(/court by hand/)
  expect(requests).toEqual(['deepseek', 'openai'])
})

test('cancelled requests preserve the idea and can continue offline without becoming the sample', async ({
  page,
}) => {
  await page.route('**/api/guide', route =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: { available: true, provider: 'openai' } })
      : undefined,
  )
  await page.goto('/')
  await expect(page.getByText(/go to OpenAI/)).toBeVisible()
  const idea = 'Restore an orchard with the local school.'
  await page.getByRole('textbox', { name: /trying to make/ }).fill(idea)
  await button(page, 'Find my first step').click()
  await button(page, 'Cancel').click()
  await button(page, 'Use self-guided worksheet').click()
  await expect(page.getByText('Self-guided worksheet', { exact: true })).toBeVisible()
  await expect(page.getByRole('complementary')).toContainText(idea)
})

test('conflicting reports ask for clarification, then keep the original prediction', async ({
  page,
}) => {
  await start(page, sampleIdea + ' ' + sampleAccess)
  await button(page, 'I tried it').click()
  await page.getByLabel('What did you see?').fill('One paid booking.')
  await page.getByText('Add counts, a date or an amount').click()
  await page.getByLabel('People reached').fill('3')
  await page.getByLabel('People who paid').fill('0')
  await button(page, 'Review my result').click()
  await expect(heading(page)).toContainText('verify')
  await page.getByLabel('Your answer').fill('One player paid on the receipt.')
  await button(page, 'Continue').click()
  await expect(heading(page)).toContainText(/club.*pay/)
  await expect(page.getByText(/At least one otherwise empty/).first()).toBeVisible()
  await expect(page.getByText(/Clarification/).first()).toBeVisible()
})
