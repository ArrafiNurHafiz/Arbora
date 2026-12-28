import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BackSide, PerspectiveCamera, Vector3 } from 'three'
import { ArrowDown, ArrowUp, Footprints, MessageCircleMore, RotateCcw, RotateCw, X } from 'lucide-react'
import { TalkButton } from './Conversation'
import { exchanges, friendSpot, friends } from './friends'
import { speaker, type LifeClock } from './lifeClock'
import { gsap } from 'gsap'
import type { Sun } from '../engine/model'
import type { MapProps } from './types'
import { arrive, look, step, type Walk } from './walk'
import './StudentView.css'

// A distant ridge closes the cutaway when seen from below the canopy. The
// visible disc follows the same astronomical bearing as the directional light.
const sky = `
  varying vec3 ray;
  uniform vec3 sun;
  void main() {
    vec3 d = normalize(ray);
    float day = smoothstep(-0.14, 0.12, sun.y);
    float noon = smoothstep(0.03, 0.72, sun.y);
    vec3 horizon = mix(vec3(0.13,0.19,0.34), mix(vec3(1.,0.62,0.32), vec3(0.87,0.96,1.), noon), day);
    vec3 zenith = mix(vec3(0.008,0.024,0.08), vec3(0.13,0.51,0.9), day);
    vec3 color = mix(horizon, zenith, smoothstep(0.,0.78,d.y));
    float light = max(0., dot(d, sun));
    color += vec3(1.,0.76,0.36) * day * (0.55 * pow(light, 24.) + pow(light, 620.));
    color = mix(color, vec3(1.,0.98,0.84), smoothstep(0.9996,0.9998,light) * day);
    float range = 0.065 + 0.039*sin(12.*d.x + d.z) + 0.017*sin(33.*d.z - 9.*d.x);
    color = mix(color, horizon * vec3(0.52,0.73,0.78), 1.-smoothstep(range,range+0.003,d.y));
    float ridge = 0.016 + 0.012*sin(53.*d.x + 21.*d.z) + 0.005*sin(125.*d.z);
    color = mix(color, horizon * vec3(0.26,0.5,0.34), 1.-smoothstep(ridge,ridge+0.003,d.y));
    gl_FragColor = vec4(color, 1.);
    #include <colorspace_fragment>
  }
`

