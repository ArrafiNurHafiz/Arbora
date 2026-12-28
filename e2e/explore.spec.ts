import { test, expect, type Page } from '@playwright/test'

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

test('the field lesson, tour and shade curtain preserve the original draft', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const dialog = page.getByRole('dialog')
  await press(page, 'Explore')
  await page.screenshot({ path: info.outputPath('menu.png') })
  await press(page, 'Ambient sound')
  await expect(dialog.getByRole('button', { name: 'Ambient sound' })).toHaveAttribute('aria-pressed', 'true')
  await press(page, 'Ambient sound')
  await press(page, 'One-tree lesson')
  await press(page, 'G3 · Gate')
  await expect(dialog.getByRole('status')).toContainText('K3')
  await press(page, 'K3 · Canteen')
  await expect(dialog.getByRole('status')).toContainText('60')
  await page.screenshot({ path: info.outputPath('lesson.png') })
  await press(page, 'Try five trees')
  await expect(page.getByTestId('score')).toHaveText('48.3%')
  await press(page, '15:00')
  await press(page, 'Explore')
  await press(page, 'School tour')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '07:00 WIB')
  await press(page, 'Next stop')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '12:00 WIB')
  await press(page, 'End tour')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '15:00 WIB')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await press(page, 'Explore')
  await press(page, 'School tour')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '12:00 WIB')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '15:00 WIB')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await press(page, 'Find placement')
  await press(page, 'Before & after')
  await expect(dialog).toContainText('25.4%')
  await expect(dialog).toContainText('58.3%')
  const split = dialog.getByRole('slider')
  await split.press('Home')
  await expect(split).toHaveValue('0')
  await split.press('End')
  await expect(split).toHaveValue('100')
  await dialog.getByRole('button', { name: 'My plan', exact: true }).click()
  await expect(dialog).toContainText('48.3%')
  await expect(dialog).toContainText('81.5%')
  const bounds = (await split.boundingBox())!
  await split.click({ position: { x: bounds.width * 0.44, y: bounds.height * 0.4 } })
  expect(Number(await split.inputValue())).toBeCloseTo(44, -1)
  await page.screenshot({ path: info.outputPath('curtain.png') })
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(page.getByTestId('score')).toHaveText('58.3%')
  await page.reload()
  await expect(page.getByTestId('score')).toHaveText('48.3%')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', '15:00 WIB')
  expect(errors).toEqual([])
})

