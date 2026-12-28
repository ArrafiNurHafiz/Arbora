import { expect, test } from '@playwright/test'

test('a local map stays ephemeral while its scale, corridors and field comparison survive reload', async ({
  page,
}, info) => {
  const errors: string[] = []
  const posts: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (request.method() !== 'GET') posts.push(request.method())
  })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const label = (name: string) => page.getByLabel(name, { exact: true })
  const synthetic = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 480
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fafaf3'
    ctx.fillRect(0, 0, 600, 480)
    ctx.fillStyle = '#7a8f93'
    ctx.fillRect(30, 450, 540, 20)
    ctx.fillStyle = '#233046'
    ctx.fillRect(40, 160, 100, 190)
    return [canvas.toDataURL('image/png'), canvas.toDataURL('image/jpeg')].map((url) => url.split(',')[1])
  })
  const png = { name: 'private-map.png', mimeType: 'image/png', buffer: Buffer.from(synthetic[0], 'base64') }
  await button('Explore').click()
  await button('Draw my school').click()
  await button('Local map').click()
  const input = label('Choose map image')
  await input.setInputFiles({ ...png, buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') })
  await expect(page.getByRole('alert')).toContainText('Cannot read this map')
  await input.setInputFiles(png)
  const position = async (selector: string, x: number, y: number) => {
    const map = page.locator(selector)
    await map.scrollIntoViewIfNeeded()
    const point = await map.evaluate(
      (el, [x, y]) => {
        const rect = el.getBoundingClientRect()
        const p = new DOMPoint(x, y).matrixTransform((el as SVGSVGElement).getScreenCTM()!)
        return { x: p.x - rect.left, y: p.y - rect.top }
      },
      [x, y],
    )
    if (info.project.name === 'phone') await map.tap({ position: point })
    else await map.click({ position: point })
  }
  const calibration = '.sk-calibration svg[role=img]'
  await position(calibration, 100, 160)
  await position(calibration, 400, 160)
  // A horizontal SVG line has a zero-height DOM box, even when the stroke is visible.
  await expect(page.locator(`${calibration} text`)).toHaveText(['A', 'B'])
  const distance = await page
    .locator(`${calibration} line`)
    .evaluate((line) => (line as SVGLineElement).getTotalLength())
  expect(Math.abs(distance - 300)).toBeLessThan(3)
  await page.locator(calibration).press('Enter')
  await expect(label('A · X (px)')).toBeFocused()
  for (const [axis, value] of [
    ['A · X', '100'],
    ['A · Y', '160'],
    ['B · X', '400'],
    ['B · Y', '160'],
  ]) {
    await label(`${axis} (px)`).fill(value)
  }
  await label('Known distance (m)').fill('200')
  await expect(button('Apply scale')).toBeDisabled()
  await label('Known distance (m)').fill('30')
  await expect(page.locator('#sk-scale')).toContainText('60 × 48 m')
  await button('Apply scale').click()
  const board = '.sk-board svg[role=img]'
  await expect(page.locator(`${board} image`)).toBeVisible()
  await button('Paths').click()
  await page.locator(board).press('Enter')
  await expect(label('Path width (m)')).toBeFocused()
  await position(board, 3, -2)
  await position(board, 57, -2)
  await button('Save path').click()
  await expect(page.locator('.sk-route')).toContainText('1')
  await button('Paths').click()
  await label('Path width (m)').fill('5')
  await button('Save path').click()
  await expect(page.getByRole('alert')).toContainText('whole path')
  await label('Path width (m)').fill('3')
  await button('Save path').click()
  await button('Points').click()
  await button('Add point').click()
  await position(board, 32, -2)
  await expect(page.getByRole('alert')).toContainText('clear of paths')
  await button('Cancel').click()
  await button('Site & sun').click()
  await page.getByRole('combobox', { name: 'Site type' }).selectOption('generic')
  await label('Latitude').fill('0')
  await label('Longitude').fill('0')
  await label('UTC offset (±HH:MM)').fill('+00:00')
  await button('Apply location').click()
  await expect(page.locator('.sk-preview')).toContainText('UTC+00:00')
  await button('Field observations').click()
  await label('Measured shade (%)').fill('25')
  await button('Save reading').click()
  await expect(page.locator('.sk-discrepancy')).toContainText('+25.0 pp')
  await button('Site & sun').click()
  await label('Longitude').fill('10')
  await button('Apply location').click()
  await button('Remove & apply').click()
  await expect(page.locator('.sk-discrepancy')).toHaveCount(0)
  await button('Undo').click()
  await expect(page.locator('.sk-discrepancy')).toContainText('+25.0 pp')
  expect(await page.evaluate(() => localStorage.getItem('arbora.sketch'))).not.toMatch(
    /private-map|data:image|blob:|iVBORw0KGgo/,
  )
  await page.reload()
  await expect(page.locator(`${board} image`)).toHaveCount(0)
  await expect(page.locator('.sk-discrepancy')).toContainText('+25.0 pp')
  await button('Reopen map').click()
  await input.setInputFiles({
    name: 'private-map.jpeg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(synthetic[1], 'base64'),
  })
  await button('Apply scale').click()
  await expect(page.locator(`${board} image`)).toBeVisible()
  await button('Calculate proposal').click()
  const downloading = page.waitForEvent('download')
  await button('JSON').click()
  const file = await downloading
  const json = (await (await file.createReadStream()).toArray()).join('')
  expect(json).not.toMatch(/private-map|blob:|data:image|iVBORw0KGgo/)
  const proposal = JSON.parse(json)
  expect(proposal.preview.offset).toBe('+00:00')
  expect(proposal.map).toMatchObject({ metresPerPixel: 0.1, imageIncluded: false })
  expect(proposal.sketch.field.paths).toEqual([
    {
      width: 3,
      points: [
        { e: 3, n: 2 },
        { e: 57, n: 2 },
      ],
    },
  ])
  expect(proposal.fieldComparison.readings).toEqual([
    { zone: 'G', time: '12:00', measured: 25, simulated: 0, differencePP: 25 },
  ])
  await button('ID').click()
  await expect(button('Cetak usulan')).toBeEnabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.pdf({ path: info.outputPath('field.pdf'), preferCSSPageSize: true })
  expect(posts).toEqual([])
  expect(errors).toEqual([])
})
