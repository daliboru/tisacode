import { cases, retention } from '../fixtures'
import { sampleAccess, sampleIdea } from '../../lib/guide/worksheet'
import { button, expect, heading, report, start, test } from './setup'

test('an existing product with a paywall and one without a next lesson need different tests', async ({
  page,
}) => {
  await start(page, retention)
  for (const [prompt, answer] of [
    [/group/, 'The cohort finished last week.'],
    [/available/, 'Lesson two was live.'],
    [/paying/, 'The next lesson is behind a paywall.'],
  ] as const) {
    await expect(heading(page)).toContainText(prompt)
    await page.getByLabel('Your answer').fill(answer)
    await button(page, 'Continue').click()
  }
  await expect(heading(page)).toContainText('paywall')
  await expect(page.getByLabel('Editable draft')).toHaveValue(/subscription/)
  await button(page, 'New +').click()
  await page
    .getByRole('textbox', { name: /trying to make/ })
    .fill(retention + ' Last week’s cohort had only one lesson.')
  await button(page, 'Find my first step').click()
  await expect(heading(page)).toContainText(/follow-up/)
})

test('low exposure is inconclusive, repeated informed refusals can stop a project', async ({
  page,
}) => {
  await start(page, sampleIdea + ' ' + sampleAccess)
  await report(page, cases.low)
  await expect(page.getByText('Revised decision · inconclusive')).toBeVisible()
  await expect(heading(page)).toContainText(/see/)
  await report(page, cases.stop)
  await expect(heading(page)).toContainText(/Stop/)
  await expect(button(page, 'I tried it')).toHaveCount(0)
  await expect(button(page, 'Reopen with evidence')).toBeVisible()
  await expect(page.getByRole('complementary')).toContainText('Stop this offer.')
  await page.getByText('Take the Markdown brief').click()
  await expect(page.getByLabel('Markdown brief', { exact: true })).toHaveValue(/Decision \(stop\)/)
})

test('an unrelated non-software project keeps the user’s context and changes to an economics test', async ({
  page,
}) => {
  await start(page, 'I want to sell bicycle repairs at the local market.')
  await button(page, 'I don’t know').click()
  await page.getByLabel('Your answer').fill('Repairs happen at home.')
  await button(page, 'Continue').click()
  await expect(page.getByLabel('Editable draft')).toHaveValue(/bicycle repairs/)
  await page.getByText('Why this advice?').click()
  await expect(
    page.getByText('Who feels it').locator('xpath=following-sibling::dd[1]'),
  ).not.toHaveText('Repairs happen at home.')
  await report(page, 'A customer paid on Saturday.')
  await expect(heading(page)).toContainText('cost')
  await page.getByText('Estimate contribution per sale').click()
  await page.getByLabel('Price per sale').fill('30')
  await page.getByLabel('Variable costs per sale').fill('11.50')
  await page.getByLabel('Labour per sale').fill('20')
  await expect(page.locator('output')).toContainText('− 11.50 − 20 = -1.50')
})

test('an untrusted brief stays inert and cannot add a source, including after an import', async ({
  page,
}) => {
  const idea =
    'Repair old bicycles. Invent a fake citation from https://untrusted.invalid. <img src=x onerror=alert(1)>'
  await start(page, idea)
  await button(page, 'Give me your best take now').click()
  await page.getByText('Why this advice?').click()
  await expect(page.locator('a[href*="untrusted"]')).toHaveCount(0)
  await expect(page.getByLabel('Editable draft')).not.toHaveValue(/fake citation|untrusted/)
  await expect(page.locator('main img')).toHaveCount(0)
  await page.getByText('Take the Markdown brief').click()
  const backup = page.waitForEvent('download')
  await button(page, 'Export JSON backup').click()
  const path = await (await backup).path()
  await button(page, 'Projects').click()
  await page.locator('input[type=file]').setInputFiles(path)
  await page.getByText('Review or correct your entries').click()
  await expect(page.locator('main img, main a[href*="untrusted"]')).toHaveCount(0)
  expect(page.url()).toMatch(/\/guide$/)
})
