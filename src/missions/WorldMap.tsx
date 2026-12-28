import { memo, useId, useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import type { Frame, Rect } from '../engine/model'
import { PaperLife, PaperRoads, schoolSigns } from '../maps/PaperLife'
import { isClinic } from './districts'
import { CivicAtlas, CivicRoof } from './CivicAtlas'
import type { District, MissionMapProps } from './types'
import './atlas.css'

const ink = '#173f32'
const ivory = '#fffdf1'
const amber = '#ffad47'
const asphalt = '#788985'
const stone = '#eee0bd'
const top = (r: Rect) => -r.n - r.depth
const at = (x: number, y: number) => `translate(${x} ${y})`

type ArtProps = { prefix: string; live?: boolean }

const Artwork = memo(function Artwork({ prefix: p }: ArtProps) {
  return (
    <defs>
      <linearGradient id={`${p}grass`} x2=".7" y2="1">
        <stop stopColor="#dfebb0" />
        <stop offset="1" stopColor="#9bc480" />
      </linearGradient>
      <pattern id={`${p}meadow`} patternUnits="userSpaceOnUse" width="7" height="5">
        <path
          d="M.7 1.5l.22.31.23-.49M4.6 3l.15.28.24-.4M2 4h.3"
          fill="none"
          stroke="#60914a"
          strokeWidth=".1"
          opacity=".55"
        />
        <path d="M1 3h.25M3 1h.4m2.4.5h.2M5 4.5h.3" stroke={ivory} strokeWidth=".16" opacity=".8" />
      </pattern>
      <pattern id={`${p}pavers`} width="2" height="1.3" patternUnits="userSpaceOnUse">
        <rect width="2" height="1.3" fill={stone} />
        <path d="M0 0h2M0 .65h2M.5 0v.65m1 0v.65" stroke="#bca47b" strokeWidth=".055" opacity=".6" />
      </pattern>
      <pattern id={`${p}grid`} width=".5" height=".5" patternUnits="userSpaceOnUse">
        <path d="M.5 0H0V.5" fill="none" stroke={ink} strokeOpacity=".48" strokeWidth=".07" />
      </pattern>
      <pattern id={`${p}clay`} width=".78" height=".42" patternUnits="userSpaceOnUse">
        <path d="M0 0h.78M.4 0v.42" stroke="#782e21" strokeOpacity=".55" strokeWidth=".08" />
        <path d="M0 .09h.78" stroke="#ffd5a1" strokeOpacity=".62" strokeWidth=".06" />
      </pattern>
      <g id={`${p}palm`}>
        <ellipse cy=".44" rx="1.78" ry="1.64" fill={ink} opacity=".19" />
        <path id={`${p}frond`} d="M0 0Q-.82-1.45 0-2.16Q.45-1.83.43-1.06L.2-1.2Q.54-.68 0 0" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <use href={`#${p}frond`} fill="#397854" />
            <use href={`#${p}frond`} transform="rotate(31) scale(.75)" fill="#78ae46" />
          </g>
        ))}
        <path d="M0 0q-.9-.1-1-.8Q-.3-.85 0 0Q-.2-.83.5-1Q.75-.3 0 0q.8-.32 1 .31Q.4.64 0 0" fill="#d5dc65" />
      </g>
      <g id={`${p}flowers`}>
        <rect
          x="-4.5"
          y="-.9"
          width="9"
          height="1.8"
          rx=".9"
          fill="#567f48"
          stroke="#fff0ba"
          strokeWidth=".2"
        />
        <path
          stroke="#93b948"
          strokeLinecap="round"
          strokeWidth="1.17"
          strokeDasharray=".51 .89"
          d="M-3.7-.09h7.5"
        />
        <path
          stroke="#fb894c"
          strokeLinecap="round"
          strokeWidth=".48"
          strokeDasharray=".1 1.08"
          d="M-3.6.19h7.45"
        />
        <path
          stroke="#ffe287"
          strokeLinecap="round"
          strokeWidth=".42"
          strokeDasharray=".01 1.28"
          d="M-3.18-.3h6.7"
        />
      </g>
      <g id={`${p}bench`}>
        <path d="M-1.1-.58v1.32M1.1-.58v1.32" stroke="#65503d" strokeWidth=".33" />
        <rect x="-1.65" y="-.48" width="3.3" height="1.06" rx=".13" fill="#85412a" />
        <path stroke="#eba261" strokeWidth=".24" d="M-1.57-.3h3.14m-3.14.32h3.14m-3.14.32h3.14" />
      </g>
      <g id={`${p}umbrella`}>
        <circle cx=".35" cy=".48" r="2" fill={ink} opacity=".29" />
        <path fill={ivory} d="M0-2 1.41-1.41 2 0 1.41 1.41 0 2-1.41 1.41-2 0-1.41-1.41Z" />
        <path fill="currentColor" d="M0 0v-2l1.41.59zM0 0h2l-.59 1.41zM0 0v2l-1.41-.59zM0 0h-2l.59-1.41z" />
        <circle r=".22" fill="#8a532e" />
      </g>
      <g id={`${p}car`}>
        <rect x="-2.1" y="-.76" width="4.62" height="2.13" rx=".62" fill={ink} opacity=".36" />
        <rect x="-2.3" y="-1" width="4.6" height="2" rx=".54" fill="currentColor" />
        <rect x="-1.78" y="-.88" width="3.1" height="1.76" rx=".35" fill="#345261" />
        <path fill="currentColor" d="M-1.27-.72H.51L.73 0 .51.72h-1.78L-1.4 0Z" />
        <path stroke={ivory} strokeWidth=".25" d="M2.09-.72v.44m0 .56v.44" />
      </g>
      <g id={`${p}bus`}>
        <rect x="-4.7" y="-1.1" width="10" height="3" rx=".48" fill={ink} opacity=".35" />
        <rect x="-5" y="-1.5" width="10" height="3" rx=".45" fill="currentColor" />
        <path d="M-4.6-1.23h8.5v2.46h-8.5zM4.37-1.24h.45v2.48h-.45z" fill="#385260" />
        <rect x="-4.3" y="-1" width="8" height="2" rx=".27" fill={ivory} />
        <path d="M-3-.61h1.5V.61H-3zM1-.61h1.5V.61H1z" fill="#aebdba" />
      </g>
      <g id={`${p}fountain`}>
        <circle r="3.5" fill="#b69e7b" />
        <circle cy="-.22" r="3.4" fill="#62bcbf" stroke={ivory} strokeWidth=".52" />
        <circle cy="-.22" r="2.27" fill="#88d4d4" stroke="#bbe7dc" strokeWidth=".16" strokeDasharray="2 .6" />
        <circle cy="-.22" r="1.1" fill={stone} stroke={ivory} strokeWidth=".24" />
        <circle cy="-.22" r=".57" fill="#6ebabe" />
      </g>
      <radialGradient id={`${p}crown`} cx=".35" cy=".25" r=".73">
        <stop stopColor="#cce768" />
        <stop offset=".5" stopColor="#7cba46" />
        <stop offset="1" stopColor="#368146" />
      </radialGradient>
      <g id={`${p}tree`}>
        <path
          fill="#205d3e"
          d="M-9-2Q-9-6-6-6Q-4-10 0-9Q4-11 6-7Q10-6 9-2Q11 2 8 4Q8 8 4 8Q1 11-2 9Q-6 10-7 6Q-10 5-9 2Q-11 0-9-2"
        />
        <path
          fill={`url(#${p}crown)`}
          d="M-8-1Q-9-5-5-6Q-5-9-1-8Q3-11 5-7Q9-7 8-3Q11 0 7 3Q7 7 3 6Q0 9-3 6Q-7 8-7 4Q-10 3-8-1"
        />
        <path
          fill="#dced85"
          d="M-6-3Q-5-6-3-5Q-3-3-6-3M-2-6Q-1-8 1-7Q1-5-2-6M1-4Q4-5 4-3Q2-2 1-4M-3 0Q-3-3-1-3Q0-1-3 0"
        />
        <path
          fill="#82c55a"
          d="M0 2Q1-1 3 0Q3 2 0 2M-6 2Q-4 1-3 4Q-6 4-6 2M5 2Q7 1 7-1Q5-1 5 2M0 6Q1 4 3 5Q2 7 0 6"
        />
      </g>
    </defs>
  )
})

