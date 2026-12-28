import type { Campus, Frame, Scenario } from '../engine/model'
import { optimize } from '../engine/score'

type Request = { site: Campus; scenario: Scenario; frames: Frame[] }

self.onmessage = ({ data }: MessageEvent<Request>) => {
  self.postMessage(optimize(data.scenario, data.frames, data.site))
}
