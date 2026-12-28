import { expect, test } from '@playwright/test'

test('one layout over twelve months, actual date comparison, manual adoption and undo', async ({
  page,
}, info) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.goto('/')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Try the school demo')
  await click('Explore')
  const popup = page.getByRole('dialog')
  await popup.getByRole('button', { name: 'Shade calendar', exact: true }).click()
  const dates = popup.locator('.year-months button')
  await expect(dates).toHaveCount(12)
  await expect(popup).toContainText('8,568')
  await expect(popup).toContainText('58.3%')
  await dates.last().focus()
  await page.keyboard.press('Enter')
  await popup.getByRole('button', { name: '15:00' }).click()
  await expect(popup).toContainText('2026-12-21')
  await popup.getByRole('button', { name: /Single date/ }).click()
  await expect(dates.last()).toContainText('11.5%')
  await expect(popup.locator('.year-ids')).toHaveText('J2 · J4 · K1 · K3 · K5')
  await popup.getByRole('button', { name: /12 months/ }).click()
  await expect(popup).toContainText('Both searches tie')
  await page.keyboard.press('Escape')
  await click('Settings')
  await page.getByLabel('Simulation date').fill('2026-12-21')
  await click('Apply')
  await click('Shade calendar')
  await expect(popup).toContainText('+5.5 pp')
  await popup.getByRole('button', { name: '15:00' }).click()
  await expect(popup.locator('.year-grid')).toBeVisible()
  expect(await popup.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  await page.screenshot({ path: info.outputPath('calendar.png') })
  const downloading = page.waitForEvent('download')
  await click('Save calendar JSON')
  const file = await downloading
  const { study, preview } = JSON.parse((await (await file.createReadStream()).toArray()).join(''))
  expect(preview).toMatchObject({
    date: '2026-12-21',
    time: '15:00',
    layout: 'annual',
    ids: study.annual.ids,
  })
  expect(study.annual.average).toBeGreaterThan(study.daily.average)
  await click('Use this layout')
  await expect(page.getByTestId('score')).toHaveText(study.annual.reference.toFixed(1) + '%')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '12:00 WIB')
  await click('Undo')
  await expect(page.getByTestId('score')).toHaveText('12.2%')
  await click('Undo')
  await expect(page.getByTestId('score')).toHaveText('48.3%')
  await click('ID')
  await click('Jelajahi')
  await popup.getByRole('button', { name: 'Kalender teduh', exact: true }).click()
  await expect(dates).toHaveCount(12)
  await expect(popup).toContainText('58,3%')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.getByTestId('score')).toHaveText('48,3%')
  expect(errors).toEqual([])
})
