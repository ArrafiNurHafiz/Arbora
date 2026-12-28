import { memo, useId, type KeyboardEvent } from 'react'
import { campus, type Frame, type Rect } from '../engine/model'
import { plantName, type Species } from '../plants/catalog'
import { Foliage } from '../plants/Foliage'
import { PaperLife, PaperRoads, schoolSigns } from './PaperLife'
import type { MapProps } from './types'
import './SchoolMap.css'

const { width, depth, buildings, candidates, zones } = campus
const north = (n: number) => depth - n
const top = (rect: Rect) => north(rect.n + rect.depth)
const forest = '#173f32'
const ivory = '#fffdf1'
const sun = '#ffad47'
const brick = '#a02d21'

// Each SVG owns its paint servers, including when the print map is mounted beside it.
const Art = memo(function Art({ prefix }: { prefix: string }) {
  return (
    <defs>
      <clipPath id={`${prefix}site`}>
        <rect width={width} height={depth} rx="1.4" />
      </clipPath>
      <linearGradient id={`${prefix}grass`} x2=".7" y2="1">
        <stop stopColor="#dce9aa" />
        <stop offset="1" stopColor="#aacc8a" />
      </linearGradient>
      <pattern id={`${prefix}lawn`} width="6.3" height="5.2" patternUnits="userSpaceOnUse">
        <path
          d="M.7 1.1l.2.22.19-.35M4.1 3.9l.18.2.2-.29M5.5 1.8h.28"
          fill="none"
          stroke="#557a48"
          strokeWidth=".09"
          opacity=".45"
        />
        <path d="M2 2h.21M1 4.1h.4M3.6 1h.2" stroke={ivory} strokeWidth=".15" opacity=".65" />
      </pattern>
      <pattern id={`${prefix}paving`} width="1.6" height="1.6" patternUnits="userSpaceOnUse">
        <path d="M0 0h1.6M0 .8h1.6M.8 0v.8M0 .8v.8" stroke="#927854" strokeWidth=".08" opacity=".28" />
      </pattern>
      <pattern id={`${prefix}grid`} width=".5" height=".5" patternUnits="userSpaceOnUse">
        <path d="M.5 0H0V.5" fill="none" stroke="#183f39" strokeOpacity=".5" strokeWidth=".075" />
      </pattern>
      <pattern id={`${prefix}tile`} width=".65" height=".38" patternUnits="userSpaceOnUse">
        <path d="M0 0h.65M0 0v.38" stroke="#883a24" strokeWidth=".09" opacity=".6" />
        <path d="M0 .09h.65" stroke="#ffd49e" strokeWidth=".055" opacity=".6" />
      </pattern>
      <pattern id={`${prefix}hip`} href={`#${prefix}tile`} patternTransform="rotate(90)" />
      <g id={`${prefix}roof`}>
        <rect x="-.42" y="-.4" width="10.84" height="20.14" rx=".22" fill="#887454" />
        <rect x="-.42" y="-.4" width="10.84" height="19.9" rx=".22" fill="#fff5d6" />
        <path fill="#b75032" d="M0 0h10v19H0z" />
        <path fill="#e6814f" d="M0 0l5 5v9l-5 5z" />
        <path fill={`url(#${prefix}tile)`} d="M0 0h10v19H0z" />
        <path fill="#f19660" d="M0 0h10L5 5z" />
        <path fill="#ca6139" d="M0 19h10l-5-5z" />
        <path fill={`url(#${prefix}hip)`} d="M0 0h10L5 5zM0 19h10l-5-5z" />
        <path fill="none" stroke="#95432b" strokeWidth=".3" d="M.1.1L5 5v9L.1 18.9M9.9.1L5 5m0 9 4.9 4.9" />
        <path fill="none" stroke="#ffbd83" strokeWidth=".14" d="M0 0l4.92 5v9L0 19M10 0 5 4.88m0 9L10 19" />
        <path stroke="#ffab69" strokeWidth=".38" strokeDasharray=".54 .08" d="M5 4.9v9.2" />
      </g>
      <g id={`${prefix}bench`}>
        <rect x="-1.5" y="-.34" width="3.2" height="1.12" rx=".18" fill={forest} opacity=".23" />
        <path stroke="#514a39" strokeWidth=".22" d="M-1.08-.6V.6M1.08-.6V.6" />
        <rect x="-1.6" y="-.46" width="3.2" height=".92" rx=".14" fill="#914c2c" />
        <path stroke="#e69954" strokeWidth=".22" d="M-1.51-.3h3.02m-3.02.3h3.02m-3.02.3h3.02" />
      </g>
      <g id={`${prefix}table`}>
        <use href={`#${prefix}bench`} y="-1.23" />
        <use href={`#${prefix}bench`} y="1.23" />
        <rect
          x="-1.72"
          y="-.72"
          width="3.44"
          height="1.44"
          rx=".12"
          fill="#b36a39"
          stroke="#fff3c5"
          strokeWidth=".12"
        />
        <path stroke="#eda967" strokeWidth=".1" d="M-1.6-.25h3.2m-3.2.5h3.2" />
      </g>
      <g id={`${prefix}parasol`}>
        <use href={`#${prefix}table`} />
        <path
          fill="#554024"
          opacity=".25"
          d="M.34-1.6 1.8-1l.6 1.46-.6 1.45-1.46.6-1.45-.6-.6-1.45.6-1.46z"
        />
        <path fill="#fff4ce" d="M0-2 1.42-1.42 2 0 1.42 1.42 0 2-1.42 1.42-2 0-1.42-1.42z" />
        <path fill="#eb834c" d="M0 0v-2l1.42.58zM0 0h2l-.58 1.42zM0 0v2l-1.42-.58zM0 0h-2l.58-1.42z" />
        <circle r=".22" fill="#aa5a36" />
      </g>
      <g id={`${prefix}palm`}>
        <path id={`${prefix}leaf`} d="M0 0Q-.77-.87 0-1.85Q.75-.83 0 0" />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <use key={angle} href={`#${prefix}leaf`} transform={`rotate(${angle})`} fill="#397455" />
        ))}
        {[25, 97, 169, 241, 313].map((angle) => (
          <use key={angle} href={`#${prefix}leaf`} transform={`rotate(${angle}) scale(.78)`} fill="#7faa4c" />
        ))}
        <path
          fill="#d6da65"
          d="M0 0q-.65-.03-.78-.58Q0-.5 0 0q-.16-.65.4-.98Q.63-.35 0 0q.4-.5.93-.16Q.51.3 0 0"
        />
      </g>
      <g id={`${prefix}bed`}>
        <path d="M0 1Q0 0 1 0H9Q10 0 10 1T9 2H1Q0 2 0 1" fill="#537d45" stroke="#f6e5ab" strokeWidth=".24" />
        <path
          stroke="#95b64b"
          strokeLinecap="round"
          strokeWidth="1.28"
          strokeDasharray=".45 1"
          d="M1 .87H9"
        />
        <path
          stroke="#ffd262"
          strokeLinecap="round"
          strokeWidth=".4"
          strokeDasharray=".1 1.04"
          d="M.8 .74H9"
        />
        <path
          stroke="#f78647"
          strokeLinecap="round"
          strokeWidth=".4"
          strokeDasharray=".1 1.25"
          d="M1.4 1.19H9"
        />
      </g>
      <g id={`${prefix}car`}>
        <rect x="-2.15" y="-.95" width="4.65" height="2.3" rx=".55" fill="#34483c" opacity=".43" />
        <rect x="-2.35" y="-1.08" width="4.7" height="2.16" rx=".52" fill="currentColor" />
        <rect x="-1.75" y="-.96" width="3.1" height="1.92" rx=".4" fill="#40575a" />
        <path d="M-1.3-.8H.7L.8 0 .7.8h-2z" fill="currentColor" />
        <path stroke={ivory} strokeWidth=".23" d="M2.17-.8v.47m0 .65v.47" />
      </g>
      <radialGradient id={`${prefix}foliage`} cx=".32" cy=".25" r=".74">
        <stop stopColor="#bcdc5e" />
        <stop offset=".54" stopColor="#72b444" />
        <stop offset="1" stopColor="#328044" />
      </radialGradient>
      <g id={`${prefix}tree`}>
        <path
          fill="#245e3d"
          d="M-43-15Q-42-34-25-35Q-15-51 2-45Q21-51 31-34Q47-32 45-13Q55 1 43 15Q45 33 26 36Q16 52-3 46Q-21 52-29 35Q-46 34-44 15Q-55-2-43-15"
        />
        <path
          fill="#459447"
          d="M-43-9Q-52-27-30-32Q-28-48-7-43Q10-55 24-37Q43-36 41-17Q54 1 38 12Q35 36 19 32Q2 48-10 35Q-32 42-35 20Q-52 16-43-9"
        />
        <path
          fill={`url(#${prefix}foliage)`}
          d="M-37-9Q-41-29-23-27Q-17-47 3-37Q24-45 25-24Q43-20 33-4Q43 11 23 15Q15 33 0 24Q-19 36-25 18Q-44 11-37-9"
        />
        <path
          fill="#d6e87b"
          d="M-28-17Q-31-27-18-25Q-19-18-28-17M-12-28Q-6-38 3-32Q0-24-12-28M-9-14Q-8-23 2-21Q-1-12-9-14M12-27Q23-26 22-18Q15-19 12-27M-29-4Q-20-6-18 3Q-27 4-29-4"
        />
        <path
          fill="#87c552"
          d="M10-6Q18-17 23-10Q18-2 10-6M-9 14Q-9 5 0 4Q1 11-9 14M31 10Q33-1 41 1Q40 9 31 10M-37 19Q-29 16-25 25Q-37 27-37 19M8 25Q19 20 23 27Q11 32 8 25"
        />
      </g>
    </defs>
  )
})

