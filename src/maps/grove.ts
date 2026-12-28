import type { Species } from '../plants/catalog'
import { forms } from '../plants/forms'
import { Batch, type Vertex } from './Details'
const tau = Math.PI * 2

function offset([e, n, h]: Vertex, a: number, d: number, rise: number): Vertex {
  return [e + d * Math.cos(a), n + d * Math.sin(a), h + rise]
}

// The two meshes share branch directions. Only the stem stretches with height;
// foliage is measured in radii about the shade model's canopy centre.
function specimen(seed: number, species: Species) {
  const { palette: greens, depth: fullness, rings } = forms[species]
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const stem = new Batch(),
    crown = new Batch()
  const origin: Vertex = [0, 0, 0]
  const lean = random() * tau
  const fork = offset(origin, lean, 0.043, 0.44)
  const bend = offset(origin, lean + 2.3, 0.018, 0.18)
  const leader = offset(origin, lean + 1.8, 0.11, 0.99)

  // Alternating projecting ribs become buttress roots, then fade into the bole.
  const ribs = Array.from({ length: 10 }, (_, i) => {
    const a = (i * tau) / 10,
      root = i % 2 === 0
    return [
      offset(origin, a, root ? 0.21 + random() * 0.07 : 0.084, -0.004),
      offset(origin, a + 0.07, root ? 0.13 : 0.08, 0.049),
      offset(bend, a + 0.13, root ? 0.089 : 0.074, 0),
      offset(fork, a + 0.06, 0.064, 0),
      offset(leader, a, 0.022, 0),
    ]
  })
  ribs.forEach((rib, i) => {
    const next = ribs[(i + 1) % ribs.length]
    const bark = i % 2 ? 0x875237 : 0x9d6840
    for (let j = 0; j < rib.length - 1; j++)
      stem.face(bark, rib[j], next[j], next[j + 1], rib[j + 1], j ? 0.88 : 0.5, 1)
  })

  function leaf(base: Vertex, angle: number, length: number, color: number) {
    const rise = length * (random() * 0.88 - 0.32)
    const tip = offset(base, angle, length, rise)
    const mid = offset(base, angle, length * 0.46, rise * 0.46)
    const ridge: Vertex = [mid[0], mid[1], mid[2] + length * 0.21]
    const width = length * (0.21 + random() * 0.12)
    const left = offset(mid, angle + Math.PI / 2, width, 0)
    const right = offset(mid, angle - Math.PI / 2, width, 0)
    crown.face(color, base, right, ridge, undefined, 0.68, 1.08)
    crown.face(color, ridge, right, tip, undefined, 1, 1.16)
    crown.face(color, base, ridge, left, undefined, 0.72, 0.91)
    crown.face(color, left, ridge, tip, undefined, 0.92, 1.04)
  }

  // A scalloped fan of foliage: shadowed skirt, broken rim, sunward planes
  // and three sprays of folded leaves growing out of the upper shoulders.
  function fan(center: Vertex, angle: number, size: number, tone: number) {
    const depth = size * (0.65 + random() * 0.32) * fullness
    const base = offset(center, angle, -size * 0.24, -depth)
    const peak = offset(center, angle + 0.8, size * 0.24, depth * 0.91)
    const rim = Array.from({ length: 9 }, (_, i) => {
      const a = angle + ((i + random() * 0.39) * tau) / 9
      const reach = size * (0.8 + random() * 0.33)
      const edge = offset(center, a, reach, (random() - 0.48) * depth * 0.48)
      const shoulder = offset(center, a + 0.16, reach * 0.68, depth * (0.45 + random() * 0.35))
      if (i % 3 === 0) {
        for (let j = -1; j <= 1; j++) {
          const bright = Math.min(7, tone + 1 + Math.floor(random() * 2.25))
          leaf(shoulder, a + j * 0.72, (0.093 + size * 0.33) * (0.71 + random() * 0.49), greens[bright])
        }
      }
      return { edge, shoulder }
    })
    rim.forEach(({ edge, shoulder }, i) => {
      const next = rim[(i + 1) % rim.length]
      const value = tone + (random() < 0.34 ? 1 : 0)
      crown.face(greens[Math.max(0, tone - 2)], next.edge, edge, base, undefined, 0.91, 0.58)
      crown.face(greens[value], edge, next.edge, next.shoulder, shoulder, 0.66, 1.02)
      crown.face(greens[value + 1], shoulder, next.shoulder, peak, undefined, 0.88, 1.08)
    })
  }

  function bough(center: Vertex, a: number, size: number, tone: number) {
    fan(center, a, size, tone)
    for (const side of [-1, 1]) {
      const direction = a + side * (0.54 + random() * 0.78)
      const tuft = offset(center, direction, size * 0.76, size * (random() * 0.74 - 0.33))
      fan(tuft, direction, size * (0.43 + random() * 0.18), tone)
    }
  }

  if (species !== 'generic') {
    // Keep tier branches in crown coordinates so gaps between tiers stay aligned at any height.
    stem.rod(0x895436, fork, [0, 0, 1], 0.052, 0.031)
    const bottom = Math.min(-0.04, rings[0][2])
    crown.rod(0x895436, [0, 0, bottom], [0, 0, rings[rings.length - 1][2]], 0.044, 0.016)
    for (const [count, reach, lift, size, tone] of rings) {
      const phase = random() * tau
      for (let i = 0; i < count; i++) {
        const a = phase + ((i + random() * 0.17) * tau) / count
        const tuft = offset(origin, a, reach, lift + (random() - 0.5) * 0.09)
        if (reach) crown.rod(0x855134, [0, 0, lift], tuft, 0.027, 0.01, 5)
        bough(tuft, a, size * (0.91 + random() * 0.12), tone)
      }
    }
    return { stem: stem.finish(), crown: crown.finish() }
  }

  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5 + random() * 0.23
    const elbow = offset(origin, a, 0.27 + random() * 0.074, 0.58 + random() * 0.08)
    stem.rod(0x895436, fork, elbow, 0.053, 0.035, 6)
    for (const side of [-1, 1]) {
      const azimuth = a + side * (0.23 + random() * 0.16)
      const low = offset(origin, azimuth, 0.55 + random() * 0.104, -0.2 + random() * 0.28)
      stem.rod(0x855134, elbow, [low[0], low[1], 0.94 + low[2] * 0.53], 0.035, 0.012, 5)
      bough(low, azimuth, 0.31 + random() * 0.086, low[2] < -0.08 ? 1 : 2)
    }
    const high = offset(origin, a + 0.48, 0.29 + random() * 0.145, 0.23 + random() * 0.2)
    stem.rod(0x764b32, elbow, [high[0], high[1], 1.15], 0.031, 0.01, 5)
    bough(high, a + 0.48, 0.37 + random() * 0.085, high[2] < 0.32 ? 3 : 4)
  }
  bough([leader[0], leader[1], 0.58], lean, 0.414, 5)
  return { stem: stem.finish(), crown: crown.finish() }
}

export function grove(species: Species = 'generic') {
  const contact = new Batch(true)
  contact.shade(0, 0, 0.012, 0.36, 0.32, 0.37)
  contact.shade(0, 0, 0.013, 0.19, 0.2, 0.52)
  return { shade: contact.finish(), forms: [127, 37519, 81049].map((seed) => specimen(seed, species)) }
}