function Pitch() {
  return (
    <g stroke={ivory} strokeWidth=".15" fill="none">
      <rect x="-11" y="-4.5" width="22" height="9" rx=".65" fill="#6bab6f" stroke="none" />
      <path d="M-8-4.5v9m4-9v9m4-9v9m4-9v9m4-9v9" stroke="#85bb74" strokeWidth="2" />
      <path d="M-10-3.9h20v7.8h-20zM0-3.9v7.8M-10-2h2.8v4H-10M10-2H7.2v4H10M-10-1.2h-.62v2.4H-10M10-1.2h.62v2.4H10" />
      <circle r="1.75" />
      <circle r=".14" fill={ivory} />
    </g>
  )
}

function School({ prefix: p, live }: ArtProps) {
  return (
    <>
      {live ? <PaperRoads index={0} /> : (
        <>
          <path d="M0 2.3h60" stroke={asphalt} strokeWidth="4.6" />
          <path d="M0 2.3h60" stroke={ivory} strokeWidth=".16" strokeDasharray="1.7 1.1" />
          <path d="M16 .3v4m28-4v4" stroke={ivory} strokeWidth="2.7" strokeDasharray=".38 .32" />
          <use href={`#${p}car`} x="8" y="2.6" color={amber} />
          <use href={`#${p}car`} x="49" y="1.8" color={ivory} />
        </>
      )}
      <path d="M30 44v4" stroke={ivory} strokeWidth="2.7" strokeDasharray=".38 .32" />
      <g transform="translate(30 17.7) scale(.98 .83)">
        <Pitch />
      </g>
      <rect x="19" y="29.8" width="22" height="7.3" rx="1.3" fill={`url(#${p}pavers)`} />
      {[22, 38].map((x) => (
        <use key={x} href={`#${p}umbrella`} x={x} y="33.5" color="#e87749" />
      ))}
      {[27.6, 32.4].map((x) => (
        <g key={x} transform={at(x, 33.5)}>
          <use href={`#${p}bench`} y="-1.26" />
          <use href={`#${p}bench`} y="1.26" />
          <rect
            x="-1.85"
            y="-.61"
            width="3.7"
            height="1.22"
            rx=".14"
            fill="#cb8442"
            stroke={ivory}
            strokeWidth=".12"
          />
        </g>
      ))}
      {[9, 51].map((x) => (
        <g key={x} transform={at(x, 0)}>
          <use href={`#${p}flowers`} y="7" />
          <use href={`#${p}flowers`} y="14" />
          <use href={`#${p}flowers`} y="37" />
          <use href={`#${p}bench`} x="-2.1" y="10.5" />
          <use href={`#${p}bench`} x="2.1" y="10.5" />
        </g>
      ))}
      <path d="M0 47h27M33 47h27" stroke="#759266" strokeWidth=".45" />
      <path d="M0 47h27M33 47h27" stroke={ivory} strokeWidth=".95" strokeDasharray=".49 1.05" />
      <path d="M27 46v1.76M33 46v1.76" stroke="#bb5836" strokeWidth="1.3" />
    </>
  )
}

