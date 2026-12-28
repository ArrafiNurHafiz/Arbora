import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three'
import { campus } from '../engine/model'

// Construction coordinates are [east, north, elevation] throughout. Convert to
// Three's right-handed, Y-up space once, when writing the vertex stream.
export type Vertex = [number, number, number]
const tau = Math.PI * 2
const pigment = new Color()

export class Batch {
  private xyz: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private readonly alpha: boolean

  constructor(alpha = false) {
    this.alpha = alpha
  }

  private vertex([e, n, h]: Vertex, value: number) {
    this.xyz.push(e, h, -n)
    const { r, g, b } = pigment
    if (this.alpha) this.colors.push(r, g, b, value)
    else this.colors.push(r * value, g * value, b * value)
  }

  // Faces share indices internally but keep sharp creases at their borders.
  face(color: number, a: Vertex, b: Vertex, c: Vertex, d?: Vertex, near = 1, far = near) {
    const start = this.xyz.length / 3
    pigment.setHex(color)
    this.vertex(a, near)
    this.vertex(b, near)
    this.vertex(c, far)
    this.indices.push(start, start + 1, start + 2)
    if (d) {
      this.vertex(d, far)
      this.indices.push(start, start + 2, start + 3)
    }
  }

  // Centred in plan; height starts at the specified bottom, not the centre.
  box(color: number, e: number, n: number, bottom: number, w: number, d: number, h: number) {
    const l = e - w / 2,
      r = e + w / 2,
      s = n - d / 2,
      t = n + d / 2,
      top = bottom + h
    const a: Vertex = [l, s, top],
      b: Vertex = [r, s, top],
      c: Vertex = [r, t, top],
      f: Vertex = [l, t, top]
    this.face(color, a, b, c, f)
    if (h === 0) return
    const p: Vertex = [l, s, bottom],
      q: Vertex = [r, s, bottom],
      u: Vertex = [r, t, bottom],
      v: Vertex = [l, t, bottom]
    this.face(color, p, q, b, a, 0.78, 1)
    this.face(color, q, u, c, b, 0.78, 1)
    this.face(color, u, v, f, c, 0.78, 1)
    this.face(color, v, p, a, f, 0.78, 1)
    this.face(color, v, u, q, p, 0.67)
  }

  rod(color: number, from: Vertex, to: Vertex, radius: number, tip = radius, sides = 7) {
    const axis = new Vector3().fromArray(to).sub(new Vector3().fromArray(from)).normalize()
    const u = new Vector3(Math.abs(axis.z) > 0.95 ? 1 : 0, 0, 1).cross(axis).normalize()
    const v = new Vector3().crossVectors(axis, u)
    const rim = (p: Vertex, r: number, angle: number): Vertex => {
      const a = Math.cos(angle) * r,
        b = Math.sin(angle) * r
      return [p[0] + a * u.x + b * v.x, p[1] + a * u.y + b * v.y, p[2] + a * u.z + b * v.z]
    }
    let a = rim(from, radius, 0),
      b = rim(to, tip, 0)
    for (let i = 1; i <= sides; i++) {
      const angle = (i * tau) / sides,
        c = rim(from, radius, angle),
        d = rim(to, tip, angle)
      this.face(color, a, c, d, b, 0.83, 1)
      this.face(color, b, d, to)
      this.face(color, c, a, from)
      a = c
      b = d
    }
  }

  // Elliptic falloff for contact shadows; RGBA batch only.
  shade(e: number, n: number, y: number, rx: number, ry: number, strength = 0.38) {
    const point = (i: number, f: number): Vertex => [
      e + rx * f * Math.cos((i * tau) / 12),
      n + ry * f * Math.sin((i * tau) / 12),
      y,
    ]
    for (let i = 0; i < 12; i++) {
      const a = point(i, 0.28),
        b = point(i + 1, 0.28)
      this.face(0x253521, a, b, [e, n, y], undefined, strength)
      this.face(0x253521, b, a, point(i, 1), point(i + 1, 1), strength, 0)
    }
  }

  finish() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.xyz, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, this.alpha ? 4 : 3))
    geometry.setIndex(this.indices)
    if (!this.alpha) geometry.computeVertexNormals()
    return geometry
  }
}

