import type { CoverageMask, Frame, Observation, TreeProfile } from '../engine/model'
import type { LifeClock } from './lifeClock'
export type ComparisonShot = { ids: string[]; canvas: HTMLCanvasElement }
export type ShotPair = [ComparisonShot, ComparisonShot]

export interface MapProps {
  life?: LifeClock
  observations?: Observation[]
  onTalk?: (zone: number) => void
  frame: Frame
  profile: TreeProfile
  profiles?: Record<string, TreeProfile>
  ids: string[]
  locked: string[]
  banned: string[]
  selected: string | null
  focus: number | null
  labels: string[]
  lang: 'en' | 'id'
  onPick: (id: string) => void
  onFocus: (zone: number | null) => void
  intro: boolean
  reduced: boolean
  grow: boolean
  overlay: boolean
  exclusive?: CoverageMask[]
}
