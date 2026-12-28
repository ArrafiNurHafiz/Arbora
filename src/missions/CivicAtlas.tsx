import { PaperRoads } from '../maps/PaperLife'
import { civicPlans, containers } from './civicPlans'

const ivory = '#fff9e8', jade = '#205457', teal = '#219781', mango = '#ffaf36'
const paint = (value: number) => `#${value.toString(16).padStart(6, '0')}`
const at = (x: number, y: number) => `translate(${x} ${y})`

function Hospital({ prefix }: { prefix: string }) {
  return (
    <>
      <rect x="18" y="14.05" width="24" height="5.7" fill={`url(#${prefix}pavers)`} />
      <path d="M17 16.3h26" stroke={mango} strokeWidth=".48" />
      <rect x="13.8" y="9.3" width="4.4" height="5.4" fill={teal} stroke={ivory} strokeWidth=".2" />
      <path d="M14.65 12h2.7M16 10.65v2.7" stroke={ivory} strokeWidth=".78" />
      <rect x="18" y="26.5" width="24" height="9" rx="1.2" fill={`url(#${prefix}pavers)`} />
      {[22, 38].map((x) => <circle key={x} cx={x} cy="31" r="3.5" stroke="#c99c6a" strokeWidth=".2" fill="none" />)}
      <ellipse cx="30" cy="31" rx="6.5" ry="4.25" fill="#799e4d" />
      <ellipse cx="30" cy="31" rx="5.5" ry="3.3" fill="#55adad" stroke={ivory} strokeWidth=".27" />
      <path d="M27.3 31.5h3.2m.1-1h3.5M28 33h4" stroke="#b2e3db" strokeWidth=".19" />
      {[-1, 1].map((side) => [2, 3, 4].map((j) => (
        <g key={side * j} transform={at(30 + side * j, 31 + side * (j % 2 ? 1.3 : 0.5))}>
          <ellipse rx=".63" ry=".48" fill="#57814b" />
          <circle r=".27" fill={j % 2 ? ivory : '#ffa691'} />
        </g>
      )))}
      <path d="M30 27.45v7.1" stroke="#7f4935" strokeWidth="2.35" />
      <path d="M30 27.45v7.1" stroke="#d28a59" strokeWidth="2.16" strokeDasharray=".54 .11" />
    </>
  )
}

function Terminal({ prefix }: { prefix: string }) {
  return (
    <>
      {[19, 35].map((n) => (
        <g key={n} transform={at(0, n)}>
          <path d="M18 0h24" stroke={`url(#${prefix}pavers)`} strokeWidth="1.8" />
          <path d="M18-.6h24" stroke={mango} strokeWidth=".35" strokeDasharray=".54 .16" />
          {[16, 44].map((x) => (
            <g key={x} transform={at(x, 0)}>
              <rect x="-1.5" y="-1.4" width="3" height="2.8" rx=".56" fill={n === 19 ? teal : '#e66043'} stroke={ivory} strokeWidth=".14" />
              <rect x="-.85" y="-.77" width="1.7" height="1.72" rx=".2" fill={ivory} />
              <path d="M-.63.43h1.26M-.68-.92h.42m.52 0h.42" stroke={jade} strokeWidth=".42" />
            </g>
          ))}
        </g>
      ))}
      {[22.5, 37.5].map((x) => (
        <g key={x} transform={at(x, 45)}>
          <path d="M-4.7 0h9.4" stroke={jade} strokeWidth="3" />
          <path d="M-4.48 0h9" stroke="#6dc0be" strokeWidth="2.8" strokeDasharray=".95 .05" />
        </g>
      ))}
      <path d="M47.75 20.2h9.6" stroke={jade} strokeWidth="1.66" strokeDasharray="2.51 .99" />
    </>
  )
}

