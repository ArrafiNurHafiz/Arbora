import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { gsap } from 'gsap'
import type { Group } from 'three'
import { civicArt } from './civicArt'
import type { Vertex } from '../maps/Details'
import { road, streets } from '../maps/streets'
import { vehicle } from '../maps/vehicles'
import { Diorama, clay, coral, glass, ivory, jade, mango, slate, teal, timber } from './districtKit'
import type { District } from './types'

function sports(m: Diorama) {
  const { ground: g, solid: s } = m
  for (const x of [15.7, 44.3]) {
    m.path(x, 24, 4.6, 41)
    for (let i = 0; i < 5; i++) m.bed(x, 10 + i * 6.6, 2, true)
  }
  // Two rows of parking bays flanking the entrance promenade.
  for (const [x, rows] of [
    [7, 3],
    [52.4, 7],
  ]) {
    m.path(x, 1.4 + rows * 1.5, 11.6, rows * 3, slate)
    for (let i = 0; i <= rows; i++) {
      g.box(ivory, x + 3.05, 1.4 + i * 3, 0.05, 5.2, 0.12, 0)
      if (i < rows && i % 4 !== 1)
        vehicle(s, m.contact, x + 3.05, 2.9 + i * 3, [coral, glass, ivory, mango][i % 4])
    }
    g.box(ivory, x + 0.43, 1.4 + rows * 1.5, 0.053, 0.12, rows * 3, 0)
  }
  // Mini football pitch with alternating cuts, centre circle and recessed goals.
  const y = 15.1
  m.path(30, y, 24, 9.4, 0x388365)
  for (let i = 0; i < 10; i++) g.box(i % 2 ? 0x68ae65 : 0x74b86c, 21 + 2 * i, y, 0.043, 2, 8, 0)
  m.oval(ivory, 30, y, 1.62, 1.62, 0.061, 0.92)
  g.box(ivory, 30, y, 0.057, 0.13, 8, 0)
  for (const sign of [-1, 1]) {
    const x = 30 + sign * 10
    g.box(ivory, 30, y + sign * 4, 0.055, 20.1, 0.12, 0)
    g.box(ivory, x, y, 0.055, 0.12, 8, 0)
    g.box(ivory, x - sign * 2.6, y, 0.055, 0.12, 5.1, 0)
    for (const end of [-1, 1]) {
      g.box(ivory, x - sign * 1.3, y + end * 2.5, 0.055, 2.6, 0.12, 0)
      s.box(ivory, x, y + end * 1.4, 0, 0.13, 0.13, 1.92)
      s.rod(ivory, [x + sign * 1.07, y + end * 1.4, 0.07], [x, y + end * 1.4, 1.89], 0.048)
    }
    s.box(ivory, x, y, 1.88, 0.13, 2.92, 0.12)
    for (let k = -3; k <= 3; k++)
      s.rod(ivory, [x + sign, y + k * 0.35, 0.07], [x, y + k * 0.35, 1.89], 0.023, 0.023, 4)
    m.person(30 + sign * 1.5, y + sign * 0.7, sign > 0 ? coral : ivory, -sign * 1.4)
    m.person(30 + sign * 6.4, y - sign * 1.5, sign > 0 ? coral : ivory, -sign * 1.95)
  }
  s.rod(ivory, [30.6, y, 0.08], [30.6, y, 0.47], 0.19, 0.16, 8)
  // Blue and terracotta racquet court, opposite a three-tier grandstand.
  m.path(30, 31.05, 24, 9.4, clay)
  g.box(0x388a99, 30, 31.05, 0.043, 19.6, 7.8, 0)
  for (const sign of [-1, 1]) {
    for (const r of [3.9, 3.03]) g.box(ivory, 30, 31.05 + sign * r, 0.05, 19.6, 0.1, 0)
    for (const r of [9.8, 5.8]) g.box(ivory, 30 + sign * r, 31.05, 0.05, 0.1, r > 6 ? 7.8 : 6.1, 0)
    s.box(jade, 30, 31.05 + sign * 4.1, 0, 0.15, 0.15, 1.18)
    m.person(30 + sign * 7.3, 31.05 + sign, ivory, -sign * 1.57)
  }
  g.box(ivory, 30, 31.05, 0.055, 11.6, 0.1, 0)
  for (let i = 0; i < 4; i++) s.box(i === 3 ? ivory : jade, 30, 31.05, 0.25 + i * 0.26, 0.06, 8.2, 0.061)
  for (const x of [22.5, 30, 37.5]) {
    for (let row = 0; row < 3; row++) {
      const h = 0.45 + row * 0.51,
        n = 42.9 + row * 1.38
      s.box(0xd8c6ac, x, n, 0, 6.9, 1.38, h)
      for (let i = -3; i <= 3; i++) {
        const tone = row === 1 ? ivory : x === 30 ? coral : teal
        s.box(tone, x + i * 0.91, n, h, 0.76, 0.66, 0.16)
        s.box(tone, x + i * 0.91, n + 0.29, h + 0.16, 0.76, 0.11, 0.55)
      }
    }
  }
  for (const x of [6.5, 11.5, 49.5, 54.5]) {
    m.bed(x, 45.3, 5)
    m.bench(x, 43)
  }
  for (const x of [4.5, 11.4]) m.bed(x, 36.6, 6, true)
  m.person(15, 6.3, mango, 2.2)
  m.person(43.8, 26, jade)
}

