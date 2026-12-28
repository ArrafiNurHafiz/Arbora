import type { Species } from '../plants/catalog'

export type Point = { e: number; n: number }
export type Rect = Point & { width: number; depth: number }
export type Zone = Rect & { id: string }
export type Candidate = Point & { id: string }
export type Building = Rect & { height: number }
export interface Campus {
  width: number
  depth: number
  lat: number
  lng: number
  minDistance: number
  zones: Zone[]
  candidates: Candidate[]
  buildings: Building[]
}
export type Observation = { time: string; students: number[]; minutes: number }
export type TreeProfile = { radius: number; height: number; species?: Species }
export interface Scenario {
  species?: Species
  date: string
  year: number
  budget: number
  goal: 'day' | 'break'
  observations: Observation[]
  manual: string[]
  locked: string[]
  banned: string[]
}
export const campus: Campus = {
  width: 60,
  depth: 48,
  lat: -7.8,
  lng: 110.37,
  minDistance: 4,
  zones: ['G', 'K', 'J'].map((id, i) => ({ id, e: 18, n: 4 + i * 16, width: 24, depth: 4 })),
  candidates: ['G', 'K', 'J'].flatMap((prefix, i) =>
    Array.from({ length: 6 }, (_, j) => ({ id: prefix + (j + 1), e: 20 + j * 4, n: 9 + i * 16 })),
  ),
  buildings: [4, 46].map((e) => ({ e, n: 13, width: 10, depth: 19, height: 8 })),
}
export const initial: Scenario = {
  date: '2026-06-21',
  year: 10,
  budget: 5,
  goal: 'day',
  observations: ['07:00', '12:00', '15:00'].map((time, i) => ({
    time,
    minutes: 30,
    students: [0, 1, 2].map((j) => (j === i ? 60 : 20)),
  })),
  manual: ['K1', 'K2', 'K3', 'K4', 'K5'],
  locked: [],
  banned: [],
}
export type Sun = { azimuth: number; altitude: number }
export type CoverageMask = Uint32Array
export interface Frame {
  time: string
  sun: Sun
  buildings: Point[][]
  shadows: Record<string, Point>
  base: CoverageMask[]
  // Building-only baseline when base also includes trees from earlier districts.
  buildingCells?: number[]
  masks: Record<string, CoverageMask[]>
}
export type PlanResult = {
  ids: string[]
  score: number | null
  fractions: number[][]
  total: number
  shaded: number
}
export type SearchResult = { ids: string[]; tested: number; error?: 'weights' | 'constraints' }
