import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { bakeGround, projectSurface, sampler, surface } from './landscape'
import { campus, type Building } from '../engine/model'
import { addDetails, Batch, type Vertex } from './Details'
import { courtNorth } from './schoolSchedule'
import { road, streets } from './streets'

const plaster = 0xffedc7,
  trim = 0xfff6de,
  jade = 0x215552,
  glass = 0x559597
const clay = 0xc25534,
  pitch = 0x863c2e,
  wood = 0x9f5933

function terrain(ground: Batch) {
  const { width, depth } = campus
  // A single closed cutaway. The stone foot, clay and turf follow the same
  // corner centres, including at the reveal between the stone and soil.
  const profile = [
    [-2.13, 0.61, 0x9a8875],
    [-1.93, 0.32, 0xb8a791],
    [-1.54, 0.32, 0xd9c7ac],
    [-1.45, 0.47, 0x947961],
    [-1.36, 0.47, 0x8a6148],
    [-1.28, 0.13, 0xc49168],
    [-0.65, 0.13, 0xb98157],
    [-0.55, 0.13, 0x956744],
    [-0.36, 0.13, 0x966744],
    [-0.29, 0, 0x577f3e],
    [-0.13, 0, 0x719e4b],
    [-0.036, 0.07, 0x99bb5e],
    [0, 0.19, 0xaccd70],
  ]
  const corner = 2.15
  let lower: Vertex[] = []
  for (const [y, inset, color] of profile) {
    const ring: Vertex[] = []
    for (let side = 0; side < 4; side++) {
      const e = side === 1 || side === 2 ? width - corner : corner
      const n = side > 1 ? depth - corner : corner
      for (let k = 0; k <= 8; k++) {
        const angle = ((2 + side + k / 8) * Math.PI) / 2
        ring.push([e + (corner - inset) * Math.cos(angle), n + (corner - inset) * Math.sin(angle), y])
      }
    }
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length
      if (!lower.length) ground.face(color, ring[j], ring[i], [width / 2, depth / 2, y])
      else ground.face(color, lower[i], lower[j], ring[j], ring[i], 0.79, 1)
      if (y === 0) ground.face(0xadd072, ring[i], ring[j], [width / 2, depth / 2, y], undefined, 0.9, 1.15)
    }
    lower = ring
  }
}

