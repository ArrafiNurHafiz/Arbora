import {
  campus,
  type Campus,
  type CoverageMask,
  type Frame,
  type PlanResult,
  type Scenario,
  type SearchResult,
  type Zone,
} from './model'

export function cells(zone: Zone) {
  return (zone.width / 0.5) * (zone.depth / 0.5)
}

function popcount(word: number) {
  // Count pairs, nibbles and bytes in parallel, then sum the four bytes.
  word -= (word >>> 1) & 0x55555555
  word = (word & 0x33333333) + ((word >>> 2) & 0x33333333)
  return Math.imul((word + (word >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24
}

export function activeObservation(s: Scenario, frame: Frame) {
  if (frame.sun.altitude <= 0 || (s.goal === 'break' && frame.time !== '12:00')) return
  return s.observations.find((o) => o.time === frame.time)
}

export function shadedCells(frame: Frame, z: number, ids: string[]) {
  const base = frame.base[z]
  let count = 0
  for (let word = 0; word < base.length; word++) {
    let union = base[word]
    for (let i = 0; i < ids.length; i++) union |= frame.masks[ids[i]][z][word]
    count += popcount(union)
  }
  return count
}

export function evaluate(s: Scenario, frames: Frame[], ids: string[], site: Campus = campus): PlanResult {
  let shaded = 0
  let total = 0
  const fractions = frames.map((frame) => {
    const observation = activeObservation(s, frame)
    return frame.base.map((_, z) => {
      const fraction = shadedCells(frame, z, ids) / cells(site.zones[z])
      if (observation) {
        const weight = observation.minutes * observation.students[z]
        shaded += weight * fraction
        total += weight
      }
      return fraction
    })
  })
  return { ids, fractions, total, shaded, score: total ? (100 * shaded) / total : null }
}

type SearchTerm = { zone: number; weight: number; masks: CoverageMask[]; prefix: CoverageMask[] }

// Missions optimize the trailing district only, breaking ties by its weakest zone.
export function optimize(
  s: Scenario,
  frames: Frame[],
  site: Campus = campus,
  balancedFrom?: number,
): SearchResult {
  const impossible: SearchResult = { ids: [], tested: 0, error: 'constraints' }
  const k = s.budget
  const available = site.candidates.filter((c) => !s.banned.includes(c.id))
  const required = available.filter((c) => s.locked.includes(c.id))
  if (required.length !== s.locked.length || required.length > k || k > available.length) return impossible

  // A fixed prefix and lexicographic traversal settle any remaining ties by ID.
  const options = available.filter((c) => !s.locked.includes(c.id))
  options.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const candidates = required.concat(options)
  const terms: SearchTerm[] = []
  const first = balancedFrom ?? 0
  const balance =
    balancedFrom === undefined
      ? undefined
      : {
          totals: new Float64Array(site.zones.length - first),
          shaded: new Float64Array(site.zones.length - first),
        }
  for (const frame of frames) {
    const observation = activeObservation(s, frame)
    if (!observation) continue
    frame.base.forEach((base, z) => {
      if (z < first) return
      const weight = observation.students[z] * observation.minutes
      if (!weight) return
      const zone = z - first
      if (balance) balance.totals[zone] += weight
      // A common scale keeps comparisons integral on the equal-area campus grid.
      terms.push({
        zone,
        weight: (weight * cells(site.zones[first])) / cells(site.zones[z]),
        masks: candidates.map((c) => frame.masks[c.id][z]),
        prefix: [base, ...Array.from({ length: k }, () => new Uint32Array(base.length))],
      })
    })
  }
  if (!terms.length && !balance) return { ids: [], tested: 0, error: 'weights' }

  const selected = new Uint32Array(k)
  const best = new Uint32Array(k)
  const minSquared = site.minDistance ** 2
  let maximum = -1
  let bestMinimum = -1
  let tested = 0

  function visit(start: number, depth: number) {
    if (depth === k) {
      let score = 0
      balance?.shaded.fill(0)
      for (let t = 0; t < terms.length; t++) {
        const term = terms[t]
        const union = term.prefix[depth]
        let count = 0
        for (let word = 0; word < union.length; word++) count += popcount(union[word])
        const contribution = term.weight * count
        score += contribution
        if (balance) balance.shaded[term.zone] += contribution
      }
      tested++
      if (score < maximum) return
      let minimum = Infinity
      if (balance) {
        const { totals, shaded } = balance
        for (let z = 0; z < totals.length; z++) {
          minimum = Math.min(minimum, totals[z] ? shaded[z] / totals[z] : 0)
        }
      }
      if (score > maximum || minimum > bestMinimum) {
        maximum = score
        bestMinimum = minimum
        best.set(selected)
      }
      return
    }

    const last = depth < required.length ? start : candidates.length - (k - depth)
    candidate: for (let i = start; i <= last; i++) {
      const point = candidates[i]
      for (let j = 0; j < depth; j++) {
        const other = candidates[selected[j]]
        if ((point.e - other.e) ** 2 + (point.n - other.n) ** 2 < minSquared) continue candidate
      }
      selected[depth] = i
      // Siblings reuse the next depth's buffer; the parent and source masks stay intact.
      for (let t = 0; t < terms.length; t++) {
        const { prefix, masks } = terms[t]
        const parent = prefix[depth]
        const next = prefix[depth + 1]
        const mask = masks[i]
        for (let word = 0; word < parent.length; word++) next[word] = parent[word] | mask[word]
      }
      visit(i + 1, depth + 1)
    }
  }

  visit(0, 0)
  if (!tested) return impossible
  return { tested, ids: Array.from(best, (i) => candidates[i].id).sort() }
}
