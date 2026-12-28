import type { Campus, Frame, Observation, Point, Scenario, TreeProfile, Candidate } from '../engine/model'
import type { Lang } from '../ui/state'
import type { Quality } from '../maps/quality'
import type { LifeClock } from '../maps/lifeClock'

export type Copy = Record<Lang, string>
export type Challenge = {
  goal: 'day' | 'match' | 'walk' | 'play' | 'fair' | 'tower' | 'route' | 'patients' | 'rush' | 'city' | 'balance'
  label: Copy
  rule: Copy
  blocked: string[]
  clock: number
  efficient: number
  schedule?: number
}
export type District = Point & {
  index: number
  name: Copy
  task: Copy
  zoneNames: Copy[]
  site: Campus
  observations: Observation[]
  date: string
  budget: number
  year: number
  target: number
  objective?: Challenge
  challenge?: Challenge
}
export type Planted = Candidate & { profile: TreeProfile }
export interface World {
  active: District
  districts: District[]
  previous: Planted[]
  profile: TreeProfile
  site: Campus
  scenario: Scenario
  frames: Frame[]
}
export interface MissionMapProps {
  life: LifeClock
  world: World
  frame: Frame
  ids: string[]
  lang: Lang
  quality: Quality
  reduced: boolean
  overview: boolean
  hint: string | null
  onPick: (id: string) => void
  onFallback: () => void
  reset: number
}
