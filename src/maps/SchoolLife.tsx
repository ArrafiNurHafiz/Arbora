import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { IcosahedronGeometry, Matrix4, Vector3 } from 'three'
import { makeCast } from './actors'
import { StreetLife } from './StreetLife'
import type { DistrictOrigin } from './streets'
import type { Observation } from '../engine/model'
import { Batch, type Vertex } from './Details'
import { schoolSchedule, type SchoolSchedule } from './schoolSchedule'
import type { LifeClock } from './lifeClock'
import { adultCapacity, crowdRoutes, pedestrian, pupilCapacity, type Pedestrian, type Route } from './crowd'

const school = [{ index: 0, e: 0, n: 0 }]
const capacity = pupilCapacity + adultCapacity

function makePupils() {
  const white = 0xfffdf2,
    red = 0xce3127,
    skin = 0xc98453,
    hair = 0x342525
  const unit = new IcosahedronGeometry(1, 1)
  const vertices = unit.getAttribute('position')
  function oval(
    batch: Batch,
    color: number,
    x: number,
    y: number,
    h: number,
    w: number,
    d: number,
    r: number,
  ) {
    const point = (i: number): Vertex => [
      x + w * vertices.getX(i),
      y + d * vertices.getY(i),
      h + r * vertices.getZ(i),
    ]
    for (let i = 0; i < vertices.count; i += 3) batch.face(color, point(i), point(i + 1), point(i + 2))
  }

  function uniform(style: 'cap' | 'braid' | 'sport') {
    const b = new Batch()
    b.rod(red, [0, 0, 0.55], [0, 0, 0.73], 0.21, 0.19, 10)
    b.rod(white, [0, 0, 0.71], [0, 0, 1.13], 0.215, 0.188, 10)
    b.rod(skin, [0, 0, 1.09], [0, 0, 1.22], 0.094)
    oval(b, skin, 0, 0.022, 1.315, 0.211, 0.207, 0.226)
    oval(b, hair, 0, -0.017, 1.431, 0.232, 0.234, 0.164)
    for (const side of [-1, 1]) {
      oval(b, skin, side * 0.202, 0.012, 1.308, 0.032, 0.036, 0.05)
      b.box(hair, side * 0.078, 0.214, 1.304, 0.026, 0.02, 0.044)
      b.box(hair, side * 0.184, 0.058, 1.332, 0.047, 0.132, 0.107)
    }
    if (style !== 'sport') {
      const bag = style === 'cap' ? 0x186475 : 0xe6902b
      b.rod(red, [0, 0.213, 0.819], [0, 0.19, 1.118], 0.043, 0.027, 5)
      for (const side of [-1, 1]) {
        const x = side * 0.133
        b.rod(bag, [x, 0.157, 0.811], [x, 0.137, 1.135], 0.026)
        b.rod(bag, [x, 0.137, 1.135], [x, -0.224, 1.086], 0.026)
      }
      oval(b, bag, 0, -0.221, 0.91, 0.222, 0.139, 0.26)
      b.box(bag, 0, -0.338, 0.763, 0.276, 0.087, 0.167)
      b.box(0xffd582, 0, -0.383, 0.889, 0.244, 0.012, 0.024)
    }
    if (style === 'cap') {
      oval(b, red, 0, 0, 1.485, 0.248, 0.257, 0.157)
      oval(b, 0xe13f2d, 0, 0.199, 1.437, 0.213, 0.178, 0.037)
      b.box(0xffc74b, 0, 0.246, 1.485, 0.066, 0.017, 0.058)
    } else if (style === 'braid') {
      oval(b, hair, 0, -0.188, 1.312, 0.162, 0.11, 0.199)
      oval(b, hair, 0, -0.264, 1.203, 0.09, 0.105, 0.165)
      b.rod(red, [0, -0.256, 1.255], [0, -0.256, 1.306], 0.105)
    }
    return b
  }

  function visitor(tone: number, shopper: boolean) {
    const b = new Batch()
    b.rod(tone, [0, 0, 0.55], [0, 0, 1.1], 0.236, 0.206, 9)
    b.rod(skin, [0, 0, 1.09], [0, 0, 1.2], 0.098)
    oval(b, skin, 0, 0.02, 1.32, 0.21, 0.195, 0.23)
    oval(b, hair, 0, -0.034, 1.426, 0.228, 0.229, 0.164)
    for (const sign of [-1, 1]) {
      b.box(hair, sign * 0.077, 0.206, 1.304, 0.027, 0.02, 0.046)
      b.rod(white, [sign * 0.11, 0.18, 1.07], [0, 0.22, 0.98], 0.023)
    }
    if (shopper) {
      b.rod(0xe9ad45, [0, 0, 1.48], [0, 0, 1.51], 0.35)
      b.rod(0xffce70, [0, 0, 1.51], [0, 0, 1.66], 0.25, 0.17)
      b.rod(0x794129, [-0.17, 0.147, 1.11], [0.23, 0.18, 0.69], 0.027)
      b.box(0x964c28, 0.24, 0.17, 0.49, 0.22, 0.14, 0.22)
      b.box(0xe99b3b, 0.24, 0.18, 0.64, 0.23, 0.16, 0.09)
    } else {
      b.rod(0x1e5854, [0, 0, 0.61], [0, 0, 0.67], 0.24)
      oval(b, hair, 0, -0.19, 1.31, 0.136, 0.14, 0.154)
    }
    return b
  }

  // Limb origins are their joints; paired instances swing in opposite directions.
  const leg = new Batch(),
    shin = new Batch(),
    arm = new Batch(),
    mouth = new Batch(),
    contact = new Batch(true),
    ball = new Batch()
  leg.rod(skin, [0, 0, -0.305], [0, 0, -0.125], 0.07, 0.082)
  leg.rod(red, [0, 0, -0.223], [0, 0, 0.038], 0.109, 0.1)
  shin.rod(skin, [0, 0, -0.205], [0, 0, 0.025], 0.063, 0.073)
  shin.rod(white, [0, 0, -0.27], [0, 0, -0.101], 0.072, 0.076)
  shin.box(0x263539, 0, 0.045, -0.318, 0.151, 0.243, 0.108)
  shin.box(0xeee8d6, 0, 0.045, -0.34, 0.153, 0.246, 0.023)
  arm.rod(skin, [0, 0.081, -0.414], [0, 0, -0.086], 0.059, 0.067)
  arm.rod(white, [0, 0.018, -0.171], [0, 0, 0.048], 0.093, 0.079)
  oval(arm, skin, 0, 0.083, -0.415, 0.068, 0.071, 0.074)
  oval(mouth, 0x6a3027, 0, 0, 0, 0.043, 0.013, 0.009)
  contact.shade(0, 0, 0.009, 0.57, 0.63, 0.47)
  contact.shade(0, 0, 0.01, 0.34, 0.29, 0.29)
  oval(ball, 0xfa701d, 0, 0, 0, 0.18, 0.18, 0.18)
  for (const axis of [0, 1]) {
    const seam = (i: number): Vertex => {
      const angle = (i * Math.PI) / 6,
        a = 0.178 * Math.sin(angle)
      return [axis ? a : 0, axis ? 0 : a, 0.178 * Math.cos(angle)]
    }
    for (let i = 0; i < 12; i++) ball.rod(0x733520, seam(i), seam(i + 1), 0.011, 0.011, 4)
  }

  const trouser = new Batch(), boot = new Batch()
  trouser.rod(0x234353, [0, 0, -0.304], [0, 0, 0.034], 0.093, 0.111)
  boot.rod(0x234353, [0, 0, -0.26], [0, 0, 0.024], 0.08, 0.093)
  boot.box(0x382924, 0, 0.054, -0.324, 0.152, 0.238, 0.103)
  const cast = makeCast()
  const caps = cast.instance(uniform('cap'), pupilCapacity),
    braids = cast.instance(uniform('braid'), pupilCapacity),
    players = cast.instance(uniform('sport'), 3),
    mouths = cast.instance(mouth, pupilCapacity),
    shoppers = cast.instance(visitor(0xd75537, true), adultCapacity),
    adults = cast.instance(visitor(0x249b8a, false), adultCapacity),
    arms = cast.instance(arm, capacity * 2),
    legs = cast.instance(leg, pupilCapacity * 2),
    shins = cast.instance(shin, pupilCapacity * 2),
    trousers = cast.instance(trouser, adultCapacity * 2),
    boots = cast.instance(boot, adultCapacity * 2),
    shadows = cast.instance(contact, capacity + 1, cast.shade),
    basketball = cast.instance(ball, 1)
  unit.dispose()
  const root = new Matrix4(),
    chest = new Matrix4(),
    part = new Matrix4(),
    knee = new Matrix4(),
    size = new Vector3()
  const sample: Pedestrian = { e: 0, n: 0, bearing: 0, pace: 0, phase: 0, speaking: false, bounce: 0 }

  function pose(routes: Route[], seconds: number, conversation: number | null) {
    cast.reset()
    for (const route of routes) {
      const { adult, player, role, seed, friend, partner } = route
      const { e, n, bearing, pace, phase, speaking, bounce } = pedestrian(route, seconds, conversation, sample)
      const scale = (adult ? 1.08 : 0.95) + seed * 0.1
      const running = role === 'runner'
      const stride = Math.sin(phase) * (running ? 0.57 : 0.44) * pace
      root.makeRotationY(-bearing * Math.PI / 180).scale(size.setScalar(scale))
      root.setPosition(e, route.floor, -n)
      shadows.setMatrixAt(shadows.count++, root)
      const braid = friend === undefined ? seed > 0.5 : partner === (friend === 0 ? 1 : 0)
      const torso = adult
        ? role === 'buyer' || role === 'commuter'
          ? shoppers
          : adults
        : player
          ? players
          : braid
            ? braids
            : caps
      const thighs = adult ? trousers : legs
      const feet = adult ? boots : shins
      const bob = (adult ? 0.005 : 0.02) - 0.24 * stride * stride
      const sway = Math.cos(phase) * pace
      const breath = Math.sin(seconds * (1.8 + seed * 0.5) + 6 * seed)
      const beat = Math.sin(seconds * 6.4 + 5 * seed)
      const gesture = speaking ? Math.min(1, 0.25 + 4 * Math.abs(Math.sin(seconds * Math.PI / 4))) : 0
      const lean = running ? -0.13 * pace : -0.014 * breath - gesture * (0.055 + 0.035 * beat)
      // Pivot at the waist so the feet stay planted as shoulders rise and nod.
      chest.makeRotationY(-stride * 0.17).multiply(part.makeRotationX(lean))
      chest.setPosition(0.028 * sway, bob + 0.009 * breath, -0.65 * lean).premultiply(root)
      torso.setMatrixAt(torso.count++, chest)
      if (!adult) {
        const syllable = speaking ? 1.4 + 1.3 * Math.sin(seconds * 19 + 3 * seed) : 0
        part.makeScale(1, 1 + syllable, 1).setPosition(0, 1.232, -0.212)
        mouths.setMatrixAt(mouths.count++, part.premultiply(chest))
      }
      for (let side = -1; side <= 1; side += 2) {
        const bend = Math.max(0, side * sway) * (running ? 1.12 : 0.68)
        part.makeRotationX(side * stride + 0.55 * bend).setPosition(side * 0.11, 0.6 + bob, 0)
        thighs.setMatrixAt(thighs.count++, part.premultiply(root))
        knee.makeRotationX(-bend).setPosition(0, -0.28, 0)
        feet.setMatrixAt(feet.count++, knee.premultiply(part))
        let swing = -side * stride + 0.05 * breath
        if (friend !== undefined) {
          const leading = side === (partner ? 1 : -1)
          swing += leading ? 0.2 + gesture * (1.24 + 0.38 * beat) : 0.16 + gesture * (0.3 - 0.24 * beat)
        } else if (running) swing += 0.68
        else if (role === 'vendor') swing = 0.81 + side * 0.47 * Math.sin(3.5 * seconds + 6 * seed)
        else if (role === 'parent' && !route.distance && side > 0) swing = 2.35 + 0.39 * beat
        else if (role === 'dribble' && side === 1) swing = 0.52 + 0.65 * bounce
        else if (role === 'guard') swing = 1.93 + side * stride + 0.14 * beat
        else if (role === 'wing' && side === -1) swing = 1.8 + 0.5 * breath
        else if ((role === 'canteen' || role === 'buyer') && side > 0) swing += (1 - pace) * (0.94 + 0.18 * beat)
        part.makeRotationX(swing).setPosition(side * 0.237, 1.052, 0)
        arms.setMatrixAt(arms.count++, part.premultiply(chest))
      }
      if (role === 'dribble') {
        part.makeTranslation(0.31, 0.18 + bounce * 0.64, -0.45)
        basketball.setMatrixAt(basketball.count++, part.premultiply(root))
        part.makeScale(0.45, 1, 0.45).setPosition(0.31, 0, -0.45)
        shadows.setMatrixAt(shadows.count++, part.premultiply(root))
      }
    }
    cast.commit()
  }
  return { meshes: cast.meshes, pose, dispose: cast.dispose }
}

function Pupils({
  gate,
  court,
  north,
  period,
  clock,
  districts,
}: SchoolSchedule & {
  clock: LifeClock
  districts: DistrictOrigin[]
}) {
  const pupils = useMemo(makePupils, [])
  useEffect(() => pupils.dispose, [pupils])
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const routes = crowdRoutes({ gate, court, north, period }, districts)
    return clock.subscribe((seconds) => {
      pupils.pose(routes, seconds, clock.conversation)
      invalidate()
    })
  }, [gate, court, north, period, districts, clock, pupils, invalidate])
  return pupils.meshes.map((mesh) => <primitive object={mesh} key={mesh.uuid} />)
}

export function SchoolLife({
  time,
  observations,
  clock,
  daylight,
  districts = school,
}: {
  time: string
  districts?: DistrictOrigin[]
  observations: Observation[]
  clock: LifeClock
  daylight: boolean
}) {
  const schedule = schoolSchedule(time, observations, daylight)
  return (
    schedule && (
      <>
        <Pupils {...schedule} clock={clock} districts={districts} />
        <StreetLife districts={districts} clock={clock} />
      </>
    )
  )
}
