import { campus } from '../engine/model'
import type { Text } from '../ui/state'
import type { SchoolSchedule } from './schoolSchedule'

export function classmates(schedule: SchoolSchedule) {
  return [schedule.gate, schedule.court, schedule.north].flatMap((count, zone) => (count ? [zone] : []))
}
export function friendSpot(zone: number) {
  const strip = campus.zones[zone]
  return { e: strip.e + 7.5, n: strip.n + 2.8 }
}
export function richestShade(coverage: number[]) {
  const max = Math.max(...coverage)
  return max > 0 ? coverage.flatMap((value, i) => (value === max ? [i] : [])) : []
}
export const friends = [
  ['Bayu', 'Citra'],
  ['Rani', 'Bima'],
  ['Dita', 'Arga'],
]

// Each exchange is one question and an answer. These are scripted characters,
// not reports from real students or predictions about local conditions.
export function exchanges(zone: number, t: Text) {
  switch (zone) {
    case 0:
      return [
        t('Race you to the gate?', 'Balapan ke gerbang, yuk?'),
        t('Only if we walk at the crossing!', 'Tapi di zebra cross kita jalan, ya!'),
        t('Did you bring the seedlings?', 'Bibitnya sudah dibawa?'),
        t('Yes! Where should we plant them?', 'Sudah! Kita tanam di mana, ya?'),
      ]
    case 1:
      return [
        t('What’s for lunch?', 'Makan apa hari ini?'),
        t('Soto! Come sit with us.', 'Soto! Sini, duduk bareng.'),
        t('Basketball after lunch?', 'Main basket habis makan?'),
        t('Sure, I’ll get the ball.', 'Ayo, aku ambil bolanya.'),
      ]
    default:
      return [
        t('Can you see my bus?', 'Busku sudah kelihatan?'),
        t('Not yet. Let’s wait here.', 'Belum. Kita tunggu di sini, yuk.'),
        t('Did that shadow move?', 'Bayangannya pindah, ya?'),
        t('Look at the sun’s direction!', 'Coba lihat arah mataharinya!'),
      ]
  }
}
