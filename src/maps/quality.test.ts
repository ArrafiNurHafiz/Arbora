import { expect, it } from 'vitest'
import { renderQuality, qualityOf } from './quality'

it('caps mobile supersampling and avoids large shadow maps in power saver', () => {
  const phone = { width: 390, height: 844, dpr: 3, cores: 8 }
  const normal = renderQuality('auto', phone)
  const hd = renderQuality('hd', phone)
  const saver = renderQuality('eco', phone)
  expect(hd.ratio).toBeLessThanOrEqual(2)
  expect(hd.ratio).toBeGreaterThan(normal.ratio)
  expect(saver.ratio).toBeLessThan(normal.ratio)
  expect(saver.shadow).toBeLessThan(hd.shadow)
})

it('limits backing store on huge displays, while preserving sharp static views on a laptop', () => {
  const screen = { width: 1440, height: 900, dpr: 1, cores: 8 }
  const automatic = renderQuality('auto', screen)
  expect(automatic.ratio).toBeGreaterThan(1)
  expect(renderQuality('hd', screen).ratio).toBeGreaterThan(automatic.ratio)
  expect(renderQuality('auto', { ...screen, cores: 2 }).ratio).toBeLessThan(automatic.ratio)
  for (const mode of ['hd', 'auto', 'eco'] as const) {
    const { ratio } = renderQuality(mode, { ...screen, width: 3840, height: 2160, dpr: 3 })
    expect(3840 * 2160 * ratio * ratio).toBeLessThanOrEqual(9_000_000)
  }
})

it('reduces raster work only in automatic mode during sustained slow motion', () => {
  const screen = { width: 1440, height: 900, dpr: 2, cores: 2 }
  expect(renderQuality('auto', screen, true).ratio).toBeLessThan(renderQuality('auto', screen).ratio)
  expect(renderQuality('hd', screen, true)).toEqual(renderQuality('hd', screen))
  expect(renderQuality('eco', screen, true)).toEqual(renderQuality('eco', screen))
})

it('ignores corrupt graphics preferences', () => {
  expect(qualityOf(null)).toBe('auto')
  expect(qualityOf('high')).toBe('auto')
  expect(qualityOf('hd')).toBe('hd')
  expect(qualityOf('eco')).toBe('eco')
})