function Sports({ prefix: p }: ArtProps) {
  return (
    <>
      <rect x="3" y="2.2" width="54" height="5.2" rx=".65" fill="#b79b77" />
      {[3, 4.5, 6].map((y) => (
        <path
          key={y}
          d={`M4 ${y}h12m28 0h12`}
          stroke="#f5db9d"
          strokeWidth="1.1"
          strokeDasharray="1.21 .22"
        />
      ))}
      <rect x="15" y="11.5" width="30" height="24.4" rx="11.8" fill="#cd6c4c" />
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={15.5 + i}
          y={12 + i}
          width={29 - i * 2}
          height={23.4 - i * 2}
          rx={11.3 - i}
          fill="none"
          stroke="#ffe6b5"
          strokeWidth=".14"
        />
      ))}
      <rect x="18.4" y="14.8" width="23.2" height="17.8" rx="8.8" fill="#83ba71" />
      <g transform="translate(30 18.1) scale(.76 .66)">
        <Pitch />
      </g>
      <path d="M23 30.4h14M25 32h10" stroke={ivory} strokeWidth=".2" />
      <rect x="47" y="24" width="10" height="12" rx=".45" fill="#478e8b" stroke={ivory} strokeWidth=".2" />
      <path
        d="M48.4 24v12m7.2-12v12m-7.2-9h7.2m-7.2 6h7.2M52 27v6M47 30h10"
        stroke={ivory}
        strokeWidth=".15"
      />
      <rect x="2" y="37" width="56" height="9.5" rx="1" fill={asphalt} />
      {[4, 45].map((x) => (
        <g key={x} transform={at(x, 37.7)}>
          <path d="M0 5.7V0h12v5.7M3 0v5.7M6 0v5.7M9 0v5.7" fill="none" stroke={ivory} strokeWidth=".14" />
          <use href={`#${p}car`} transform="translate(1.5 2.9) rotate(90)" color={ivory} />
          <use
            href={`#${p}car`}
            transform="translate(7.5 2.9) rotate(90)"
            color={x === 4 ? amber : '#dc6646'}
          />
        </g>
      ))}
    </>
  )
}

function Street({ prefix: p, live }: ArtProps) {
  return (
    <>
      <path d="M0 18h60M0 34h60M43 0v48" stroke={stone} strokeWidth="12" />
      {live ? <PaperRoads index={2} /> : (
        <>
          <path d="M0 18h60M0 34h60M43 0v48" stroke={asphalt} strokeWidth="8" />
          <path d="M0 18h60M0 34h60M43 0v48" stroke="#fff2b2" strokeWidth=".19" strokeDasharray="1.8 1.25" />
          <path d="M27 14v8M36 30v8M39 10h8M39 42h8" stroke={ivory} strokeWidth="3.2" strokeDasharray=".55 .45" />
          <path d="M10 38.5h12" stroke={amber} strokeWidth=".36" strokeDasharray="1.2 .45" />
          <use href={`#${p}bus`} x="16" y="36" color={amber} />
          <use href={`#${p}bus`} transform="translate(45 24.8) rotate(90)" color="#e7653c" />
          <use href={`#${p}car`} x="7" y="16" color={ivory} />
          <use href={`#${p}car`} x="35" y="20" color="#f5824b" />
          <use href={`#${p}car`} x="29" y="32" color="#d6e7e5" />
          <use href={`#${p}car`} x="54" y="36" color={amber} />
        </>
      )}
      <use href={`#${p}bench`} x="18" y="25" />
      <use href={`#${p}bench`} x="18" y="27" />
      <use href={`#${p}flowers`} x="9" y="26" />
      <use href={`#${p}flowers`} x="7" y="6" />
      <use href={`#${p}flowers`} x="54" y="41" />
    </>
  )
}

