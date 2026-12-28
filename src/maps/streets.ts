import type { Batch } from './Details'

export type DistrictOrigin = { index: number; e: number; n: number }
export type Trip = { kind: 'bus' | 'car' | 'scooter'; from: number; to: number; lane: number }
interface Road {
  west: number
  east: number
  n: number
  width: number
  crossing: number
  traffic: Trip[]
}

// Metres relative to each plinth. Eastbound traffic uses the northern lane.
export const streets: Record<number, Road[]> = {
  0: [
    {
      west: 0.3,
      east: 59.7,
      n: 43.45,
      width: 2.86,
      crossing: 43.7,
      traffic: [
        { kind: 'car', from: 23, to: 37.6, lane: 0 },
        { kind: 'scooter', from: 16, to: 31, lane: 0 },
      ],
    },
  ],
  2: [
    {
      west: 9,
      east: 59.5,
      n: 13.2,
      width: 8.2,
      crossing: 32,
      traffic: [
        { kind: 'bus', from: 51.5, to: 41, lane: -1.85 },
        { kind: 'scooter', from: 58, to: 48.5, lane: -1.8 },
        { kind: 'car', from: 13, to: 25.7, lane: 1.82 },
      ],
    },
    {
      west: 0.5,
      east: 49,
      n: 29.4,
      width: 8.2,
      crossing: 27,
      traffic: [
        { kind: 'car', from: 45, to: 33.4, lane: -1.82 },
        { kind: 'scooter', from: 9, to: 21.5, lane: 1.95 },
        { kind: 'car', from: 3, to: 16.1, lane: 1.82 },
      ],
    },
  ],
  4: [
    {
      west: 36.9,
      east: 59.7,
      n: 15.55,
      width: 5.6,
      crossing: 42,
      traffic: [{ kind: 'scooter', from: 57.8, to: 46.9, lane: -1 }],
    },
  ],
  6: [
    {
      west: 14.4, east: 59.7, n: 12, width: 3.5, crossing: 32,
      traffic: [{ kind: 'car', from: 40, to: 56.5, lane: 0 }],
    },
  ],
  7: [
    {
      west: 13.4, east: 46.6, n: 14.5, width: 6.8, crossing: 30,
      traffic: [{ kind: 'bus', from: 18.5, to: 21.5, lane: 1.55 }],
    },
    {
      west: 13.4, east: 46.6, n: 30.5, width: 6.8, crossing: 30,
      traffic: [{ kind: 'bus', from: 41.5, to: 38.5, lane: -1.55 }],
    },
  ],
  8: [
    {
      west: 14.4, east: 45.6, n: 15, width: 6.6, crossing: 33,
      traffic: [
        { kind: 'car', from: 17, to: 27, lane: 1.5 },
        { kind: 'scooter', from: 44, to: 38, lane: -1.5 },
      ],
    },
  ],
  9: [
    {
      west: 14.4, east: 59.7, n: 28.75, width: 5.2, crossing: 30,
      traffic: [
        { kind: 'bus', from: 19.5, to: 21, lane: 1.15 },
        { kind: 'car', from: 56, to: 36, lane: -1.27 },
      ],
    },
  ],
}

export function road(g: Batch, { west, east, n, width, crossing }: Road) {
  const x = (east + west) / 2,
    length = east - west,
    oneWay = width < 4,
    ivory = 0xfff4db,
    mango = 0xffbf44
  g.box(0x657774, x, n, 0, length, width, 0.035)
  for (const sign of [-1, 1]) {
    g.box(0xd0c2a7, x, n + sign * (width / 2 - 0.11), 0.05, length, 0.22, 0)
    g.box(ivory, x, n + sign * (width / 2 - 0.38), 0.047, length, 0.1, 0)
    if (oneWay && sign < 0) continue
    const lane = n + (oneWay ? 0 : sign * (width / 4 - 0.16))
    g.box(ivory, crossing - sign * 3.4, lane, 0.05, 0.24, (oneWay ? width : width / 2) - 0.9, 0)
    const arrow = crossing - sign * 8.5
    if (arrow > west + 1.5 && arrow < east - 1.5) {
      g.box(ivory, arrow, lane, 0.05, 1.48, 0.22, 0)
      g.face(
        ivory,
        [arrow + sign * 1.46, lane, 0.05],
        [arrow + sign * 0.51, lane + sign * 0.56, 0.05],
        [arrow + sign * 0.51, lane - sign * 0.56, 0.05],
      )
    }
  }
  if (!oneWay) {
    for (let e = west + 2; e < east - 1.2; e += 4) {
      if (Math.abs(e - crossing) > 3.5) g.box(mango, e, n, 0.046, 2.4, 0.14, 0)
    }
  }
  const bars = Math.round((width - 0.7) / 0.82)
  for (let i = 0; i < bars; i++) g.box(ivory, crossing, n + (i - (bars - 1) / 2) * 0.82, 0.058, 4.4, 0.44, 0)
  for (const side of [-1, 1]) {
    const edge = n + side * (width / 2 + 0.47)
    g.box(0xe5d5b2, crossing, edge, 0.039, 4.6, 0.98, 0)
    g.box(mango, crossing, edge, 0.054, 4.4, 0.35, 0)
  }
}