const Crown = memo(function Crown({ prefix, species }: { prefix: string; species: Species }) {
  return (
    <g id={`${prefix}${species}`}>
      <Foliage species={species} />
    </g>
  )
})

const Grounds = memo(function Grounds({ prefix, live }: { prefix: string; live: boolean }) {
  return (
    <g aria-hidden="true">
      <rect width={width} height={depth} fill={`url(#${prefix}grass)`} />
      <rect width={width} height={depth} fill={`url(#${prefix}lawn)`} />
      {!live && (
        <>
          <path fill="#89988b" stroke="#f6efd9" strokeWidth=".35" d="M-1 .25h62v4.3H-1z" />
          <path stroke={ivory} strokeWidth=".16" strokeDasharray="1.8 1.2" d="M0 2.4H60" />
          <use href={`#${prefix}car`} x="8.5" y="2.6" color="#ffb64c" />
          <use href={`#${prefix}car`} x="35" y="2.4" color={ivory} />
          <use href={`#${prefix}car`} transform="translate(52 2.3) rotate(180)" color="#ed7f54" />
        </>
      )}
      <path id={`${prefix}route`} fill="none" d="M16 4.5V42H44V4.5M16 10H44M16 26H44M30 42V49" />
      <use href={`#${prefix}route`} stroke="#a2a872" strokeWidth="3.15" strokeLinejoin="round" />
      <use href={`#${prefix}route`} stroke="#f7e8bf" strokeWidth="2.84" strokeLinejoin="round" />
      <use
        href={`#${prefix}route`}
        stroke={`url(#${prefix}paving)`}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path stroke="#aa8d58" strokeWidth=".15" strokeDasharray=".66 .56" d="M16 5V42M44 5V42" />
      <path stroke={ivory} strokeWidth="2.8" strokeDasharray=".4 .34" d={live ? 'M30 44v4' : 'M16 .35v4.2M44 .35v4.2M30 44v4'} />
      {live && <PaperRoads index={0} />}
      {zones.map((zone) => (
        <g key={zone.id} transform={`translate(${zone.e} ${top(zone)})`}>
          <rect y="-2.24" width={zone.width} height="2.24" rx=".8" fill="#ae9260" />
          <rect y="-2.12" x=".15" width={zone.width - 0.3} height="2.1" rx=".78" fill="#c6ad7c" />
          <rect width={zone.width} height={zone.depth} fill="#f7e9bf" />
          <rect width={zone.width} height={zone.depth} fill={`url(#${prefix}paving)`} />
        </g>
      ))}
      <g transform="translate(30 17)">
        <rect x="-10.8" y="-4.1" width="21.6" height="8.2" rx=".65" fill="#7db277" />
        <path stroke="#90bd78" strokeWidth="2" d="M-8-4v8m4-8v8m4-8v8m4-8v8m4-8v8" />
        <path
          fill="none"
          stroke={ivory}
          strokeWidth=".14"
          d="M-10-3.55h20v7.1h-20zM0-3.55v7.1M-10-2h2.7v4H-10M10-2H7.3v4H10"
        />
        <circle r="1.6" stroke={ivory} strokeWidth=".14" fill="none" />
        <circle r=".19" fill={ivory} />
        <path stroke={ivory} strokeWidth=".24" fill="none" d="M-10-1.18h-.62v2.36h.62M10-1.18h.62v2.36H10" />
      </g>
      <rect x="19" y="29.05" width="22" height="8" rx="1.25" fill="#ebd9af" />
      <rect x="19" y="29.05" width="22" height="8" rx="1.25" fill={`url(#${prefix}paving)`} />
      <use href={`#${prefix}parasol`} x="22.2" y="32.7" />
      <use href={`#${prefix}parasol`} x="37.8" y="32.7" />
      <use href={`#${prefix}table`} x="27.4" y="34" />
      <use href={`#${prefix}table`} x="32.6" y="34" />
      {[0, 42].map((offset) => (
        <g key={offset} transform={`translate(${offset} 0)`}>
          <use href={`#${prefix}bed`} x="4" y={live ? 6.55 : 5.4} />
          <use href={`#${prefix}bed`} x="4" y="12.8" />
          <use href={`#${prefix}bench`} x="6.8" y="10" />
          <use href={`#${prefix}bench`} x="11.2" y="10" />
          <use href={`#${prefix}bed`} x="4" y="36.3" />
          <g transform={offset ? 'translate(18 0) scale(-1 1)' : undefined}>
            <use href={`#${prefix}palm`} transform="translate(2.5 7.4) rotate(35)" />
            <use href={`#${prefix}palm`} x="2" y="11.2" />
            <use href={`#${prefix}palm`} x="2.7" y="38.5" />
            <use href={`#${prefix}palm`} transform="translate(14.6 45.5) rotate(-20)" />
          </g>
        </g>
      ))}
      {[2, 58].map((x) => (
        <g key={x}>
          <use href={`#${prefix}bed`} transform={`translate(${x + 1} 15) rotate(90)`} />
          <use href={`#${prefix}bed`} transform={`translate(${x + 1} 26) rotate(90)`} />
          <use href={`#${prefix}palm`} x={x} y="25.5" />
          <use href={`#${prefix}palm`} x={x} y="42" />
        </g>
      ))}
      <path stroke="#607d59" strokeWidth=".45" d="M0 47.3h27M33 47.3h27" />
      <path stroke={ivory} strokeWidth="1" strokeDasharray=".55 1.25" d="M0 47h27M33 47h27" />
      <path stroke="#994a2b" strokeWidth="1.4" d="M27 46.2v1.52M33 46.2v1.52" />
      <path stroke="#ed9160" strokeWidth="1.12" d="M27 46.26v1.06M33 46.26v1.06" />
    </g>
  )
})

