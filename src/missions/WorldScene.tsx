import {
  Component,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { gsap } from 'gsap'
import { Plus, X } from 'lucide-react'
import * as THREE from 'three'
import { CampusArt } from '../maps/CampusArt'
import { SchoolLife } from '../maps/SchoolLife'
import { useProjection } from '../maps/useProjection'
import { renderQuality } from '../maps/quality'
import { DistrictArt } from './DistrictArt'
import { WorldTrees } from './WorldTrees'
import type { District, MissionMapProps } from './types'
import './worldscene.css'

class SceneBoundary extends Component<{ onFallback: () => void; children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFallback()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

interface Bounds {
  x: number
  z: number
  width: number
  depth: number
  roof: number
}

function bounds(districts: District[]): Bounds {
  let west = Infinity,
    east = -Infinity,
    north = -Infinity,
    south = Infinity,
    roof = 0
  for (const d of districts) {
    for (const building of d.site.buildings) roof = Math.max(roof, building.height)
    west = Math.min(west, d.e)
    east = Math.max(east, d.e + d.site.width)
    north = Math.max(north, d.n + d.site.depth)
    south = Math.min(south, d.n)
  }
  return { x: (west + east) / 2, z: -(north + south) / 2, width: east - west, depth: north - south, roof }
}

function Sunlight({
  area,
  frame,
  ids,
  resolution,
}: Pick<MissionMapProps, 'frame' | 'ids'> & {
  area: Bounds
  resolution: number
}) {
  const { x, z, width, depth } = area
  const target = useMemo(() => new THREE.Object3D(), [])
  const shadow = useThree((s) => s.gl.shadowMap)
  const { azimuth, altitude } = frame.sun
  const noon = THREE.MathUtils.smoothstep(altitude, 0.03, 0.95)
  const beam = useMemo(
    () => new THREE.Color(azimuth < Math.PI ? '#ffb25f' : '#ff9453').lerp(new THREE.Color('#fff3d9'), noon),
    [azimuth, noon],
  )
  const radius = Math.hypot(width, depth) / 2 + 4
  const reach = 2 * radius * Math.cos(altitude)
  // Orbiting changes only the view, never the depth map of the sun.
  useLayoutEffect(() => {
    shadow.needsUpdate = true
  }, [shadow, resolution, frame, ids, x, z, radius])
  return (
    <>
      <hemisphereLight color="#e3f2ff" groundColor="#fee0bb" intensity={1.57} />
      <primitive object={target} position={[x, 0, z]} />
      <directionalLight
        key={`${radius}:${resolution}`}
        target={target}
        position={[
          x + reach * Math.sin(azimuth),
          2 * radius * Math.sin(altitude),
          z - reach * Math.cos(azimuth),
        ]}
        color={beam}
        intensity={THREE.MathUtils.smoothstep(altitude, 0, 0.14) * (2.66 - noon * 0.33)}
        castShadow={altitude > 0}
        shadow-mapSize-width={resolution}
        shadow-mapSize-height={resolution}
        shadow-camera-left={-radius}
        shadow-camera-right={radius}
        shadow-camera-top={radius}
        shadow-camera-bottom={-radius}
        shadow-camera-near={1}
        shadow-camera-far={radius * 4}
        shadow-normalBias={0.03}
        shadow-bias={-0.0001}
        shadow-radius={((4.5 - noon * 1.6) * resolution) / 2048}
      />
      <directionalLight position={[-20, 38, 40]} color="#d3edff" intensity={0.42} />
      <directionalLight position={[36, 12, -52]} color="#fff1bf" intensity={0.6 - 0.32 * noon} />
    </>
  )
}

function Coverage({ world, frame, ids }: Pick<MissionMapProps, 'world' | 'frame' | 'ids'>) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree((s) => s.invalidate)
  const { zones } = world.site
  const capacity = frame.base.reduce((total, mask) => total + mask.length * 32, 0)
  useLayoutEffect(() => {
    const cells = mesh.current!
    const matrix = new THREE.Matrix4().makeRotationX(-Math.PI / 2)
    let count = 0
    zones.forEach((zone, i) => {
      const columns = zone.width * 2
      frame.base[i].forEach((bits, word) => {
        for (const id of ids) bits |= frame.masks[id][i][word]
        while (bits) {
          const k = word * 32 + 31 - Math.clz32(bits)
          bits &= ~(1 << (k % 32))
          cells.setMatrixAt(
            count++,
            matrix.setPosition(
              zone.e + (k % columns) * 0.5 + 0.25,
              0.115,
              -zone.n - Math.floor(k / columns) * 0.5 - 0.25,
            ),
          )
        }
      })
    })
    cells.count = count
    cells.instanceMatrix.needsUpdate = true
    cells.computeBoundingSphere()
    invalidate()
  }, [frame, ids, zones, invalidate])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, capacity]}>
      <planeGeometry args={[0.46, 0.46]} />
      <meshBasicMaterial color="#10736d" transparent opacity={0.82} depthWrite={false} />
    </instancedMesh>
  )
}