function schoolRoute(m: Diorama) {
  const { solid: s, ground: g } = m
  for (const street of streets[2]) road(g, street)
  m.path(30, 21.3, 56, 4.7)
  m.path(27, 38, 43, 4)
  m.path(28, 6, 37, 4)
  for (const x of [11, 51, 56]) m.bed(x, 21.5, 4)
  m.bed(54.5, 29.5, 8)
  m.bed(6, 16.6, 5)
  // Bus shelters with metal roof ribs and timber seats.
  for (const [x, y] of [
    [41, 6.4],
    [17, 22],
    [41.2, 38],
  ]) {
    for (const side of [-1, 1]) {
      s.box(jade, x + side * 2.58, y, 0, 0.16, 0.16, 2.84)
      s.box(jade, x + side * 2.58, y, 2.66, 0.18, 2.62, 0.16)
    }
    s.box(teal, x, y, 2.81, 6.12, 2.88, 0.13)
    for (let i = -4; i <= 4; i++) s.box(0x77c0b6, x + i * 0.68, y, 2.94, 0.075, 2.88, 0.072)
    s.box(mango, x, y - 1.45, 2.51, 6.12, 0.11, 0.36)
    m.bench(x, y + 0.4)
  }
  for (const [x, y] of [
    [15, 43],
    [25, 43],
    [35, 43],
    [45, 43],
    [50, 5],
    [55, 5],
    [6, 20],
    [6, 37],
  ])
    m.bed(x, y, 5)
  for (const [x, y] of [
    [37.6, 6],
    [31, 8.4],
    [32.4, 18],
    [26.5, 24.6],
    [43, 36.8],
    [12, 21.5],
  ])
    m.person(x, y, ivory, 2.84, true)
  m.person(38.2, 7.1, jade, 2.51)
  m.person(27.7, 34.2, mango, 3)
}

