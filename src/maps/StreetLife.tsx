import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { DoubleSide, IcosahedronGeometry, Matrix4, MeshBasicMaterial } from 'three'
import { campus } from '../engine/model'
import { Batch, type Vertex } from './Details'
import { makeCast } from './actors'
import type { LifeClock } from './lifeClock'
import type { DistrictOrigin } from './streets'
import { birdPose, trafficRoutes, vehiclePose, type VehicleRoute } from './traffic'
import { scooter, tram, vehicle } from './vehicles'

function clouds() {
  const b = new Batch()
  const shape = new IcosahedronGeometry(1, 1)
  const v = shape.getAttribute('position')
  for (const [x, n, h, size] of [
    [-3.1, 0, 0, 1.4], [-1.5, 0.4, 0.35, 1.9], [0.6, 0, 0.76, 2.55], [2.9, 0.1, 0.13, 1.63],
  ]) {
    const point = (i: number): Vertex => [
      x + v.getX(i) * size, n + v.getY(i) * size * 0.74, h + v.getZ(i) * size * 0.63,
    ]
    for (let i = 0; i < v.count; i += 3) {
      const tone = v.getZ(i) > 0 ? 0xfffdf4 : 0xd2e4ea
      b.face(tone, point(i), point(i + 1), point(i + 2))
    }
  }
  shape.dispose()
  return b
}

function makeStreetLife(districts: DistrictOrigin[]) {
  const cast = makeCast()
  const traffic = new Map<VehicleRoute['kind'], VehicleRoute[]>()
  for (const route of trafficRoutes(districts)) {
    const group = traffic.get(route.kind)
    if (group) group.push(route)
    else traffic.set(route.kind, [route])
  }
  const fleet = Array.from(traffic, ([kind, trips]) => {
    const body = new Batch(), shadow = new Batch(true)
    if (kind === 'scooter') scooter(body, shadow)
    else if (kind === 'tram') tram(body, shadow)
    else if (kind === 'bus') vehicle(body, shadow, 0, 0, 0xffae36, 9.4)
    else vehicle(body, shadow, 0, 0, 0xe4583b)
    const shell = cast.instance(body, trips.length)
    const patch = cast.instance(shadow, trips.length, cast.shade)
    // The tram asset starts at the rear carriage; poses anchor the whole train.
    if (kind === 'tram') {
      shell.geometry.translate(-5.225, 0, 0)
      patch.geometry.translate(-5.225, 0, 0)
    }
    return { kind, trips, shell, patch }
  })

  // Short forked tails, swept wings with a pale shoulder flash, and a glide
  // between beats. The flock skims one edge, never the middle of a zone.
  const ink = 0x1f454a, feather = 0x365d62
  const body = new Batch(), wing = new Batch()
  body.rod(ink, [-0.4, 0, 0], [0.26, 0, 0], 0.054, 0.12)
  body.rod(ink, [0.26, 0, 0], [0.43, 0, 0], 0.12, 0.03)
  for (const side of [-1, 1])
    body.face(ink, [-0.2, 0, 0], [-0.57, side * 0.22, 0], [-0.34, 0, 0.04])
  wing.face(feather, [-0.18, 0, 0], [0.21, 0, 0], [0.02, 0.55, 0.1], [-0.22, 0.42, 0.08])
  wing.face(ink, [-0.22, 0.42, 0.08], [0.02, 0.55, 0.1], [-0.51, 1.04, 0.06])
  wing.face(0xffedc6, [0.1, 0.28, 0.06], [-0.2, 0.22, 0.05], [-0.19, 0.09, 0.022])
  const plumage = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })
  const flock = cast.instance(body, 3, plumage), wings = cast.instance(wing, 6, plumage)
  const sky = cast.instance(clouds(), 2, new MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, opacity: 0.4,
  }))
  const district = districts[districts.length - 1]
  const { e, n } = district
  // Keep the cloud banks over the exposed edges as the neighbouring plinths fill in.
  const northOpen = !districts.some((d) => d.e === e && d.n === n + campus.depth)
  const eastOpen = !districts.some((d) => d.n === n && d.e === e + campus.width)
  const farBank = northOpen ? n + campus.depth + 1 : n - 12
  const sideBank = eastOpen ? e + campus.width + 4 : e - 9
  const root = new Matrix4(), part = new Matrix4()
  function pose(t: number) {
    cast.reset()
    for (const { kind, trips, shell, patch } of fleet) {
      for (const route of trips) {
        const p = vehiclePose(route, t)
        if (!p.scale) continue
        const along = p.reverse ? -p.scale : p.scale
        root.makeScale(along, p.scale, along).setPosition(p.e, 0.06 * (1 - p.scale), -p.n)
        patch.setMatrixAt(patch.count++, root)
        if (kind === 'scooter') part.makeRotationX(0.054 * p.suspension)
        else part.makeRotationZ(kind === 'tram' ? 0 : (kind === 'bus' ? 0.003 : 0.008) * p.suspension)
        shell.setMatrixAt(shell.count++, part.premultiply(root))
      }
    }
    for (let i = 0; i < 3; i++) {
      const bird = birdPose(district, t, i)
      root.makeRotationY(bird.heading).multiply(part.makeRotationX(bird.bank)).setPosition(bird.e, bird.h, -bird.n)
      flock.setMatrixAt(flock.count++, root)
      for (let side = -1; side <= 1; side += 2) {
        part.makeRotationX(side * (0.17 + 0.92 * bird.beat) + (side < 0 ? Math.PI : 0))
        wings.setMatrixAt(wings.count++, part.premultiply(root))
      }
    }
    sky.setMatrixAt(sky.count++, root.makeTranslation(e + 22 + 17 * Math.sin(0.039 * t - 1.1), 7.6, -farBank))
    sky.setMatrixAt(sky.count++, root.makeScale(0.73, 0.73, 0.73).setPosition(sideBank, 9, -n - 24 - 13 * Math.sin(0.047 * t - 0.8)))
    cast.commit()
  }
  return { meshes: cast.meshes, dispose: cast.dispose, pose }
}

export function StreetLife({ districts, clock }: { districts: DistrictOrigin[]; clock: LifeClock }) {
  const model = useMemo(() => makeStreetLife(districts), [districts])
  useEffect(() => model.dispose, [model])
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => clock.subscribe((seconds) => {
    model.pose(seconds)
    invalidate()
  }), [clock, model, invalidate])
  return model.meshes.map((mesh) => <primitive key={mesh.uuid} object={mesh} />)
}
