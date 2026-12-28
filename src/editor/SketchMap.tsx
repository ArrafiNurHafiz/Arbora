import { useId, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import type { Building, Frame, Point, Rect } from '../engine/model'
import type { Lang, Text } from '../ui/state'
import { dimensions, drag, type Gesture, type Layer, type Selection } from './drawing'
import { calibratedSize, clockLabel, fieldOf, snap, zoneNames, type Calibration } from './field'
import { useMapURL } from './image'
import type { PathEdit } from './Paths'
import { tree, type Sketch } from './sketch'

type Props = {
  sketch: Sketch
  image?: File
  path?: PathEdit | null
  append?: (point: Point) => void
  frame: Frame
  ids: string[]
  lang: Lang
  t: Text
  selection?: Selection
  disabled?: boolean
  choose?: (selection: Selection) => void
  draw?: (selection: Selection, box: Building) => void
}

function coordinates(event: MouseEvent<SVGSVGElement>): Point {
  const matrix = event.currentTarget.getScreenCTM()!
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  return { e: snap(x), n: snap(-y) }
}

function bounds({ e, n, width, depth }: Rect) {
  return { x: e, y: -n - Math.max(0, depth), width: Math.max(0, width), height: Math.max(0, depth) }
}

function Raster({ file, scale }: { file: File; scale: Calibration }) {
  const url = useMapURL(file)
  const size = calibratedSize(scale)!
  return (
    <image
      href={url}
      y={-scale.height * size.metresPerPixel}
      width={scale.width * size.metresPerPixel}
      height={scale.height * size.metresPerPixel}
      opacity="0.78"
    />
  )
}

export function SketchMap({
  sketch,
  frame,
  ids,
  t,
  lang,
  selection,
  disabled,
  choose,
  draw,
  image,
  path,
  append,
}: Props) {
  const { site } = sketch
  const { generic, paths, calibration } = fieldOf(sketch)
  const labels = zoneNames(generic, lang)
  const key = useId()
  const gesture = useRef<Gesture | null>(null)
  const [ghost, preview] = useState<{ layer: Layer; box: Building } | null>(null)
  const { width, depth, candidates, zones, buildings } = site
  const unit = Math.max(width, depth) / 60
  const pad = unit * 4.5
  const room = selection?.layer === 'boundary' && !calibration ? unit * 6 : 0
  const interval = unit > 1.4 ? 20 : unit > 0.6 ? 10 : 5
  const font = unit * 1.65
  const selected =
    selection && selection.index !== -1 && !(selection.layer === 'boundary' && calibration)
      ? dimensions(site, selection)
      : null
  const routes = path ? paths.slice() : paths
  if (path) routes[path.index < 0 ? routes.length : path.index] = path.walk

  function start(event: PointerEvent<SVGSVGElement>) {
    if (!selection || path || disabled || !event.isPrimary || event.button !== 0) return
    const hit = (event.target as Element).closest<SVGElement>('[data-layer]')?.dataset
    const target =
      hit && selection.index >= 0 ? { layer: hit.layer as Layer, index: Number(hit.index) } : selection
    if (target.layer === 'boundary' && calibration) return
    const action =
      target.layer === 'boundary' || (hit?.corner && selection.index >= 0)
        ? 'corner'
        : target.index === -1 || (!hit && target.layer === 'zones')
          ? 'draw'
          : 'move'
    if (!hit && action === 'move') return
    gesture.current = {
      action,
      selection: target,
      pointer: event.pointerId,
      start: coordinates(event),
      box: dimensions(site, target),
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const current = gesture.current
    if (current?.pointer !== event.pointerId) return
    preview({ layer: current.selection.layer, box: drag(current, coordinates(event)) })
  }

  function end(event: PointerEvent<SVGSVGElement>) {
    const current = gesture.current
    if (current?.pointer !== event.pointerId) return
    gesture.current = null
    preview(null)
    if (event.type !== 'pointerup' || disabled) return
    const point = coordinates(event)
    if (
      current.action === 'draw' &&
      current.selection.layer === 'zones' &&
      current.start.e === point.e &&
      current.start.n === point.n
    )
      return
    if (current.action === 'move' && current.start.e === point.e && current.start.n === point.n) {
      choose?.(current.selection)
    } else draw?.(current.selection, drag(current, point))
  }

  return (
    <div className="sk-map">
      <svg
        viewBox={`${-pad} ${-depth - pad - room} ${width + pad * 2 + room} ${depth + pad * 2 + room}`}
        role="img"
        aria-label={`${t('Site plan, north up', 'Denah, utara di atas')}, ${width} × ${depth} m, ${frame.time} ${clockLabel(sketch)}`}
        tabIndex={path ? 0 : undefined}
        aria-keyshortcuts={path ? 'Enter' : undefined}
        aria-describedby={path ? 'sk-path-hint' : undefined}
        onKeyDown={
          path
            ? (event) => {
                if (event.key === 'Enter') document.getElementById('sk-path-width')?.focus()
              }
            : undefined
        }
        onClick={append ? (event) => append(coordinates(event)) : undefined}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        fontSize={font}
        fill="#143f33"
        textAnchor="middle"
        fontWeight={700}
      >
        <defs>
          <pattern id={key + 'grid'} patternUnits="userSpaceOnUse" width="5" height="5">
            <path d="M1 0V5M2 0V5M3 0V5M4 0V5M0 1H5M0 2H5M0 3H5M0 4H5" stroke="#a3bfa4" strokeWidth="0.036" />
            <path d="M0 5V0H5" fill="none" stroke="#82a88d" strokeWidth="0.19" />
          </pattern>
          <clipPath id={key + 'land'}>
            <rect y={-depth} width={width} height={depth} />
          </clipPath>
        </defs>
        <rect y={-depth} width={width} height={depth} fill="#edf3df" />
        {image && calibration && (
          <g clipPath={`url(#${key}land)`}>
            <Raster file={image} scale={calibration} />
          </g>
        )}
        <rect
          y={-depth - room}
          width={width + room}
          height={depth + room}
          fill={`url(#${key}grid)`}
          opacity={image ? 0.55 : 1}
        />
        <rect
          y={-depth}
          width={width}
          height={depth}
          fill="none"
          stroke="#486c54"
          strokeWidth={unit * 0.23}
        />
        <g fontWeight={600} fill="#426854">
          {Array.from({ length: Math.floor(width / interval) + 1 }, (_, i) => (
            <text key={i} x={interval * i} y={unit * 2.6}>
              {interval * i}
            </text>
          ))}
          {Array.from({ length: Math.floor(depth / interval) }, (_, i) => (
            <text key={i} x={-unit * 2.4} y={-interval * (i + 1) + font / 3}>
              {interval * (i + 1)}
            </text>
          ))}
          <g transform={`translate(${width + unit * 2.6} ${-depth}) scale(${unit})`}>
            <path d="M0 0 1.2 4 0 3.3 -1.2 4Z" />
            <text y="-0.8" fontSize="1.9">
              {t('N', 'U')}
            </text>
          </g>
          <text x={width + unit * 2.6} y={unit * 2.6}>
            m
          </text>
        </g>
        {zones.map((z, i) => (
          <rect
            key={z.id}
            data-layer="zones"
            data-index={i}
            {...bounds(z)}
            rx={0.25}
            fill="#ffe5a9"
            fillOpacity={image ? 0.55 : 1}
            stroke="#ae711d"
            strokeWidth={unit * 0.16}
          />
        ))}
        {routes.map((route, i) => {
          const editing = path?.walk === route
          const points = editing
            ? route.points.filter((p) => Number.isFinite(p.e) && Number.isFinite(p.n))
            : route.points
          const line = points.map(({ e, n }) => `${e},${-n}`).join(' ')
          const width = Number.isFinite(route.width) && route.width > 0 ? Math.min(route.width, 8) : 0.5
          return (
            <g key={i} pointerEvents="none" strokeLinecap="round" strokeLinejoin="round" fill="none">
              {points.length > 1 && (
                <>
                  <polyline points={line} stroke={editing ? '#90460c' : '#445f70'} strokeWidth={width} />
                  <polyline
                    points={line}
                    stroke={editing ? '#ffbf6c' : '#d5e2ed'}
                    strokeWidth={width * 0.68}
                  />
                </>
              )}
              {!editing && (
                <text
                  x={points[0].e}
                  y={-points[0].n}
                  dominantBaseline="central"
                  fill="#213d55"
                  stroke="#f6f8fa"
                  paintOrder="stroke"
                  strokeWidth={unit * 0.5}
                >
                  W{i + 1}
                </text>
              )}
              {editing &&
                points.map(({ e, n }, j) => (
                  <g key={j} transform={`translate(${e} ${-n}) scale(${unit})`}>
                    <circle r="1.3" fill="#90460c" stroke="#fff" strokeWidth="0.18" />
                    <text dominantBaseline="central" fontSize="1.5" fill="white">
                      {j + 1}
                    </text>
                  </g>
                ))}
            </g>
          )
        })}
        <g clipPath={`url(#${key}land)`} opacity="0.46" fill="#216861" pointerEvents="none">
          {frame.buildings.map((hull, i) => (
            <polygon key={i} points={hull.map(({ e, n }) => `${e},${-n}`).join(' ')} />
          ))}
          {ids.map((id) => {
            const center = frame.shadows[id]
            return center && <circle key={id} cx={center.e} cy={-center.n} r={tree.radius} />
          })}
        </g>
        {zones.map((z, i) => {
          const full = z.width > unit * 14
          return (
            <text
              key={z.id}
              x={z.e + z.width / 2}
              y={-z.n - z.depth / 2}
              dominantBaseline="central"
              pointerEvents="none"
              paintOrder="stroke"
              stroke="#ffefc7"
              strokeWidth={unit * 0.36}
              fontSize={Math.min(font, z.depth * 0.76, z.width * 0.8)}
            >
              {z.id}
              {full && !generic && ` · ${labels[i]}`}
            </text>
          )
        })}
        {buildings.map((b, i) => {
          const x = b.e + b.width / 2
          const y = -b.n - b.depth / 2
          const roof = Math.min(b.width, b.depth) * 0.26
          return (
            <g key={i} data-layer="buildings" data-index={i}>
              <rect
                {...bounds(b)}
                rx={0.25}
                fill="#d48158"
                fillOpacity={image ? 0.6 : 1}
                stroke="#9c482c"
                strokeWidth={unit * 0.17}
              />
              <path
                d={`M${b.e} ${-b.n} L${x} ${-b.n - roof} V${-b.n - b.depth + roof} L${b.e} ${-b.n - b.depth}Z`}
                fill="#eda776"
              />
              <path
                d={`M${b.e + b.width} ${-b.n} L${x} ${-b.n - roof} V${-b.n - b.depth + roof} L${b.e + b.width} ${-b.n - b.depth}Z`}
                fill="#b95638"
              />
              <text
                x={x}
                y={y}
                dominantBaseline="central"
                fontSize={Math.min(font, b.depth * 0.5, b.width * 0.48)}
                paintOrder="stroke"
                stroke="#84391e"
                fill="white"
                strokeWidth={unit * 0.38}
              >
                B{i + 1}
                {b.width > 5 * unit && b.depth > 6 * unit && (
                  <tspan x={x} dy={font * 1.2}>
                    {b.height} m
                  </tspan>
                )}
              </text>
            </g>
          )
        })}
        {candidates.map((c, i) => {
          const planted = ids.includes(c.id)
          if (!selection && !path && !planted) return null
          const picked = selection?.layer === 'candidates' && selection.index === i
          const scale = Math.min(1.2, unit)
          return (
            <g
              key={c.id}
              data-layer="candidates"
              data-index={i}
              transform={`translate(${c.e} ${-c.n}) scale(${scale})`}
            >
              {planted && <circle r="1.9" fill="#a3d281" stroke="#397752" strokeWidth="0.14" />}
              {picked && <circle r="2" fill="none" stroke="#a84e08" strokeWidth="0.4" />}
              <circle r="1.43" fill={planted ? '#145c39' : '#fffff7'} stroke="#265f43" strokeWidth="0.19" />
              <text
                dominantBaseline="central"
                fontSize={c.id.length > 2 ? 1.14 : 1.45}
                fill={planted ? 'white' : '#184b34'}
              >
                {c.id}
              </text>
            </g>
          )
        })}
        {selection && selected && selection.layer !== 'candidates' && (
          <g stroke="#a65008" strokeWidth={unit * 0.27}>
            <rect
              {...bounds(selected)}
              fill="none"
              strokeDasharray={`${unit} ${unit / 2}`}
              pointerEvents="none"
            />
            <circle
              data-layer={selection.layer}
              data-index={selection.index}
              data-corner="true"
              cx={selected.e + selected.width}
              cy={-selected.n - selected.depth}
              r={unit * 1.15}
              fill="#ffad47"
            />
          </g>
        )}
        {ghost && (
          <g fill="#ffffff88" stroke="#143f33" strokeWidth={unit * 0.3} pointerEvents="none">
            {ghost.layer === 'candidates' ? (
              <circle cx={ghost.box.e} cy={-ghost.box.n} r={unit * 1.5} />
            ) : (
              <rect {...bounds(ghost.box)} />
            )}
          </g>
        )}
      </svg>
      {ghost && (
        <output>
          {ghost.layer !== 'boundary' && `(${ghost.box.e}, ${ghost.box.n}) `}
          {ghost.layer !== 'candidates' && `${ghost.box.width} × ${ghost.box.depth} `}m
        </output>
      )}
    </div>
  )
}
