import type { Scenario } from './model'
import { seasonStudy } from './seasons'

self.onmessage = ({ data }: MessageEvent<Scenario>) => self.postMessage(seasonStudy(data))
