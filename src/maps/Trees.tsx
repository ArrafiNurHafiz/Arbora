import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import type { Group } from 'three'
import { campus } from '../engine/model'
import { grove } from './grove'
import type { MapProps } from './types'

const tau = Math.PI * 2

export function Trees({
  ids,
  profile,
  profiles,
  grow,
  reduced,
  intro,
  onPick,
  hidden,
  still,
  life,
}: MapProps & {
  hidden: boolean
  still: boolean
}) {
  const fallback = !profiles || ids.some((id) => !profiles[id])
  const models = useMemo(() => {
    const kinds = new Set(profiles && Object.values(profiles).map((p) => p.species))
    if (fallback) kinds.add(profile.species)
    return new Map(Array.from(kinds, (kind) => [kind, grove(kind)] as const))
  }, [profiles, fallback, profile.species])
  useEffect(
    () => () => {
      for (const { shade, forms } of models.values()) {
        shade.dispose()
        for (const { stem, crown } of forms) {
          stem.dispose()
          crown.dispose()
        }
      }
    },
    [models],
  )
  const group = useRef<Group>(null)
  const growth = useRef<gsap.core.Tween | null>(null)
  const invalidate = useThree((s) => s.invalidate)
  const shadowMap = useThree((s) => s.gl.shadowMap)
  const layout = ids.join(',')
  const { radius, height } = profile
  const motionless = still || hidden || reduced
  useGSAP(
    () => {
      const update = () => {
        shadowMap.needsUpdate = true
        invalidate()
      }
      update()
      growth.current = null
      if (motionless || !grow || !group.current?.children.length) return
      growth.current = gsap.fromTo(
        group.current.children.map((tree) => tree.scale),
        { x: 0.01, y: 0.01, z: 0.01 },
        { x: 1, y: 1, z: 1, stagger: 0.12, duration: 0.55, ease: 'back.out(1.3)', onUpdate: update },
      )
    },
    {
      dependencies: [layout, grow, radius, height, models, invalidate, shadowMap],
      revertOnUpdate: true,
    },
  )

  // Share the crowd clock and cached shadow map. No separate wind render loop.
  useLayoutEffect(() => {
    if (!group.current?.children.length) return
    const crowns = group.current.children.map((tree) => tree.getObjectByName('crown')!)
    if (motionless) {
      // Finish a running stagger on skip, without replaying it on dialog close.
      growth.current?.progress(1)
      for (const crown of crowns) crown.rotation.x = 0
      invalidate()
      return
    }
    return life?.subscribe(seconds => {
      const breeze = 0.022 + 0.013 * Math.sin(seconds * 0.83)
      for (const crown of crowns) {
        const phase = seconds * 1.7 + crown.rotation.y * 0.62
        crown.rotation.x = breeze * (Math.sin(phase) + 0.28 * Math.sin(phase * 2.6))
      }
      invalidate()
    })
  }, [layout, life, motionless, invalidate])

  return (
    <group ref={group}>
      {ids.map((id) => {
        const site = campus.candidates.findIndex((c) => c.id === id)
        const { e, n } = campus.candidates[site]
        const { radius, height, species } = profiles?.[id] ?? profile
        const { shade, forms } = models.get(species)!
        const { stem, crown } = forms[site % forms.length]
        const angle = (site * 2.4) % tau
        return (
          <group key={id} position={[e, 0, -n]}>
            <group
              onClick={(event) => {
                if (!intro && event.delta < 5) {
                  event.stopPropagation()
                  onPick(id)
                }
              }}
            >
              <mesh
                geometry={stem}
                scale={[radius, height, radius]}
                rotation-y={angle}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial vertexColors roughness={1} />
              </mesh>
              <mesh
                name="crown"
                geometry={crown}
                position={[0, height, 0]}
                rotation-y={angle}
                scale={radius}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial vertexColors roughness={0.94} />
              </mesh>
            </group>
            <mesh geometry={shade} scale={[radius, 1, radius]} renderOrder={-1}>
              <meshBasicMaterial vertexColors transparent depthWrite={false} toneMapped={false} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
