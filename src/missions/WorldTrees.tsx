import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { gsap } from 'gsap'
import { MeshBasicMaterial, MeshStandardMaterial, type BufferGeometry, type Group } from 'three'
import { grove } from '../maps/grove'
import type { Candidate, TreeProfile } from '../engine/model'
import type { MissionMapProps } from './types'

interface Nursery {
  forms: { stem: BufferGeometry; crown: BufferGeometry }[]
  shade: BufferGeometry
  bark: MeshStandardMaterial
  leaf: MeshStandardMaterial
  contact: MeshBasicMaterial
}

function nursery(): Nursery {
  return {
    ...grove(),
    bark: new MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    leaf: new MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }),
    contact: new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  }
}

type TreeProps = {
  model: Nursery
  site: Candidate
  profile: TreeProfile
  grow?: boolean
  onPick?: MissionMapProps['onPick']
}

function Tree({ model, site, profile, grow, onPick }: TreeProps) {
  const group = useRef<Group>(null)
  const invalidate = useThree((s) => s.invalidate)
  const shadow = useThree((s) => s.gl.shadowMap)
  const { e, n, id } = site
  const { height, radius } = profile
  // Site-derived variation survives the switch from current to completed district.
  const seed = id.charCodeAt(0) * 7 + id.charCodeAt(1)
  const { stem, crown } = model.forms[seed % model.forms.length]
  useLayoutEffect(() => {
    if (!grow) return
    const scale = group.current!.scale
    const tween = gsap.fromTo(
      scale,
      { x: 0.02, y: 0.02, z: 0.02 },
      {
        x: 1,
        y: 1,
        z: 1,
        duration: 0.52,
        ease: 'back.out(1.25)',
        onUpdate: () => {
          shadow.needsUpdate = true
          invalidate()
        },
      },
    )
    return () => {
      tween.kill()
      scale.setScalar(1)
      shadow.needsUpdate = true
      invalidate()
    }
  }, [grow, shadow, invalidate])
  return (
    <group
      ref={group}
      position={[e, 0, -n]}
      rotation-y={seed * 2.4}
      onClick={
        onPick &&
        ((event) => {
          if (event.delta < 5) {
            event.stopPropagation()
            onPick(id)
          }
        })
      }
    >
      <mesh geometry={stem} material={model.bark} scale={[radius, height, radius]} castShadow receiveShadow />
      <mesh
        name="crown"
        geometry={crown}
        material={model.leaf}
        position-y={height}
        scale={radius}
        castShadow
        receiveShadow
      />
      <mesh geometry={model.shade} material={model.contact} scale={[radius, 1, radius]} renderOrder={-1} />
    </group>
  )
}

export function WorldTrees({ world, ids, reduced, overview, onPick, frame, quality }: MissionMapProps) {
  const model = useMemo(nursery, [])
  const compact = useThree((s) => s.size.width < 620)
  const breezeEnabled = !reduced && (overview || !compact || quality === 'hd')
  const established = useRef<Group>(null)
  const invalidate = useThree((s) => s.invalidate)
  // One short gust across the older districts. The trunks, projected coverage
  // and cached shadow map stay fixed; the crowns return to their resting pose.
  useLayoutEffect(() => {
    if (!breezeEnabled || !established.current?.children.length) return
    const crowns = established.current.children.map((tree) => tree.getObjectByName('crown')!)
    const breeze = { t: 0 }
    const gust = gsap.to(breeze, {
      t: 1,
      duration: 1.7,
      ease: 'none',
      onUpdate: () => {
        const t = breeze.t
        const strength = Math.sin(t * Math.PI) * (1 - t)
        for (let i = 0; i < crowns.length; i++) {
          crowns[i].rotation.x = strength * (0.04 + 0.052 * Math.sin(t * 9 + i * 1.3))
        }
        invalidate()
      },
    })
    return () => {
      gust.kill()
      for (const crown of crowns) crown.rotation.x = 0
      invalidate()
    }
  }, [world.previous, frame.time, breezeEnabled, invalidate])
  const selected = useMemo(() => new Set(ids), [ids])
  useEffect(
    () => () => {
      for (const { stem, crown } of model.forms) {
        stem.dispose()
        crown.dispose()
      }
      model.shade.dispose()
      model.bark.dispose()
      model.leaf.dispose()
      model.contact.dispose()
    },
    [model],
  )
  return (
    <>
      <group ref={established}>
        {world.previous.map((tree) => (
          <Tree key={tree.id} model={model} site={tree} profile={tree.profile} />
        ))}
      </group>
      {world.site.candidates.map(
        (site) =>
          selected.has(site.id) && (
            <Tree
              key={site.id}
              model={model}
              site={site}
              profile={world.profile}
              grow={!reduced}
              onPick={overview || world.scenario.banned.includes(site.id) ? undefined : onPick}
            />
          ),
      )}
    </>
  )
}
