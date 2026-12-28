import type { Vertex } from '../maps/Details'
import { road } from '../maps/streets'
import { vehicle } from '../maps/vehicles'
import { civicPlans, containers } from './civicPlans'
import { type Diorama, coral, glass, ivory, jade, mango, slate, teal, timber } from './districtKit'

function hospital(m: Diorama) {
  const { solid: s, ground: g } = m
  // Ambulance canopy, illuminated wayfinding cross and tactile route to the wards.
  for (const x of [15, 17.3]) {
    for (const n of [10, 14]) s.box(jade, x, n, 0, 0.18, 0.18, 3.5)
  }
  s.box(teal, 16, 12, 3.5, 4.4, 5.4, 0.36)
  s.box(ivory, 16, 12, 3.86, 2.7, 0.8, 0.12)
  s.box(ivory, 16, 12, 3.86, 0.8, 2.7, 0.14)
  m.path(30, 16.9, 24, 5.7)
  g.box(0xce913c, 30, 16.3, 0.045, 26, 0.49, 0)
  for (let j = 0; j < 3; j++) g.box(mango, 30, 16.15 + j * 0.15, 0.052, 26, 0.08, 0)
  // Two sheltered seating courts around a lotus pond.
  m.path(30, 31, 24, 9)
  for (const x of [22, 38]) m.oval(0xc99c6a, x, 31, 3.5, 3.5, 0.046, 0.94)
  m.oval(0x799e4d, 30, 31, 6.5, 4.25, 0.059)
  m.oval(ivory, 30, 31, 5.76, 3.55, 0.069)
  m.oval(0x55adad, 30, 31, 5.45, 3.27, 0.079)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = 30 + side * (2 + j), n = 31 + side * (j % 2 ? 1.3 : 0.5)
      m.oval(0x6e9942, x, n, 0.62, 0.48, 0.091)
      s.rod(j % 2 ? ivory : 0xf39f8e, [x, n, 0.09], [x, n, 0.4], 0.12, 0.31, 6)
    }
  }
  for (let i = -5; i <= 5; i++) s.box(timber, 30, 31 + i * 0.65, 0.09, 2.2, 0.58, 0.18)
}

function terminal(m: Diorama) {
  const { solid: s, ground: g } = m
  for (const n of [19, 35]) {
    m.path(30, n, 24, 1.8)
    for (let j = 0; j < 34; j++) g.box(mango, 18.45 + j * 0.7, n - 0.6, 0.044, 0.54, 0.25, 0)
    for (const x of [16, 44]) {
      // Route totems: bus pictogram and colored platform band.
      s.box(jade, x, n, 0, 0.16, 0.16, 2.55)
      s.box(n === 19 ? teal : coral, x, n, 2.4, 2.3, 0.24, 1.86)
      s.box(ivory, x, n - 0.13, 2.85, 1.54, 0.05, 1.07)
      s.box(jade, x, n - 0.16, 3.17, 1.31, 0.05, 0.49)
      for (const dx of [-0.5, 0.5]) s.box(jade, x + dx, n - 0.16, 2.69, 0.24, 0.07, 0.31)
    }
  }
  // Ticket windows and sheltered seating north of departures.
  for (const x of [22.5, 37.5]) {
    for (const side of [-1, 1]) s.box(jade, x + side * 4, 45.1, 0, 0.21, 0.21, 3)
    s.box(jade, x, 45, 2.89, 9.4, 3, 0.18)
    for (let i = -4; i <= 4; i++) s.box(i % 2 ? teal : 0x6dc0be, x + i, 45, 3.07, 0.96, 3, 0.16)
  }
  for (const x of [49, 52.5, 56]) {
    s.box(mango, x, 20.2, 0, 2.2, 1.26, 2.24)
    s.box(glass, x, 19.54, 0.98, 1.74, 0.11, 1.05)
    s.box(jade, x, 20.2, 2.24, 2.51, 1.66, 0.21)
  }
}

function industrial(m: Diorama) {
  const { solid: s, ground: g } = m
  m.path(30, 30.6, 24, 8.6, 0xb8b6a5)
  for (let i = 0; i < 2; i++) {
    const x = 5.3 + 5.5 * i
    s.rod(slate, [x, 24.5, 0], [x, 24.5, 0.5], 2.44, 2.44, 16)
    s.rod(ivory, [x, 24.5, 0.5], [x, 24.5, 5.8], 2.13, 2.13, 16)
    for (const h of [1, 4.7]) s.rod(coral, [x, 24.5, h], [x, 24.5, h + 0.55], 2.18, 2.18, 16)
    s.rod(0xa9b9b3, [x, 24.5, 5.8], [x, 24.5, 6.55], 2.13, 0.74, 16)
    s.rod(jade, [x, 24.5, 6.55], [x, 24.5, 6.8], 0.74, 0.74, 12)
  }
  for (const [x, n, color] of containers) {
    s.box(color, x, n, 0.08, 6, 2.66, 2.55)
    for (let j = -6; j <= 6; j++) s.box(color, x + j * 0.45, n, 0.12, 0.15, 2.76, 2.6)
    for (const side of [-1, 1]) s.box(ivory, x - 3.02, n + side * 0.71, 0.17, 0.09, 0.09, 2.34)
  }
  // Chevron apron and the striped overhead clearance bar at the truck gate.
  for (let i = 0; i < 9; i++) {
    const x = 18.4 + i * 1.1
    for (const n of [27.2, 33.3])
      g.face(mango, [x, n, 0.05], [x + 0.6, n, 0.05], [x + 1.1, n + 0.9, 0.05], [x + 0.5, n + 0.9, 0.05])
  }
  for (const n of [11.45, 18.55]) s.box(jade, 15.3, n, 0, 0.36, 0.36, 4.33)
  for (let i = -5; i <= 5; i++) s.box(i % 2 ? mango : jade, 15.3, 15 + i * 0.7, 4.31, 0.39, 0.7, 0.46)
}