type Bubble = React.RefObject<HTMLButtonElement | null>
export function StudentCamera({
  view,
  sun,
  still,
  bubble,
}: {
  view: Walk
  sun: Sun
  still: boolean
  bubble: Bubble
}) {
  const anchor = useMemo(() => new Vector3(), [])
  const projected = useRef({ x: NaN, y: NaN, away: false })
  const spot = useMemo(() => friendSpot(view.zone), [view.zone])
  const lens = useMemo(() => new PerspectiveCamera(64, 1, 0.055, 180), [])
  const invalidate = useThree((s) => s.invalidate)
  const { e, n, zone, pitch, yaw } = view
  const { azimuth, altitude } = sun
  const uniforms = useMemo(() => ({ sun: { value: new Vector3() } }), [])
  const previous = useRef<number | null>(null)
  useLayoutEffect(() => {
    uniforms.sun.value.setFromSphericalCoords(1, Math.PI / 2 - altitude, Math.PI - azimuth)
    lens.rotation.set(pitch, -yaw, 0, 'YXZ')
    invalidate()
  }, [lens, invalidate, pitch, yaw, uniforms, altitude, azimuth])
  useLayoutEffect(() => {
    const jump = still || zone !== previous.current
    previous.current = zone
    if (jump) {
      lens.position.set(e, 1.43, -n)
      invalidate()
      return
    }
    const walk = gsap.to(lens.position, {
      x: e,
      z: -n,
      duration: 0.23,
      ease: 'power1.out',
      onUpdate: invalidate,
    })
    return () => {
      walk.kill()
    }
  }, [e, n, zone, still, lens, invalidate])

  // Own just the draw while walking. OrbitControls and comparison shots retain
  // the user's original camera, including its exact zoom and pan on return.
  useFrame(({ gl, scene, size }) => {
    const aspect = size.width / size.height
    if (lens.aspect !== aspect) {
      lens.aspect = aspect
      lens.updateProjectionMatrix()
    }
    gl.render(scene, lens)
    const button = bubble.current
    if (!button) return
    anchor.set(spot.e, 1.77, -spot.n).project(lens)
    const away = Math.abs(anchor.x) > 0.92 || Math.abs(anchor.y) > 0.82 || Math.abs(anchor.z) > 1
    const x = size.width * (away ? 0.5 : Math.max(0.36, Math.min(0.64, (1 + anchor.x) / 2)))
    const y = size.height * (away ? 0.32 : Math.max(0.3, Math.min(0.68, (1 - anchor.y) / 2)))
    const prev = projected.current
    if (prev.x === x && prev.y === y && prev.away === away && button.style.transform) return
    prev.x = x
    prev.y = y
    prev.away = away
    button.toggleAttribute('data-away', away)
    button.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-100%)`
  }, 1)
  return (
    <mesh position={[30, 0, -24]} renderOrder={1}>
      <sphereGeometry args={[110, 24, 12]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`varying vec3 ray;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.);
            ray = world.xyz - cameraPosition;
            gl_Position = projectionMatrix * viewMatrix * world;
          }`}
        fragmentShader={sky}
      />
    </mesh>
  )
}

type Controls = Pick<MapProps, 'focus' | 'lang' | 'labels'> & {
  bubble: Bubble
  life: LifeClock
  occupied: number[]
  talk: (zone: number) => void
  view: Walk | null
  change: (next: Walk | null) => void
}

function Chatter({
  zone,
  life,
  bubble,
  lang,
  join,
}: Pick<Controls, 'life' | 'bubble' | 'lang'> & { zone: number; join: () => void }) {
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    let last = -1
    return life.subscribe((seconds) => {
      const index = Math.floor(seconds / 4)
      if (index === last) return
      last = index
      setTurn(index % 4)
    })
  }, [life])
  const id = lang === 'id'
  const who = speaker(turn * 4, zone)
  const line = exchanges(zone, (en, local) => (id ? local : en))[(turn + zone) % 4]
  const talk = id ? 'Ngobrol dengan teman' : 'Talk to friends'
  return (
    <button
      ref={bubble}
      className="friend-bubble"
      aria-label={talk}
      aria-keyshortcuts="E"
      aria-haspopup="dialog"
      onClick={join}
    >
      <MessageCircleMore />
      <span>
        <b>
          {friends[zone][who]} · {id ? 'Ngobrol' : 'Talk'} [E]
        </b>
        {line}
      </span>
      <b className="away">{id ? 'Temui teman' : 'Meet friends'} [E]</b>
    </button>
  )
}
export function StudentControls({
  view,
  change,
  lang,
  labels,
  focus,
  bubble,
  life,
  occupied,
  talk,
}: Controls) {
  const toggle = useRef<HTMLButtonElement>(null)
  const drag = useRef<{ x: number; y: number; origin: Walk } | null>(null)
  const id = lang === 'id'
  const enter = id ? 'Sudut pandang siswa' : 'Student view'
  const exit = id ? 'Keluar dari sudut pandang siswa' : 'Exit student view'
  const hint = id ? 'Geser untuk melihat · Gerak dengan tombol panah' : 'Drag to look · Arrow keys to move'
  const left = id ? 'Putar ke kiri' : 'Turn left'
  const right = id ? 'Putar ke kanan' : 'Turn right'
  const forward = id ? 'Maju' : 'Step forward'
  const back = id ? 'Mundur' : 'Step back'
  const leave = useCallback(() => {
    change(null)
    toggle.current?.focus({ preventScroll: true })
  }, [change])
  const walking = view !== null
  const meeting = occupied.includes(focus ?? 1) ? (focus ?? 1) : occupied[0]
  const canTalk = view && occupied.includes(view.zone)
  function join() {
    if (!canTalk) return
    // Return to the conversation spot when the pair is behind the student.
    if (bubble.current?.hasAttribute('data-away')) change(arrive(view.zone))
    talk(view.zone)
  }
  useEffect(() => {
    if (!walking) return
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]'))
        leave()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [walking, leave])
  function key(event: KeyboardEvent) {
    if (!view || event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key.toLowerCase()
    if (key === 'escape') leave()
    else if (event.target instanceof HTMLSelectElement) return
    else if (key === 'e' && canTalk) join()
    else if (key === 'arrowleft' || key === 'a') change(look(view, -0.32, 0))
    else if (key === 'arrowright' || key === 'd') change(look(view, 0.32, 0))
    else if (key === 'arrowup' || key === 'w') change(step(view, 1, !!canTalk))
    else if (key === 'arrowdown' || key === 's') change(step(view, -1, !!canTalk))
    else if (key === 'pageup' || key === 'pagedown') change(look(view, 0, key === 'pageup' ? 0.2 : -0.2))
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  return (
    <div className="student-view" role="group" aria-label={enter} onKeyDown={key}>
      {view && (
        <div
          className="student-look"
          onPointerDown={(event) => {
            if (!event.isPrimary) return
            toggle.current?.focus({ preventScroll: true })
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { x: event.clientX, y: event.clientY, origin: view }
          }}
          onPointerMove={(event) => {
            if (!event.isPrimary || !drag.current || !event.currentTarget.hasPointerCapture(event.pointerId))
              return
            const sensitivity = 1.5 / event.currentTarget.clientHeight
            const { origin, x, y } = drag.current
            change(look(origin, (x - event.clientX) * sensitivity, (event.clientY - y) * sensitivity))
          }}
        >
          {!canTalk && <span>{hint}</span>}
        </div>
      )}
      {canTalk && <Chatter zone={view.zone} {...{ life, bubble, lang, join }} />}
      <div className={view ? 'student-tools walking' : 'student-tools'}>
        {!view && meeting !== undefined && <TalkButton zone={meeting} lang={lang} talk={talk} />}
        {view && (
          <>
            <select
              aria-label={id ? 'Area berjalan' : 'Walking area'}
              value={view.zone}
              onChange={(event) => change(arrive(Number(event.target.value)))}
            >
              {labels.map((label, i) => (
                <option key={i} value={i}>
                  {label}
                </option>
              ))}
            </select>
            <button aria-label={left} title={left} onClick={() => change(look(view, -0.32, 0))}>
              <RotateCcw />
            </button>
            <button aria-label={forward} title={forward} onClick={() => change(step(view, 1, !!canTalk))}>
              <ArrowUp />
            </button>
            <button aria-label={back} title={back} onClick={() => change(step(view, -1, !!canTalk))}>
              <ArrowDown />
            </button>
            <button aria-label={right} title={right} onClick={() => change(look(view, 0.32, 0))}>
              <RotateCw />
            </button>
          </>
        )}
        <button
          ref={toggle}
          aria-label={view ? exit : enter}
          title={view ? `${exit} · ${hint}` : enter}
          onClick={() => (view ? leave() : change(arrive(focus ?? 1)))}
        >
          {view ? (
            <X />
          ) : (
            <>
              <Footprints />
              {enter}
            </>
          )}
        </button>
      </div>
    </div>
  )
}
