import AxeBuilder from '@axe-core/playwright'
import { button, expect, heading, report, samplePlan, shot, test, widthList } from './setup'

for (const width of widthList) {
  test(`entry, recommendation and revision at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 })
    await page.goto('/')
    await page.locator('canvas[data-ready]').waitFor()
    await shot(page, 'entry')
    await samplePlan(page)
    await shot(page, 'recommendation')
    if (width === 1440 || width === 390) {
      await page.getByLabel('Editable draft').evaluate(el => el.scrollIntoView({ block: 'center' }))
      await shot(page, 'draft')
    }
    const prediction = await page
      .locator('h2')
      .filter({ hasText: /otherwise empty/ })
      .innerText()
    await report(page, 'One player paid for the court and attended.')
    await expect(heading(page)).toContainText(/club.*pay/)
    await expect(page.getByText(prediction, { exact: true })).toBeVisible()
    await shot(page, 'revision')
    const map = page.getByRole('complementary', { name: 'What changed.' })
    if (width < 800) {
      await button(page, /Map/).click()
      await expect(map).toBeFocused()
      await expect(map).toBeInViewport()
    } else {
      await map.scrollIntoViewIfNeeded()
    }
    await button(page, /Observed One player/).click()
    await expect(map.getByText(/Earlier prediction/)).toBeVisible()
    await button(page, /Observed One player/).click()
    if (width < 800) {
      await shot(page, 'map')
      await button(page, /Back to the guide/i).click()
      await expect(page.getByRole('main')).toBeFocused()
      await expect(heading(page)).toBeInViewport()
    }
    expect(await page.locator('form[action*="formspree"]').count()).toBe(0)
  })
}

test('reduced motion, keyboard navigation, no automatic guide POST, back restores draft', async ({
  page,
}) => {
  let calls = 0
  page.on('request', r => {
    if (r.method() === 'POST') calls++
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByText('Skip to content')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
  await page.keyboard.press('Tab')
  const field = page.getByRole('textbox', { name: /trying to make/ })
  await expect(field).toBeFocused()
  await expect(page.locator('canvas')).toBeHidden()
  await expect(page.locator('canvas + img')).toBeVisible()
  await button(page, /Start a business/).click()
  await expect(field).toBeFocused()
  await field.press('End')
  await field.pressSequentially(' Private words 28513.')
  const before = await field.inputValue()
  await button(page, 'Find my first step').click()
  await expect(heading(page)).toBeFocused()
  expect(page.url()).toMatch(/\/guide$/)
  await page.goBack()
  await expect(field).toHaveValue(before)
  await page.goForward()
  await expect(heading(page)).toContainText('club')
  expect(calls).toBe(0)
})

test('automated accessibility checks on the entry, active experiment and revision', async ({
  page,
}) => {
  await page.goto('/')
  const check = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect
      .soft(violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])]))
      .toEqual([])
  }
  await check()
  await samplePlan(page)
  await button(page, 'I tried it').hover()
  await check()
  await report(page, 'They said yes but there was a no-show.')
  await expect(heading(page)).toContainText(/commitment/)
  await check()
})
