import type { Batch, Vertex } from './Details'

const ivory = 0xfff4db,
  glass = 0x315862,
  tire = 0x323638,
  chrome = 0xb3c3b9,
  red = 0xe34b33

// The same shell serves parked cars, traffic, the clinic van and long transit vehicles.
export function vehicle(s: Batch, ao: Batch, x: number, y: number, paint: number, length = 4.1) {
  const bus = length > 6,
    half = length / 2,
    depth = bus ? 2.36 : 1.84
  const roof = bus ? 2.93 : 1.59,
    cabin = length - (bus ? 0.22 : 1.34),
    bays = bus ? 7 : 2
  ao.shade(x, y, 0.075, half * 1.4, depth * 0.8, 0.69)
  s.box(paint, x, y, 0.32, length, depth, bus ? 1.14 : 0.62)
  s.box(glass, x, y, bus ? 1.46 : 0.94, cabin, depth - 0.15, roof - (bus ? 1.46 : 0.94))
  s.box(bus ? ivory : paint, x, y, roof, cabin + 0.07, depth - 0.09, 0.13)
  for (let j = 1; j < bays; j++)
    s.box(paint, x + cabin * (j / bays - 0.5), y, bus ? 1.46 : 0.94, 0.1, depth - 0.09, bus ? 1.47 : 0.65)
  if (bus) {
    s.box(0x205457, x, y, 1.11, length + 0.01, depth + 0.02, 0.15)
    for (const side of [-1, 1]) s.box(0x9ab5af, x + side * 2, y, roof + 0.13, 1.3, 1.2, 0.13)
  } else {
    const nose = x + cabin / 2
    const screen = (side: number, rise: number): Vertex => [
      nose + 0.49 * (1 - rise),
      y + side * 0.84,
      0.94 + rise * 0.65,
    ]
    s.face(0x47868e, screen(-1, 0), screen(1, 0), screen(1, 1), screen(-1, 1), 0.76, 1.2)
    for (const side of [-1, 1]) {
      const corner: Vertex = [nose, y + side * 0.84, 0.94]
      if (side < 0) s.face(glass, corner, screen(side, 0), screen(side, 1))
      else s.face(glass, corner, screen(side, 1), screen(side, 0))
      s.rod(paint, screen(side, 0), screen(side, 1), 0.045, 0.045, 4)
      s.box(chrome, x + half * side, y, 0.4, 0.085, 1.69, 0.12)
      s.box(red, x - half, y + side * 0.61, 0.69, 0.07, 0.38, 0.17)
      s.box(paint, x + 1.29, y + side * 0.96, 0.96, 0.21, 0.18, 0.15)
    }
    s.box(tire, x + half, y, 0.56, 0.055, 0.65, 0.27)
  }
  for (const side of [-1, 1]) {
    s.box(ivory, x + half, y + side * 0.61, 0.59, 0.065, 0.36, 0.2)
    for (const axle of [-1, 1]) {
      const wx = x + axle * (half - (bus ? 1.53 : 0.83)),
        wy = y + side * depth * 0.5,
        r = bus ? 0.46 : 0.32
      s.rod(tire, [wx, wy - side * 0.23, r + 0.04], [wx, wy + side * 0.05, r + 0.04], r, r, 9)
      s.rod(chrome, [wx, wy + side * 0.05, r + 0.04], [wx, wy + side * 0.08, r + 0.04], r * 0.56, r * 0.56, 7)
    }
  }
}

export function tram(s: Batch, ao: Batch) {
  for (const x of [0, 10.45]) {
    vehicle(s, ao, x, 0, 0x239783, 10.2)
    for (const sign of [-1, 1]) {
      s.box(0xffae36, x, sign * 1.19, 0.95, 10.1, 0.04, 0.19)
      s.box(ivory, x + sign * 3.59, 0, 0.58, 1.16, 2.42, 2.32)
      s.box(0x205457, x + sign * 3.59, 0, 1.49, 0.97, 2.46, 1.17)
    }
  }
}

export function scooter(s: Batch, ao: Batch) {
  ao.shade(0, 0, 0.078, 1.34, 0.56, 0.68)
  for (const sign of [-1, 1]) {
    const x = sign * 0.63
    s.rod(tire, [x, -0.1, 0.36], [x, 0.1, 0.36], 0.32, 0.32, 10)
    s.rod(chrome, [x, -0.11, 0.36], [x, 0.11, 0.36], 0.19, 0.19, 8)
    s.rod(glass, [x, 0, 0.36], [x * 0.66, 0, 0.73], 0.096)
    s.rod(glass, [-0.16, sign * 0.12, 0.82], [0.2, sign * 0.25, 0.51], 0.105)
    s.rod(0x1c836e, [-0.05, sign * 0.19, 1.28], [0.45, sign * 0.32, 1.13], 0.098, 0.07)
  }
  s.box(red, -0.28, 0, 0.53, 1.06, 0.46, 0.28)
  s.box(tire, -0.31, 0, 0.81, 0.92, 0.48, 0.13)
  s.rod(red, [0.32, 0, 0.42], [0.55, 0, 1.13], 0.13, 0.24)
  s.rod(tire, [0.47, -0.39, 1.13], [0.47, 0.39, 1.13], 0.047)
  s.rod(ivory, [0.59, 0, 1.06], [0.8, 0, 1.06], 0.145, 0.11)
  s.rod(0x229878, [-0.21, 0, 0.88], [-0.08, 0, 1.4], 0.19, 0.25)
  s.rod(ivory, [-0.035, 0, 1.35], [0.03, 0, 1.74], 0.27, 0.24, 9)
  s.rod(ivory, [0.03, 0, 1.74], [0.03, 0, 1.82], 0.24, 0.12, 9)
  s.box(glass, 0.23, 0, 1.47, 0.13, 0.41, 0.2)
}
