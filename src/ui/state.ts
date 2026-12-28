import { campus, initial, type Scenario } from '../engine/model'
import { isSpecies } from '../plants/catalog'
export type Lang = 'en' | 'id'
export type Text = (en: string, id: string) => string
export type Session = { version: 1; scenario: Scenario; lang: Lang; time: string; started: boolean }
export const key = 'arbora.school'
export const empty: Session = { version: 1, scenario: initial, lang: 'en', time: '12:00', started: false }
export const names = { en: ['Gate', 'Canteen', 'Pick-up'], id: ['Gerbang', 'Kantin', 'Area jemput'] }
export const percent = (v: number | null, lang: Lang) =>
  v === null ? '—' : v.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'
export const delta = (v: number, lang: Lang) =>
  `${v > 0 ? '+' : ''}${v.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${lang === 'id' ? 'poin persentase' : 'pp'}`
export function wellSpaced(ids: string[]) {
  const list = campus.candidates.filter((c) => ids.includes(c.id))
  return list.every((a, i) =>
    list.every((b, j) => j >= i || Math.hypot(a.e - b.e, a.n - b.n) >= campus.minDistance),
  )
}
function isSiteList(v: unknown): v is string[] {
  return (
    Array.isArray(v) &&
    new Set(v).size === v.length &&
    v.every((id) => campus.candidates.some((c) => c.id === id))
  )
}
const amount = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1e6
export function valid(value: unknown): value is Scenario {
  if (!value || typeof value !== 'object') return false
  const s = value as Scenario
  if (
    typeof s.date !== 'string' ||
    ('species' in s && !isSpecies(s.species)) ||
    Object.keys(s).some((field) => field !== 'species' && !Object.hasOwn(initial, field))
  )
    return false
  const date = new Date(s.date + 'T00:00:00Z')
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(s.date) &&
    s.date >= '0001-01-01' &&
    Number.isFinite(date.valueOf()) &&
    date.toISOString().startsWith(s.date) &&
    Number.isInteger(s.year) &&
    s.year >= 1 &&
    s.year <= 10 &&
    Number.isInteger(s.budget) &&
    s.budget >= 1 &&
    s.budget <= 5 &&
    (s.goal === 'day' || s.goal === 'break') &&
    isSiteList(s.manual) &&
    s.manual.length <= 5 &&
    wellSpaced(s.manual) &&
    isSiteList(s.locked) &&
    isSiteList(s.banned) &&
    s.locked.every((id) => s.manual.includes(id)) &&
    !s.banned.some((id) => s.manual.includes(id)) &&
    Array.isArray(s.observations) &&
    s.observations.length === 3 &&
    s.observations.every(
      (o, i) =>
        o?.time === initial.observations[i].time &&
        Object.keys(o).length === 3 &&
        amount(o.minutes) &&
        Array.isArray(o.students) &&
        o.students.length === 3 &&
        o.students.every(amount),
    )
  )
}
export function decode(raw: string): Session | null {
  try {
    const data = JSON.parse(raw)
    if (
      data?.version === 1 &&
      Object.keys(data).length === 5 &&
      typeof data.time === 'string' &&
      valid(data.scenario) &&
      ['en', 'id'].includes(data.lang) &&
      typeof data.started === 'boolean' &&
      /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(data.time)
    )
      return data
  } catch {
    return null
  }
  return null
}
export function load() {
  try {
    return decode(localStorage.getItem(key) ?? '') ?? empty
  } catch {
    return empty
  }
}
