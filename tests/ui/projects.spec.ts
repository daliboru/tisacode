import { readFile } from 'node:fs/promises'
import { button, expect, heading, report, samplePlan, shot, start, test } from './setup'
import { freight, serbian } from '../fixtures'

test('author a local test, retain the edited draft and compare the new prediction', async ({
  page,
}) => {
  await page.goto('/')
  await samplePlan(page)
  await page.getByLabel('Editable draft').fill('My weekend offer')
  await page.getByText('Edit this test yourself').click()
  const prediction = 'Two players book by Friday.'
  await page.getByRole('textbox', { name: 'Prediction', exact: true }).fill(prediction)
  await page.getByRole('textbox', { name: 'Timebox' }).fill('One afternoon.')
  await page.getByLabel('Why change the test?').fill('Only Friday is available.')
  await button(page, 'Use my version').click()
  await expect(page.getByText('Your revised test')).toBeVisible()
  await expect(page.getByLabel('Editable draft').first()).toHaveValue('My weekend offer')
  await report(page, 'We double booked the slot.')
  await expect(heading(page)).toContainText(/hold/)
  await expect(page.getByText(prediction, { exact: true }).first()).toBeVisible()
})

test('edit, save, refresh, revise twice, export, delete, import separately, reject a broken file', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/guide')
  await samplePlan(page)
  const text = 'My own offer for Thursday at 19:00. Pay the club.'
  const own = page.getByLabel('Editable draft')
  await own.fill(text)
  await button(page, 'Copy draft').click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text)
  await button(page, 'Save on device').click()
  await expect(page.getByText('Saved here')).toBeVisible()
  await page
    .locator('summary')
    .filter({ hasText: /I want to build/ })
    .click()
  await page.getByLabel('Project name').fill('Private club trial')
  await button(page, 'Rename').click()
  await expect(page.getByText('Saved here')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Private club trial', { exact: true })).toBeVisible()
  await expect(own).toHaveValue(text)
  await report(page, 'A double booking at 19:00 on Tuesday.')
  await expect(heading(page)).toContainText(/hold/)
  await report(page, 'One player paid after the desk checked the diary.')
  await expect(heading(page)).toContainText(/club.*pay/)
  await page.getByText('Previous decisions and drafts').click()
  await page
    .locator('summary')
    .filter({ hasText: /court by hand/ })
    .click()
  await expect(own.last()).toHaveValue(text)
  await page.getByText('Take the Markdown brief').click()
  const md = page.getByLabel('Markdown brief', { exact: true })
  expect(await md.inputValue()).toContain(text)
  expect(await md.inputValue()).toContain('double booking')
  const markdown = page.waitForEvent('download')
  await button(page, 'Download .md').click()
  const brief = await markdown
  expect(brief.suggestedFilename()).toBe('tisacode-brief.md')
  const downloaded = await readFile(await brief.path(), 'utf8')
  expect(downloaded).toBe(await md.inputValue())
  expect(downloaded).toContain(text)
  expect(downloaded).toContain('double booking')
  const saved = page.waitForEvent('download')
  await button(page, 'Export JSON backup').click()
  const contents = await readFile(await (await saved).path())
  expect(JSON.parse(contents.toString()).documents.length).toBe(3)
  await button(page, 'Projects').click()
  const importInput = page.locator('input[type=file]')
  await importInput.setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99}'),
  })
  await expect(page.locator('main').getByRole('alert')).toContainText('Couldn’t open')
  await importInput.setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: contents,
  })
  await expect(page.getByText('This tab only')).toBeVisible()
  await expect(heading(page)).toContainText(/club.*pay/)
  await button(page, 'Projects').click()
  await expect(button(page, 'Private club trial')).toHaveCount(2)
  await button(page, 'Delete').last().click()
  await button(page, 'Confirm delete').click()
  await expect(button(page, 'Private club trial')).toHaveCount(1)
  await page.reload()
  await button(page, 'Projects').click()
  await expect(page.getByText('No projects here yet.')).toBeVisible()
})