function walks(ground: Batch) {
  const random = sampler(9257)
  const limestone = [0xe7d9bc, 0xe3d0af, 0xeddfc4, 0xe6d4b6, 0xf0dfbd],
    cream = [0xfdeac7, 0xf8e5be, 0xffedcd, 0xffefcf],
    edging = [0xcda97e, 0xe1bf8f, 0xd9af81, 0xeac797]
  const pick = (stones: number[]) => stones[Math.floor(random() * stones.length)]

  // One continuous mortar bed; only the exposed faces of the flags and
  // border stones need geometry. Keep the measured strips lighter than the lanes.
  function pave(x: number, n: number, w: number, d: number, kind: 'zone' | 'lane' | 'link' = 'link') {
    const measured = kind === 'zone',
      top = measured ? 0.072 : 0.05,
      border = kind === 'link' ? 0 : 0.26,
      cols = Math.round(w / 1.5),
      rows = Math.round(d / 1.16),
      dx = (w - 2 * border) / cols,
      dn = (d - 2 * border) / rows
    ground.box(measured ? 0xd9bd94 : 0xbca98d, x, n, 0, w, d, top - 0.008)
    for (let r = 0; r < rows; r++) {
      const y = n - d / 2 + border + (r + 0.5) * dn
      const shift = r % 2 && cols > 1 ? 0.5 : 0
      for (let c = 0; c < cols + shift; c++) {
        const left = Math.max(0, c - shift),
          right = Math.min(cols, c + 1 - shift)
        const e = x - w / 2 + border + ((left + right) * dx) / 2
        ground.box(pick(measured ? cream : limestone), e, y, top, (right - left) * dx - 0.044, dn - 0.044, 0)
      }
    }
    if (!border) return
    for (const s of [-1, 1]) {
      for (let i = 0; i < cols; i++) {
        const e = x - w / 2 + border + (i + 0.5) * dx
        ground.box(pick(edging), e, n + (s * (d - border)) / 2, top, dx - 0.05, border - 0.055, 0)
      }
      for (let i = 0; i < rows; i++) {
        const y = n - d / 2 + ((i + 0.5) * d) / rows
        ground.box(pick(edging), x + (s * (w - border)) / 2, y, top, border - 0.055, d / rows - 0.05, 0)
      }
    }
  }

  for (const { e, n, width, depth } of campus.zones) {
    pave(e + width / 2, n + depth / 2, width, depth, 'zone')
  }
  road(ground, streets[0][0])
  pave(43.7, 40.55, 3.7, 1.1)
  pave(30, 2.12, 5.68, 3.76)
  pave(30, 15.2, 22, 8)
  for (const { e, n, width, depth } of campus.buildings) {
    const x = e + width / 2,
      east = x < campus.width / 2 ? 1 : -1
    const zone = campus.zones[0]
    const edge = east > 0 ? zone.e : zone.e + zone.width
    const laneWidth = Math.abs(edge - x) - width / 2
    pave(edge - (east * laneWidth) / 2, 22, laneWidth, 36, 'lane')
    pave(edge + east * 0.5, 15.2, 1, 2.45)
    pave(edge + east * 1.1, courtNorth, 2.2, 2.45)
    for (const step of [-1, 1]) {
      const y = n + depth / 2 + step * (depth / 2 + 1.65)
      pave(x + east * 1.89, y, 6.22, 2.65)
      ground.box(0xe5d6b8, x, y - step * 1.47, 0, 2.44, 0.34, 0.048)
    }
    pave(x + east * 1.89, 6, 6.22, 2.35)
    pave(x, 8.6, 2.44, 2.85)
    pave(x, 35.37, 2.44, 0.79)
    for (let k = 0; k < 7; k++) {
      ground.box(pick(limestone), x + (random() - 0.5) * 0.14, 36.22 + k * 0.98, 0, 1.84, 0.76, 0.043)
    }
  }
}

