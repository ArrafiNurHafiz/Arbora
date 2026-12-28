import { BufferAttribute, DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, type BufferGeometry } from 'three'
import { campus } from '../engine/model'
import { Batch } from './Details'

export function sampler(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

// World-sized texture repeats: small flecks in the lime plaster and much
// longer strokes of grass. Mips keep the roofs and lawn quiet at map scale.
export function surface(grass: boolean) {
  const random = sampler(grass ? 7531 : 173)
  const side = grass ? 512 : 256
  const pixels = new Uint8Array(side * side * 4)
  const turn = 2 * Math.PI / side
  for (let y = 0; y < side; y++) {
    const v = y * turn
    for (let x = 0; x < side; x++) {
      const u = x * turn
      const mottling = Math.sin(u * 3 + Math.sin(7 * v)) + Math.sin(5 * v - u * 2) + 0.6 * Math.sin(13 * u + 9 * v)
      const grain = random()
      const tone = grass ? 191 + mottling * 14 + grain * 24 : 222 + mottling * 4 + grain * 22 - (grain < 0.04 ? 42 : 0)
      const i = 4 * (x + y * side)
      pixels[i] = Math.min(255, tone + (grass ? 6 * mottling : 0))
      pixels[i + 1] = tone
      pixels[i + 2] = tone - (grass ? 14 : 0)
      pixels[i + 3] = 255
    }
  }
  if (grass) {
    for (let i = 0; i < 16500; i++) {
      const x = random() * side, y = random() * side
      const length = 2 + random() * 6, lean = random() * 1.7 - 0.65
      const green = random() < 0.5 ? 157 : 248
      for (let k = 0; k < length; k++) {
        const column = Math.floor(x + lean * k + side) % side
        const row = Math.floor(y + k) % side
        const pixel = 4 * (column + row * side)
        pixels[pixel] = green - 13
        pixels[pixel + 1] = green
        pixels[pixel + 2] = green - 41
      }
    }
  }
  const map = new DataTexture(pixels, side, side)
  map.wrapS = map.wrapT = RepeatWrapping
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// Project each flat-shaded face along its dominant normal. The second UV set
// is in campus coordinates so paving joints don't interrupt the baked light.
export function projectSurface(mesh: BufferGeometry, repeat: number, ground: boolean) {
  const p = mesh.getAttribute('position'), normal = mesh.getAttribute('normal')
  const uv = new Float32Array(p.count * 2)
  const light = ground ? new Float32Array(p.count * 2) : null
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), n = -p.getZ(i)
    const horizontal = Math.abs(normal.getY(i)) > 0.65
    uv[2 * i] = (!horizontal && Math.abs(normal.getX(i)) > 0.65 ? n : x) / repeat
    uv[2 * i + 1] = (horizontal ? n : y) / repeat
    if (light) {
      light[2 * i] = x / campus.width
      light[2 * i + 1] = n / campus.depth
    }
  }
  mesh.setAttribute('uv', new BufferAttribute(uv, 2))
  if (light) mesh.setAttribute('uv1', new BufferAttribute(light, 2))
}

const density = 4
const width = campus.width * density, depth = campus.depth * density

// Project the actual upward-facing triangles onto a 25 cm height field. This
// doubles as the planting mask, so lawns never need a second copy of the paths.
function rasterize(mesh: BufferGeometry, heights: Float32Array) {
  const p = mesh.getAttribute('position'), index = mesh.getIndex()!
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
    const ax = p.getX(a) * density - 0.5, ay = -p.getZ(a) * density - 0.5
    const bx = p.getX(b) * density - 0.5, by = -p.getZ(b) * density - 0.5
    const cx = p.getX(c) * density - 0.5, cy = -p.getZ(c) * density - 0.5
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (area <= 0) continue
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx)))
    const right = Math.min(width - 1, Math.max(ax, bx, cx))
    const south = Math.max(0, Math.ceil(Math.min(ay, by, cy)))
    const north = Math.min(depth - 1, Math.max(ay, by, cy))
    for (let y = south; y <= north; y++) {
      for (let x = left; x <= right; x++) {
        const u = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area
        const v = ((y - ay) * (bx - ax) - (x - ax) * (by - ay)) / area
        if (u < 0 || v < 0 || u + v > 1) continue
        const h = p.getY(a) * (1 - u - v) + p.getY(b) * u + p.getY(c) * v
        const k = x + y * width
        heights[k] = Math.max(heights[k], h)
      }
    }
  }
}

function turf(heights: Float32Array) {
  const random = sampler(17291)
  const tufts = new Batch()
  const colors = [0x779e39, 0x91b751, 0x669646, 0xacc952, 0xbec863]
  for (let i = 0; i < 7800; i++) {
    const e = 0.95 + random() * (campus.width - 1.9), n = 0.95 + random() * (campus.depth - 1.9)
    const cell = Math.floor(e * density) + Math.floor(n * density) * width
    if (heights[cell] || heights[cell - 1] || heights[cell + 1] || heights[cell - width] || heights[cell + width]) continue
    const base = 0.052 + random() ** 2 * 0.14
    const angle = random() * Math.PI * 2
    for (let j = 0; j < 4; j++) {
      const a = angle + j * 2.4, c = Math.cos(a), s = Math.sin(a)
      const h = base * (0.67 + random() * 0.64), w = h * 0.16
      const x = e + c * 0.045, y = n + s * 0.045
      tufts.face(colors[Math.floor(random() * colors.length)], [x + s * w, y - c * w, 0],
        [x - s * w, y + c * w, 0], [x - c * h * 0.53 + 0.027, y - s * h * 0.53, h], undefined, 0.52, 1.52)
    }
  }
  return tufts.finish()
}

export function bakeGround(model: BufferGeometry, paving: BufferGeometry) {
  const heights = new Float32Array(width * depth)
  rasterize(model, heights)
  rasterize(paving, heights)
  const pixels = new Uint8Array(width * depth)
  // The cosine-weighted fraction of a sky sector below its highest obstruction
  // is sin²(elevation). Fade distant blockers to keep this local to the model.
  const rays = Array.from({ length: 16 }, (_, i) => {
    const angle = i * Math.PI / 8
    return [1, 2, 4, 7, 11, 16, 23, 31].map((r) => ({
      dx: Math.round(r * Math.cos(angle)), dy: Math.round(r * Math.sin(angle)),
      distance2: (r / density) ** 2, weight: 1 - r / 36,
    }))
  })
  for (let y = 0; y < depth; y++) {
    for (let x = 0; x < width; x++) {
      let blocked = 0
      for (const ray of rays) {
        let horizon = 0
        for (const { dx, dy, distance2, weight } of ray) {
          if (x + dx < 0 || y + dy < 0 || x + dx >= width || y + dy >= depth) break
          const h = heights[x + dx + (y + dy) * width] - 0.1
          if (h > 0) horizon = Math.max(horizon, weight * h * h / (h * h + distance2))
        }
        blocked += horizon
      }
      pixels[y * width + x] = Math.round(255 * (1 - blocked / rays.length))
    }
  }
  const ao = new DataTexture(pixels, width, depth, RedFormat)
  ao.channel = 1
  ao.minFilter = ao.magFilter = LinearFilter
  ao.needsUpdate = true
  return { ao, blades: turf(heights) }
}
