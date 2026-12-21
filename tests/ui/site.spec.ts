import { type Page } from '@playwright/test'
import { button, expect, heading, samplePlan, test } from './setup'

test('real static guide route and Payload REST can coexist', async ({ request }) => {
  const availability = await request.get('/api/guide')
  expect(availability.status()).toBe(200)
  expect(availability.headers()['cache-control']).toContain('no-store')
  expect(await availability.json()).toEqual({ available: false })
  const blocked = await request.post('/api/guide', { data: {} })
  expect(blocked.status()).toBe(503)
  expect(await blocked.json()).toEqual({ error: 'unavailable' })
  if (process.env.GUIDE_TEST_CMS === '1' && process.env.POSTGRES_URL?.includes('@127.0.0.1:')) {
    const media = await request.get('/api/media?limit=1')
    expect(media.ok()).toBe(true)
    expect((await media.json()).docs.length).toBe(1)
  }
})

test('case studies, metadata, language example, Work menu focus and accessible close', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Tisacode · Wired to be rewired.')
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'https://www.tisacode.com',
  )
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /og-rewired.png/,
  )
  const work = button(page, 'Work')
  await work.click()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Summit platform' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(work).toBeFocused()
  await expect(work).toHaveAttribute('aria-expanded', 'false')
  await work.click()
  await page.getByRole('link', { name: 'Summit platform' }).click()
  await expect(page).toHaveURL(/\/work\/summit-platform$/)
  await expect(heading(page)).toContainText('summit dates')
  await expect(page.getByRole('article')).toContainText('transcript')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /og-summit-platform/,
  )
  await button(page, 'Work').click()
  await page.getByRole('link', { name: 'Speak-X', exact: true }).click()
  await expect(page).toHaveURL(/\/our-products$/)
  await expect(heading(page)).toHaveText('Speak-X.')
  await expect(page.getByRole('article')).toContainText('voice message')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og-speak-x/)
  await page.goto('/#speak-x')
  await button(page, 'English').click()
  await expect(page.locator('figcaption')).toHaveText('Where were you born?')
})

for (const width of [390, 1440]) {
  test(`assembly phases and preserved anchor destinations at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/')
    const canvas = page.locator('canvas[data-ready]')
    await expect(canvas).toBeVisible()
    const sections = await page
      .locator('main section[id]')
      .evaluateAll(nodes => nodes.map(n => n.id))
    expect(sections).toEqual(['work', 'speak-x', 'services', 'approach', 'contact'])
    const before = await canvas.evaluate(el => (el as HTMLCanvasElement).toDataURL().length)
    for (const [i, section] of sections.entries()) {
      const caption = page.getByRole('complementary').locator('a')
      if (width >= 800) {
        await expect(caption).toHaveAttribute('href', '#' + section)
        await caption.click()
      } else {
        await page.goto('/#' + section)
      }
      const target = page.locator('#' + section)
      await expect(target).toBeInViewport()
      await expect(caption).toHaveAttribute('href', '#' + (sections[i + 1] ?? 'top'))
      if (section === 'services') {
        await expect
          .poll(() => canvas.evaluate(el => (el as HTMLCanvasElement).toDataURL().length))
          .not.toBe(before)
        await expect(page.getByText('Deconstruction', { exact: false })).toBeAttached()
      }
    }
    await expect(page.getByText(/Reassembled/)).toBeAttached()
    await page.goto('/#approach')
    await expect(page.getByText('House rules.')).toBeInViewport()
  })
}

async function mockForm(page: Page, respond: Promise<void> = Promise.resolve()) {
  let errors = true
  const submissions: string[] = []
  await page.route('https://formspree.io/**', async route => {
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }
    if (route.request().method() === 'OPTIONS') return route.fulfill({ headers, status: 204 })
    submissions.push(route.request().postData() ?? '')
    await respond
    await route.fulfill({
      status: errors ? 422 : 200,
      headers,
      json: errors
        ? { errors: [{ code: 'TYPE_EMAIL', field: 'email', message: 'Check your address.' }] }
        : { ok: true, next: '/thanks' },
    })
    errors = false
  })
  return submissions
}

test('homepage Formspree validation, pending, error and success, intercepted only', async ({
  page,
}) => {
  let release!: () => void
  const sent = await mockForm(
    page,
    new Promise<void>(resolve => {
      release = resolve
    }),
  )
  await page.goto('/#contact')
  await button(page, 'Send message').click()
  expect(sent).toHaveLength(0)
  await page.getByLabel('Your email').fill('tester@example.invalid')
  await page.getByLabel('What’s going on?').fill('Synthetic message')
  await button(page, 'Send message').click()
  await expect(button(page, 'Sending…')).toBeDisabled()
  release()
  await expect(page.getByText(/Check your address/)).toBeVisible()
  await button(page, 'Send message').click()
  await expect(page.getByText(/Got it/)).toBeVisible()
  expect(sent).toHaveLength(2)
})

test('Ask Dalibor only sends the two explicitly selected form fields', async ({ page }) => {
  const sent = await mockForm(page)
  await page.goto('/guide')
  await samplePlan(page)
  await page.getByLabel('Editable draft').fill('PRIVATE DRAFT')
  await button(page, 'Ask Dalibor').click()
  const message = page.getByLabel('What’s going on?')
  await expect(message).toHaveValue('')
  await button(page, 'Add a suggested summary').click()
  await expect(message).toHaveValue(/padel/)
  await expect(message).not.toHaveValue(/PRIVATE DRAFT/)
  await button(page, 'Clear message').click()
  await expect(message).toHaveValue('')
  await page.keyboard.press('Escape')
  expect(sent).toHaveLength(0)
  await button(page, 'Ask Dalibor').click()
  await page.getByLabel('Your email').fill('person@example.invalid')
  await message.fill('Selected question only')
  await button(page, 'Send message').click()
  await expect.poll(() => sent.length).toBe(1)
  expect(sent[0]).toContain('Selected question only')
  expect(sent[0]).not.toMatch(/padel|PRIVATE|waitlist/)
})