// Trace horizontal runs rather than mounting a DOM node for each half-metre cell.
function shadePath(frame: Frame, ids: string[], zone: number, exclusive?: Uint32Array) {
  const base = exclusive ?? frame.base[zone]
  const columns = zones[zone].width * 2
  let path = ''
  for (let word = 0; word < base.length; word++) {
    let bits = base[word]
    if (!exclusive) for (const id of ids) bits |= frame.masks[id][zone][word]
    while (bits) {
      const start = 31 - Math.clz32(bits & -bits)
      const index = word * 32 + start
      const x = index % columns
      const y = Math.floor(index / columns)
      // A word can straddle two rows, even when all 32 bits are set.
      const limit = Math.min(columns - x, 32 - start)
      let run = 1
      while (run < limit && bits & (1 << (start + run))) run++
      path += `M${x} ${y}h${run}v1h-${run}z`
      bits &= ~((2 ** run - 1) << start)
    }
  }
  return path
}

const Analysis = memo(function Analysis({
  frame,
  ids,
  exclusive,
  prefix,
}: Pick<MapProps, 'frame' | 'ids' | 'exclusive'> & { prefix: string }) {
  return (
    <g aria-hidden="true">
      {exclusive && (
        <defs>
          <pattern id={`${prefix}lost`} patternUnits="userSpaceOnUse" width="1" height="1">
            <rect width="1" height="1" fill="#ffbb4e" />
            <path d="M0 1L1 0" stroke="#9a4a11" strokeWidth=".16" />
          </pattern>
        </defs>
      )}
      {zones.map((zone, i) => (
        <g key={zone.id} transform={`translate(${zone.e} ${top(zone)})`}>
          <rect width={zone.width} height={zone.depth} fill="#ffecb9" />
          <path
            transform={`translate(0 ${zone.depth}) scale(.5 -.5)`}
            d={shadePath(frame, ids, i)}
            fill="#338779"
          />
          {exclusive && (
            <path
              data-loss={zone.id}
              transform={`translate(0 ${zone.depth}) scale(.5 -.5)`}
              d={shadePath(frame, ids, i, exclusive[i])}
              fill={`url(#${prefix}lost)`}
            />
          )}
          <rect width={zone.width} height={zone.depth} fill={`url(#${prefix}grid)`} />
        </g>
      ))}
    </g>
  )
})

