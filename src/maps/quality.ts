export type Quality = 'auto' | 'eco' | 'hd'
export const qualityKey = 'arbora.graphics.v1'

export function qualityOf(value: unknown): Quality {
  return value === 'eco' || value === 'hd' ? value : 'auto'
}

export function loadQuality(): Quality {
  try {
    return qualityOf(localStorage.getItem(qualityKey))
  } catch {
    return 'auto'
  }
}

interface Display {
  width: number
  height: number
  dpr: number
  cores: number
}

// The canvas is a fraction of the viewport. Budget its upper bound so zooming the
// browser or changing screen density can't quadruple an already large framebuffer.
export function renderQuality(mode: Quality, { width, height, dpr, cores }: Display, constrained = false) {
  const small = width <= 860
  const limited = cores <= 4
  const economical = mode === 'eco'
  const high = mode === 'hd'
  const auto = constrained ? (small ? 1 : 0.85) : limited ? 1.35 : Math.min(2, Math.max(1.55, dpr))
  const target = economical ? 1 : high ? 2 : small ? Math.min(1.6, auto) : auto
  const pixels = economical ? 2_500_000 : high ? 8_800_000 : limited ? 3_200_000 : 5_600_000
  const ratio = Math.min(target, Math.sqrt(pixels / (width * height)), 8192 / Math.max(width, height))
  const shadow = economical ? 1024 : high ? (small ? 2048 : 3072) : small || limited ? 1536 : 2048
  return { ratio, shadow }
}
