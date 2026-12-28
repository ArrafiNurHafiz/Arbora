import { solve } from './assessment'
import type { World } from './types'

self.onmessage = ({ data }: MessageEvent<World>) => {
  self.postMessage(solve(data))
}
