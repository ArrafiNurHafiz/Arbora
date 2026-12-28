import type { Building, Campus, Point } from '../engine/model'
import { resize } from './sketch'

export type Layer = 'boundary' | 'buildings' | 'zones' | 'candidates'
// Index -1 is an unplaced item, not a change to the saved plan.
export type Selection = { layer: Layer; index: number }
export const boundary: Selection = { layer: 'boundary', index: 0 }

export function dimensions(site: Campus, { layer, index }: Selection): Building {
  const defaults = { e: 1, n: 1, width: 6, depth: 6, height: 8 }
  if (layer === 'boundary') return { ...defaults, e: 0, n: 0, width: site.width, depth: site.depth }
  return { ...defaults, ...site[layer][index] }
}

export function place(site: Campus, { layer, index }: Selection, box: Building, fit: boolean): Campus {
  const { e, n, width, depth, height } = box
  if (layer === 'boundary') return resize(site, width, depth, fit)
  if (layer === 'buildings') {
    const buildings = site.buildings.slice()
    buildings[index < 0 ? buildings.length : index] = { e, n, width, depth, height }
    return { ...site, buildings }
  }
  if (layer === 'zones') {
    const zones = site.zones.slice()
    zones[index] = { id: zones[index].id, e, n, width, depth }
    return { ...site, zones }
  }
  const candidates = site.candidates.slice()
  if (index < 0) {
    let next = 1
    while (candidates.some((c) => c.id === `P${next}`)) next++
    candidates.push({ id: `P${next}`, e, n })
  } else candidates[index] = { id: candidates[index].id, e, n }
  return { ...site, candidates }
}

export type Gesture = {
  selection: Selection
  start: Point
  box: Building
  action: 'move' | 'draw' | 'corner'
  pointer: number
}

export function drag({ selection, start, box, action }: Gesture, end: Point): Building {
  if (action === 'corner') return { ...box, width: end.e - box.e, depth: end.n - box.n }
  const dx = end.e - start.e
  const dy = end.n - start.n
  if (action === 'move') return { ...box, e: box.e + dx, n: box.n + dy }
  if ((selection.layer === 'buildings' || selection.layer === 'zones') && (dx || dy)) {
    return {
      ...box,
      e: Math.min(start.e, end.e),
      n: Math.min(start.n, end.n),
      width: Math.abs(dx),
      depth: Math.abs(dy),
    }
  }
  return { ...box, ...end }
}