function homes(m: Diorama) {
  const { solid: s } = m
  for (const side of [-1, 1]) {
    const x = 30 + side * 14.5
    m.path(x, 23.4, 4.9, 42.8)
    for (const y of [8.5, 23.5, 38.5]) {
      m.bed(x + side * 1.28, y - 2.9, 3, true)
      m.bed(x + side * 1.28, y + 3.6, 2, true)
      for (const end of [-1, 1]) {
        const n = y + end * 5.43
        s.box(0xf6d5a6, 30 + side * 22, n, 0, 11, 0.16, 0.46)
        for (let i = -3; i <= 3; i++) s.box(0xf6d5a6, 30 + side * 22 + i * 1.78, n, 0, 0.21, 0.21, 0.78)
      }
    }
    for (const y of [16, 31, 45.8]) m.bed(30 + side * 22, y, 9)
  }
  // A rubber play surface, twin swings, and a climbing tower with a yellow chute.
  m.oval(0xd1935c, 30, 15.1, 11.78, 4.7, 0.016)
  m.oval(0xf0b875, 30, 15.1, 11.34, 4.36, 0.026)
  m.oval(0xf5d08b, 24.6, 15.1, 5, 3.34, 0.036)
  m.oval(0x6cb8ab, 35, 15.3, 4.35, 3.32, 0.036)
  for (const sign of [-1, 1]) {
    for (const side of [-1, 1]) {
      s.rod(teal, [24 + sign * 2.5, 15 + side * 1.6, 0.04], [24 + sign * 2.5, 15, 3.14], 0.11, 0.11, 6)
      const x = 24 + sign * 1.2 + side * 0.45
      s.rod(jade, [x, 14.8, 0.61], [x, 15, 3], 0.037, 0.037, 4)
      s.box(timber, 36 + sign, 15 + side, 0, 0.19, 0.19, 3.72)
    }
    s.box(coral, 24 + sign * 1.2, 14.8, 0.59, 1.1, 0.48, 0.13)
    s.rod(coral, [31.4, 15 + sign * 0.64, 0.24], [35, 15 + sign * 0.64, 2.14], 0.12, 0.12)
  }
  s.box(coral, 24, 15, 3.05, 5.6, 0.23, 0.23)
  s.box(teal, 36, 15, 1.72, 2.4, 2.4, 0.24)
  s.rod(coral, [36, 15, 3.65], [36, 15, 4.83], 1.92, 0.06, 8)
  s.face(mango, [31.4, 14.36, 0.12], [35, 14.36, 1.96], [35, 15.64, 1.96], [31.4, 15.64, 0.12])
  for (let i = 0; i < 5; i++) s.box(mango, 37.2, 15, 0.25 + i * 0.34, 0.19, 1.82, 0.12)
  m.person(26.5, 12.5, teal, 3.9)
  m.person(30.3, 15, mango, 1.3, true)
  m.person(37.7, 16.8, ivory, -1.3, true)
  m.person(15.8, 22.3, coral, 0.17)
  m.person(43.5, 35.2, jade, 3.5)
  // The neighbourhood's communal dining court.
  m.path(30, 31, 24, 8.5)
  for (const x of [22, 30, 38]) {
    m.oval(0xd0ad80, x, 31, 3.6, 3.6, 0.046, 0.94)
    for (const side of [-1, 1]) m.bench(x, 31 + side * 1.46)
    s.rod(timber, [x, 31, 0], [x, 31, 0.8], 0.32, 0.15)
    s.rod(0xc68144, [x, 31, 0.8], [x, 31, 0.93], 1.06, 1.07, 12)
    s.rod(jade, [x, 31, 0.93], [x, 31, 3.16], 0.07)
    const rim = (i: number): Vertex => [
      x + 2 * Math.cos((i * Math.PI) / 5),
      31 + 2 * Math.sin((i * Math.PI) / 5),
      2.4,
    ]
    for (let i = 0; i < 10; i++)
      s.face(
        i % 2 ? ivory : x === 30 ? coral : teal,
        rim(i),
        rim(i + 1),
        [x, 31, 3.14],
        undefined,
        0.83,
        1.14,
      )
  }
  for (const x of [20, 25, 35, 40]) m.bed(x, 44.2, 4)
}