type Layer = RefObject<HTMLDivElement | null>

function Labels({ world, lang, ids, hint, overview, onPick, layer }: MissionMapProps & { layer: Layer }) {
  const { active } = world
  const plant = lang === 'id' ? 'Tanam' : 'Plant'
  const remove = lang === 'id' ? 'Cabut' : 'Remove'
  const blocked = lang === 'id' ? 'Ditutup' : 'Blocked'
  const selected = useMemo(() => new Set(ids), [ids])
  return (
    <div ref={layer} className="world-labels">
      {overview ? (
        world.districts.map((d) => (
          <span
            key={d.index}
            className="world-district"
            role="img"
            title={d.name[lang]}
            aria-label={`${d.index + 1}. ${d.name[lang]}`}
            aria-current={d.index === active.index ? 'step' : undefined}
            data-e={d.e + d.site.width / 2}
            data-n={d.n + d.site.depth / 2}
          >
            <span>{d.name[lang]}</span>
            <span className="district-number">{d.index + 1}</span>
          </span>
        ))
      ) : (
        <>
          {world.site.candidates.map((site, i) => {
            const planted = selected.has(site.id)
            const banned = world.scenario.banned.includes(site.id)
            const action = `${banned ? blocked : planted ? remove : plant} ${site.id}`
            const zone = active.site.zones[Math.floor(i / 6)]
            return (
              <button
                type="button"
                key={site.id}
                data-e={site.e}
                data-n={site.n}
                data-offset={site.e - zone.e - zone.width / 2}
                data-long={site.id.length > 2 || undefined}
                data-hint={(!banned && hint === site.id) || undefined}
                disabled={banned}
                aria-disabled={banned || undefined}
                aria-label={action}
                title={action}
                aria-pressed={planted}
                onClick={banned ? undefined : () => onPick(site.id)}
              >
                {banned ? (
                  <X aria-hidden="true" strokeWidth={3} />
                ) : planted ? (
                  site.id
                ) : (
                  <Plus aria-hidden="true" strokeWidth={2.5} />
                )}
              </button>
            )
          })}
          {active.site.zones.map((zone, i) => (
            <span
              key={zone.id}
              data-e={zone.e + zone.width / 2}
              data-n={
                active.index === 0
                  ? zone.n + (zone.id === 'J' ? 0.6 : -1)
                  : active.site.candidates[i * 6].n > zone.n
                    ? zone.n - 2.6
                    : zone.n + zone.depth + 2.6
              }
            >
              {active.zoneNames[i][lang]}
            </span>
          ))}
        </>
      )}
    </div>
  )
}

