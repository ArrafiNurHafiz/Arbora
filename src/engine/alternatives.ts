import type { Frame, Scenario, SearchResult } from './model'
import { optimize } from './score'

export type Alternative = Pick<SearchResult, 'ids' | 'tested'> & { added: string }
export type SearchReport = SearchResult & { alternatives: Partial<Record<string, Alternative>> }

export function searchWithAlternatives(s: Scenario, frames: Frame[]): SearchReport {
  const best = optimize(s, frames)
  const alternatives: SearchReport['alternatives'] = {}
  // Each contingency keeps k−1 trunks fixed. Never count these trials in the original search.
  const locked = new Set(s.locked)
  const chosen = new Set(best.ids)
  for (const lost of best.ids) {
    if (locked.has(lost)) continue
    const kept = best.ids.filter((id) => id !== lost)
    const { ids, tested } = optimize(
      { ...s, locked: kept, manual: kept, banned: [...s.banned, lost] },
      frames,
    )
    const added = ids.find((id) => !chosen.has(id))
    if (added) alternatives[lost] = { added, ids, tested }
  }
  return { ...best, alternatives }
}