function Homes({ prefix: p }: ArtProps) {
  return (
    <>
      <path d="M16 0v48M44 0v48" stroke={asphalt} strokeWidth="3.7" />
      <path d="M16 0v48M44 0v48" stroke={ivory} strokeWidth=".13" strokeDasharray="1.7 1.3" />
      {[8, 52].map((x) =>
        [2.5, 17, 32].map((y) => (
          <g key={`${x}-${y}`} transform={at(x, y)}>
            <use href={`#${p}flowers`} />
            <path d="M-6 1.6H6" stroke={ivory} strokeWidth=".34" strokeDasharray=".7 .24" />
          </g>
        )),
      )}
      <rect x="19" y="14.1" width="22" height="7.2" rx="3.6" fill={`url(#${p}pavers)`} />
      <use href={`#${p}fountain`} x="30" y="18" />
      <use href={`#${p}bench`} x="23" y="18" />
      <use href={`#${p}bench`} x="37" y="18" />
      <rect
        x="20"
        y="30.2"
        width="20"
        height="6.6"
        rx="2.9"
        fill="#eba864"
        stroke={ivory}
        strokeWidth=".22"
      />
      <circle cx="25" cy="33.5" r="2.5" fill="#67aeb3" stroke={ivory} strokeWidth=".24" />
      <path d="M24 31.7v3.6m2-3.6v3.6M23.2 33h3.6m-3.6 1h3.6" stroke={ivory} strokeWidth=".2" />
      <path d="M32 32.5q2 0 3 1.4t3 .2" stroke="#bd5234" strokeWidth="1.7" fill="none" />
      <path d="M32 32.5q2 0 3 1.4t3 .2" stroke="#f5833a" strokeWidth="1.1" fill="none" />
      <use href={`#${p}umbrella`} x="32" y="32.5" color="#3c9087" />
      <use href={`#${p}car`} transform="translate(16 12) rotate(-90)" color={ivory} />
      <use href={`#${p}car`} transform="translate(44 36) rotate(90)" color={amber} />
    </>
  )
}

function Town({ prefix: p, live }: ArtProps) {
  return (
    <>
      <rect x="12" y="1.5" width="30" height="20" rx="2" fill={`url(#${p}pavers)`} />
      <path d="M20 14v24M20 26h32M49 26v10" stroke={`url(#${p}pavers)`} strokeWidth="4" fill="none" />
      {live ? <PaperRoads index={4} /> : (
        <>
          <path d="M36.9 32.45h22.8" stroke={asphalt} strokeWidth="5.6" />
          <path d="M36.9 32.45h22.8" stroke={ivory} strokeWidth=".15" strokeDasharray="1.6 1.1" />
          <path d="M42 30v5" stroke={ivory} strokeWidth="4" strokeDasharray=".44 .4" />
          <use href={`#${p}car`} x="52" y="31.1" color={ivory} />
        </>
      )}
      <use href={`#${p}fountain`} x="28" y="18" />
      <use href={`#${p}flowers`} x="17" y="16" />
      <rect x="11" y="31" width="25" height="14.6" rx="1.25" fill={`url(#${p}pavers)`} />
      {['#e56445', '#3e938e', '#e99b39', '#ce6047', '#419392'].map((color, i) => (
        <g key={color} transform={at(13.4 + i * 5, 32.9)}>
          <rect x="-2" y="-.9" width="4" height="2.7" rx=".25" fill="#896147" />
          <path d="M-2-1.25h4v2.4h-4z" fill={color} />
          <path d="M-1.75-.1h3.5" stroke={ivory} strokeDasharray=".5 .5" strokeWidth="2.35" />
          <path d="M-2 0h4" stroke="#9d6f49" strokeOpacity=".45" strokeWidth=".21" />
        </g>
      ))}
      <use href={`#${p}umbrella`} x="8" y="20" color={amber} />
      <use href={`#${p}umbrella`} x="13" y="23" color="#d75f3c" />
      <use href={`#${p}flowers`} x="54" y="21" />
    </>
  )
}

function City({ prefix: p, live }: ArtProps) {
  return (
    <>
      <path d="M0 22h60M16 0v48M44 0v48" stroke={asphalt} strokeWidth="4.2" />
      <path d="M0 22h60M16 0v48M44 0v48" stroke={ivory} strokeWidth=".16" strokeDasharray="1.8 1.2" />
      <path d="M0 46h60" stroke="#8a7764" strokeWidth="3.6" />
      <path d="M0 46h60" stroke="#594e43" strokeWidth="2.7" strokeDasharray=".3 .68" />
      <path d="M0 45.1h60M0 46.9h60" stroke="#cccac1" strokeWidth=".26" />
      {!live && [6, 16.3, 43.7, 54].map((x) => (
        <use key={x} href={`#${p}bus`} x={x} y="46" color="#d34d35" />
      ))}
      <path
        d="M21 35C17 29 25 29 30 32S40 29 41 33 37 38 32 36 23 39 21 35Z"
        fill="#65b4b4"
        stroke="#ecdfb0"
        strokeWidth=".6"
      />
      <path d="M23 33h2m-1 1h3m7 0h3" stroke="#c3ecdb" strokeWidth=".22" strokeLinecap="round" />
      <path d="M30 30v8" stroke="#ad643e" strokeWidth="2.8" />
      <path d="M30 30v8" stroke="#e3a75d" strokeWidth="2.4" strokeDasharray=".49 .13" />
      <rect x="19" y="13.5" width="22" height="7.3" rx=".6" fill={`url(#${p}pavers)`} />
      <path d="M21 16h18M21 17.4h18M21 18.8h18" stroke="#c3a386" strokeWidth=".83" />
      <path d="M21 15.7h18M21 17.1h18M21 18.5h18" stroke={ivory} strokeWidth=".35" />
      <use href={`#${p}car`} x="9" y="21.1" color={amber} />
      <use href={`#${p}car`} x="50" y="23" color={ivory} />
      <use href={`#${p}flowers`} x="30" y="2.3" />
    </>
  )
}