function market(m: Diorama) {
  const { solid: s, ground: g } = m
  m.path(24, 11.6, 26, 7.2)
  m.path(20, 24.4, 4, 18.4)
  m.path(37.5, 21.8, 31, 4.4)
  road(g, streets[4][0])
  m.path(27.5, 30, 31, 8.4)
  m.path(39.5, 37.8, 7, 5)
  // Striped canopies, folded valances, and fruit stacked in open crates.
  for (let i = 0; i < 5; i++) {
    const x = 13.5 + i * 5.2,
      color = [teal, coral, mango, glass, coral][i]
    m.contact.shade(x, 11.9, 0.052, 3, 2.35)
    for (const side of [-1, 1]) s.box(timber, x + side * 1.9, 12.6, 0, 0.13, 0.13, 3.12)
    s.box(0xc77a40, x, 11.1, 0.1, 4.1, 1.1, 0.72)
    for (let j = -3; j <= 3; j++) {
      const left = x + j * 0.68 - 0.34,
        right = left + 0.68,
        stripe = j % 2 ? color : ivory
      s.face(stripe, [left, 10.1, 2.39], [right, 10.1, 2.39], [right, 12.6, 3.2], [left, 12.6, 3.2])
      s.face(stripe, [left, 12.6, 3.2], [right, 12.6, 3.2], [right, 14, 2.42], [left, 14, 2.42])
      s.box(stripe, left + 0.34, 10.1, 2.08, 0.68, 0.07, 0.32)
    }
    for (const k of [-1, 0, 1]) {
      s.box(timber, x + k * 1.32, 11.1, 0.82, 1.24, 0.97, 0.22)
      for (let j = -1; j <= 1; j++) {
        const e = x + k * 1.32 + j * 0.36
        s.rod([0x8cb835, mango, coral][k + 1], [e, 11.1, 1.02], [e, 11.1, 1.35], 0.21, 0.13, 6)
      }
    }
  }
  // Clinic portico and a matching service van.
  for (const x of [46.2, 51.8]) s.box(ivory, x, 13.6, 0, 0.29, 0.29, 2.95)
  s.box(teal, 49, 12.95, 2.94, 6.6, 2.51, 0.27)
  s.box(teal, 49, 12.17, 3.48, 0.54, 0.2, 1.85)
  s.box(teal, 49, 12.18, 4.09, 1.84, 0.21, 0.56)
  vehicle(s, m.contact, 52, 16.9, ivory, 5.5)
  s.box(teal, 52, 16.9, 1.72, 1.13, 0.32, 0.05)
  s.box(teal, 52, 16.9, 1.72, 0.32, 1.13, 0.06)
  // Octagonal limestone fountain and low jets in the civic square.
  for (const radius of [3.65, 5.2, 6.7]) m.oval(0xbe885c, 28, 30, radius, radius * 0.59, 0.05, 0.94)
  s.rod(0xc2996c, [28, 30, 0], [28, 30, 0.46], 3.08, 3.2, 12)
  s.rod(ivory, [28, 30, 0.46], [28, 30, 0.64], 3.26, 3.26, 12)
  s.rod(0x52bec1, [28, 30, 0.64], [28, 30, 0.66], 2.88, 2.88, 12)
  s.rod(ivory, [28, 30, 0.66], [28, 30, 1.9], 0.72, 0.36, 8)
  s.rod(0xd3b389, [28, 30, 1.9], [28, 30, 2.36], 0.51, 1.53, 12)
  s.rod(0x64cdd0, [28, 30, 2.36], [28, 30, 2.41], 1.39, 1.39, 12)
  for (let i = 0; i < 8; i++) {
    const jet = (r: number, z: number): Vertex => [
      28 + r * Math.cos((i * Math.PI) / 4),
      30 + r * Math.sin((i * Math.PI) / 4),
      z,
    ]
    s.rod(0x9ce9df, jet(1.25, 2.39), jet(1.62, 2.46), 0.07)
    s.rod(0x9ce9df, jet(1.62, 2.46), jet(1.87, 0.66), 0.07, 0.1)
  }
  for (const x of [15, 20, 36, 40]) m.bench(x, 32.3)
  for (const [x, y] of [
    [6, 17],
    [6, 30],
    [15, 43],
    [24, 43],
    [33, 43],
    [40, 43],
    [48, 27],
    [55, 27],
  ])
    m.bed(x, y, 6)
  for (const [x, y] of [
    [19, 19],
    [35, 28.2],
    [23, 28],
    [41, 16],
    [50.5, 22],
  ])
    m.person(x, y, x % 2 ? coral : teal, 2.88)
}