function ProjectLabels({ layer }: { layer: Layer }) {
  const point = useMemo(() => new THREE.Vector3(), [])
  useProjection(({ camera, size }) => {
    const root = layer.current
    if (!root) return
    const m = camera.matrixWorldInverse.elements
    // Expand a compressed row around its midpoint rather than stacking hit targets.
    const east = Math.hypot(m[0], m[1])
    const diameter = THREE.MathUtils.clamp(Math.floor(3.45 * east * camera.zoom), 24, 36)
    const spread = Math.max(0, (diameter + 2) / (4 * east) - camera.zoom)
    root.style.setProperty('--world-pin', `${diameter}px`)
    // Switch to numbered map keys before neighboring labels touch, including
    // when a rotated grid foreshortens one axis.
    const pitch = 48 * Math.hypot(m[1], m[9]) * camera.zoom
    root.toggleAttribute('data-compact', pitch < 126)
    for (const child of root.children) {
      const el = child as HTMLElement
      const { e, n, offset } = el.dataset
      point.set(Number(e), 0.35, -Number(n)).project(camera)
      const move = offset ? Number(offset) * spread : 0
      const x = ((point.x + 1) * size.width) / 2 + m[0] * move
      const y = ((1 - point.y) * size.height) / 2 - m[1] * move
      el.hidden = x < 0 || x > size.width || y < 0 || y > size.height
      if (el.hidden) continue
      el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`
      if (move && Math.abs(move) * east > diameter / 2) {
        el.style.setProperty('--site-x', `${-m[0] * move}px`)
        el.style.setProperty('--site-y', `${m[1] * move}px`)
        el.setAttribute('data-displaced', '')
      } else el.removeAttribute('data-displaced')
    }
  })
  return null
}

function fitView(width: number, height: number, area: Bounds, wide: boolean) {
  const { x, z, width: w, depth: d, roof } = area
  const angle = width < 620 ? 0.12 : wide ? 0.28 : 0.42
  const tilt = wide ? 0.48 : 0.63
  const sin = Math.sin(angle),
    cos = Math.cos(angle)
  const projected = (w * sin + d * cos) * Math.cos(tilt) + (roof + 2) * Math.sin(tilt)
  const zoom = Math.min(width / (w * cos + d * sin + 4), height / (projected + 4))
  const center = new THREE.Vector3(x, (roof - 2) / 2, z)
  const eye = new THREE.Vector3().setFromSphericalCoords(250, tilt, angle).add(center)
  return { center, eye, zoom }
}

function Rig({
  area,
  world,
  overview,
  reduced,
  reset,
  lang,
  onFallback,
}: MissionMapProps & { area: Bounds }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const previous = useRef<number | null>(null)
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  const canvas = useThree((s) => s.gl.domElement)
  const { width, height } = useThree((s) => s.size)
  const { index } = world.active
  const { x, z, width: span, depth, roof } = area
  useLayoutEffect(() => {
    const orbit = controls.current!
    const all = fitView(width, height, { x, z, width: span, depth, roof }, true)
    const active = fitView(width, height, bounds([world.active]), false)
    const end = overview ? all : active
    const first = previous.current === null
    const expanded = previous.current !== null && index > previous.current
    previous.current = index
    orbit.minZoom = all.zoom * 0.85
    orbit.maxZoom = active.zoom * 4
    const draw = (zoom = camera.zoom) => {
      camera.zoom = THREE.MathUtils.clamp(zoom, orbit.minZoom, orbit.maxZoom)
      camera.updateProjectionMatrix()
      orbit.update()
      invalidate()
    }
    const flight = gsap.timeline({ onUpdate: draw, defaults: { ease: 'power2.inOut' } })
    function fly({ center, eye, zoom }: typeof end, duration: number) {
      flight
        .to(orbit.target, { x: center.x, y: center.y, z: center.z, duration })
        .to(camera.position, { x: eye.x, y: eye.y, z: eye.z, duration }, '<')
        .to(camera, { zoom, duration }, '<')
    }
    if (first || reduced) {
      camera.position.copy(end.eye)
      orbit.target.copy(end.center)
      draw(end.zoom)
    } else {
      if (expanded && !overview) fly(all, 0.8)
      fly(end, expanded ? 0.9 : 0.55)
    }
    const cancel = () => {
      flight.kill()
    }
    const direction = new THREE.Vector3()
    const offset = new THREE.Spherical()
    const boundPan = () => {
      const target = orbit.target
      const dx = THREE.MathUtils.clamp(target.x, x - span / 2, x + span / 2) - target.x
      const dz = THREE.MathUtils.clamp(target.z, z - depth / 2, z + depth / 2) - target.z
      target.x += dx
      target.z += dz
      camera.position.x += dx
      camera.position.z += dz
    }
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      direction.subVectors(camera.position, orbit.target)
      offset.setFromVector3(direction)
      let zoom = camera.zoom
      if (event.shiftKey && event.key.startsWith('Arrow')) {
        event.preventDefault()
        cancel()
        const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
        const dz = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')
        direction.set(dx, 0, dz).multiplyScalar(48 / zoom)
        direction.applyAxisAngle(THREE.Object3D.DEFAULT_UP, offset.theta)
        camera.position.add(direction)
        orbit.target.add(direction)
        boundPan()
        draw()
        return
      }
      switch (event.key) {
        case 'ArrowLeft':
          offset.theta -= 0.14
          break
        case 'ArrowRight':
          offset.theta += 0.14
          break
        case 'ArrowUp':
          offset.phi -= 0.12
          break
        case 'ArrowDown':
          offset.phi += 0.12
          break
        case '=':
        case '+':
          zoom *= 1.2
          break
        case '-':
          zoom /= 1.2
          break
        default:
          return
      }
      event.preventDefault()
      cancel()
      offset.phi = THREE.MathUtils.clamp(offset.phi, orbit.minPolarAngle, orbit.maxPolarAngle)
      camera.position.addVectors(orbit.target, direction.setFromSpherical(offset))
      draw(zoom)
    }
    orbit.addEventListener('start', cancel)
    orbit.addEventListener('change', boundPan)
    canvas.addEventListener('keydown', key)
    return () => {
      flight.kill()
      orbit.removeEventListener('start', cancel)
      orbit.removeEventListener('change', boundPan)
      canvas.removeEventListener('keydown', key)
    }
  }, [
    camera,
    canvas,
    invalidate,
    index,
    world.active,
    roof,
    x,
    z,
    span,
    depth,
    width,
    height,
    overview,
    reduced,
    reset,
  ])
  useLayoutEffect(() => {
    canvas.dataset.testid = 'world-3d'
    canvas.addEventListener('webglcontextlost', onFallback, { once: true })
    return () => canvas.removeEventListener('webglcontextlost', onFallback)
  }, [canvas, onFallback])
  useLayoutEffect(() => {
    canvas.tabIndex = 0
    canvas.setAttribute(
      'aria-label',
      lang === 'id'
        ? 'Peta 3D. Panah untuk memutar, Shift dan panah untuk menggeser, + dan − untuk mengubah perbesaran.'
        : '3D map. Arrow keys to orbit, Shift and arrows to pan, + and − to zoom.',
    )
  }, [canvas, lang])
  return (
    <OrbitControls
      ref={controls}
      screenSpacePanning={false}
      enableDamping={!reduced}
      dampingFactor={0.28}
      minPolarAngle={0.08}
      maxPolarAngle={1.15}
    />
  )
}

function display() {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: window.devicePixelRatio,
    cores: navigator.hardwareConcurrency,
  }
}

export default function WorldScene(props: MissionMapProps & { constrained: boolean }) {
  const { world, ids, frame, onFallback } = props
  const layer = useRef<HTMLDivElement>(null)
  const [screen, setScreen] = useState(display)
  useEffect(() => {
    const resize = () => setScreen(display())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const { ratio, shadow } = renderQuality(props.quality, screen, props.constrained)
  const compact = props.quality === 'auto' && (screen.width <= 860 || screen.cores <= 4)
  const dense = compact && world.districts.length > 5
  const area = useMemo(() => bounds(world.districts), [world.districts])
  const still = props.reduced || props.quality === 'eco'
  return (
    <SceneBoundary onFallback={onFallback}>
      <div className="world-scene">
        <Canvas
          orthographic
          flat
          frameloop="demand"
          shadows={{ type: THREE.PCFShadowMap, autoUpdate: false }}
          dpr={dense ? Math.min(ratio, 1.25) : ratio}
          camera={{ near: 1, far: 600, position: [100, 200, 120] }}
        >
          <Sunlight area={area} frame={frame} ids={ids} resolution={dense ? 1024 : shadow} />
          <CampusArt />
          <DistrictArt districts={world.districts} still={still} />
          <SchoolLife
            districts={world.districts}
            observations={world.districts[0].observations}
            time={frame.time}
            daylight={frame.sun.altitude > 0}
            clock={props.life}
          />
          <WorldTrees {...props} reduced={still} />
          <Coverage world={world} frame={frame} ids={ids} />
          <Rig {...props} reduced={still} area={area} />
          <ProjectLabels layer={layer} />
        </Canvas>
        <Labels {...props} layer={layer} />
      </div>
    </SceneBoundary>
  )
}