function activate(event: KeyboardEvent<SVGGElement>, action: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (!event.repeat) action()
  }
}

type SchoolMapProps = MapProps & { print?: boolean; reservedRadius?: number }

function Markers({ ids, selected, locked, banned, lang, onPick, focus, print, profiles }: SchoolMapProps) {
  const words =
    lang === 'id'
      ? ['Kosong', 'Ditanami', 'Terkunci', 'Dilarang']
      : ['Available', 'Planted', 'Locked', 'Excluded']
  return candidates.map(({ id, e, n }) => {
    const planted = ids.includes(id)
    if (print && !planted) return null
    const fixed = locked.includes(id)
    const excluded = banned.includes(id)
    const active = selected === id
    const status = excluded ? words[3] : fixed ? words[2] : planted ? words[1] : words[0]
    const species = planted && profiles?.[id]?.species
    const label = `${id} · ${status}` + (species ? ` · ${plantName(species, lang)}` : '')
    const ink = excluded ? brick : forest
    const pick = () => onPick(id)
    return (
      <g
        key={id}
        data-testid={`map-${id}`}
        transform={`translate(${e} ${north(n)})`}
        {...(!print && {
          className: 'school-map__target',
          role: 'button',
          tabIndex: focus === null || zones[focus].id === id[0] ? 0 : -1,
          'aria-label': label,
          'aria-pressed': active,
          onClick: pick,
          onKeyDown: (event: KeyboardEvent<SVGGElement>) => activate(event, pick),
        })}
      >
        {!print && (
          <>
            <title>{label}</title>
            <rect x="-2" y="-4.5" width="4" height="5.5" fill="transparent" />
          </>
        )}
        <rect
          x="-1.74"
          y="-2.13"
          width="3.48"
          height="3"
          rx="1.03"
          className="school-map__pin"
          stroke={planted && !active ? ivory : ink}
          strokeWidth=".18"
          fill={active ? sun : planted ? forest : ivory}
        />
        <text y=".04" fontSize="1.86" fill={planted && !active ? ivory : ink}>
          {id}
        </text>
        {!print && (fixed || excluded || active) && (
          <g transform="translate(0 -3.12)">
            <circle
              r="1.13"
              fill={excluded ? brick : active ? sun : forest}
              stroke={ivory}
              strokeWidth=".14"
            />
            {excluded ? (
              <path
                stroke={ivory}
                strokeWidth=".3"
                strokeLinecap="round"
                d="M-.47-.47l.94.94M.47-.47l-.94.94"
              />
            ) : fixed ? (
              <g fill={active ? forest : ivory}>
                <rect x="-.58" y="-.16" width="1.16" height=".86" rx=".15" />
                <path
                  d="M-.35-.1v-.26a.35.35 0 0 1 .7 0v.26"
                  fill="none"
                  stroke={active ? forest : ivory}
                  strokeWidth=".22"
                />
              </g>
            ) : (
              <path fill={forest} d="M-.61-.3H.61L0 .52z" />
            )}
          </g>
        )}
      </g>
    )
  })
}

