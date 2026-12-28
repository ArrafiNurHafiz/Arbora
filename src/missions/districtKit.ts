import type { Building } from '../engine/model'
import { Batch, type Vertex } from '../maps/Details'
import { isClinic } from './districts'
import type { District } from './types'

export const ivory = 0xfff4db,
  jade = 0x205457,
  teal = 0x239783,
  glass = 0x417b86,
  timber = 0x965535,
  clay = 0xd6643c,
  mango = 0xffae36,
  coral = 0xe5583d,
  slate = 0x657774
const tau = Math.PI * 2

// All construction is in metres, relative to the district's southwest corner.
// Only the R3F group translates it into world space.
export class Diorama {
  ground = new Batch()
  solid = new Batch()
  contact = new Batch(true)
  buildings: Batch[]

  constructor(district: District) {
    const { site, index, e, n } = district
    this.plinth(site.width, site.depth, index)
    for (const zone of site.zones) {
      const x = zone.e - e + zone.width / 2,
        y = zone.n - n + zone.depth / 2
      this.ground.box(0xd6b88f, x, y, 0, zone.width, zone.depth, 0.062)
      const cols = 16,
        rows = 3,
        dx = (zone.width - 0.4) / cols,
        dy = (zone.depth - 0.4) / rows
      const stone = [0xffedcd, 0xf8e5be, 0xfcebc6, 0xffefcf, 0xf9e8c4]
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          this.ground.box(
            stone[(i * 3 + j * j) % stone.length],
            x + (i - 7.5) * dx,
            y + (j - 1) * dy,
            0.072,
            dx - 0.035,
            dy - 0.035,
            0,
          )
        }
      }
    }
    this.buildings = site.buildings.map((b, i) => {
      const walls = new Batch()
      this.building(walls, b, b.e - e, b.n - n, index, i)
      return walls
    })
  }

  private plinth(width: number, depth: number, index: number) {
    const layers = [
      [-2.13, 0.61, 0x9a8875],
      [-1.93, 0.32, 0xb8a791],
      [-1.54, 0.32, 0xd9c7ac],
      [-1.45, 0.47, 0x947961],
      [-1.36, 0.47, 0x8a6148],
      [-1.28, 0.13, 0xc49168],
      [-0.65, 0.13, 0xb98157],
      [-0.36, 0.13, 0x956744],
      [-0.29, 0, 0x577f3e],
      [-0.13, 0, 0x719e4b],
      [-0.036, 0.07, 0x99bb5e],
      [0, 0.19, 0xaccd70],
    ]
    let below: Vertex[] = []
    const radius = 2.15
    for (const [h, inset, color] of layers) {
      const ring: Vertex[] = []
      for (let side = 0; side < 4; side++) {
        const x = side === 1 || side === 2 ? width - radius : radius
        const y = side > 1 ? depth - radius : radius
        for (let k = 0; k <= 6; k++) {
          const a = ((2 + side + k / 6) * tau) / 4
          ring.push([x + (radius - inset) * Math.cos(a), y + (radius - inset) * Math.sin(a), h])
        }
      }
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length
        if (below.length) this.ground.face(color, below[i], below[j], ring[j], ring[i], 0.78, 1)
        else this.ground.face(color, ring[j], ring[i], [width / 2, depth / 2, h])
        if (h === 0)
          this.ground.face(0xa3c668, ring[i], ring[j], [width / 2, depth / 2, h], undefined, 0.85, 1.13)
      }
      below = ring
    }
    let seed = index * 3571
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 660; i++) {
      const x = 1 + random() * (width - 2),
        y = 1 + random() * (depth - 2),
        r = 0.09 + random() * 0.23
      this.ground.face(
        i % 2 ? 0x8eb153 : 0xc1d973,
        [x - r, y, 0.003],
        [x + r, y, 0.003],
        [x + r / 2, y + r * 0.7, 0.003],
      )
    }
  }

  path(x: number, y: number, w: number, d: number, color = 0xe5d5b2) {
    this.ground.box(color, x, y, 0, w, d, 0.035)
  }

  oval(color: number, x: number, y: number, rx: number, ry: number, h: number, inner = 0) {
    const point = (i: number, scale: number): Vertex => {
      const a = (i * tau) / 32
      return [x + rx * scale * Math.cos(a), y + ry * scale * Math.sin(a), h]
    }
    for (let i = 0; i < 32; i++) {
      this.ground.face(
        color,
        point(i, 1),
        point(i + 1, 1),
        point(i + 1, inner),
        inner ? point(i, inner) : undefined,
      )
    }
  }

  // Alternate courses of fired clay. The short ends taper to a point;
  // the long faces finish on a single ridge, including near-square houses.
  private roof(s: Batch, x: number, y: number, w: number, d: number, h: number, color: number) {
    const a = w / 2 + 0.43,
      b = d / 2 + 0.43,
      rise = 1.55
    const rim = h - rise,
      top = h - 0.12,
      run = Math.min(a, b) * 0.79
    s.box(0x7b4834, x, y, rim - 0.2, a * 2, b * 2, 0.17)
    s.box(color, x, y, rim - 0.08, a * 2 + 0.05, b * 2 + 0.05, 0.08)
    const ends: Vertex[] = []
    for (const sign of [-1, 1])
      ends.push([x + sign * (a >= b ? a - run : 0), y + sign * (a < b ? b - run : 0), top])
    s.rod(color, ends[0], ends[1], 0.12, 0.12, 6)
    const corners: Vertex[] = [
      [x - a, y - b, rim],
      [x + a, y - b, rim],
      [x + a, y + b, rim],
      [x - a, y + b, rim],
    ]
    for (let side = 0; side < 4; side++) {
      const next = (side + 1) % 4
      const peak = (k: number) => ends[(a >= b ? k === 1 || k === 2 : k >= 2) ? 1 : 0]
      const p = peak(side),
        q = peak(next)
      const tile = (i: number, t: number): Vertex => {
        const s = i / 10
        return [
          (1 - t) * ((1 - s) * corners[side][0] + s * corners[next][0]) + t * ((1 - s) * p[0] + s * q[0]),
          (1 - t) * ((1 - s) * corners[side][1] + s * corners[next][1]) + t * ((1 - s) * p[1] + s * q[1]),
          rim + (top - rim) * t,
        ]
      }
      for (let row = 0; row < 7; row++) {
        const t = row / 7,
          u = (row + 1) / 7
        for (let i = 0; i < 10; i++) {
          const shade = 0.88 + ((i * 7 + row * 11 + i * row) % 9) * 0.03
          s.face(
            color,
            tile(i, t),
            tile(i + 1, t),
            tile(i + 1, u),
            row === 6 && p === q ? undefined : tile(i, u),
            shade * 0.87,
            shade * 1.12,
          )
        }
      }
      s.rod(color, corners[side], p, 0.085, 0.095, 5)
    }
  }

  private building(s: Batch, b: Building, e: number, n: number, index: number, i: number) {
    const { width: w, depth: d, height: h } = b,
      x = e + w / 2,
      y = n + d / 2
    const tower = index === 5 || index === 9,
      clinic = isClinic(index, i) || index === 6,
      home = index === 3
    const accent = tower
      ? [teal, 0x437594, 0xc07440, jade][i % 4]
      : clinic ? teal : home ? [jade, clay, teal][i % 3] : index === 8 ? 0xb75437 : jade
    const plaster = home
      ? [0xffedc7, 0xffcc93, 0xc5dfc7, 0xf6daba, 0xb6dcd5, 0xfbe4ac][i % 6]
      : clinic
        ? 0xfffff7
        : 0xf5e8ce
    const flat = tower || clinic || index === 1,
      cornice = h - (index === 9 ? 2.4 : flat ? 0.65 : 1.63)
    const floors = Math.max(1, Math.round(cornice / 3.05)),
      story = cornice / floors
    this.contact.shade(x, y, 0.052, w * 0.92, d * 0.84, 0.62)
    s.box(plaster, x, y, 0, w, d, cornice)
    s.box(accent, x, y, 0, w + 0.09, d + 0.09, 0.46)
    for (let k = 0; k < floors; k++) {
      const level = k * story
      s.box(accent, x, y, level + story - 0.32, w + 0.34, d + 0.34, 0.21)
      for (const side of [-1, 1]) {
        for (const front of [true, false]) {
          const span = front ? w : d,
            bays = Math.floor(span / (tower ? 2 : 2.5)),
            step = (span - 0.68) / bays
          for (let j = 0; j < bays; j++) {
            const offset = (j + 0.5 - bays / 2) * step
            const door = k === 0 && !front && side === (x < 30 ? 1 : -1) && j === Math.floor(bays / 2)
            const width = step * (tower ? 0.94 : 0.71),
              sill = door ? 0.06 : story * (tower ? 0.17 : 0.29)
            const panel = (color: number, z: number, thick: number, height: number, size: number) => {
              s.box(
                color,
                x + (front ? offset : (side * w) / 2),
                y + (front ? (side * d) / 2 : offset),
                z,
                front ? size : thick,
                front ? thick : size,
                height,
              )
            }
            const tint = tower ? [0x377284, 0x5c99a7, 0x477f90, 0x65a8a8][(k + j * 3) % 4] : glass
            if (index === 8 && !k && !front && side === (x < 30 ? 1 : -1)) {
              panel(j % 2 ? slate : jade, 0.03, 0.14, story - 0.6, step - 0.15)
              panel(mango, story - 0.65, 0.28, 0.23, step - 0.15)
            } else panel(door ? timber : tint, level + sill, 0.13, story * 0.77 - sill, width)
            if (!tower && index < 7) {
              panel(accent, level + sill, 0.21, story * 0.78 - sill, 0.09)
              panel(ivory, level + story * 0.77, 0.45, 0.13, width + 0.3)
            }
          }
        }
      }
    }
    if (index === 7 || index === 8) {
      this.hall(s, x, y, w, d, h, index === 7)
      return
    }
    if (!flat) {
      this.roof(s, x, y, w, d, h, home ? [0xc95532, 0xde693e, 0xb84a30, 0xd57242][i % 4] : clay)
      return
    }
    s.box(ivory, x, y, cornice - 0.11, w + 0.63, d + 0.63, 0.32)
    s.box(tower ? 0x8faba8 : accent, x, y, cornice + 0.21, w - 0.22, d - 0.22, 0.12)
    if (index === 9) {
      // Recessed penthouse, planted terrace and bronze fins on the curtain wall.
      for (const side of [-1, 1]) {
        s.box(accent, x + side * (w / 2 - 0.35), y, 0, 0.54, d + 0.55, cornice + 0.36)
        s.box(0x719843, x, y + side * (d / 2 - 1), cornice + 0.33, w - 1.6, 1.3, 0.34)
        for (const offset of [-0.33, 0, 0.33])
          s.box(0xe5a05a, x + w * offset, y + side * d / 2, 0, 0.22, 0.48, cornice)
      }
      s.box(jade, x, y, cornice + 0.33, w - 3, d - 5, 1.38)
      s.box(ivory, x, y, h - 0.69, w - 2.6, d - 4.6, 0.28)
      s.box(accent, x, y, h - 0.41, w - 4, d - 6, 0.41)
      for (let j = -2; j <= 2; j++) s.box(0x9fddda, x + j * 1.15, y, h, 0.97, d - 7.5, 0)
    } else if (tower) {
      for (const sign of [-1, 1]) {
        s.box(accent, x + sign * (w / 2 - 0.4), y, 0, 0.56, d + 0.64, h)
        s.box(plaster, x, y + sign * (d / 2 - 0.27), 0, w + 0.63, 0.42, h - 0.14)
      }
      s.box(ivory, x - 1.8, y + 1, h - 0.32, 3.5, 4.1, 0.32)
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 3; col++)
          s.box(0x345872, x + 1 + col, y + (row - 1.5) * 1.84, h - 0.32, 0.9, 1.71, 0.18)
      }
    } else if (clinic) {
      if (index === 6 && !i) {
        s.rod(ivory, [x, y, h - 0.32], [x, y, h - 0.21], 4.7, 4.7, 32)
        s.rod(jade, [x, y, h - 0.21], [x, y, h - 0.12], 4.32, 4.32, 32)
        for (const side of [-1, 1]) s.box(mango, x + side * 1.6, y, h - 0.12, 0.83, 5, 0.12)
        s.box(mango, x, y, h - 0.12, 2.4, 0.83, 0.12)
      } else {
        s.box(ivory, x, y, h - 0.32, 5.5, 1.5, 0.28)
        s.box(ivory, x, y, h - 0.31, 1.5, 5.5, 0.31)
      }
      if (index === 6 && d > 20) {
        for (const side of [-1, 1]) {
          for (let j = -2; j <= 2; j++) {
            s.box(jade, x + j * 1.59, y + side * 9.3, h - 0.32, 1.44, 5.8, 0.17)
            s.box(0x80caca, x + j * 1.59, y + side * 9.3, h - 0.15, 1.24, 5.6, 0.13)
          }
        }
      }
    } else {
      for (let j = 1; j < 10; j++) s.box(0x6db7b2, e + (j * w) / 10, y, h - 0.32, 0.12, d - 0.23, 0.14)
      s.box(jade, x, y, h - 0.3, 2.37, d * 0.68, 0.28)
      s.box(0x80caca, x, y, h - 0.02, 1.96, d * 0.64, 0.02)
    }
  }

  // The terminal has a continuous barrel vault. Factory sheds face their
  // narrow glazed slopes north; both ridges stop at the simulated height.
  private hall(s: Batch, x: number, y: number, w: number, d: number, h: number, terminal: boolean) {
    const bottom = h - 1.63
    const count = terminal ? 12 : 2 * Math.round(d / 6)
    const point = (i: number, side: number): Vertex => {
      const t = i / count
      if (terminal) return [x + (t - 0.5) * w, y + side * d / 2, bottom + 1.575 * Math.sin(t * Math.PI)]
      return [x + side * w / 2, y + (t - 0.5 + (i % 2) * 0.54 / count) * d, i % 2 ? h : bottom]
    }
    for (let i = 0; i < count; i++) {
      const a = point(i, -1), b = point(i + 1, -1), c = point(i + 1, 1), f = point(i, 1)
      if (terminal) s.face(i === 5 || i === 6 ? 0x6ac4cc : 0xffc361, a, b, c, f, 0.83, 1.1)
      else s.face(i % 2 ? glass : 0xd0d5cd, a, f, c, b, 0.68, 1.25)
      for (const side of [-1, 1]) {
        const u = point(i, side), v = point(i + 1, side)
        const center: Vertex = terminal ? [x, u[1], bottom] : [u[0], (i % 2 ? u : v)[1], bottom]
        if (side === (terminal ? 1 : -1)) s.face(terminal ? jade : clay, u, v, center)
        else s.face(terminal ? jade : clay, v, u, center)
      }
      if (!terminal && i % 2) s.box(0xb44d36, x, a[1], h - 0.12, w + 0.1, 0.17, 0.12)
    }
    if (terminal) {
      const ribs = Math.round(d / 4)
      for (let k = 0; k <= ribs; k++) {
        const side = 2 * k / ribs - 1
        for (let i = 0; i < count; i++) s.rod(ivory, point(i, side), point(i + 1, side), 0.055, 0.055, 4)
      }
    }
  }

  bed(x: number, y: number, count: number, north = false) {
    const { solid: s } = this
    const w = north ? 1 : count,
      d = north ? count : 1
    s.box(0xbd8353, x, y, 0, w, d, 0.32)
    s.box(0x4b793e, x, y, 0.32, w - 0.07, d - 0.07, 0.18)
    for (let i = 0; i < count; i++) {
      const offset = i - (count - 1) / 2
      const e = north ? x : x + offset,
        n = north ? y + offset : y
      const base: Vertex = [e, n, 0.42]
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4 + i,
          dx = Math.cos(a),
          dy = Math.sin(a),
          r = 0.82 - j * 0.065
        const tip: Vertex = [e + r * dx, n + r * dy, 0.71 + j * 0.082]
        const mid: Vertex = [e + r * dx * 0.6, n + r * dy * 0.6, 0.74 + j * 0.046]
        const leaf = [0x286950, 0x558e49, 0x88b339, 0xbacc4a][Math.floor(j / 2)]
        for (const sign of [-1, 1]) {
          const edge: Vertex = [mid[0] - dy * 0.2 * sign, mid[1] + dx * 0.2 * sign, mid[2] - 0.09]
          if (sign > 0) s.face(leaf, mid, tip, edge, base, 1.2, 0.66)
          else s.face(leaf, mid, base, edge, tip, 0.74, 1.13)
        }
      }
      if (i % 3 !== 1) s.rod(i % 2 ? mango : coral, [e, n, 1.14], [e + 0.09, n, 1.44], 0.16, 0.07, 5)
    }
  }

  bench(x: number, y: number) {
    this.contact.shade(x, y, 0.05, 1.65, 0.74)
    for (const side of [-1, 1]) {
      this.solid.box(jade, x + side * 0.96, y, 0, 0.15, 0.54, 0.51)
      this.solid.box(jade, x + side * 0.96, y + 0.27, 0.51, 0.13, 0.09, 0.6)
    }
    for (let i = 0; i < 3; i++) this.solid.box(timber, x, y + (i - 1) * 0.21, 0.51, 2.55, 0.18, 0.09)
    this.solid.box(0xc27c45, x, y + 0.2, 0.77, 2.55, 0.11, 0.32)
  }

  person(x: number, y: number, color: number, angle = 0, child = false) {
    const { solid: s } = this,
      scale = child ? 0.85 : 1,
      dx = Math.cos(angle),
      dy = Math.sin(angle)
    const p = (a: number, b: number, z: number): Vertex => [
      x + scale * (a * dx - b * dy),
      y + scale * (b * dx + a * dy),
      0.05 + scale * z,
    ]
    const skin = 0xc57a4a,
      dark = 0x382e2a
    this.contact.shade(x, y, 0.078, 0.53, 0.44, 0.48)
    s.rod(color, p(0, 0, 0.62), p(0, 0, 1.22), 0.22 * scale, 0.26 * scale)
    s.rod(skin, p(0, 0, 1.21), p(0, 0, 1.58), 0.19 * scale, 0.24 * scale, 8)
    s.rod(dark, p(0, 0.03, 1.52), p(0, 0.03, 1.72), 0.261 * scale, 0.16 * scale, 8)
    for (const sign of [-1, 1]) {
      s.rod(
        child ? coral : jade,
        p(sign * 0.11, sign * 0.16, 0.04),
        p(sign * 0.105, 0, 0.67),
        0.081,
        0.108,
        5,
      )
      s.rod(skin, p(sign * 0.3, -sign * 0.14, 0.72), p(sign * 0.2, 0, 1.13), 0.067, 0.096, 5)
      s.rod(dark, p(sign * 0.075, -0.21, 1.408), p(sign * 0.075, -0.218, 1.454), 0.024, 0.024, 4)
    }
    if (child) s.rod(coral, p(0, -0.06, 1.58), p(0, 0, 1.77), 0.255, 0.126, 8)
  }
}