function canteen(solid: Batch, ao: Batch) {
  // A serving counter and striped awning, outside the measured pedestrian strip.
  solid.box(jade, 30, 16.3, 0.05, 6.2, 1.45, 0.95)
  solid.box(wood, 30, 16.2, 1, 6.5, 1.8, 0.12)
  for (const x of [27.1, 32.9]) solid.box(jade, x, 16.8, 1.12, 0.15, 0.15, 1.65)
  for (let i = 0; i < 11; i++) {
    const x = 27 + i * 0.6
    const color = i % 2 ? trim : clay
    solid.box(color, x, 16.35, 2.64, 0.6, 2.12, 0.12)
    solid.box(color, x, 15.35, 2.33, 0.6, 0.12, 0.31)
  }
  for (const x of [27.6, 32.4]) {
    const y = 13.35
    ao.shade(x, y, 0.056, 2.15, 1.65)
    for (const side of [-1, 1]) {
      solid.box(jade, x + side * 1.26, y, 0.05, 0.16, 1.2, 0.78)
      solid.box(wood, x, y + side * 1.2, 0.47, 3.28, 0.4, 0.12)
      for (const dx of [-1.26, 1.26]) solid.box(jade, x + dx, y + side * 1.2, 0.05, 0.16, 0.32, 0.42)
    }
    solid.box(0xc37942, x, y, 0.83, 3.45, 1.42, 0.12)
    for (const dx of [-0.93, 0.93]) {
      solid.rod(trim, [x + dx, y, 0.95], [x + dx, y, 1], 0.23, 0.29, 12)
      solid.rod(0xe69030, [x + dx, y, 1], [x + dx, y, 1.09], 0.18, 0.12)
      solid.rod(glass, [x + dx + 0.43, y + 0.2, 0.95], [x + dx + 0.43, y + 0.2, 1.25], 0.09, 0.11)
    }
  }
  for (const x of [22.2, 37.8]) {
    const n = 15.3,
      stripe = x < 30 ? 0xe86a3c : 0x299386
    ao.shade(x, n, 0.056, 1.46, 1.39, 0.48)
    solid.rod(jade, [x, n, 0], [x, n, 0.71], 0.24, 0.115)
    solid.rod(0xd59252, [x, n, 0.71], [x, n, 0.82], 0.68, 0.7, 10)
    for (const s of [-1, 1]) {
      for (const u of [-0.41, 0.41]) solid.box(jade, x + s, n + u, 0, 0.28, 0.1, 0.43)
      solid.box(wood, x + s, n, 0.43, 0.38, 1.26, 0.11)
    }
    solid.rod(wood, [x, n, 0.82], [x, n, 2.68], 0.055, 0.045, 5)
    solid.rod(0xe8a642, [x, n, 2.66], [x, n, 2.84], 0.12, 0.065)
    const hem = (i: number, h: number): Vertex => {
      const angle = (i * Math.PI) / 5
      return [x + 1.42 * Math.cos(angle), n + 1.42 * Math.sin(angle), h]
    }
    const peak: Vertex = [x, n, 2.71]
    for (let i = 0; i < 10; i++) {
      const color = i % 2 ? trim : stripe,
        a = hem(i, 2.14),
        b = hem(i + 1, 2.14),
        c = hem(i + 1, 1.96),
        d = hem(i, 1.96)
      solid.face(color, a, b, peak, undefined, 0.86, 1.11)
      solid.face(color, d, c, b, a, 0.7, 0.95)
      solid.face(color, b, a, peak, undefined, 0.72, 0.46)
      solid.face(color, c, d, a, b, 0.7, 0.64)
    }
  }
}

function court(ground: Batch, solid: Batch, ao: Batch) {
  const line = 0xfff6d9,
    deck = 0x599f93,
    key = 0xe38b58,
    y = courtNorth
  ground.box(0x386b5f, 30, y, 0, 19.6, 8.74, 0.037)
  ground.box(0x498478, 30, y, 0.037, 19.26, 8.4, 0.008)
  ground.box(deck, 30, y, 0.05, 17.22, 7.12, 0)
  const ring = (
    x: number,
    z: number,
    radius: number,
    start: number,
    end: number,
    h: number,
    color: number,
  ) => {
    const p = (t: number, r: number): Vertex => [x + Math.cos(t) * r, y + z + Math.sin(t) * r, h]
    for (let i = 0; i < 32; i++) {
      const a = start + ((end - start) * i) / 32,
        b = start + ((end - start) * (i + 1)) / 32
      ground.face(color, p(a, radius), p(b, radius), p(b, radius - 0.105), p(a, radius - 0.105))
    }
  }
  ring(30, 0, 1.33, 0, Math.PI * 2, 0.073, line)
  ground.box(line, 30, y, 0.067, 0.118, 7.18, 0)
  for (const s of [-1, 1]) {
    const pole = 30 + s * 9.27,
      end = 30 + s * 8.61,
      free = end - s * 3.04
    ground.box(line, 30, y + 3.56 * s, 0.071, 17.31, 0.121, 0)
    ground.box(key, end - s * 1.52, y, 0.056, 3.04, 2.72, 0)
    ground.box(line, end, y, 0.068, 0.12, 7.19, 0)
    ground.box(line, free, y, 0.068, 0.11, 2.76, 0)
    for (const side of [-1, 1]) ground.box(line, end - s * 1.52, y + side * 1.32, 0.065, 3.04, 0.11, 0)
    const start = s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
    ring(free, 0, 1.37, start, start + Math.PI, 0.076, line)
    ring(end, 0, 3.39, start, start + Math.PI, 0.074, line)
    ao.shade(pole, y, 0.058, 0.61, 0.72)
    solid.box(jade, pole, y, 0.05, 0.22, 0.24, 2.94)
    solid.box(jade, pole - s * 0.39, y, 2.84, 0.82, 0.18, 0.16)
    solid.box(trim, end - s * 0.15, y, 2.59, 0.12, 1.58, 1)
    solid.box(0xdb6341, end - s * 0.227, y, 2.67, 0.042, 0.8, 0.53)
    solid.box(trim, end - s * 0.254, y, 2.74, 0.024, 0.65, 0.4)
    ring(end - s * 0.59, 0, 0.349, 0, Math.PI * 2, 2.74, 0xec6131)
    for (let j = 0; j < 6; j++) {
      const t = (j * Math.PI) / 3,
        a = Math.cos(t),
        b = Math.sin(t),
        x = end - s * 0.59
      solid.rod(
        trim,
        [x + 0.28 * a, y + 0.28 * b, 2.73],
        [x + 0.158 * a, y + 0.158 * b, 2.39],
        0.017,
        0.012,
        4,
      )
    }
  }
}

