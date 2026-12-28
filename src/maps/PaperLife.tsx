import { useLayoutEffect, useMemo, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { campus, type Frame, type Observation } from '../engine/model'
import { crowdRoutes, pedestrian, type Pedestrian, type Route } from './crowd'
import { friendSpot } from './friends'
import type { LifeClock } from './lifeClock'
import { schoolSchedule } from './schoolSchedule'
import { streets, type DistrictOrigin } from './streets'
import { birdPose, trafficRoutes, vehiclePose, type VehicleRoute } from './traffic'
import type { MapProps } from './types'

const school = [{ index: 0, e: 0, n: 0 }]
const ink = '#173f32', ivory = '#fffdf1', gold = '#ffad47', red = '#ce3127', glass = '#345261'
const skin = '#c98453', hair = '#342525'
const at = (e: number, n: number) => `translate(${e} ${-n})`

// Offsets from each strip's NW corner. Keep the gate, serving queue and traffic visible.
export const schoolSigns = [{ x: 3.25, y: 5.83 }, { x: 3.25, y: 8.72 }, { x: 12, y: -6.2 }]

// Match the painted crossings and lane widths to the routes, in local tile metres.
export function PaperRoads({ index, northing }: { index: number; northing?: boolean }) {
  return (
    <g transform={northing ? undefined : `translate(0 ${campus.depth}) scale(1 -1)`}>
      {streets[index].map(({ west, east, n, width, crossing }) => (
        <g key={n} transform={`translate(0 ${n})`}>
          <rect x={west} y={-width / 2} width={east - west} height={width} fill="#657774" stroke="#d0c2a7" strokeWidth=".22" />
          {width >= 4 && <path d={`M${west} 0H${east}`} stroke={gold} strokeWidth=".16" strokeDasharray="2.4 1.6" />}
          <path d={`M${crossing} ${0.35 - width / 2}v${width - 0.7}`} stroke={ivory} strokeWidth="4.4" strokeDasharray=".44 .38" />
          {[-1, 1].map((side) => (
            <path key={side} d={`M${crossing - 2.2} ${side * (width / 2 + 0.47)}h4.4`} stroke={gold} strokeWidth=".35" />
          ))}
        </g>
      ))}
    </g>
  )
}

type Talk = Pick<MapProps, 'onTalk' | 'lang' | 'labels' | 'focus'>

// Both pupils share one tap target and one keyboard stop, anchored between them.
function conversation(route: Route, talk?: Talk) {
  const zone = route.friend, open = talk?.onTalk
  if (zone === undefined || route.partner !== 0 || !open || !talk || (talk.focus !== null && talk.focus !== zone)) return
  const { e, n } = friendSpot(zone)
  return {
    hit: (
      <circle className="school-map__pin" transform={`translate(${e - route.e} ${route.n - n + .8}) scale(1.55 1)`}
        r="1.95" fill="transparent" pointerEvents="all" />
    ),
    props: {
      role: 'button', tabIndex: 0, className: 'school-map__target',
      'aria-label': `${talk.lang === 'id' ? 'Ajak bicara' : 'Talk to classmates'} · ${talk.labels[zone]}`,
      onClick: () => open(zone),
      onKeyDown: (event: KeyboardEvent<SVGGElement>) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        open(zone)
      },
    },
  }
}