export function addDetails(solid: Batch, ao: Batch) {
  // A local seed makes repeated visits and comparisons identical.
  let seed = 6823
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pick = (colors: number[]) => colors[Math.floor(random() * colors.length)]
  const leaf = [0x477954, 0x609247, 0x36755b, 0x85a844, 0x648f3a, 0x94b54e]
  const stone = [0xc5b594, 0x998e77, 0xd3c6a6]
  const flower = [0xffda57, 0xff7653, 0xffedd1, 0xf7914b]
  const unit = new IcosahedronGeometry(1)
  const facets = unit.getAttribute('position')
  function pebble(color: number, e: number, n: number, y: number, w: number, d: number, h: number) {
    const point = (i: number): Vertex => [
      e + facets.getX(i) * w,
      n + facets.getY(i) * d,
      y + facets.getZ(i) * h,
    ]
    for (let i = 0; i < facets.count; i += 3) {
      const a = point(i),
        b = point(i + 1),
        c = point(i + 2)
      solid.face(
        color,
        a,
        b,
        c,
        undefined,
        0.88 + (0.28 * ((a[2] + b[2]) * 0.5 - y)) / h,
        0.88 + (0.28 * (c[2] - y)) / h,
      )
    }
  }

  function palm(e: number, n: number, height: number, spread: number) {
    const x = e + 0.35,
      y = n - 0.22
    ao.shade(e, n, 0.009, 1.5, 1.3)
    solid.rod(0x95704a, [e, n, 0], [x, y, height], 0.21, 0.11)
    solid.rod(0x778341, [x, y, height - 0.07], [x, y, height + 0.37], 0.21, 0.13)
    // Folded fronds with a raised midrib, cut pinnae and drooping outer tips.
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4,
        c = Math.cos(angle),
        s = Math.sin(angle)
      const length = spread * (0.81 + 0.2 * random()) * (i > 7 ? 0.69 : 1)
      const lift = i > 7 ? 1.05 : 0.22 + random() * 0.64
      const color = pick(leaf)
      function blade(t: number, side: number): Vertex {
        const w = side * length * 0.173 * Math.sin(Math.PI * t) ** 0.62
        return [
          x + c * length * t - s * w,
          y + s * length * t + c * w,
          height + 0.28 + lift * t + 1.95 * t * (1 - t) - 0.94 * t * t - 0.64 * Math.abs(w),
        ]
      }
      for (let k = 0; k < 6; k++) {
        const t = k / 6,
          u = (k + 1) / 6,
          a = blade(t, 0),
          b = blade(u, 0)
        for (const side of [-1, 1]) {
          const p = blade(t + 0.025, side),
            q = blade(u + (k === 5 ? 0 : 0.018), side * 0.78)
          if (side === 1) solid.face(color, a, b, q, p, 1, 0.79)
          else solid.face(color, b, a, p, q, 1.12, 0.92)
        }
      }
    }
  }

  // Folded, lance-shaped foliage. A pale upper ridge catches the morning light.
  function rosette(e: number, n: number, h: number, size: number, angle: number) {
    for (let i = 0; i < 9; i++) {
      const a = angle + i * 2.4,
        c = Math.cos(a),
        s = Math.sin(a)
      const span = size * (0.81 - 0.064 * i),
        rise = size * (0.4 + i * 0.072)
      const base: Vertex = [e, n, h]
      const tip: Vertex = [e + span * c, n + span * s, h + rise]
      const mid: Vertex = [e + span * c * 0.49, n + span * s * 0.49, h + rise * 0.85]
      const edge = (w: number): Vertex => [mid[0] - s * w * size, mid[1] + c * w * size, mid[2] - size * 0.11]
      const tone = i < 4 ? 0x247457 : i < 7 ? 0x5da340 : 0xabbf44
      solid.face(tone, base, edge(-0.15), mid, undefined, 0.6, 1.05)
      solid.face(tone, mid, edge(-0.15), tip, undefined, 1.05, 1.4)
      solid.face(tone, base, mid, edge(0.15), undefined, 0.8, 0.91)
      solid.face(tone, mid, tip, edge(0.15), undefined, 1.16, 0.91)
    }
  }
  function garden(e: number, n: number, w: number, d: number, count: number) {
    const vertical = d > w
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count - 0.5,
        v = (random() - 0.5) * 0.68
      const x = e + (vertical ? v : u) * w,
        y = n + (vertical ? u : v) * d
      const r = 0.38 + random() * 0.59
      ao.shade(x, y, 0.007, 1.85 * r, 1.49 * r, 0.43)
      pebble(pick(leaf), x, y, 0.39 * r, r, r * 0.9, r * (0.63 + random() * 0.43))
      pebble(pick(leaf), x + 0.34, y - 0.29, 0.28 * r, r * 0.61, r * 0.55, r * 0.59)
      if (i % 3 === 0) pebble(pick(stone), x - 0.55, y - 0.26, 0.12, 0.37, 0.28, 0.25)
      if (i % 3 === 1) rosette(x + 0.49, y - 0.24, 0.04, 0.63 + r * 0.55, x + y)
      if (i % 4 === 1) {
        const paint = pick(flower)
        for (let j = 0; j < 4; j++)
          pebble(paint, x + 0.18 + random() * 0.4, y - 0.5 + random() * 0.34, 0.87 * r, 0.125, 0.12, 0.125)
      }
    }
  }

  for (const [e, n, w, d, count] of [
    [2, 7.2, 1.5, 10, 10],
    [1.7, 26, 1.25, 22, 19],
    [2.4, 40.5, 2.4, 7, 9],
    [58.1, 6.2, 1.7, 8, 9],
    [58.35, 22.4, 1.1, 18, 15],
    [57.7, 40.5, 1.9, 9, 11],
    [10, 46, 15, 1.7, 18],
    [27, 46.45, 10, 0.97, 10],
    [48.8, 46, 17.7, 2, 20],
    [9.2, 2, 11, 1.7, 12],
    [49.4, 2, 12, 1.6, 14],
    [6, 11.5, 3, 0.5, 4],
    [12.1, 11.5, 3, 0.5, 4],
    [48, 11.5, 3, 0.5, 4],
    [54.1, 11.5, 3, 0.5, 4],
  ])
    garden(e, n, w, d, count)
  for (const [x, y, h, r] of [
    [3.6, 4.3, 2.8, 2.1],
    [2.2, 35.9, 2.4, 1.8],
    [5.7, 45.6, 3.6, 2.4],
    [12, 45.6, 2.7, 1.94],
    [45.9, 45.2, 2.8, 2.12],
    [55.8, 45.5, 3.35, 2.3],
    [57.3, 35.2, 2.4, 1.85],
    [56.1, 4.1, 3.1, 2.03],
  ])
    palm(x, y, h, r)

  // Low ribbons of flowering ground cover between the planting sites. Keep
  // them below the trunks and clear of both the measured walks and the road.
  const flowers = [0xffb627, 0xff7150, 0xfff0ad]
  for (const zone of campus.zones) {
    const row = campus.candidates.filter((c) => c.id.startsWith(zone.id))
    for (let i = 1; i < row.length; i++) {
      const e = (row[i - 1].e + row[i].e) / 2
      const n = zone.n + zone.depth + 0.7
      ao.shade(e, n, 0.008, 1.21, 0.55, 0.36)
      for (let j = -2; j <= 2; j++) {
        const x = e + j * 0.31, y = n + 0.21 * Math.sin(x * 4)
        const height = 0.26 + 0.2 * random()
        rosette(x, y, 0.012, height, x * y)
        if (j % 2 === 0) continue
        const paint = pick(flowers)
        for (let k = 0; k < 3; k++) {
          const tip: Vertex = [x + 0.13 * Math.cos(k * 2.1), y + 0.13 * Math.sin(k * 2.1), height + k * 0.05]
          solid.rod(0x4f793a, [x, y, 0.08], tip, 0.014, 0.011, 3)
          pebble(paint, tip[0], tip[1], tip[2], 0.069, 0.067, 0.084)
        }
      }
    }
  }

  // Raised border beds, including a pair flanking the assembly lawn.
  for (const [x, y, w] of [
    [6.2, 38.3, 3.2],
    [11.8, 38.3, 3.2],
    [48.2, 38.3, 3.2],
    [53.8, 38.3, 3.2],
    [22.4, 2.15, 6],
    [37.6, 2.15, 6],
    [11.8, 34.5, 3.2],
    [48.2, 34.5, 3.2],
  ]) {
    solid.box(0xc28d65, x, y, 0, w, 1.35, 0.32)
    solid.box(0xf5deaf, x, y, 0.32, w + 0.1, 1.43, 0.12)
    solid.box(0x71583d, x, y, 0.44, w - 0.24, 1.1, 0)
    ao.shade(x, y, 0.007, w * 0.85, 1.35)
    for (let i = 0; i < w * 2; i++) {
      const e = x - w * 0.5 + 0.31 + i * 0.48,
        n = y + 0.38 * (random() - 0.5)
      rosette(e, n, 0.44, 0.62 + random() * 0.25, i)
      const petals = pick(flower)
      const core: Vertex = [e, n - 0.14, 1.1 + 0.12 * Math.cos(i)]
      for (let k = 0; k < 5; k++) {
        const a = (k * tau) / 5 + i
        const p = (angle: number, r: number, y: number): Vertex => [
          core[0] + r * Math.cos(angle),
          core[1] + r * Math.sin(angle),
          core[2] + y,
        ]
        solid.face(petals, core, p(a - 0.5, 0.16, 0.06), p(a, 0.21, 0.1), p(a + 0.5, 0.16, 0.06), 0.86, 1.3)
      }
      pebble(0xffcc41, core[0], core[1], core[2] + 0.03, 0.08, 0.08, 0.07)
    }
  }

  const steel = 0x244f4a,
    wood = 0xc37843,
    cream = 0xffedcd
  function bench(e: number, n: number, facing: number) {
    ao.shade(e, n, 0.008, 1.88, 0.85)
    for (const side of [-0.93, 0.93]) {
      solid.box(steel, e + side, n, 0, 0.13, 0.58, 0.48)
      solid.box(steel, e + side, n - 0.31 * facing, 0.33, 0.11, 0.09, 0.64)
    }
    for (const side of [-1, 0, 1]) solid.box(wood, e, n + 0.212 * side, 0.45, 2.57, 0.185, 0.095)
    for (const h of [0.63, 0.84]) solid.box(wood, e, n - 0.247 * facing, h, 2.57, 0.093, 0.18)
  }
  for (const x of [6.5, 11.5, 48.5, 53.5]) bench(x, 37.05, -1)
  for (const x of [22.2, 37.8]) {
    bench(x, 18.2, -1)
    bench(x, 12.4, 1)
  }

  // A low split gate, open along the central walk to the first zone.
  for (const side of [-1, 1]) {
    const x = 30 + side * 3.26
    for (const end of [0, 6.4]) {
      const e = x + end * side,
        h = end ? 1.5 : 2.12
      solid.box(cream, e, 0.95, 0, 0.78, 0.8, h)
      solid.box(steel, e, 0.95, 0.03, 0.89, 0.93, 0.45)
      solid.box(0xb95437, e, 0.95, h, 0.98, 0.99, 0.2)
      solid.box(0xe88855, e, 0.95, h + 0.2, 0.72, 0.74, 0.12)
      ao.shade(e, 0.95, 0.009, 1.2, 0.88)
    }
    solid.box(cream, x + side * 3.2, 0.95, 0, 6.1, 0.32, 0.55)
    solid.box(steel, x + side * 3.2, 0.95, 1.28, 6.2, 0.15, 0.12)
    for (let j = 0; j < 13; j++)
      solid.box(steel, x + side * (0.61 + j * 0.43), 0.95, 0.52, 0.087, 0.096, 0.77)
  }

  // The two woven stripes share the same wind curve at the seam.
  const fx = 12.87,
    fn = 35.88
  ao.shade(fx, fn, 0.01, 1.65, 1.45)
  solid.box(0xd9b997, fx, fn, 0, 1.64, 1.64, 0.22)
  solid.box(cream, fx, fn, 0.22, 1.15, 1.15, 0.26)
  solid.rod(0xefede2, [fx, fn, 0.48], [fx, fn, 6.41], 0.099, 0.064)
  pebble(0xf7b83c, fx, fn, 6.46, 0.135, 0.135, 0.14)
  const flag = (t: number, row: number): Vertex => [
    fx + 2.08 * t,
    fn + 0.36 * t + 0.23 * Math.sin(t * 7),
    6.31 - 0.695 * row - 0.22 * t + 0.085 * Math.sin(7 * t),
  ]
  for (let i = 0; i < 12; i++) {
    const t = i / 12,
      u = (i + 1) / 12
    for (const j of [0, 1]) {
      const a = flag(t, j + 1),
        b = flag(u, j + 1),
        c = flag(u, j),
        d = flag(t, j),
        color = j ? 0xfffdf4 : 0xe42325
      solid.face(color, a, b, c, d)
      solid.face(color, d, c, b, a)
    }
  }

  unit.dispose()
}
