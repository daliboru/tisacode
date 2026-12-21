import { test as base, expect, type Page } from '@playwright/test'
import { join } from 'node:path'

export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ page, baseURL }, use) => {
      const errors: string[] = []
      page.on('pageerror', error => errors.push(error.message))
      // No test may contact a real provider, analytics endpoint or enquiry service.
      await page.context().route('**/*', route => {
        const url = new URL(route.request().url())
        if (url.origin !== baseURL || url.pathname.startsWith('/_vercel/')) return route.abort()
        return route.continue()
      })
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})
export { expect }

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })
export const heading = (page: Page) => page.getByRole('heading', { level: 1 })
export const widthList = [390, 799, 800, 1440]
export async function shot(page: Page, title: string) {
  await page.evaluate(() => document.fonts.ready)
  const width = page.viewportSize()!.width
  await page.mouse.move(width - 1, 1)
  const dir = process.env.GUIDE_SCREENSHOTS
  if (dir)
    await page.screenshot({ path: join(dir, `${title}-${width}.png`), animations: 'disabled' })
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1)
}

export async function start(page: Page, idea: string, path = '/') {
  await page.goto(path)
  await page.getByRole('textbox', { name: /trying to make/ }).fill(idea)
  await button(page, 'Find my first step').click()
  await expect(page).toHaveURL(/\/guide$/)
}
export async function samplePlan(page: Page) {
  await button(page, /Try the worked sample/).click()
  await expect(page).toHaveURL(/\/guide$/)
  await expect(heading(page)).toContainText(/club/)
  await button(page, /One club will/).click()
  await button(page, 'Continue').click()
  await expect(heading(page)).toContainText(/court by hand/)
}

export async function report(page: Page, text: string) {
  await button(page, 'I tried it').click()
  await page.getByRole('textbox', { name: 'What did you see?' }).fill(text)
  await button(page, 'Review my result').click()
  await expect(heading(page)).not.toContainText('What happened?')
}