function roof(solid: Batch, { e, n, width, depth, height }: Building) {
  const x = e + width / 2,
    y = n + depth / 2,
    rim = height - 1.73,
    ridge = height - 0.22
  const run = width / 2 + 0.57,
    half = depth / 2 + 0.57,
    span = half - run
  const random = sampler(913 + e)
  const kiln = [0xd65c35, 0xdf6941, 0xd85c38, 0xc95032, 0xe37544, 0xd36236, 0xe16b3c]
  solid.box(pitch, x, y, rim - 0.23, 2 * run, 2 * half, 0.13)
  solid.box(0xe07b45, x, y, rim - 0.1, 2 * run + 0.064, 2 * half + 0.064, 0.1)
  const corners: Vertex[] = [
    [x - run, y - half, rim],
    [x + run, y - half, rim],
    [x + run, y + half, rim],
    [x - run, y + half, rim],
  ]
  const peak: Vertex[] = [
    [x, y - span, ridge],
    [x, y - span, ridge],
    [x, y + span, ridge],
    [x, y + span, ridge],
  ]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      start = corners[i],
      end = corners[j]
    const dx = Math.sign(end[0] - start[0]),
      dn = Math.sign(end[1] - start[1])
    const length = i % 2 ? half * 2 : run * 2
    // Each course loses exactly one tile at each hip. Fit the middle
    // columns to the ridge so the cut tiles are always clean triangles.
    const rows = 12,
      step = run / rows,
      middle = Math.round((length - 2 * run) / step),
      cols = 2 * rows + middle
    const seam = (k: number) => {
      if (k <= rows) return k * step
      if (k >= cols - rows) return length - (cols - k) * step
      return run + ((length - 2 * run) * (k - rows)) / middle
    }
    const tile = (s: number, t: number, lift = 0): Vertex => [
      start[0] + dx * s - dn * t,
      start[1] + dn * s + dx * t,
      rim + ((ridge - rim) * t) / run + lift,
    ]
    const lip = 0.046
    for (let row = 0; row < rows; row++) {
      const a = row * step,
        b = (row + 1) * step
      for (let k = row; k < cols - row; k++) {
        const left = seam(k),
          right = seam(k + 1),
          color = kiln[Math.floor(random() * kiln.length)]
        solid.face(
          color,
          tile(left, a, lip),
          tile(right, a, lip),
          tile(Math.min(right, length - b), b),
          k === row || k === cols - row - 1 ? undefined : tile(left, b),
          1.16,
          0.72,
        )
      }
      solid.face(pitch, tile(a, a), tile(length - a, a), tile(length - a, a, lip), tile(a, a, lip))
    }
    // Continuous folds between columns give the rolls relief without
    // modelling a separate barrel on every single tile.
    for (let k = 1; k < cols; k++) {
      const s = seam(k),
        t = Math.min(run, s, length - s) - 0.044
      const a = tile(s, 0, 0.091),
        b = tile(s, t, 0.091)
      solid.face(0xea834c, tile(s - 0.068, 0), a, b, tile(s - 0.068, t))
      solid.face(0xb9492a, a, tile(s + 0.068, 0), tile(s + 0.068, t), b)
    }
    solid.rod(0x9b3e2a, start, peak[i], 0.182, 0.17, 8)
    solid.rod(0xe87b43, [start[0], start[1], rim + 0.11], [peak[i][0], peak[i][1], ridge + 0.075], 0.121)
  }
  solid.rod(pitch, peak[0], peak[2], 0.17, 0.17, 8)
  // Tapered half-round ridge caps share a dark bedding course.
  const cap = (k: number, j: number, r: number): Vertex => [
    x + Math.cos((j * Math.PI) / 6) * r,
    y - span + (2 * span * k) / 14,
    ridge + Math.sin((j * Math.PI) / 6) * r,
  ]
  for (let k = 0; k < 14; k++) {
    const color = k % 3 ? 0xe67842 : 0xdb6439
    for (let j = 0; j < 6; j++) {
      solid.face(
        color,
        cap(k, j, 0.218),
        cap(k + 1, j, 0.176),
        cap(k + 1, j + 1, 0.176),
        cap(k, j + 1, 0.218),
      )
    }
  }
}

