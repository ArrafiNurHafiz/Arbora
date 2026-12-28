import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { Color, MathUtils, Object3D } from 'three'
import { campus, type Sun } from '../engine/model'
import { Batch, type Vertex } from './Details'

const highSun = new Color('#fff7e4')
const daylight = new Color('#e0f3ff')
const morning = new Color('#ffc06c')
const dusk = new Color('#ff8844')
const dawnSky = new Color('#c4ddff')
const duskSky = new Color('#dfd2ff')
const moonlight = new Color('#91aff5')

// Soft occlusion around the physical model, not a shadow on the measured campus.
function plinthShadow() {
  const batch = new Batch(true)
  const rings: [number, number][] = [
    [-0.75, 0.32],
    [0.2, 0.25],
    [0.9, 0.14],
    [2.1, 0.06],
    [4.4, 0],
  ]
  const corner = 2.15
  let previous: Vertex[] = []
  for (const [index, [spread, alpha]] of rings.entries()) {
    const points: Vertex[] = []
    for (let side = 0; side < 4; side++) {
      const x = side === 1 || side === 2 ? campus.width - corner : corner
      const n = side > 1 ? campus.depth - corner : corner
      for (let i = 0; i <= 8; i++) {
        const angle = ((2 + side + i / 8) * Math.PI) / 2
        points.push([
          x + (corner + spread) * Math.cos(angle),
          n + (corner + spread) * Math.sin(angle) - 0.35,
          -2.16,
        ])
      }
    }
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length
      if (index === 0) batch.face(0x243522, points[i], points[j], [30, 24, -2.16], undefined, alpha)
      else batch.face(0x243522, previous[j], previous[i], points[i], points[j], rings[index - 1][1], alpha)
    }
    previous = points
  }
  return batch.finish()
}

export function Daylight({ sun, resolution }: { sun: Sun; resolution: number }) {
  const { azimuth: a, altitude: h } = sun
  const target = useMemo(() => new Object3D(), [])
  const plinth = useMemo(plinthShadow, [])
  useEffect(() => () => plinth.dispose(), [plinth])
  const shadowMap = useThree((s) => s.gl.shadowMap)
  useLayoutEffect(() => {
    shadowMap.needsUpdate = true
  }, [a, h, resolution, shadowMap])
  // Keep the astronomical direction exact. Only the colour and brightness are stylized.
  const day = MathUtils.smoothstep(h, -0.1, 0.16)
  const noon = MathUtils.smoothstep(h, 0.15, 1.02)
  const east = a < Math.PI
  const beam = useMemo(() => (east ? morning : dusk).clone().lerp(highSun, noon), [east, noon])
  const sky = useMemo(
    () => (east ? dawnSky : duskSky).clone().lerp(daylight, noon).lerp(moonlight, 1 - day),
    [east, noon, day],
  )
  const distance = 80 * Math.cos(h)
  const x = Math.sin(a), z = -Math.cos(a)
  return (
    <>
      <mesh geometry={plinth} renderOrder={-2}>
        <meshBasicMaterial transparent vertexColors depthWrite={false} />
      </mesh>
      <hemisphereLight
        color={sky}
        groundColor={day < 0.5 ? '#7569a4' : east ? '#ffdeb2' : '#ffc896'}
        intensity={0.7 + day * (1.05 - noon * 0.25)}
      />
      <primitive object={target} position={[30, 0, -24]} />
      <directionalLight
        key={resolution}
        target={target}
        position={[30 + distance * x, 80 * Math.sin(h), -24 + distance * z]}
        color={beam}
        intensity={MathUtils.smoothstep(h, 0, 0.14) * (3.25 - noon * 0.65)}
        castShadow={h > 0}
        shadow-mapSize-width={resolution}
        shadow-mapSize-height={resolution}
        shadow-camera-left={-40}
        shadow-camera-right={40}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
        shadow-camera-near={1}
        shadow-camera-far={145}
        shadow-normalBias={0.024}
        shadow-bias={-0.0001}
        shadow-radius={((6.6 - noon * 2.9) * resolution) / 2048}
      />
      <directionalLight
        target={target}
        position={[30 - 36 * x, 19, -24 - 36 * z]}
        intensity={0.32 + day * (0.43 - 0.31 * noon)}
        color={east ? '#c2e8ff' : '#d5deff'}
      />
    </>
  )
}