function Industrial() {
  return (
    <>
      <rect x="18" y="26.3" width="24" height="8.6" fill="#b8b6a5" />
      {[5.3, 10.8].map((x) => (
        <g key={x} transform={at(x, 24.5)}>
          <circle r="2.45" fill="#798783" />
          <circle r="2.13" fill="#c4d3cb" stroke="#cc623e" strokeWidth=".25" />
          <path d="M0 2v-4M2 0h-4M1.4 1.4l-2.8-2.8m2.8 0l-2.8 2.8" stroke={ivory} strokeWidth=".16" />
          <circle r=".74" fill={jade} />
        </g>
      ))}
      {containers.map(([x, n, color]) => (
        <g key={`${x}-${n}`} transform={at(x, n)}>
          <rect x="-2.74" y="-1.65" width="6" height="2.66" fill={jade} opacity=".43" />
          <rect x="-3" y="-1.33" width="6" height="2.66" fill={paint(color)} />
          <path d="M-2.75 0h5.6" stroke={ivory} strokeWidth="2.45" strokeDasharray=".14 .31" opacity=".5" />
        </g>
      ))}
      <path d="M18.5 27.65h10M18.5 33.75h10" stroke={mango} strokeWidth=".9" strokeDasharray=".61 .49" />
      <path d="M15.3 11.3v7.4" stroke={jade} strokeWidth=".7" />
      <path d="M15.3 11.3v7.4" stroke={mango} strokeWidth=".64" strokeDasharray=".7 .7" />
    </>
  )
}

function Metropolis({ prefix }: { prefix: string }) {
  return (
    <>
      <rect x="18" y="10.5" width="24" height="9" fill={`url(#${prefix}pavers)`} />
      {[4, 6.2, 8.4].map((r) => <ellipse key={r} cx="30" cy="15" rx={r} ry={r * 0.51} fill="none" stroke="#c88347" strokeWidth=".24" />)}
      <circle cx="30" cy="15" r="3.45" fill="#49b7bb" stroke={ivory} strokeWidth=".48" />
      <ellipse cx="30" cy="15" rx="2.75" ry="1.45" fill="none" stroke="#c47439" strokeWidth=".79" />
      <path d="M27.25 15c0-1.93 5.5-1.93 5.5 0" fill="none" stroke={mango} strokeWidth=".65" />
      <circle cx="30" cy="15" r=".91" fill={mango} stroke={ivory} strokeWidth=".19" />
      <rect x="18" y="31.71" width="24" height="3.98" fill={`url(#${prefix}pavers)`} />
      {[23, 37].map((x) => (
        <g key={x} transform={at(x, 34.1)}>
          <path d="M-3.85 0h7.7" stroke={jade} strokeWidth="2.45" />
          <path d="M-3.44 0h7" stroke="#68c3c3" strokeWidth="2.28" strokeDasharray=".88 .12" />
        </g>
      ))}
      <rect x="17" y="42.75" width="26" height="4.5" rx=".45" fill="#3c9a9c" />
      <path d="M30 42.7v4.6" stroke="#b9784a" strokeWidth="4.5" strokeDasharray=".36 .06" />
      {[16, 44].map((x) => <use key={x} href={`#${prefix}palm`} x={x} y="45" />)}
    </>
  )
}

export function CivicAtlas({ index, prefix, live }: { index: number; prefix: string; live?: boolean }) {
  const { roads, people, parking, beds, benches } = civicPlans[index]
  const Landmark = [Hospital, Terminal, Industrial, Metropolis][index - 6]
  return (
    <g transform="translate(0 48) scale(1 -1)">
      <path d="M16 3v42M44 3v42" stroke={`url(#${prefix}pavers)`} strokeWidth="3.8" />
      <PaperRoads index={index} northing />
      {!live && roads.map(({ n, traffic }) => (
        <g key={n} transform={at(0, n)}>
          {traffic.map(({ kind, from, to, lane }) => (
            <use key={from} href={`#${prefix}${kind === 'bus' ? 'bus' : 'car'}`} color={kind === 'bus' ? mango : '#e4583b'}
              transform={`${at(to, lane)} scale(${to < from ? -1 : 1} 1) scale(${kind === 'scooter' ? '.46 .3' : kind === 'bus' ? '.94 .79' : '.89 .92'})`} />
          ))}
        </g>
      ))}
      <Landmark prefix={prefix} />
      {parking.map(({ x, n, length, color, kind }) => (
        <g key={n} transform={at(x, n)}>
          <use href={`#${prefix}${kind === 'coach' ? 'bus' : 'car'}`} color={paint(color)} transform={kind === 'coach' ? 'scale(.96 .79)' : `scale(${length / 4.6} .92)`} />
          {kind === 'ambulance' && <path d="M-1.16 0H.16M-.5-.66V.66" stroke={teal} strokeWidth=".37" />}
          {kind === 'truck' && <path d="M-2.88 0H.96" stroke={jade} strokeWidth="2.2" />}
        </g>
      ))}
      {beds.map(([x, n, count]) => <use key={`${x}-${n}`} href={`#${prefix}flowers`} transform={`${at(x, n)} scale(${count / 9} .7)`} />)}
      {benches.map(([x, n]) => <use key={`${x}-${n}`} href={`#${prefix}bench`} x={x} y={n} />)}
      {!live && people.map(([x, n, shirt]) => (
        <g key={x} transform={at(x, n)}>
          <ellipse cx=".18" cy="-.22" rx=".6" ry=".44" fill={jade} opacity=".36" />
          <ellipse rx=".5" ry=".36" fill={paint(shirt)} stroke={jade} strokeWidth=".08" />
          <circle r=".26" fill={index === 8 ? mango : '#563925'} />
        </g>
      ))}
    </g>
  )
}

