import { profile } from '../engine/geometry'
import type { TreeProfile } from '../engine/model'
import type { Lang } from '../ui/state'

export const speciesIds = [
  'generic',
  'trembesi',
  'ketapang',
  'tabebuya',
  'angsana',
  'mangga',
  'pucuk-merah',
] as const
export type Species = (typeof speciesIds)[number]

const names: Record<Species, Record<Lang, string>> = {
  generic: { en: 'Generic tree', id: 'Pohon generik' },
  trembesi: { en: 'Rain tree', id: 'Trembesi' },
  ketapang: { en: 'Sea almond', id: 'Ketapang' },
  tabebuya: { en: 'Pink trumpet tree', id: 'Tabebuya' },
  angsana: { en: 'Angsana', id: 'Angsana' },
  mangga: { en: 'Mango', id: 'Mangga' },
  'pucuk-merah': { en: 'Red lip', id: 'Pucuk merah' },
}

export function isSpecies(value: unknown): value is Species {
  return typeof value === 'string' && Object.hasOwn(names, value)
}

export function plantName(species: Species, lang: Lang): string {
  return names[species][lang]
}

// Invented model anchors at years 1, 5 and 10, in metres. Height is the centre of the shade disk.
const models = {
  trembesi: { radius: [1, 3, 4.5], height: [2.1, 4.5, 6] },
  ketapang: { radius: [0.9, 2.6, 3.8], height: [1.9, 4.1, 5.6] },
  tabebuya: { radius: [0.65, 1.65, 2.8], height: [1.8, 3.7, 5.3] },
  angsana: { radius: [0.95, 2.7, 4.1], height: [2, 4.3, 5.8] },
  mangga: { radius: [0.75, 1.9, 3.2], height: [1.6, 3, 4.2] },
  'pucuk-merah': { radius: [0.45, 1.1, 1.6], height: [1, 1.9, 2.6] },
}

export function plantProfile(year: number, species: Species = 'generic'): TreeProfile {
  if (species === 'generic') return profile(year)
  const age = Math.min(10, Math.max(1, year))
  const size = ([start, mid, end]: number[]) => {
    const metres = age <= 5 ? start + ((mid - start) * (age - 1)) / 4 : mid + ((end - mid) * (age - 5)) / 5
    return Math.round(metres * 100) / 100
  }
  const model = models[species]
  return { species, radius: size(model.radius), height: size(model.height) }
}