function ZoneSigns({ focus, labels, intro, lang, onFocus, live }: MapProps & { live: boolean }) {
  return zones.map((zone, i) => {
    const active = focus === i
    const toggle = () => onFocus(active ? null : i)
    const signWidth = Math.min(zone.width, labels[i].length * 1.18 + (intro ? 2.8 : 5.4))
    const sign = live ? schoolSigns[i] : { x: zone.width / 2, y: zone.id === 'J' ? -5.6 : zone.depth + 1.83 }
    const action =
      lang === 'id'
        ? active
          ? 'Lihat seluruh sekolah'
          : 'Perbesar'
        : active
          ? 'Show full school'
          : 'Zoom in'
    const label = `${labels[i]} · ${action}`
    return (
      <g
        key={zone.id}
        transform={`translate(${zone.e} ${top(zone)})`}
        {...(!intro && {
          className: 'school-map__target',
          role: 'button',
          tabIndex: focus === null || active ? 0 : -1,
          'aria-label': label,
          'aria-expanded': active,
          onClick: toggle,
          onKeyDown: (event: KeyboardEvent<SVGGElement>) => activate(event, toggle),
        })}
      >
        {!intro && <title>{label}</title>}
        <rect
          width={zone.width}
          height={zone.depth}
          stroke={active ? forest : '#75653d'}
          strokeDasharray={active ? undefined : '.47 .29'}
          strokeWidth=".13"
          fill="transparent"
        />
        {live && zone.id === 'K' && (
          <rect y={zone.depth} width={zone.width} height={sign.y - zone.depth} fill="transparent" />
        )}
        <g transform={`translate(${sign.x} ${sign.y})`}>
          <rect
            x={-signWidth / 2}
            y="-1.52"
            width={signWidth}
            height="3.04"
            rx="1.52"
            className="school-map__pin"
            fill={active ? sun : forest}
            stroke={ivory}
            strokeWidth=".13"
          />
          <text x={intro ? 0 : -1.01} y=".62" fontSize="1.84" fill={active ? forest : ivory}>
            {labels[i]}
          </text>
          {!intro && (
            <g
              transform={`translate(${signWidth / 2 - 1.64} -.1)`}
              fill="none"
              stroke={active ? forest : ivory}
              strokeWidth=".15"
              strokeLinecap="round"
            >
              <circle r=".72" />
              <path d="M.53.53l.5.5M-.31 0h.62" />
              {!active && <path d="M0-.31v.62" />}
            </g>
          )}
        </g>
      </g>
    )
  })
}