function Person({ route, clock, talk }: { route: Route; clock: LifeClock; talk?: Talk }) {
  const root = useRef<SVGGElement>(null), body = useRef<SVGGElement>(null)
  const feet = useRef<SVGPathElement>(null), hands = useRef<SVGPathElement>(null)
  const ball = useRef<SVGGElement>(null), speech = useRef<SVGGElement>(null)
  const { friend, partner, role, adult, player: sport } = route
  const cap = !adult && !sport && (partner === undefined ? route.seed < .5 : partner === 0)
  const shopper = role === 'buyer' || role === 'vendor'
  const shirt = adult ? (shopper ? '#e66043' : '#219781') : ivory
  const action = conversation(route, talk)

  useLayoutEffect(() => {
    let sample: Pedestrian | undefined
    return clock.subscribe((seconds) => {
      const wasSpeaking = sample?.speaking
      sample = pedestrian(route, seconds, clock.conversation, sample)
      const { e, n, bearing, phase, pace, speaking, bounce } = sample
      if (route.distance || wasSpeaking === undefined) root.current!.setAttribute('transform', at(e, n))
      body.current!.setAttribute('transform', `rotate(${bearing})`)
      if (route.distance) {
        const stride = Math.sin(phase) * pace
        feet.current!.setAttribute('transform', `skewY(${stride * 54})`)
        hands.current!.setAttribute('transform', `skewY(${-stride * 26})`)
      } else if (speech.current) {
        if (wasSpeaking !== speaking) speech.current.setAttribute('visibility', speaking ? 'visible' : 'hidden')
        hands.current!.setAttribute('transform', `skewY(${speaking ? 28 + 12 * Math.sin(seconds * 7) : 0})`)
      }
      if (ball.current) ball.current.setAttribute('transform', `translate(.67 ${-.28 - .38 * bounce}) scale(${.76 + .24 * bounce})`)
    })
  }, [clock, route])

  return (
    <g ref={root} data-life="person" data-friend={friend} data-role={role} aria-hidden={action ? undefined : true} {...action?.props}>
      <ellipse cx=".16" cy=".21" rx=".66" ry=".5" fill={ink} opacity=".32" />
      <g ref={body} stroke={ink} strokeWidth=".085" strokeLinecap="round">
        <path ref={feet} d="M-.2-.25v.44M.2-.25v.44" stroke="#263539" strokeWidth=".24" />
        <path ref={hands} d="M-.48-.24v.34M.48-.24v.34" stroke={skin} strokeWidth=".23" />
        <rect x="-.54" y="-.28" width="1.08" height=".6" rx=".26" fill={shirt} />
        {!adult && !sport && <rect x="-.32" y=".17" width=".64" height=".36" rx=".13" fill={cap ? '#186475' : gold} />}
        <circle cy="-.14" r=".32" fill={skin} />
        <circle r={shopper ? '.43' : '.32'} fill={shopper ? gold : cap ? red : hair} />
        {cap ? <path d="M-.24-.21Q0-.58.24-.21Z" fill="#ed6342" stroke="none" /> :
          !sport && !shopper && <circle cy=".3" r=".15" fill={hair} />}
        <path d="M-.18-.1q.04-.12.17-.12" stroke={ivory} opacity=".55" fill="none" />
        {role === 'dribble' && <>
          <ellipse cx=".72" cy="-.2" rx=".27" ry=".19" fill={ink} opacity=".36" stroke="none" />
          <g ref={ball} stroke="#753515" strokeWidth=".055">
            <circle r=".29" fill="#fa701d" />
            <path d="M-.28 0h.56M0-.28Q-.22 0 0 .28M0-.28Q.22 0 0 .28" fill="none" />
          </g>
        </>}
      </g>
      {friend !== undefined && <g ref={speech} transform={`scale(${partner ? .81 : -.81} .94)`}>
        <path d="M.58 0l.4-.24a.52.52 0 0 1 .51-.38h.91a.59.59 0 0 1 0 1.18h-.91a.52.52 0 0 1-.51-.38Z" fill={ivory} stroke={ink} strokeWidth=".1" />
        <path d="M1.47-.04h.01m.39 0h.01m.39 0h.01" stroke={ink} strokeWidth=".24" strokeLinecap="round" />
      </g>}
      {action?.hit}
    </g>
  )
}

