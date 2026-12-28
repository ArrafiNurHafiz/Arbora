import { campus, type Point } from '../engine/model'
import { friendSpot } from './friends'

// Bearings run clockwise from north, as in the sun readout. The three paths
// have no obstacles; keep a shoulder's clearance from their edges and trees.
export type Walk = Point & { zone: number; yaw: number; pitch: number }

export function arrive(zone: number): Walk {
  const path = campus.zones[zone]
  return { zone, e: path.e + 3.5, n: path.n + 1.5, yaw: 1.22, pitch: 0.07 }
}

export function look(view: Walk, yaw: number, pitch: number): Walk {
  return { ...view, yaw: view.yaw + yaw, pitch: Math.max(-1.1, Math.min(1.4, view.pitch + pitch)) }
}

export function step(view: Walk, meters: number, occupied = false): Walk {
  const path = campus.zones[view.zone]
  const e = view.e + Math.sin(view.yaw) * meters
  const n = view.n + Math.cos(view.yaw) * meters
  if (occupied) {
    const pair = friendSpot(view.zone)
    if (Math.abs(e - pair.e) < 0.67 && Math.abs(n - pair.n) < 1.22) return view
  }
  return {
    ...view,
    e: Math.max(path.e + 0.3, Math.min(path.e + path.width - 0.3, e)),
    n: Math.max(path.n + 0.3, Math.min(path.n + path.depth - 0.3, n)),
  }
}
