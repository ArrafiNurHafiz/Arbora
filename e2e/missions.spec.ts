import { readFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const errors = (page: Page) => {
  const list: string[] = []
  page.on('pageerror', (e) => list.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') list.push(m.text())
  })
  return list
}
test('expand all ten districts with real hints and resume the finished city', async ({ page }, info) => {
  const issues = errors(page)
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await button(page, 'Missions').click()
  await expect(page.getByTestId('world-2d')).toBeVisible()
  await button(page, 'Check plan').click()
  await expect(page.getByRole('status')).toContainText('5')
  await button(page, 'Plant G1').press('Enter')
  await button(page, 'Undo').click()
  await expect(button(page, 'Plant G1')).toBeVisible()
  const stages = [
    'Schoolyard',
    'Sports grounds',
    'School route',
    'Neighbourhood',
    'Market district',
    'City centre',
    'Hospital',
    'Bus terminal',
    'Industrial estate',
    'Metropolis',
  ]
  for (const [index, title] of stages.entries()) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    if (index === 6) {
      await page.reload()
      await expect(page.getByRole('heading', { name: 'Hospital', exact: true })).toBeVisible()
      await button(page, 'ID').click()
      await expect(button(page, 'Teduh jalur pasien')).toBeVisible()
      await button(page, 'EN').click()
    }
    if (index === 7) await expect(button(page, '08:30')).toHaveAttribute('aria-pressed', 'true')
    if (index === 8) await expect(button(page, 'Blocked IL3')).toBeDisabled()
    if (index === 9) await expect(page.getByTestId('mission-score')).toHaveText('0%')
    for (let pick = 0; pick < [5, 5, 4, 4, 4, 3, 4, 4, 3, 4][index]; pick++) {
      await button(page, 'Hint').click()
      await button(page, 'Show site').click()
      const id = await page.getByTestId('hint-id').innerText()
      await button(page, 'Plant ' + id).click()
      if (!index && pick === 0) {
        await page.reload()
        await expect(button(page, 'Remove ' + id)).toBeVisible()
        const value = await page.getByTestId('mission-score').innerText()
        await button(page, '15:00').click()
        await expect(page.getByTestId('mission-score')).toHaveText(value)
        await button(page, 'ID').click()
        await expect(button(page, 'Periksa rencana')).toBeVisible()
        await button(page, 'EN').click()
      }
    }
    await page.screenshot({ path: info.outputPath(`district-${index + 1}.png`) })
    await button(page, 'Check plan').click()
    await expect(page.getByRole('dialog')).toContainText('3 / 3')
    await button(page, index === stages.length - 1 ? 'View city' : 'Expand area').click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await expect(page.getByTestId('city-total')).toContainText('40 trees across 10 districts.')
  await page.reload()
  await expect(page.getByTestId('city-total')).toContainText('30 / 30')
  await page.screenshot({ path: info.outputPath('city.png') })
  const download = page.waitForEvent('download')
  await button(page, 'Save field notes').click()
  const report = await (await download).path()
  const data = JSON.parse(await readFile(report, 'utf8'))
  expect(data.districts).toHaveLength(10)
  expect(data.stars).toBe(30)
  expect(data.current.sites).toHaveLength(30)
  expect(data.current.trees).toHaveLength(40)
  expect(data.districts[9].city).toBeGreaterThan(data.districts[9].cityBefore)
  expect(data.districts[9].score).toBeCloseTo(
    (100 * (data.districts[9].city - data.districts[9].cityBefore)) / (100 - data.districts[9].cityBefore),
    8,
  )
  await button(page, 'Free mode').click()
  await expect(page.getByTestId('score')).toHaveText('48.3%')
  await button(page, 'Missions').click()
  await button(page, 'New campaign').click()
  await button(page, 'Cancel').click()
  await expect(page.getByTestId('city-total')).toBeVisible()
  await button(page, 'New campaign').click()
  await button(page, 'Start over').click()
  await expect(page.getByRole('heading', { name: 'Schoolyard' })).toBeVisible()
  expect(issues).toEqual([])
})