function classrooms(solid: Batch, ao: Batch, b: Building) {
  const { e, n, width, depth, height } = b,
    x = e + width / 2,
    y = n + depth / 2
  const core = width - 2.68,
    floor = (height - 2) / 2
  // Feathered perimeter occlusion extends onto adjacent paving. Leave the
  // footprint itself empty so no tint pokes through the ground-floor steps.
  const footprint = (i: number, d: number): Vertex => [
    x + (i === 0 || i === 3 ? -1 : 1) * (width / 2 + d),
    y + (i < 2 ? -1 : 1) * (depth / 2 + d),
    0.081,
  ]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    ao.face(0x3b3223, footprint(j, 0), footprint(i, 0), footprint(i, 1.04), footprint(j, 1.04), 0.36, 0)
  }
  solid.box(0xb09a75, x, y, 0, width + 0.16, depth + 0.16, 0.27)
  solid.box(plaster, x, y, 0.27, core, depth - 0.32, 5.88)
  for (const base of [0.27, 0.27 + floor]) {
    solid.box(trim, x, y, base, width + 0.1, depth + 0.1, 0.125)
    solid.box(jade, x, y, base + 0.125, core + 0.06, depth - 0.26, 0.39)
    solid.box(0xd7ad76, x, y, base + floor - 0.34, width + 0.115, depth + 0.13, 0.12)
    solid.box(plaster, x, y, base + floor - 0.22, width + 0.24, depth + 0.23, 0.22)
    for (const side of [-1, 1]) {
      // Each module is drawn against its true wall plane, with the glazing
      // tucked behind the lintel, central stile and pale projecting sill.
      function bay(along: number, across: boolean, doorway: boolean) {
        const panel = (
          color: number,
          u: number,
          v: number,
          h: number,
          w: number,
          d: number,
          rise: number,
        ) => {
          if (across) solid.box(color, x + along + u, y + side * (depth / 2 - 0.16 + v), base + h, w, d, rise)
          else solid.box(color, x + side * (core / 2 + v), y + along + u, base + h, d, w, rise)
        }
        if (doorway) {
          panel(jade, 0, 0.058, 0.125, 1.73, 0.16, 2.37)
          for (const s of [-1, 1]) {
            panel(wood, s * 0.38, 0.153, 0.16, 0.72, 0.064, 2.08)
            for (let j = -1; j <= 1; j++)
              panel(j ? 0xaf673a : 0xb7703d, s * 0.38 + j * 0.171, 0.185, 0.29, 0.157, 0.024, 0.76)
            panel(0x3c6b6b, s * 0.38, 0.193, 1.17, 0.52, 0.035, 0.89)
            panel(0xffcc6e, s * 0.114, 0.229, 0.93, 0.072, 0.06, 0.22)
          }
          panel(glass, 0, 0.153, 2.31, 1.5, 0.032, 0.12)
          return
        }
        const w = across ? 1.64 : 2.47
        panel(jade, 0, 0.05, 0.86, w, 0.126, 1.56)
        // Glazing sits flush against the backing, graded from reflected
        // foliage up to sky. Wind each face towards its own veranda.
        const pane = (u: number, h: number, lip = 0): Vertex =>
          across
            ? [x + along - side * u, y + side * (depth / 2 - 0.038 + lip), base + h]
            : [x + side * (core / 2 + 0.122 + lip), y + along + side * u, base + h]
        for (const s of [-1, 1]) {
          const l = w * (s * 0.239 - 0.207),
            r = w * (s * 0.239 + 0.207)
          solid.face(
            s === 1 ? glass : 0x427c81,
            pane(l, 0.985),
            pane(r, 0.985),
            pane(r, 1.97),
            pane(l, 1.97),
            0.59,
            1.3,
          )
          solid.face(
            s === 1 ? 0x80b5b0 : 0x639ba0,
            pane(l, 1.12, 0.006), pane(l + 0.14, 1.12, 0.006),
            pane(r - 0.07, 1.97, 0.006), pane(r - 0.21, 1.97, 0.006),
            0.58, 1.13,
          )
          solid.face(0x97c5bc, pane(l, 2.046), pane(r, 2.046), pane(r, 2.26), pane(l, 2.26))
        }
        panel(jade, 0, 0.158, 1.97, w, 0.055, 0.076)
        panel(trim, 0, 0.105, 0.776, w + 0.22, 0.33, 0.11)
        panel(trim, 0, 0.122, 2.44, w + 0.22, 0.39, 0.11)
      }
      const colX = x + side * (width / 2 - 0.196),
        step = depth / 6
      for (let i = 0; i <= 6; i++) {
        const z = n + 0.158 + ((depth - 0.316) * i) / 6
        solid.box(trim, colX, z, base + 0.125, 0.318, 0.316, floor - 0.46)
        solid.box(0xe0c29a, colX, z, base + 0.125, 0.41, 0.411, 0.37)
        solid.box(trim, colX, z, base + floor - 0.55, 0.465, 0.46, 0.215)
        if (i < 6) bay(-depth / 2 + (i + 0.5) * step, false, i === 1 || i === 4)
      }
      if (base > 1) {
        for (const h of [0.32, 1.015]) solid.box(jade, colX, y, base + h, 0.112, depth - 0.19, 0.103)
        for (let k = 1; k < 48; k++) {
          if (k % 8) solid.box(0x42756a, colX, n + (depth * k) / 48, base + 0.36, 0.059, 0.065, 0.66)
        }
        for (const end of [-1, 1])
          for (const h of [0.31, 1.02])
            solid.box(
              jade,
              x + side * (width / 2 - 0.79),
              y + end * (depth / 2 - 0.16),
              base + h,
              1.23,
              0.105,
              0.11,
            )
      }
      for (const u of [-2.22, 2.22]) bay(u, true, false)
      if (base < 1) bay(0, true, true)
      else {
        const z = y + side * (depth / 2 - 0.13)
        solid.rod(jade, [x, z, base + 1.66], [x, z + 0.2 * side, base + 1.66], 0.724, 0.724, 24)
        solid.rod(trim, [x, z + 0.2 * side, base + 1.66], [x, z + 0.23 * side, base + 1.66], 0.595, 0.595, 24)
        for (const u of [-1, 1]) {
          solid.box(jade, x + 0.49 * u, z + 0.241 * side, base + 1.626, 0.13, 0.02, 0.068)
          solid.box(jade, x, z + 0.241 * side, base + 1.595 + 0.49 * u, 0.068, 0.02, 0.13)
        }
        for (const u of [-1, 1]) {
          solid.rod(
            jade,
            [x, z + 0.269 * side, base + 1.66],
            [x + 0.33 * u, z + 0.269 * side, base + 1.82 + 0.15 * u],
            0.044,
          )
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    const z = y + (side * depth) / 2
    solid.box(0xc5a981, x, z + side * 0.73, 0.05, 2.79, 0.51, 0.12)
    solid.box(0xe4c9a3, x, z + side * 0.438, 0.05, 2.74, 0.42, 0.23)
    solid.box(trim, x, z + side * 0.172, 0.05, 2.67, 0.34, 0.343)
    solid.box(jade, x, z + side * 0.59, 2.78, 3.37, 1.47, 0.1)
    solid.box(clay, x, z + side * 0.59, 2.88, 3.58, 1.58, 0.14)
    solid.box(0xec9757, x, z + side * 1.36, 2.97, 3.64, 0.13, 0.09)
    for (const u of [-1, 1]) {
      const post = x + u * 1.47
      solid.box(trim, post, z + side * 0.96, 0.05, 0.19, 0.2, 2.73)
      solid.box(jade, post, z + side * 0.96, 0.05, 0.29, 0.29, 0.41)
      solid.box(plaster, post, z + side * 0.96, 2.55, 0.34, 0.34, 0.23)
    }
    for (const offset of [-depth / 4, depth / 4]) {
      solid.box(0xc5ab85, x + side * (width / 2 + 0.54), y + offset, 0.05, 0.39, 2.77, 0.13)
      solid.box(0xe7caa2, x + side * (width / 2 + 0.28), y + offset, 0.05, 0.37, 2.62, 0.238)
    }
  }
  roof(solid, b)
}

function buildCampus() {
  const ground = new Batch(),
    paths = new Batch(),
    solid = new Batch(),
    contact = new Batch(true)
  terrain(ground)
  walks(paths)
  court(paths, solid, contact)
  canteen(solid, contact)
  for (const building of campus.buildings) classrooms(solid, contact, building)
  addDetails(solid, contact)
  const land = ground.finish(), paving = paths.finish(), model = solid.finish()
  projectSurface(land, 8, true)
  projectSurface(paving, 3, true)
  projectSurface(model, 2.4, false)
  const { ao, blades } = bakeGround(model, paving)
  return { land, paving, model, blades, ao, lawn: surface(true), stone: surface(false), occlusion: contact.finish() }
}

export function CampusArt() {
  const art = useMemo(buildCampus, [])
  useEffect(() => () => {
    for (const resource of Object.values(art)) resource.dispose()
  }, [art])
  return (
    <group>
      <mesh geometry={art.land} receiveShadow>
        <meshStandardMaterial vertexColors map={art.lawn} aoMap={art.ao} roughness={1} />
      </mesh>
      <mesh geometry={art.blades} receiveShadow>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={1} />
      </mesh>
      <mesh geometry={art.paving} receiveShadow>
        <meshStandardMaterial vertexColors map={art.stone} aoMap={art.ao} roughness={0.96} />
      </mesh>
      <mesh geometry={art.model} castShadow receiveShadow>
        <meshStandardMaterial vertexColors map={art.stone} bumpMap={art.stone} bumpScale={0.025} roughness={0.87} />
      </mesh>
      <mesh geometry={art.occlusion} renderOrder={-1}>
        <meshBasicMaterial vertexColors transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}