export function CivicRoof({ index, i, w, d }: { index: number; i: number; w: number; d: number }) {
  const bays = Math.round(d / 6)
  return (
    <>
      <rect width={w} height={d} fill={index === 6 ? teal : index === 7 ? mango : '#a8bfbd'} stroke={ivory} strokeWidth=".45" />
      {index === 6 && (
        <g transform={at(w / 2, d / 2)}>
          {d > 20 && [-1, 1].map((side) => (
            <g key={side} transform={at(0, side * 9.3)}>
              <rect x="-4" y="-2.9" width="8" height="5.8" fill={jade} />
              <path d="M-3.81 0h7.96" stroke="#80caca" strokeWidth="5.5" strokeDasharray="1.24 .35" />
            </g>
          ))}
          {i === 0 ? (
            <>
              <circle r="4.47" fill={jade} stroke={ivory} strokeWidth=".38" />
              <path d="M-1.6-2.5v5m3.2-5v5M-1.6 0h3.2" stroke={mango} strokeWidth=".83" />
            </>
          ) : <path d="M-2.75 0h5.5M0-2.75v5.5" stroke={ivory} strokeWidth="1.5" />}
        </g>
      )}
      {index === 7 && (
        <>
          <rect x="1.4" width={w - 2.8} height={d} fill="#ffcf77" />
          <path d={`M${w / 2} 0v${d}`} stroke={jade} strokeWidth="2.14" />
          <path d={`M${w / 2} 0v${d}`} stroke="#6ac4cc" strokeWidth="1.78" />
          <path d={`M${w / 2} 0v${d}`} stroke={ivory} strokeWidth={w} strokeDasharray={`.22 ${d / Math.round(d / 4) - 0.22}`} />
        </>
      )}
      {index === 8 && Array.from({ length: bays }, (_, j) => (
        <g key={j} transform={at(0, j * d / bays)}>
          <rect width={w} height={d / bays} fill="#d0d5cd" />
          <rect width={w} height={d / bays * 0.23} fill="#417b86" />
          <path d={`M0 ${d / bays * 0.23}h${w}`} stroke="#b44d36" strokeWidth=".32" />
          <path d={`M0 ${d / bays * 0.63}h${w}`} stroke={ivory} strokeWidth={d / bays * 0.62} strokeDasharray=".09 .53" />
        </g>
      ))}
      {index === 9 && (
        <>
          <path d={`M.8 1H${w - 0.8}M.8 ${d - 1}H${w - 0.8}`} stroke="#789943" strokeWidth="1.3" />
          <rect x="1.3" y="2.3" width={w - 2.6} height={d - 4.6} fill={jade} stroke={ivory} strokeWidth=".54" />
          <path d={`M${w / 2 - 2.78} ${d / 2}h5.65`} stroke="#9fddda" strokeWidth={d - 7.5} strokeDasharray=".97 .18" />
        </>
      )}
    </>
  )
}
