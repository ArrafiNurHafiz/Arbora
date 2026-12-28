import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, type RootState } from '@react-three/fiber'
import { Matrix4 } from 'three'

// A walking figure invalidates the canvas but doesn't move the ground pins.
// Re-project after React commits (labels may have changed), resizes or camera changes.
export function useProjection(project: (state: RootState) => void) {
  const previous = useMemo(() => ({ view: new Matrix4(), lens: new Matrix4(), width: 0, height: 0 }), [])
  const dirty = useRef(true)
  useLayoutEffect(() => {
    dirty.current = true
  })
  useFrame((state) => {
    const { camera, size } = state
    camera.updateMatrixWorld()
    if (
      !dirty.current &&
      previous.width === size.width &&
      previous.height === size.height &&
      previous.view.equals(camera.matrixWorldInverse) &&
      previous.lens.equals(camera.projectionMatrix)
    )
      return
    dirty.current = false
    previous.view.copy(camera.matrixWorldInverse)
    previous.lens.copy(camera.projectionMatrix)
    previous.width = size.width
    previous.height = size.height
    project(state)
  })
}
