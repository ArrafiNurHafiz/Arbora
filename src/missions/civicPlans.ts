import { streets } from '../maps/streets'

type Vehicle = { x: number; n: number; length: number; color: number; kind: 'ambulance' | 'coach' | 'truck' }
type Plan = {
  roads: (typeof streets)[number]
  parking: Vehicle[]
  people: [number, number, number][]
  benches: [number, number][]
  beds: [number, number, number][]
}

// Local metres, north up. Both renderers share the same curbs, parking and gathering places.
export const civicPlans: Record<number, Plan> = {
  6: {
    roads: streets[6],
    parking: [{ x: 24, n: 15.1, length: 5.6, color: 0xfff9ec, kind: 'ambulance' }],
    people: [[19, 14.8, 0x229a91], [20, 15.2, 0xfff9ec], [37, 30.1, 0x297784], [38, 30.5, 0xffae36]],
    benches: [[22, 33.8], [38, 33.8], [22, 28.4], [38, 28.4]],
    beds: [[21, 17.9, 5], [39, 17.9, 5], [23, 45, 7], [37, 45, 7], [51, 6, 9]],
  },
  7: {
    roads: streets[7],
    parking: [
      { x: 39, n: 12.95, length: 9.6, color: 0xe66043, kind: 'coach' },
      { x: 21, n: 32.05, length: 9.6, color: 0x1d9889, kind: 'coach' },
    ],
    people: [[38, 19.2, 0xe66043], [39.2, 19.25, 0xffae36], [22, 34.9, 0xffae36], [25, 35.1, 0x24747a]],
    benches: [[20, 44.4], [25, 44.4], [35, 44.4], [40, 44.4]],
    beds: [[21, 2, 6], [39, 2, 6], [52.5, 24, 8]],
  },
  8: {
    roads: streets[8],
    parking: [{ x: 22, n: 30.6, length: 5.8, color: 0xffac35, kind: 'truck' }],
    people: [[26.8, 29.8, 0xffae36], [27.5, 30.8, 0xe66043], [40, 19.4, 0xffae36]],
    benches: [[20, 44], [40, 44]],
    beds: [[21, 2, 6], [39, 2, 6], [30, 45, 10]],
  },
  9: {
    roads: streets[9],
    parking: [],
    people: [[23, 16, 0xe66043], [24, 16.3, 0xffae36], [36.8, 14, 0x24747a], [20, 33.1, 0xe66043], [31, 44.4, 0x24747a]],
    benches: [[20.6, 17.6], [39.4, 17.6], [20.6, 12.5], [39.4, 12.5]],
    beds: [[30, 2, 10], [21, 45, 6], [39, 45, 6], [52, 2, 8]],
  },
}

export const containers = [
  [33, 28.6, 0xc05838], [40, 28.6, 0x287f87], [33, 32.5, 0x42878b], [40, 32.5, 0xe49b32],
]