const scenes = [School, Sports, Street, Homes, Town, City]

const Terrain = memo(function Terrain({ district, prefix, live }: ArtProps & { district: District }) {
  const { site, index, e } = district
  const Scene = scenes[index]
  return (
    <g transform={at(e, -district.n - site.depth)}>
      <rect width={site.width} height={site.depth} rx=".85" fill={`url(#${prefix}grass)`} />
      <rect width={site.width} height={site.depth} rx=".85" fill={`url(#${prefix}meadow)`} />
      {index < 6 && index !== 2 && index !== 4 && (
        <path
          d="M16 0v42h28V0M16 10h28M16 26h28M30 42v6"
          fill="none"
          stroke={`url(#${prefix}pavers)`}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}
      {index >= 6 ? <CivicAtlas index={index} prefix={prefix} live={live} /> : <Scene prefix={prefix} live={live} />}
      {site.zones.map((zone, i) => (
        <rect
          key={zone.id}
          x={zone.e - e}
          y={district.n + site.depth - site.candidates[i * 6].n - 1.13}
          width={zone.width}
          height="2.26"
          rx=".86"
          fill="#c9ae79"
          stroke="#a68e5a"
          strokeWidth=".14"
        />
      ))}
      {index < 6 && [2.3, 57.7].map((x) =>
        [7.6, 12.1, 25, 39.2].map((y) => (
          <use
            key={`${x}-${y}`}
            href={`#${prefix}palm`}
            transform={`${at(x, y)} rotate(${x * y}) scale(.9)`}
          />
        )),
      )}
    </g>
  )
})

const Roofs = memo(function Roofs({ district, prefix }: ArtProps & { district: District }) {
  return district.site.buildings.map((b, i) => {
    const { width: w, depth: h } = b
    const ridge = Math.min(w, h) * 0.36
    const clinic = isClinic(district.index, i)
    const flat = district.index === 5 || clinic
    return (
      <g key={i} transform={at(b.e, top(b))}>
        <rect x="-.26" y="-.07" width={w + 0.52} height={h + 0.64} rx=".28" fill="#846b52" />
        <g data-building={district.index}>
          {district.index < 6 && (
            <rect width={w} height={h} fill={flat ? '#a0b7b7' : '#b65238'} stroke={ivory} strokeWidth=".51" />
          )}
          {district.index >= 6 ? (
            <CivicRoof index={district.index} i={i} w={w} d={h} />
          ) : flat ? (
            <g>
              <rect
                x=".47"
                y=".47"
                width={w - 0.94}
                height={h - 0.94}
                fill="#d1d5c2"
                stroke="#758c8b"
                strokeWidth=".13"
              />
              <path d={`M1.4 2.5h${w - 2.8}`} stroke="#436b79" strokeWidth="2.3" strokeDasharray="1.3 .18" />
              <path d={`M1.4 2.4h${w - 2.8}`} stroke="#a7d7dd" strokeWidth=".11" />
              {clinic ? (
                <path d={`M${w / 2} 4.4v3.8m-1.9-1.9h3.8`} stroke="#207667" strokeWidth="1.38" />
              ) : (
                <g transform={at(w / 2, h * 0.63)}>
                  <circle r="2.76" fill="#799492" stroke={ivory} strokeWidth=".22" />
                  <path d="M-1.1-1.5v3m2.2-3v3M-1.1 0h2.2" stroke="#ffdf90" strokeWidth=".53" />
                </g>
              )}
            </g>
          ) : (
            <>
              <path d={`M0 0h${w}L${w / 2} ${ridge}Z`} fill="#f69c64" />
              <path d={`M0 0L${w / 2} ${ridge}V${h - ridge}L0 ${h}Z`} fill="#e17c48" />
              <path d={`M0 ${h}h${w}L${w / 2} ${h - ridge}Z`} fill="#ce603d" />
              <rect width={w} height={h} fill={`url(#${prefix}clay)`} />
              <path
                d={`M0 0L${w / 2} ${ridge}L${w} 0M0 ${h}L${w / 2} ${h - ridge}L${w} ${h}M${w / 2} ${ridge}V${h - ridge}`}
                stroke="#ffc086"
                strokeWidth=".26"
                fill="none"
              />
            </>
          )}
        </g>
      </g>
    )
  })
})

// Rows start in the south-west. A run may cross a 32-bit word, but not a row.
function shadePath(frame: Frame, ids: string[], zone: number, columns: number) {
  let path = ''
  let start = 0
  for (let word = 0; word < frame.base[zone].length; word++) {
    let bits = frame.base[zone][word]
    for (const id of ids) bits |= frame.masks[id][zone][word]
    for (let bit = 0; bit < 32; bit++) {
      const cell = word * 32 + bit
      const x = cell % columns
      const covered = bits & (1 << bit)
      if (!covered || x === columns - 1) {
        const run = x - start + (covered ? 1 : 0)
        if (run) path += `M${start} ${Math.floor(cell / columns)}h${run}v1h-${run}Z`
        start = (x + 1) % columns
      }
    }
  }
  return path
}

type Layers = Pick<MissionMapProps, 'world' | 'ids' | 'frame'> & ArtProps & { west: number; north: number }

const Simulation = memo(function Simulation({ world, ids, frame, prefix, west, north, live }: Layers) {
  const { previous, profile, site, districts } = world
  const selected = new Set(ids)
  const { sun } = frame
  const warmth = Math.max(0, 0.22 * (1 - Math.sin(sun.altitude)))
  return (
    <g aria-hidden="true" pointerEvents="none">
      <clipPath id={`${prefix}bounds`}>
        {districts.map((d) => (
          <rect key={d.index} x={d.e} y={-d.n - d.site.depth} width={d.site.width} height={d.site.depth} />
        ))}
      </clipPath>
      {districts.map((d) => (
        <Terrain key={d.index} district={d} prefix={prefix} live={live} />
      ))}
      <g clipPath={`url(#${prefix}bounds)`}>
        <rect x={west} y={north} width={site.width} height={site.depth} fill="#ff9940" opacity={warmth} />
        {sun.altitude > 0 && (
          <g fill="#263f48" opacity=".32">
            {frame.buildings.map((hull, i) => (
              <polygon key={i} points={hull.map(({ e, n }) => `${e},${-n}`).join(' ')} />
            ))}
            {previous.map(({ id, profile: tree }) => (
              <circle key={id} cx={frame.shadows[id].e} cy={-frame.shadows[id].n} r={tree.radius} />
            ))}
            {ids.map((id) => (
              <circle key={id} cx={frame.shadows[id].e} cy={-frame.shadows[id].n} r={profile.radius} />
            ))}
          </g>
        )}
        {districts.map((d) => (
          <Roofs key={d.index} district={d} prefix={prefix} />
        ))}
        {previous.map(({ id, e, n, profile: tree }) => (
          <use
            key={id}
            href={`#${prefix}tree`}
            transform={`${at(e, -n)} scale(${tree.radius / 10}) rotate(${(e * n) % 45})`}
          />
        ))}
        {site.candidates.map(
          ({ id, e, n }) =>
            selected.has(id) && (
              <g key={id} transform={`${at(e, -n)} scale(${profile.radius / 10}) rotate(${(e * n) % 45})`}>
                <use href={`#${prefix}tree`} className="atlas__sprout" />
              </g>
            ),
        )}
        {site.zones.map((z, i) => (
          <g key={z.id} transform={at(z.e, top(z))}>
            <rect width={z.width} height={z.depth} fill="#ffebb5" />
            <path
              transform={`${at(0, z.depth)} scale(.5 -.5)`}
              d={shadePath(frame, ids, i, z.width * 2)}
              fill="#298477"
            />
            <rect
              width={z.width}
              height={z.depth}
              fill={`url(#${prefix}grid)`}
              stroke="#735e37"
              strokeWidth=".15"
              strokeDasharray=".44 .3"
            />
          </g>
        ))}
      </g>
    </g>
  )
})

function Markers({
  world,
  lang,
  onPick,
  ids,
  hint,
}: Pick<MissionMapProps, 'world' | 'lang' | 'onPick' | 'ids' | 'hint'>) {
  const { site, zoneNames } = world.active
  const selected = new Set(ids)
  return site.zones.map((z, i) => {
    const north = site.candidates[i * 6].n > z.n
    const sign = north ? -1 : 1
    const title = zoneNames[i][lang]
    const label = world.active.index === 0
      ? at(z.e + schoolSigns[i].x, top(z) + schoolSigns[i].y)
      : at(z.e + z.width / 2, north ? -z.n + 1.91 : top(z) - 1.91)
    const width = Math.min(28, 3 + title.length * 1.23)
    return (
      <g key={z.id} role="group" aria-label={title}>
        <g transform={label}>
          <rect
            x={-width / 2}
            y="-1.54"
            width={width}
            height="3.08"
            rx="1.54"
            fill={ink}
            stroke={ivory}
            strokeWidth=".13"
          />
          <text y=".66" fontSize="2" fill={ivory}>
            {title}
          </text>
        </g>
        {site.candidates.slice(i * 6, i * 6 + 6).map(({ id, e, n }) => {
          const planted = selected.has(id)
          const blocked = world.scenario.banned.includes(id)
          const suggested = !blocked && hint === id
          const verb = lang === 'id' ? (planted ? 'Cabut' : 'Tanam') : planted ? 'Remove' : 'Plant'
          const label = `${blocked ? (lang === 'id' ? 'Ditutup' : 'Blocked') : verb} ${id}`
          return (
            <g
              key={id}
              transform={at(e, -n)}
              role="button"
              tabIndex={blocked ? -1 : 0}
              aria-label={label}
              aria-disabled={blocked}
              aria-pressed={planted}
              data-hint={suggested || undefined}
              className="atlas__target"
              onClick={blocked ? undefined : () => onPick(id)}
              onKeyDown={(event) => {
                if (blocked || (event.key !== 'Enter' && event.key !== ' ')) return
                event.preventDefault()
                if (!event.repeat) onPick(id)
              }}
            >
              <title>{label}</title>
              <rect x="-2" y={north ? -4.3 : -1} width="4" height="5.3" fill="transparent" />
              <g transform={at(0, sign * 0.77)}>
                <rect
                  className="atlas__pin"
                  x="-1.76"
                  y="-1.48"
                  width="3.52"
                  height="2.96"
                  rx=".93"
                  strokeWidth=".18"
                  fill={suggested ? amber : planted ? ink : ivory}
                  stroke={planted && !suggested ? ivory : ink}
                />
                <text
                  y={id.length > 2 ? '.56' : '.66'}
                  fontSize={id.length > 2 ? 1.67 : 1.92}
                  textLength={id.length > 2 ? 3 : undefined}
                  lengthAdjust="spacingAndGlyphs"
                  fill={planted && !suggested ? ivory : ink}
                >
                  {id}
                </text>
                {blocked && <path d="M-1.6 1.22 1.6-1.22" stroke="var(--warn)" strokeWidth=".36" />}
                {suggested ? (
                  <path
                    transform={`scale(1 ${-sign})`}
                    d="M-1.35-3.05H1.35L0-1.69Z"
                    stroke={ink}
                    strokeWidth=".19"
                    fill={amber}
                  />
                ) : (
                  planted && (
                    <g transform={at(0, sign * 2.25)}>
                      <circle r=".89" fill={ivory} stroke={ink} strokeWidth=".13" />
                      <path
                        d="M-.41 0l.29.3.53-.6"
                        stroke={ink}
                        strokeWidth=".24"
                        fill="none"
                        strokeLinecap="round"
                      />
                    </g>
                  )
                )}
              </g>
            </g>
          )
        })}
      </g>
    )
  })
}

interface MapView {
  left: number
  right: number
  top: number
  bottom: number
  scale: number
  box: string
}

function bounds(districts: District[]): MapView {
  let left = Infinity,
    y = Infinity,
    right = -Infinity,
    bottom = -Infinity
  for (const d of districts) {
    left = Math.min(left, d.e)
    y = Math.min(y, -d.n - d.site.depth)
    right = Math.max(right, d.e + d.site.width)
    bottom = Math.max(bottom, -d.n)
  }
  const width = right - left
  const height = bottom - y
  const scale = Math.max(width / 60, height / 48)
  const pad = 1.45 * scale
  // Reserve a separate strip for the compass once the bottom row fills up.
  const keySpace = scale >= 3 ? 5.2 * scale : 0
  return {
    left,
    right,
    top: y,
    bottom: bottom + keySpace,
    scale,
    box: `${left - pad} ${y - pad} ${width + 2 * pad} ${height + 2 * pad + keySpace}`,
  }
}

function DistrictNames({ world, lang, scale }: Pick<MissionMapProps, 'world' | 'lang'> & { scale: number }) {
  return world.districts.map((d) => {
    const active = d.index === world.active.index
    const name = d.name[lang]
    const lines = scale >= 3 && name.length > 12 ? name.split(' ') : [name]
    const longest = Math.max(...lines.map((line) => line.length))
    const size = Math.min(2.32 * scale, 5.2, 49 / (longest * 0.62))
    const width = Math.min(55, (longest * 0.62 + 1.6) * size)
    const height = size * (1.64 + (lines.length - 1) * 1.06)
    return (
      <g
        key={d.index}
        aria-current={active ? 'step' : undefined}
        role="img"
        aria-label={`${d.index + 1}. ${name}`}
        className={scale >= 3 ? 'atlas__district' : 'atlas__single'}
        transform={at(d.e + d.site.width / 2, -d.n - d.site.depth / 2)}
      >
        <title>{name}</title>
        <g className="atlas__number" transform={`translate(-20 -14) scale(${scale})`}>
          <circle r="2.15" fill={active ? amber : ink} stroke={ivory} strokeWidth=".21" />
          <text y=".75" fontSize="2.12" fill={active ? ink : ivory}>{d.index + 1}</text>
        </g>
        <rect
          x={-width / 2}
          y={-height / 2}
          width={width}
          height={height}
          rx={size * 0.54}
          fill={active ? amber : ink}
          stroke={ivory}
          strokeWidth={size * 0.08}
        />
        <text fontSize={size} fill={active ? ink : ivory}>
          {lines.map((line, i) => (
            <tspan key={line} x="0" y={size * (1.15 + 1.06 * i) - height / 2}>
              {i ? ` ${line}` : line}
            </tspan>
          ))}
        </text>
      </g>
    )
  })
}

function Compass({ view, lang }: { view: MapView; lang: MissionMapProps['lang'] }) {
  const { left, right, bottom, scale } = view
  return (
    <g fill={ink} fontSize="1.83">
      <g transform={`${at(left + 5.8 * scale, bottom - 2.65 * scale)} scale(${scale})`}>
        <rect x="-5.64" y="-2.17" width="11.28" height="4" rx=".72" fill={ivory} opacity=".96" />
        <text y="-.26">{10 * scale} m</text>
        <rect x="-5" y=".34" width="10" height=".67" fill={ivory} stroke={ink} strokeWidth=".15" />
        <path d="M-5 .34h5v.67h-5z" />
      </g>
      <g transform={`${at(right - 3.1 * scale, bottom - 2.9 * scale)} scale(${scale})`}>
        <circle r="2.36" fill={ivory} stroke={ink} strokeWidth=".12" />
        <text y="-.34" fontSize="1.65">
          {lang === 'id' ? 'U' : 'N'}
        </text>
        <path d="M0-.04 1.06 1.66 0 1.24-1.06 1.66Z" />
      </g>
    </g>
  )
}

function useCamera(index: number, box: string, full: string, reduced: boolean, reset: number) {
  const svg = useRef<SVGSVGElement>(null)
  const previous = useRef(index)
  useLayoutEffect(() => {
    const map = svg.current!
    const start = previous.current
    const expand = index > start
    previous.current = index
    if (reduced || !map.hasAttribute('viewBox')) {
      map.setAttribute('viewBox', box)
      return
    }
    if (!expand && map.getAttribute('viewBox') === box) return
    const camera = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
    if (expand) camera.to(map, { attr: { viewBox: full }, duration: 0.59 })
    if (!expand || full !== box)
      camera.to(map, { attr: { viewBox: box }, duration: expand ? 0.72 : 0.49 }, expand ? '+=.14' : 0)
    // Animate the roof footprints only, not the simulation layer. Query within
    // this SVG so an open replay cannot move buildings on the underlying map.
    const roofs = expand
      ? Array.from(map.querySelectorAll<SVGGElement>('[data-building]')).filter((g) => Number(g.dataset.building) > start)
      : []
    const construction = roofs.length ? gsap.from(roofs, {
      scaleX: 0.72,
      scaleY: 0.04,
      transformOrigin: '50% 100%',
      opacity: 0.25,
      delay: full === box ? 0.12 : 0.36,
      duration: 0.58,
      stagger: { amount: 0.24 },
      ease: 'power2.out',
    }) : null
    return () => {
      construction?.revert()
      camera.kill()
    }
  }, [index, box, full, reduced, reset])
  return svg
}

type AtlasProps = MissionMapProps | (
  Omit<MissionMapProps, 'onPick' | 'onFallback' | 'overview' | 'life'> & { overview: true; onPick?: never; life?: never }
)

export default function WorldMap({
  world,
  frame,
  ids,
  lang,
  hint,
  onPick,
  overview,
  reduced,
  reset,
  quality,
  life,
}: AtlasProps) {
  const prefix = useId()
  const full = bounds(world.districts)
  const view = overview ? full : bounds([world.active])
  const still = reduced || quality === 'eco'
  const svg = useCamera(world.active.index, view.box, full.box, still, reset)
  return (
    <svg
      ref={svg}
      data-testid="world-2d"
      className="atlas"
      width="100%"
      height="100%"
      role="group"
      aria-label={overview ? (lang === 'id' ? 'Peta kawasan' : 'District map') : world.active.name[lang]}
      data-grow={!still}
    >
      <Artwork prefix={prefix} />
      <Simulation world={world} frame={frame} ids={ids} prefix={prefix} west={full.left} north={full.top} live={!!life} />
      {life && (
        <g clipPath={`url(#${prefix}bounds)`}>
          <PaperLife clock={life} frame={frame} observations={world.districts[0].observations} districts={world.districts} prefix={prefix} />
        </g>
      )}
      {world.districts.map((d) => (
        <rect
          key={d.index}
          x={d.e}
          y={-d.n - d.site.depth}
          width={d.site.width}
          height={d.site.depth}
          rx=".84"
          fill={ivory}
          fillOpacity={overview || d.index === world.active.index ? 0 : 0.46}
          stroke={d.index === world.active.index ? ink : ivory}
          strokeWidth={d.index === world.active.index ? 0.33 : 0.2}
        />
      ))}
      {!overview && onPick ? (
        <Markers world={world} ids={ids} lang={lang} onPick={onPick} hint={hint} />
      ) : (
        <DistrictNames world={world} lang={lang} scale={view.scale} />
      )}
      <Compass view={view} lang={lang} />
    </svg>
  )
}
