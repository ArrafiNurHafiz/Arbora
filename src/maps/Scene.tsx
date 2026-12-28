import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { Daylight } from './Daylight'
import { SchoolLife } from './SchoolLife'
import { MessageCircleMore } from 'lucide-react'
import { friendSpot, friends } from './friends'
import type { LifeClock } from './lifeClock'
import { StudentCamera, StudentControls } from './StudentView'
import type { Walk } from './walk'
import { useProjection } from './useProjection'
import { Trees } from './Trees'
import { renderQuality, type Quality } from './quality'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { CampusArt } from './CampusArt'
import { campus, type Observation } from '../engine/model'
import type { MapProps, ShotPair } from './types'

interface Props extends MapProps {
  life: LifeClock
  constrained: boolean
  occupied: number[]
  onTalk: (zone: number) => void
  shots?: ShotPair
  quality: Quality
  observations: Observation[]
  still: boolean
  reset: number
  editing: boolean
  hidden: boolean
  onReady: () => void
  fallback: () => void
}
class Boundary extends Component<{ fallback: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.fallback()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
const shadeColor = new THREE.Color('#10736d')
const lossColor = new THREE.Color('#ffae25')
function Grid({
  frame,
  ids,
  animate,
  exclusive,
}: Pick<MapProps, 'frame' | 'ids' | 'exclusive'> & { animate: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null),
    material = useRef<THREE.MeshBasicMaterial>(null)
  const invalidate = useThree((s) => s.invalidate)
  useLayoutEffect(() => {
    const mesh = ref.current!,
      m = new THREE.Matrix4()
    let count = 0
    campus.zones.forEach((zone, z) => {
      const columns = zone.width * 2
      frame.base[z].forEach((bits, w) => {
        for (const id of ids) bits |= frame.masks[id][z][w]
        for (let j = 0; j < 32; j++)
          if (bits & (1 << j)) {
            const k = w * 32 + j
            const unique = exclusive && exclusive[z][w] & (1 << j)
            mesh.setColorAt(count, unique ? lossColor : shadeColor)
            mesh.setMatrixAt(
              count++,
              m.makeTranslation(
                zone.e + 0.25 + (k % columns) * 0.5,
                unique ? 0.15 : 0.115,
                -zone.n - 0.25 - Math.floor(k / columns) * 0.5,
              ),
            )
          }
      })
    })
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
    invalidate()
  }, [frame, ids, invalidate, exclusive])
  useGSAP(
    () => {
      if (animate && material.current)
        gsap.fromTo(
          material.current,
          { opacity: 0 },
          { opacity: 0.8, delay: 0.35, duration: 0.55, onUpdate: invalidate },
        )
    },
    { dependencies: [animate, invalidate], revertOnUpdate: true },
  )
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 1152]}>
      <boxGeometry args={[0.46, 0.015, 0.46]} />
      <meshBasicMaterial ref={material} transparent opacity={0.8} />
    </instancedMesh>
  )
}
// When looking down a planting row, several crowns can share one screen pixel.
// Separate only their labels, retaining the original anchor on the ground.
function pinLayout() {
  const v = new THREE.Vector3()
  const placed = campus.candidates.map(() => new THREE.Vector2())
  return (layer: HTMLDivElement, camera: THREE.Camera, w: number, h: number, spacing: number) => {
    let count = 0
    for (const element of layer.children) {
      const button = element as HTMLButtonElement
      const { east, height, north } = button.dataset
      v.set(Number(east), Number(height), -Number(north)).project(camera)
      button.hidden = Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || Math.abs(v.z) > 1
      if (button.hidden) continue
      const x = ((v.x + 1) * w) / 2
      const y = ((1 - v.y) * h) / 2
      let label = y
      if (button.classList.contains('pin')) {
        for (let step = 0; step <= count * 2; step++) {
          const trial = y + (step % 2 ? -1 : 1) * Math.ceil(step / 2) * spacing
          if (trial < spacing / 2 || trial > h - spacing / 2) continue
          let clear = true
          for (let j = 0; j < count; j++) {
            if ((x - placed[j].x) ** 2 + (trial - placed[j].y) ** 2 < spacing ** 2) {
              clear = false
              break
            }
          }
          if (clear) {
            label = trial
            break
          }
        }
        placed[count++].set(x, label)
      }
      button.style.transform = `translate3d(${x}px,${label}px,0) translate(-50%,-50%)`
    }
  }
}
function ProjectMarkers({
  layer,
  focus,
}: {
  layer: React.RefObject<HTMLDivElement | null>
  focus: Props['focus']
}) {
  const project = useMemo(pinLayout, [])
  useProjection(({ camera, size }) => {
    if (!layer.current) return
    const spacing = size.width < 620 ? (focus === null ? 18 : 31) : 29
    project(layer.current, camera, size.width, size.height, spacing)
  })
  return null
}
function Markers({
  ids,
  locked,
  banned,
  labels,
  onFocus,
  onPick,
  selected,
  profile,
  profiles,
  focus,
  hidden,
  editing,
  layer,
  compact,
  occupied,
  onTalk,
  lang,
}: Props & { layer: React.RefObject<HTMLDivElement | null>; compact: boolean }) {
  if (hidden) return null
  const planted = new Set(ids),
    excludedSites = new Set(banned),
    kept = new Set(locked)
  return (
    <div className="map-markers" ref={layer}>
      {occupied.map((zone) => {
        if (focus !== null && focus !== zone) return null
        const { e, n } = friendSpot(zone)
        const [a, b] = friends[zone]
        return (
          <button
            key={zone}
            className="friend-pin"
            data-east={e}
            data-height={compact && focus === null ? 0.55 : 1.55}
            data-north={n}
            aria-label={lang === 'id' ? `Ngobrol dengan ${a} dan ${b}` : `Talk to ${a} and ${b}`}
            aria-haspopup="dialog"
            onClick={() => onTalk(zone)}
          >
            <MessageCircleMore />
          </button>
        )
      })}
      {campus.candidates.map((c) => {
        const placed = planted.has(c.id),
          excluded = excludedSites.has(c.id)
        if ((!editing && !placed) || (focus !== null && c.id[0] !== campus.zones[focus].id)) return null
        const tree = profiles?.[c.id] ?? profile
        return (
          <button
            key={c.id}
            data-east={c.e}
            data-height={placed ? tree.height + tree.radius + 0.6 : 0.38}
            data-north={c.n}
            tabIndex={-1}
            className={`pin ${placed ? 'planted' : ''} ${excluded ? 'banned' : ''}`}
            aria-label={`${c.id} · ${placed ? '●' : excluded ? '×' : '+'}`}
            aria-pressed={selected === c.id}
            onClick={() => onPick(c.id)}
          >
            {kept.has(c.id) ? '◆' : excluded ? '×' : placed ? c.id : '+'}
          </button>
        )
      })}
      {campus.zones.map(
        (z, i) =>
          (focus === null || focus === i) && (
            <button
              key={z.id}
              data-east={focus === null && compact ? 12 : z.e + z.width / 2}
              data-height={0.22}
              data-north={z.id === 'J' ? z.n + 0.6 : z.n - 1}
              tabIndex={-1}
              className="zone-label"
              aria-pressed={focus === i}
              onClick={() => onFocus(i)}
            >
              {labels[i]}
            </button>
          ),
      )}
    </div>
  )
}
type Compass = {
  orientation: React.RefObject<HTMLSpanElement | null>
  scale: React.RefObject<HTMLSpanElement | null>
}
function Rig({
  focus,
  reset,
  intro,
  reduced,
  onReady,
  fallback,
  hidden,
  orientation,
  scale,
  ratio,
  quality,
}: Props & Compass & { ratio: number }) {
  const { camera, controls, size, invalidate, gl } = useThree()
  const setDpr = useThree((s) => s.setDpr)
  // Fiber deliberately loses the retired context when switching to the other map.
  useLayoutEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', fallback, { once: true })
    return () => canvas.removeEventListener('webglcontextlost', fallback)
  }, [gl, fallback])
  // Demand rendering has long gaps by design. Only sample bursts of activity,
  // and restore the sharp still after the last frame, including orbit inertia.
  const sample = useRef<((delta: number) => void) | null>(null)
  useFrame((_, delta) => sample.current?.(delta))
  useEffect(() => {
    if (!controls || hidden) return
    setDpr(ratio)
    if (ratio <= 1) return
    const orbit = controls as unknown as THREE.EventDispatcher<{ start: object; end: object; change: object }>
    let dragging = false,
      slow = false,
      frames = 0,
      elapsed = 0
    // Keep a single reset scheduled across orbit changes and slow frames.
    const restore = gsap
      .delayedCall(0.2, () => {
        slow = false
        frames = elapsed = 0
        setDpr(ratio)
      })
      .pause()
    const start = () => {
      restore.pause()
      dragging = true
      if (!slow) setDpr(1)
    }
    const settle = () => {
      if (!dragging) restore.restart(true)
    }
    const end = () => {
      dragging = false
      settle()
    }
    if (quality === 'auto') {
      sample.current = (delta) => {
        // Ambient frames are deliberately capped, not evidence of GPU lag.
        if (!dragging) return
        if (delta > 0.22) frames = elapsed = 0
        else if (!slow) {
          elapsed += delta
          if (++frames < 8) return
          slow = elapsed > 8 / 24
          frames = elapsed = 0
          if (slow) setDpr(0.85)
        }
        if (slow) settle()
      }
    }
    orbit.addEventListener('start', start)
    orbit.addEventListener('end', end)
    orbit.addEventListener('change', settle)
    window.addEventListener('blur', end)
    return () => {
      restore.kill()
      sample.current = null
      orbit.removeEventListener('start', start)
      orbit.removeEventListener('end', end)
      orbit.removeEventListener('change', settle)
      window.removeEventListener('blur', end)
    }
  }, [controls, ratio, quality, hidden, setDpr])
  const first = useRef(true)
  const ready = useRef(onReady)
  useLayoutEffect(() => {
    if (!controls || !size.width || !size.height || hidden) return
    const orbit = controls as unknown as {
      target: THREE.Vector3
      update: () => void
      addEventListener: (type: string, fn: () => void) => void
      removeEventListener: (type: string, fn: () => void) => void
    }
    const canvas = gl.domElement
    const update = () => {
      if (orientation.current)
        orientation.current.style.transform = `rotate(${Math.atan2(camera.position.x - orbit.target.x, camera.position.z - orbit.target.z)}rad)`
      const pixelsPerMeter =
        size.height / (2 * Math.tan((11 * Math.PI) / 180) * camera.position.distanceTo(orbit.target))
      if (scale.current) {
        const meters = pixelsPerMeter > 48 ? 1 : pixelsPerMeter > 22 ? 2 : pixelsPerMeter > 11 ? 5 : 10
        scale.current.style.width = `${meters * pixelsPerMeter}px`
        scale.current.textContent = `${meters} m`
      }
    }
    const finish = () => {
      canvas.dataset.testid = 'scene-ready'
      ready.current()
      invalidate()
    }
    const aspect = size.width / size.height
    const d =
      focus === null
        ? Math.max(
            (intro ? 81 : size.width < 620 ? 70 : 77) / aspect,
            intro ? 56 : size.width < 620 ? 61 : 67,
          ) /
          (2 * Math.tan((11 * Math.PI) / 180))
        : Math.max(36 / aspect, 32) / (2 * Math.tan((11 * Math.PI) / 180))
    const center = new THREE.Vector3(30, 1, focus === null ? -21 : -campus.zones[focus].n - 2)
    const dir =
      focus !== null
        ? [0.13, 0.84, 0.54]
        : intro
          ? [0.48, 0.57, 0.67]
          : size.width < 620
            ? [0.12, 0.85, 0.51]
            : [0.31, 0.8, 0.51]
    const end = center.clone().add(new THREE.Vector3(...dir).normalize().multiplyScalar(d))
    const fly = first.current && intro && !reduced
    const duration = reduced || (first.current && !fly) ? 0 : fly ? 1.65 : 0.65
    first.current = false
    if (fly) {
      camera.position.set(31, 1.65, 1)
      orbit.target.set(30, 3, -21)
    }
    const from = camera.position.clone(),
      target = orbit.target.clone()
    const state = { t: 0 }
    const draw = () => {
      camera.position.lerpVectors(from, end, state.t)
      orbit.target.lerpVectors(target, center, state.t)
      orbit.update()
      update()
      invalidate()
    }
    delete canvas.dataset.testid
    const tween = gsap.to(state, { t: 1, duration, ease: 'power3.inOut', onUpdate: draw, onComplete: finish })
    const cancel = () => {
      tween.kill()
      finish()
    }
    orbit.addEventListener('start', cancel)
    orbit.addEventListener('change', update)
    return () => {
      tween.kill()
      orbit.removeEventListener('start', cancel)
      orbit.removeEventListener('change', update)
    }
  }, [
    camera,
    controls,
    size.width,
    size.height,
    intro,
    focus,
    reset,
    reduced,
    hidden,
    gl,
    invalidate,
    orientation,
    scale,
  ])
  return (
    <OrbitControls
      makeDefault
      enableDamping={!reduced}
      dampingFactor={0.28}
      enablePan={false}
      minDistance={18}
      maxDistance={390}
      maxPolarAngle={Math.PI * 0.497}
    />
  )
}
// Both stills come from one frame of the existing scene. Dragging the divider
// only clips the 2D copies; it never performs GPU reads or shadow passes.
function Photograph({
  plans,
  map,
  live,
}: {
  plans: ShotPair
  map: MapProps
  live: React.RefObject<THREE.Group | null>
}) {
  const variants = useRef<THREE.Group>(null)
  const taken = useRef<ShotPair | null>(null)
  useFrame(({ gl, scene, camera }) => {
    if (taken.current === plans || !live.current || !variants.current) return
    const layers = variants.current.children
    if (layers.length !== 2) return
    taken.current = plans
    const source = gl.domElement
    const ratio = Math.min(1, 1500 / Math.max(source.width, source.height))
    live.current.visible = false
    try {
      plans.forEach(({ canvas }, i) => {
        layers[i].visible = true
        gl.shadowMap.needsUpdate = true
        gl.render(scene, camera)
        canvas.width = Math.round(source.width * ratio)
        canvas.height = Math.round(source.height * ratio)
        canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height)
        layers[i].visible = false
      })
    } finally {
      for (const layer of layers) layer.visible = false
      live.current.visible = true
      gl.shadowMap.needsUpdate = true
    }
  })
  return (
    <group ref={variants}>
      {plans.map(({ ids }, i) => (
        <group key={i} visible={false}>
          {ids.length > 0 && <Trees {...map} ids={ids} still hidden={false} grow={false} intro />}
          <Grid frame={map.frame} ids={ids} animate={false} />
        </group>
      ))}
    </group>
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
export default function Scene(props: Props) {
  const [screen, setScreen] = useState(display)
  const [view, setView] = useState<Walk | null>(null)
  const tools = !props.intro && !props.hidden && !props.shots
  const eye = tools ? view : null
  const bubble = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    setView(null)
  }, [props.reset, props.focus, props.selected, tools])
  const live = useRef<THREE.Group>(null)
  const layer = useRef<HTMLDivElement>(null)
  const orientation = useRef<HTMLSpanElement>(null)
  const scale = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const resize = () => setScreen(display())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const { ratio, shadow } = renderQuality(props.quality, screen, props.constrained)
  const still = props.still || props.reduced || props.hidden || props.quality === 'eco'
  return (
    <Boundary fallback={props.fallback}>
      <Canvas
        frameloop={props.hidden ? 'never' : 'demand'}
        shadows={{ type: THREE.PCFShadowMap, autoUpdate: false }}
        dpr={ratio}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.NoToneMapping }}
        camera={{ fov: 22, near: 2, far: 500, position: [120, 100, 96] }}
      >
        <Daylight sun={props.frame.sun} resolution={shadow} />
        <CampusArt />
        {!props.hidden && (
          <SchoolLife
            time={props.frame.time}
            observations={props.observations}
            daylight={props.frame.sun.altitude > 0}
            clock={props.life}
          />
        )}
        <group ref={live}>
          <Trees {...props} still={still} />
          {props.overlay && (
            <Grid
              frame={props.frame}
              ids={props.ids}
              exclusive={props.exclusive}
              animate={props.grow && !still}
            />
          )}
        </group>
        {props.shots && <Photograph plans={props.shots} map={props} live={live} />}
        {eye && <StudentCamera view={eye} sun={props.frame.sun} still={still} bubble={bubble} />}
        {!props.intro && !eye && <ProjectMarkers layer={layer} focus={props.focus} />}
        <Rig
          {...props}
          reduced={props.reduced || props.quality === 'eco'}
          ratio={ratio}
          orientation={orientation}
          scale={scale}
        />
      </Canvas>
      {!props.intro && !props.hidden && (
        <div className="north" style={eye ? { display: 'none' } : undefined}>
          <span ref={orientation}>
            {props.lang === 'id' ? 'U' : 'N'}
            <svg viewBox="0 0 20 22">
              <path d="M10 0L19 21 10 17 1 21Z" fill="currentColor" />
            </svg>
          </span>
          <span className="scale" ref={scale} />
        </div>
      )}
      {!props.intro && !eye && <Markers {...props} layer={layer} compact={screen.width <= 860} />}
      {tools && (
        <StudentControls
          view={eye}
          bubble={bubble}
          life={props.life}
          occupied={props.occupied}
          talk={props.onTalk}
          change={setView}
          focus={props.focus}
          labels={props.labels}
          lang={props.lang}
        />
      )}
    </Boundary>
  )
}