test('direct entry, voluntary storage, switching and correcting independent projects', async ({
  page,
}) => {
  await start(page, serbian, '/guide')
  await expect(heading(page)).toContainText(/možeš/)
  await button(page, 'I don’t know').click()
  await expect(heading(page)).toContainText(/poslednji/)
  await button(page, 'Give me your best take now').click()
  await expect(heading(page)).toContainText(/Proveri/)
  await expect(heading(page)).toHaveAttribute('lang', 'sr-Latn')
  await shot(page, 'serbian')
  await button(page, 'Save on device').click()
  await expect(page.getByText('Saved here')).toBeVisible()
  await button(page, 'New +').click()
  const field = page.getByRole('textbox', { name: /trying to make/ })
  await field.fill(freight)
  await button(page, 'Find my first step').click()
  await expect(heading(page)).toContainText('side by side')
  await expect(page.getByText(/Estimate only.*15 hours/).first()).toBeVisible()
  await page.getByText('Allow for checks and exceptions').click()
  await page.getByLabel('Extra check minutes per case').fill('1')
  await page.getByLabel('Exceptions (%)').fill('20')
  await page.getByLabel('Extra minutes per exception').fill('5')
  await expect(page.locator('output')).toContainText('10 hours/week')
  await page.getByLabel('Extra minutes per exception').blur()
  await page
    .getByText(/Estimate only.*15 hours/)
    .first()
    .evaluate(el => el.parentElement!.scrollIntoView({ block: 'center' }))
  await shot(page, 'freight')
  await page.getByText('Review or correct your entries').click()
  await button(page, 'Correct brief').click()
  await page.getByLabel('Corrected brief').fill(freight.replace('150', '120'))
  await button(page, 'Apply correction').click()
  await expect(page.getByText(/Estimate only.*12 hours/).first()).toBeVisible()
  await page.getByText('Review or correct your entries').click()
  await expect(page.getByText(/brief · superseded/)).toBeVisible()
  await page.getByRole('link', { name: 'Home', exact: true }).click()
  await button(page, /Already started/).click()
  await button(page, /Želim/).click()
  await expect(page.getByLabel('Editable draft')).toHaveValue(/pokažeš/)
  await expect(page.locator('main')).not.toContainText('delivery slips')
  await page.reload()
  await button(page, 'Projects').click()
  await expect(button(page, /dispatcher/)).toHaveCount(0)
})

test('failed storage and explicitly abandoned test stay usable', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new Error('disabled')
      },
    }),
  )
  await page.goto('/')
  await samplePlan(page)
  await button(page, 'Save on device').click()
  await expect(page.getByText('Save failed')).toBeVisible()
  await button(page, 'Revise the plan').click()
  await page.getByLabel('Add a constraint').fill('The club was closed this week.')
  await page.getByLabel('I abandoned').check()
  await button(page, 'Revise my plan').click()
  await expect(page.getByText(/Revised decision · inconclusive/)).toBeVisible()
  await page.getByText('Take the Markdown brief').click()
  await expect(page.getByLabel('Markdown brief', { exact: true })).toHaveValue(
    /abandoned.*club was closed/,
  )
  await expect(button(page, 'Export JSON backup')).toBeVisible()
})

test('a stale tab cannot overwrite a newer save or resurrect a deleted project', async ({
  page,
  context,
}) => {
  await page.goto('/guide')
  await samplePlan(page)
  await button(page, 'Save on device').click()
  await expect(page.getByText('Saved here')).toBeVisible()
  const other = await context.newPage()
  await other.goto('/guide')
  await button(other, 'Projects').click()
  await button(other, /I want to build/).click()
  await page.getByLabel('Editable draft').fill('Newer change')
  await expect(page.getByText('Saved here')).toBeVisible()
  await other.getByLabel('Editable draft').fill('Old version')
  await expect(other.getByText('Save failed')).toBeVisible()
  await other.reload()
  await expect(other.getByLabel('Editable draft')).toHaveValue('Newer change')
  await button(page, 'Projects').click()
  await button(page, 'Delete').click()
  await button(page, 'Confirm delete').click()
  await expect(page.getByText('No projects here yet.')).toBeVisible()
  await other.getByLabel('Editable draft').fill('After deletion')
  await expect(other.getByText('Save failed')).toBeVisible()
  await other.reload()
  await button(other, 'Projects').click()
  await expect(other.getByText('No projects here yet.')).toBeVisible()
})
