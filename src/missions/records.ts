import type { Lang, Text } from '../ui/state'
import { downloadJSON } from '../ui/download'
import { grade, type Rating } from './progress'
import type { Candidate, TreeProfile, Observation } from '../engine/model'
import { makeWorld } from './world'
import { objectiveFor } from './districts'
import type { Challenge, Copy, World } from './types'

export type Entries = {
  district: World['active']['name']
  challenge?: Challenge
  objective?: Challenge
  cityBefore: number
  exposureSheltered?: number[]
  event?: Copy
  budget: number
  zoneNames: Copy[]
  beforeScore: number
  newShadedPersonMinutes: number
  achievement: Rating['achievement']
  localScheduleShade: number
  date: string
  profile: TreeProfile
  observations: Observation[]
  trees: Candidate[]
  target: number
  stars: number
  score: number
  zones: number[]
  city: number
  additionalPersonMinutes: number
}[]
export const number = (value: number, lang: Lang, decimal = 2) =>
  value.toLocaleString(lang, { maximumFractionDigits: decimal })
export function records(completed: string[][], challenge = false): Entries {
  return completed.map((ids, index) => {
    const world = makeWorld(index, completed, challenge)
    const { active: d } = world
    const { stars, score, zones, minutes, city, local, achievement, base, exposureSheltered } = grade(
      world,
      ids,
    )
    return {
      district: d.name,
      challenge: d.challenge,
      objective: d.challenge ? undefined : d.objective,
      event: objectiveFor(d) && d.task,
      cityBefore: base.city,
      exposureSheltered,
      budget: d.budget,
      zoneNames: d.zoneNames,
      beforeScore: base.score,
      newShadedPersonMinutes: minutes - base.minutes,
      achievement,
      localScheduleShade: local,
      date: d.date,
      profile: world.profile,
      observations: d.observations,
      trees: d.site.candidates.filter((c) => ids.includes(c.id)),
      target: d.target,
      stars,
      score,
      zones,
      city,
      additionalPersonMinutes: minutes,
    }
  })
}
export function saveNotes(entries: Entries, world: World, t: Text) {
  const data = {
    version: 1,
    synthetic: true,
    mode: world.active.challenge ? 'challenge' : 'standard',
    reference: 'Yogyakarta, Asia/Jakarta',
    model: t(
      '0.5 m grid, opaque horizontal disks and building hulls. Weighted person-time. Illustrative growth only. Each entry is a separate date, not cumulative.',
      'Grid 0,5 m, tajuk berupa cakram mendatar opak dan bayangan gedung. Dibobot menurut waktu orang. Pertumbuhan hanya ilustrasi. Setiap entri memakai tanggal tersendiri, bukan akumulasi.',
    ),
    districts: entries,
    stars: entries.reduce((n, d) => n + d.stars, 0),
    current: {
      date: world.active.date,
      observations: world.scenario.observations,
      sampling: t(
        'All districts use this date and these shared morning, noon and afternoon times. Mission scores are not summed. For each observation, exposureSheltered is the percentage of previously exposed person-time shaded by the final planting across 30 zones.',
        'Semua kawasan memakai tanggal serta jam pagi, siang, dan sore yang sama. Skor misi tidak dijumlahkan. Pada tiap pengamatan, exposureSheltered adalah persentase waktu orang yang sebelumnya terpapar dan kini dinaungi penanaman terakhir di 30 zona.',
      ),
      sites: world.site.zones,
      buildings: world.site.buildings,
      trees: [...world.previous, ...entries.at(-1)!.trees.map((c) => ({ ...c, profile: world.profile }))],
    },
  }
  downloadJSON(world.active.challenge ? 'arbora-challenges.json' : 'arbora-field-notes.json', data)
}
