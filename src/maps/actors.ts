import { InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, type Material } from 'three'
import type { Batch } from './Details'

// Dynamic props receive light and have their own contact patches; they never
// cast into the cached solar depth map or participate in picking.
export function makeCast() {
  const meshes: InstancedMesh[] = []
  const solid = new MeshStandardMaterial({ vertexColors: true, roughness: 0.91 })
  const shade = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const materials = new Set<Material>([solid, shade])
  function instance(batch: Batch, capacity: number, material: Material = solid) {
    const mesh = new InstancedMesh(batch.finish(), material, capacity)
    mesh.frustumCulled = false
    mesh.receiveShadow = material === solid
    mesh.count = 0
    meshes.push(mesh)
    materials.add(material)
    return mesh
  }
  function reset() {
    for (const mesh of meshes) mesh.count = 0
  }
  function commit() {
    for (const mesh of meshes) if (mesh.count) mesh.instanceMatrix.needsUpdate = true
  }
  function dispose() {
    for (const mesh of meshes) {
      mesh.geometry.dispose()
      mesh.dispose()
    }
    for (const material of materials) material.dispose()
  }
  return { meshes, instance, shade, reset, commit, dispose }
}