test('switching the canopy invalidates the search, not the site choices', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const dialog = page.getByRole('dialog')
  const score = page.getByTestId('score')
  await press(page, 'See recommendation')
  await expect(score).toHaveText('58.3%')
  await press(page, 'Explore')
  await press(page, 'Plant guide')
  await dialog.locator('input[value="tabebuya"]').check()
  await expect(dialog.getByRole('link')).toHaveAttribute('href', /^https:\/\/www\.nparks\.gov\.sg\//)
  await page.screenshot({ path: info.outputPath('guide.png') })
  await page.keyboard.press('Escape')
  await expect(score).toHaveText('58.3%')
  await press(page, 'Explore')
  await press(page, 'Plant guide')
  await dialog.locator('input[value="tabebuya"]').check()
  await press(page, 'Apply to all school trees')
  await expect(page.getByTestId('tested')).toHaveCount(0)
  await expect(page.getByTestId('count')).toHaveText('5 / 5 trees')
  await expect(score).not.toHaveText('48.3%')
  await expect(page.getByTestId('scene-ready')).toBeAttached({ timeout: 25000 })
  await page.screenshot({ path: info.outputPath('pink-trees.png') })
  await press(page, 'Before & after')
  await expect
    .poll(() =>
      dialog.locator('canvas').evaluateAll((nodes: HTMLCanvasElement[]) => {
        if (nodes.length !== 2) return false
        const sample = (node: HTMLCanvasElement) => {
          const thumb = document.createElement('canvas')
          thumb.width = thumb.height = 64
          const ctx = thumb.getContext('2d')!
          ctx.drawImage(node, 0, 0, 64, 64)
          return ctx.getImageData(0, 0, 64, 64).data
        }
        const [before, after] = nodes.map(sample)
        return (
          before.some(Boolean) && after.some(Boolean) && after.some((v, i) => Math.abs(before[i] - v) > 30)
        )
      }),
    )
    .toBe(true)
  await page.screenshot({ path: info.outputPath('curtain-3d.png') })
  await press(page, 'Show grid')
  await expect(dialog.locator('svg.school-map')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await press(page, 'Explore')
  await press(page, 'School tour')
  await expect(page.locator('.zone-label')).toHaveText('Gate')
  await press(page, 'Next stop')
  await expect(page.locator('.zone-label')).toHaveText('Canteen')
  await expect(page.getByTestId('scene-ready')).toBeAttached()
  await page.screenshot({ path: info.outputPath('tour.png') })
  await page.keyboard.press('Escape')
  const manual = await score.innerText()
  await press(page, 'Find placement')
  await expect(page.getByTestId('tested')).toContainText('8,568')
  await press(page, 'Export')
  const download = page.waitForEvent('download')
  await press(page, 'Download JSON')
  const file = await download
  const data = JSON.parse((await (await file.createReadStream()).toArray()).join(''))
  expect(data.profile).toMatchObject({ species: 'tabebuya', height: 5.3, radius: 2.8 })
  expect(data.scenario.manual).toEqual(['K1', 'K2', 'K3', 'K4', 'K5'])
  expect(data.plan.score.toFixed(1) + '%').toBe(await score.innerText())
  await page.reload()
  await expect(score).toHaveText(manual)
  await press(page, '2D')
  await press(page, 'ID')
  await press(page, 'Jelajahi')
  await press(page, 'Ensiklopedia tanaman')
  await expect(dialog.locator('input[value="tabebuya"]')).toBeChecked()
  await dialog.locator('input[value="generic"]').check()
  await press(page, 'Terapkan ke semua pohon sekolah')
  await expect(score).toHaveText('48,3%')
  await press(page, 'Urungkan')
  await expect(page.getByRole('button', { name: /^Ensiklopedia tanaman/ })).toContainText('Tabebuya')
  await page.screenshot({ path: info.outputPath('species-id.png') })
  expect(errors).toEqual([])
})

test('challenge rules, blocked sites and a second save slot keep the regular journey intact', async ({
  page,
}, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  test.setTimeout(120000)
  const webgl = info.project.name === 'desktop'
  if (!webgl) {
    await page.addInitScript(() =>
      Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
    )
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#missions')
  if (webgl) await press(page, '2D')
  await press(page, 'Plant K3')
  await press(page, 'Challenges')
  const rounds = [
    'J1 J2 J4 K2 K4',
    'T1 T2 T3 T4 T5',
    'S1 S2 S3 S4',
    'R1 R2 R4',
    'M4 Q1 Q3 Q5',
    'V4 W2 W4',
    'HP1 HP2 HP4 HP6',
    'TA3 TA5 TD1 TD3',
    'IL2 IW1 IW3',
    'MC3 MC4 MP3 MT3',
  ]
  for (const [i, row] of rounds.entries()) {
    const blocked = ['K3', '', '', '', 'Q4', 'V3', 'HP3', 'TA4', 'IW4', ''][i]
    if (blocked) await expect(page.getByRole('button', { name: `Blocked ${blocked}` })).toBeDisabled()
    if (i === 0) {
      await press(page, 'Hint')
      await press(page, 'Show site')
      await expect(page.getByTestId('hint-id')).toHaveText(/^[GJK][1-6]$/)
      await expect(page.getByTestId('hint-id')).not.toHaveText('K3')
    }
    if (webgl && [2, 4, 5, 6, 7, 8, 9].includes(i)) {
      await press(page, '3D')
      await expect(page.getByTestId('world-3d')).toBeVisible({ timeout: 20000 })
      await expect(page.locator('.world-labels button:visible')).toHaveCount(18)
      if (blocked) {
        const pin = page.locator(`.world-labels [aria-label="Blocked ${blocked}"]`)
        await expect(pin).toBeDisabled()
        await expect(pin.locator('svg')).toBeVisible()
      }
      await page.screenshot({ path: info.outputPath(`district-3d-${i + 1}.png`) })
      await press(page, '2D')
    }
    if (i === 1) {
      await page.reload()
      await expect(page.getByRole('button', { name: '15:30', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
    }
    for (const site of row.split(' ')) await press(page, 'Plant ' + site)
    if (i === 2) await expect(page.locator('.mission-walk')).toContainText('16')
    await page.screenshot({ path: info.outputPath(`challenge-${i + 1}.png`) })
    await press(page, 'Check plan')
    await expect(page.getByRole('dialog')).toContainText('3 / 3')
    await press(page, i === 9 ? 'View city' : 'Expand area')
  }
  await expect(page.getByTestId('city-total')).toContainText('39')
  await press(page, 'City evolution')
  const reel = page.getByRole('dialog')
  await expect(reel).toContainText('30 / 30')
  await expect(reel.getByTestId('world-2d')).toBeVisible()
  await expect(reel.locator('.evo-title')).toContainText('Schoolyard')
  await press(page, 'Next district')
  await expect(reel.locator('.evo-title')).toContainText('Sports grounds')
  await reel.getByRole('slider').press('End')
  await expect(reel.locator('.evo-title')).toContainText('Metropolis')
  await reel.getByRole('button', { name: '15:00', exact: true }).click()
  const score = reel.getByTestId('replay-score')
  const planted = await score.innerText()
  await press(page, 'Buildings only')
  await expect(score).not.toHaveText(planted)
  await expect(reel.getByTestId('replay-gain')).toContainText('0 ')
  await press(page, 'With trees')
  await expect(score).toHaveText(planted)
  await page.screenshot({ path: info.outputPath('replay.png') })
  await press(page, 'Play journey')
  await expect(reel.locator('.evo-title')).toContainText('Sports grounds')
  await press(page, 'Pause journey')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Journey/ }).click()
  await page.locator('summary').filter({ hasText: 'Achievements' }).click()
  await expect(page.locator('.mission-achievements [data-earned=true]')).toHaveCount(10)
  await page.screenshot({ path: info.outputPath('awards.png') })
  await page.getByRole('dialog').getByRole('button', { name: 'Standard', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remove K3' })).toBeVisible()
  await press(page, 'Challenges')
  await expect(page.getByTestId('city-total')).toContainText('39')
  expect(errors).toEqual([])
})