function city(m: Diorama) {
  const { solid: s, ground: g } = m
  for (const x of [16, 44]) {
    m.path(x, 24, 4, 40)
    for (const y of [11, 21, 31, 41]) m.bed(x, y, 4, true)
  }
  // Light rail and station platform along the southern boulevard.
  m.path(30, 2.1, 57.5, 3.3, slate)
  for (let i = 2; i < 59; i++) g.box(0x494d48, i, 2, 0.046, 0.27, 2.6, 0)
  for (const sign of [-1, 1]) g.box(0xcfcfc1, 30, 2 + sign * 0.83, 0.058, 57.5, 0.13, 0)
  // Stepped reflecting pool and stone islands in the city park.
  m.oval(0xebd6a8, 30, 15.1, 11.94, 4.8, 0.022)
  m.oval(0x719f54, 30, 15.1, 10.4, 3.83, 0.031)
  m.oval(0x2f8785, 30, 15.1, 8.24, 3.41, 0.041)
  m.oval(0x5ab6b2, 30, 15.1, 7.88, 3.02, 0.051)
  for (const x of [25, 34]) {
    for (let i = -2; i <= 2; i++) s.box(0xdbc99d, x + i * 0.21, 15.1 + i * 1.16, 0.05, 1.43, 0.78, 0.16)
  }
  for (const x of [21, 39]) m.bed(x, 15.1, 3, true)
  for (let i = 0; i < 6; i++) {
    const x = 27 + i,
      y = 15 + Math.sin(2 * i)
    m.oval(0x55913b, x, y, 0.43, 0.4, 0.061)
    if (i % 2) s.rod(0xffac88, [x, y, 0.065], [x, y, 0.29], 0.08, 0.21, 6)
  }
  // Open-book sculpture on a circular dais facing the library walk.
  m.path(30, 31, 24, 8.8)
  m.oval(0xb88255, 30, 31, 8, 4.2, 0.05, 0.95)
  s.rod(0xceae82, [30, 31, 0], [30, 31, 0.38], 3.77, 3.52, 20)
  s.rod(jade, [30, 31, 0.38], [30, 31, 1.28], 2.46, 1.83, 12)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const reach = sign * (3.32 - i * 0.24),
        height = 1.86 + i * 0.53
      const a: Vertex = [30, 29.28, 1.29],
        b: Vertex = [30 + reach, 29.28, height]
      const c: Vertex = [30 + reach, 32.72, height],
        d: Vertex = [30, 32.72, 1.29]
      const tint = i === 0 ? coral : i % 2 ? ivory : 0xffd690
      s.face(tint, a, b, c, d, 0.72, 1.13)
      s.face(tint, d, c, b, a, 1.13, 0.72)
      s.rod(0xc47f34, b, c, 0.065, 0.065, 5)
    }
  }
  for (const x of [20, 40]) {
    m.bench(x, 29.5)
    m.bench(x, 33)
  }
  for (const x of [7, 21, 30, 39, 52]) m.bed(x, 45.3, 7)
  for (const x of [4, 11, 49, 56]) m.bed(x, 22, 5)
  for (const [x, y] of [
    [15, 15],
    [43.3, 7],
    [21, 31.5],
    [25, 28.5],
    [36, 31],
    [44.6, 25],
  ])
    m.person(x, y, x % 2 ? coral : glass, x * 0.4)
}

function buildDistrict(district: District) {
  const model = new Diorama(district)
  if (district.index >= 6) civicArt(model, district.index)
  else [sports, schoolRoute, homes, market, city][district.index - 1](model)
  return {
    land: model.ground.finish(),
    buildings: model.buildings.map((b) => b.finish()),
    objects: model.solid.finish(),
    contact: model.contact.finish(),
  }
}

function Tile({ district }: { district: District }) {
  const { land, buildings, objects, contact } = useMemo(() => buildDistrict(district), [district])
  useEffect(
    () => () => {
      land.dispose()
      for (const geometry of buildings) geometry.dispose()
      objects.dispose()
      contact.dispose()
    },
    [land, buildings, objects, contact],
  )
  return (
    <group position={[district.e, 0, -district.n]}>
      <mesh geometry={land} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      {buildings.map((geometry, i) => (
        <mesh key={i} geometry={geometry} name="building" castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.87} />
        </mesh>
      ))}
      <mesh geometry={objects} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.87} />
      </mesh>
      <mesh geometry={contact} renderOrder={-1}>
        <meshBasicMaterial vertexColors transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function DistrictArt({ districts, still }: { districts: District[]; still: boolean }) {
  const tiles = useRef<Group>(null)
  const previous = useRef(districts.length)
  const invalidate = useThree((s) => s.invalidate)
  const shadow = useThree((s) => s.gl.shadowMap)
  useLayoutEffect(() => {
    const start = previous.current
    previous.current = districts.length
    if (still || start >= districts.length) return
    // The campus is separate. Grow only newly mounted buildings, never the
    // land, planted trees or coverage grid. Coordinates stay in ground space.
    const scales = tiles.current!.children.slice(start - 1).flatMap((tile) =>
      tile.children.filter((object) => object.name === 'building').map((object) => object.scale),
    )
    const refresh = () => {
      shadow.needsUpdate = true
      invalidate()
    }
    const rise = gsap.fromTo(scales, { y: 0.01 }, {
      y: 1,
      delay: 0.45,
      duration: 0.63,
      stagger: { amount: 0.28 },
      ease: 'power2.out',
      onUpdate: refresh,
    })
    return () => {
      rise.kill()
      for (const scale of scales) scale.y = 1
      refresh()
    }
  }, [districts.length, still, invalidate, shadow])
  return (
    <group ref={tiles}>
      {districts.map((d) => d.index > 0 && <Tile key={d.index} district={d} />)}
    </group>
  )
}