function metropolis(m: Diorama) {
  const { solid: s } = m
  m.path(30, 15, 24, 9)
  for (const r of [4, 6.2, 8.4]) m.oval(0xc88347, 30, 15, r, r * 0.51, 0.05, 0.95)
  // A pair of bronze arcs encircling the civic plaza's reflecting basin.
  s.rod(ivory, [30, 15, 0], [30, 15, 0.46], 3.55, 3.72, 32)
  s.rod(0x49b7bb, [30, 15, 0.46], [30, 15, 0.49], 3.32, 3.32, 32)
  for (const side of [-1, 1]) {
    const arc = (i: number): Vertex => {
      const a = i * Math.PI / 9
      return [30 + 2.75 * Math.cos(a), 15 + side * 1.45 * Math.sin(a), 0.46 + 5.7 * Math.sin(a)]
    }
    for (let i = 0; i < 9; i++) s.rod(side < 0 ? mango : 0xcd7437, arc(i), arc(i + 1), 0.32, 0.32, 6)
  }
  s.rod(0xfcb23c, [30, 15, 2.5], [30, 15, 3.25], 0.95, 0.95, 12)
  // Bus shelters, platform and a palm-lined waterfront promenade.
  m.path(30, 33.7, 24, 3.98)
  for (const x of [23, 37]) {
    for (const side of [-1, 1]) s.box(jade, x + side * 3, 34.8, 0, 0.21, 0.21, 2.9)
    s.box(jade, x, 34.1, 2.85, 7.7, 2.45, 0.18)
    for (let i = -3; i <= 3; i++) s.box(0x68c3c3, x + i, 34.1, 3.03, 0.88, 2.28, 0.09)
  }
  m.path(30, 45, 26, 4.5, 0x3c9a9c)
  for (let i = -5; i <= 5; i++) s.box(timber, 30, 45 + i * 0.42, 0.046, 4.5, 0.36, 0.13)
  for (const x of [16, 44]) {
    s.rod(timber, [x, 45, 0], [x, 45, 3.8], 0.29, 0.14)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4, dx = Math.cos(a), dy = Math.sin(a)
      const root: Vertex = [x, 45, 3.77], tip: Vertex = [x + 2.2 * dx, 45 + 2.2 * dy, 3.33]
      const mid: Vertex = [x + dx, 45 + dy, 4.4]
      for (const side of [-1, 1]) {
        const edge: Vertex = [x + dx - side * dy * 0.46, 45 + dy + side * dx * 0.46, 4.06]
        if (side > 0) s.face(0x5c9c42, root, mid, tip, edge)
        else s.face(0x42784b, root, edge, tip, mid)
      }
    }
  }
}

export function civicArt(m: Diorama, index: number) {
  const { solid: s } = m
  const plan = civicPlans[index]
  for (const x of [16, 44]) m.ground.box(0xe9dbbb, x, 24, 0.01, 3.8, 42, 0)
  for (const lane of plan.roads) road(m.ground, lane)
  for (const [x, n, count] of plan.beds) m.bed(x, n, count)
  for (const [x, n] of plan.benches) m.bench(x, n)
  for (const [x, n, shirt] of plan.people) m.person(x, n, shirt, x * 1.35)
  for (const { x, n, color, length, kind } of plan.parking) {
    vehicle(s, m.contact, x, n, color, length)
    if (kind === 'ambulance') {
      s.box(teal, x, n, 0.65, length, 1.87, 0.2)
      s.box(teal, x - 0.5, n, 1.72, 1.32, 0.37, 0.04)
      s.box(teal, x - 0.5, n, 1.72, 0.37, 1.32, 0.06)
      s.box(coral, x + 1.5, n, 1.72, 0.26, 1.44, 0.18)
    } else if (kind === 'truck') {
      s.box(jade, x - 0.96, n, 0.84, 3.84, 2.14, 1.7)
      for (let j = 0; j < 8; j++) s.box(teal, x - 2.55 + j * 0.45, n, 1, 0.22, 2.21, 1.58)
    }
  }
  const decorate = [hospital, terminal, industrial, metropolis][index - 6]
  decorate(m)
}