test('3D school expands, retained trees and map controls survive switching', async ({ page }, info) => {
  const issues = errors(page)
  await page.goto('/')
  await expect(page.getByTestId('scene-ready')).toBeAttached({ timeout: 25000 })
  await button(page, 'Missions').click()
  const canvas = page.getByTestId('world-3d')
  await expect(canvas).toBeVisible({ timeout: 20000 })
  // Pins within a row spread horizontally on phones to preserve touch targets.
  // Average the central pair in each row to measure the projected row spacing.
  const distance = async () => {
    const y = async (id: string) => (await button(page, 'Plant ' + id).boundingBox())!.y
    const [j3, j4, k3, k4] = await Promise.all(['J3', 'J4', 'K3', 'K4'].map(y))
    return (k3 + k4 - j3 - j4) / 2
  }
  await expect(button(page, 'Plant J2')).toBeVisible()
  const initialDistance = await distance()
  expect(initialDistance).toBeGreaterThan(0)
  await canvas.press('=')
  await expect.poll(distance).toBeGreaterThan(initialDistance * 1.1)
  await canvas.press('-')
  await expect.poll(distance).toBeCloseTo(initialDistance, 0)
  const centralPin = button(page, 'Plant K3')
  const x = async () => (await centralPin.boundingBox())!.x
  const beforePan = await x()
  await canvas.press('Shift+ArrowRight')
  await expect.poll(x).toBeLessThan(beforePan - 10)
  await canvas.press('Shift+ArrowLeft')
  await expect.poll(x).toBeCloseTo(beforePan, 0)
  for (const id of ['J2', 'J4', 'K1', 'K3', 'K5']) await button(page, 'Plant ' + id).click()
  await expect(page.getByTestId('mission-score')).toContainText('58.26')
  await button(page, 'Check plan').click()
  await button(page, 'Expand area').click()
  await expect(button(page, 'Plant T2')).toBeVisible({ timeout: 15000 })
  await button(page, 'Plant T2').click()
  await button(page, 'Whole map').click()
  await expect(page.getByTestId('world-3d')).toBeVisible()
  await button(page, 'Still').click()
  await expect(page.locator('.world-district')).toHaveCount(2)
  await page.screenshot({ path: info.outputPath('expansion.png') })
  await button(page, '2D').click()
  await button(page, 'Focus area').click()
  await expect(button(page, 'Remove T2')).toBeVisible()
  await button(page, 'Remove T2').click()
  await expect(button(page, 'Plant T2')).toBeVisible()
  for (const [i, sites] of [
    'P4 F2 F4 T2 T4',
    'B4 C4 S2 S4',
    'R1 R2 R4 D4',
    'M4 M6 Q4 A4',
    'V3 W2 W4',
    'HP1 HP3 HP4 HP5',
    'TA3 TA5 TD2 TD4',
    'IL2 IW1 IW4',
    'MP2 MP4 MT3 MT5',
  ].entries()) {
    for (const site of sites.split(' ')) await button(page, 'Plant ' + site).click()
    await button(page, 'Check plan').click()
    await button(page, i === 8 ? 'View city' : 'Expand area').click()
  }
  await button(page, '3D').click()
  await expect(page.getByTestId('world-3d')).toBeVisible({ timeout: 20000 })
  await expect(page.locator('.world-district:visible')).toHaveCount(10)
  await page.screenshot({ path: info.outputPath('city-3d.png') })
  await button(page, 'ID').click()
  await button(page, 'Evolusi kota').click()
  const timeline = page.getByRole('dialog')
  await timeline.getByRole('slider').press('End')
  await expect(timeline.getByTestId('replay-score')).toHaveText('49,0%')
  await expect(timeline.getByTestId('replay-gain')).toContainText('34.857,9')
  expect(await timeline.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  await timeline.getByRole('button', { name: 'Hanya gedung' }).click()
  await expect(timeline.getByTestId('replay-gain')).toHaveText('0 menit-orang')
  await page.keyboard.press('Escape')
  await button(page, 'EN').click()
  await button(page, 'Free mode').click()
  await expect(page.getByTestId('scene-ready')).toBeAttached({ timeout: 20000 })
  await page.goBack()
  await expect(page.getByTestId('world-3d')).toBeVisible({ timeout: 20000 })
  await expect(page.getByTestId('city-total')).toContainText('40 trees across 10 districts.')
  expect(issues).toEqual([])
})