function Vehicle({ route, clock, prefix }: { route: VehicleRoute; clock: LifeClock; prefix: string }) {
  const root = useRef<SVGGElement>(null)
  useLayoutEffect(() => clock.subscribe((seconds) => {
    const { e, n, reverse, scale } = vehiclePose(route, seconds)
    root.current!.setAttribute('transform', `${at(e, n)} scale(${reverse ? -scale : scale} ${scale})`)
  }), [clock, route])
  return (
    <g ref={root} data-life="vehicle" data-kind={route.kind}>
      {route.kind === 'tram' ? <>
        <path d="M-1 0h2" stroke={glass} strokeWidth="1.65" />
        {[-5.225, 5.225].map((x) => <use key={x} href={`#${prefix}bus`} transform={`translate(${x} 0) scale(1.02 .79)`} color="#239783" />)}
      </> : route.kind === 'scooter' ? <g strokeLinecap="round">
        <path d="M-.79.15H.8" stroke={ink} opacity=".4" strokeWidth=".83" />
        <path d="M-.89 0H.88M.5-.46v.92" stroke="#263539" strokeWidth=".26" />
        <path d="M-.62 0H.56" stroke={red} strokeWidth=".59" />
        <path d="M.46-.36H-.19v.72h.65" stroke="#219781" strokeWidth=".22" fill="none" />
        <circle r=".33" fill={ivory} stroke={glass} strokeWidth=".12" />
      </g> : route.kind === 'bus' ? <use href={`#${prefix}bus`} transform="scale(.94 .79)" color={gold} /> :
        <use href={`#${prefix}car`} transform="scale(.88 .9)" color="#e4583b" />}
    </g>
  )
}

function Bird({ district, index, clock }: { district: DistrictOrigin; index: number; clock: LifeClock }) {
  const root = useRef<SVGGElement>(null), wings = useRef<SVGGElement>(null)
  useLayoutEffect(() => clock.subscribe((seconds) => {
    const { e, n, heading, beat } = birdPose(district, seconds, index)
    root.current!.setAttribute('transform', `${at(e, n)} rotate(${-heading * 180 / Math.PI})`)
    wings.current!.setAttribute('transform', `scale(1 ${.75 + .25 * beat})`)
  }), [clock, district, index])
  return (
    <g ref={root} data-life="bird" fill="#1f454a">
      <path d="M-.57-.23L-.18-.1Q.23-.23.5 0Q.23.23-.18.1L-.57.23-.34 0Z" />
      <g ref={wings}>
        <path d="M-.61-1.15Q.06-.78.23 0Q.06.78-.61 1.15L-.24.48-.18 0-.24-.48Z" />
        <path d="M-.24-.36l.3.08M-.24.36l.3-.08" stroke={ivory} strokeWidth=".1" />
      </g>
    </g>
  )
}

type PaperProps = {
  clock: LifeClock
  frame: Frame
  observations: Observation[]
  prefix: string
  districts?: DistrictOrigin[]
  talk?: Talk
  children?: ReactNode
}

export function PaperLife({ clock, frame, observations, prefix, districts = school, talk, children }: PaperProps) {
  const { time, sun } = frame
  const daylight = sun.altitude > 0
  const routes = useMemo(() => {
    const schedule = schoolSchedule(time, observations, daylight)
    return schedule ? crowdRoutes(schedule, districts) : []
  }, [time, observations, daylight, districts])
  const occupied = routes.length > 0
  const vehicles = useMemo(() => occupied ? trafficRoutes(districts) : [], [occupied, districts])
  if (!occupied) return children
  // The atlas already uses (east, -north); the school plan starts at its north-west corner.
  const origin = districts === school ? `translate(0 ${campus.depth})` : undefined
  return (
    <>
      <g transform={origin} pointerEvents="none" aria-hidden="true">
        {vehicles.map((route, i) => <Vehicle key={i} route={route} clock={clock} prefix={prefix} />)}
        {routes.map((route) => route.friend === undefined && <Person key={`${route.e}:${route.n}`} route={route} clock={clock} />)}
        {[0, 1, 2].map((i) => <Bird key={i} district={districts[districts.length - 1]} index={i} clock={clock} />)}
      </g>
      {children}
      <g transform={origin} pointerEvents="none">
        {routes.map((route) => route.friend !== undefined && (
          <Person key={`${route.friend}-${route.partner}`} route={route} clock={clock} talk={talk} />
        ))}
      </g>
    </>
  )
}