function MapKey({ zoom, y, lang }: { zoom: boolean; y: number; lang: MapProps['lang'] }) {
  return (
    <g fill={forest} fontSize="1.8" transform={`translate(0 ${zoom ? y + 2.4 : 43})`}>
      <g transform={`translate(${zoom ? 17.6 : 9} 0)`}>
        <rect
          x={zoom ? -3.25 : -5.7}
          y="-2"
          width={zoom ? 6.5 : 11.4}
          height="3.6"
          rx=".68"
          fill={ivory}
          opacity=".93"
        />
        <text y="-.3">{zoom ? 5 : 10} m</text>
        <g transform={`scale(${zoom ? 0.5 : 1} 1)`}>
          <rect x="-5" y=".34" width="10" height=".58" fill={ivory} stroke={forest} strokeWidth=".14" />
          <path d="M-5 .34h5v.58h-5z" />
        </g>
      </g>
      <g transform={`translate(${zoom ? 43 : 51} 0)`}>
        <circle r="2.16" fill={ivory} stroke={forest} strokeWidth=".11" />
        <text y="-.38" fontSize="1.44">
          {lang === 'id' ? 'U' : 'N'}
        </text>
        <path d="M0-.06 1.04 1.46 0 1.1-1.04 1.46z" />
      </g>
    </g>
  )
}

export function SchoolMap(props: SchoolMapProps) {
  const { frame, profile, profiles, ids, intro, focus, lang, grow, reduced, overlay, onFocus, print } = props
  const prefix = useId()
  const species = profiles
    ? [...new Set(ids.map((id) => (profiles[id] ?? profile).species))]
    : [profile.species]
  const reserved = props.reservedRadius && candidates.find((site) => site.id === props.selected)
  const zoom = focus !== null
  const y = zoom ? Math.min(depth - 19, top(zones[focus]) - 8) : 0
  const daylight = frame.sun.altitude > 0
  const { life, observations } = props
  const live = !print && !!life && !!observations
  const signs = <ZoneSigns {...props} live={live} intro={intro || !!print} />
  return (
    <svg
      width="100%"
      height="100%"
      className="school-map"
      viewBox={zoom ? `14 ${y} 32 20` : `-1 -1 ${width + 2} ${depth + 2}`}
      role={intro || print ? 'img' : 'group'}
      aria-label={lang === 'id' ? 'Denah sekolah' : 'School plan'}
      onKeyDown={(event) => {
        if (zoom && event.key === 'Escape') onFocus(null)
      }}
    >
      <Art prefix={prefix} />
      <defs>
        {species.map((kind) =>
          kind && kind !== 'generic' ? <Crown key={kind} prefix={prefix} species={kind} /> : null,
        )}
      </defs>
      <rect y=".68" width={width} height={depth} fill="#476347" opacity=".33" rx="1.4" />
      <rect y=".4" width={width} height={depth} fill="#789662" rx="1.4" />
      <g clipPath={`url(#${prefix}site)`}>
        <Grounds prefix={prefix} live={live} />
        {daylight && (
          <g fill="#244348" opacity=".38" aria-hidden="true">
            {frame.buildings.map((polygon, i) => (
              <polygon key={buildings[i].e} points={polygon.map((p) => `${p.e},${north(p.n)}`).join(' ')} />
            ))}
            {ids.map((id) => (
              <circle
                key={id}
                cx={frame.shadows[id].e}
                cy={north(frame.shadows[id].n)}
                r={(profiles?.[id] ?? profile).radius}
              />
            ))}
          </g>
        )}
        {buildings.map((b) => (
          <use
            key={b.e}
            href={`#${prefix}roof`}
            transform={`translate(${b.e} ${top(b)}) scale(${b.width / 10} ${b.depth / 19})`}
          />
        ))}
        {candidates.map(({ e, n, id }) => {
          const order = ids.indexOf(id)
          if (order < 0) return null
          const { radius, species = 'generic' } = profiles?.[id] ?? profile
          return (
            <g
              key={id}
              transform={`translate(${e} ${north(n)}) scale(${radius / 50}) rotate(${((e * 11 + n) % 54) - 27})`}
            >
              <use
                href={`#${prefix}${species === 'generic' ? 'tree' : species}`}
                className={grow && !reduced ? 'school-map__grow' : undefined}
                style={{ animationDelay: `${order * 95}ms` }}
              />
            </g>
          )
        })}
        {overlay && daylight && (
          <Analysis frame={frame} ids={ids} prefix={prefix} exclusive={print ? undefined : props.exclusive} />
        )}
      </g>
      {reserved && (
        <g className="school-map__clearance" aria-hidden="true">
          <circle cx={reserved.e} cy={north(reserved.n)} r={props.reservedRadius} />
          <circle cx={reserved.e} cy={north(reserved.n)} r={props.reservedRadius} strokeDasharray=".62 .42" />
        </g>
      )}
      {live ? (
        <g clipPath={`url(#${prefix}site)`}>
          <PaperLife clock={life} frame={frame} observations={observations} prefix={prefix} talk={intro ? undefined : props}>
            {signs}
          </PaperLife>
        </g>
      ) : signs}
      {!intro && <Markers {...props} />}
      <MapKey zoom={zoom} y={y} lang={lang} />
    </svg>
  )
}
