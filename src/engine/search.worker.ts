import type { Frame, Scenario } from './model'
import { searchWithAlternatives } from './alternatives'

type SearchRequest = { request: number; scenario: Scenario; frames: Frame[] }

self.onmessage = ({ data }: MessageEvent<SearchRequest>) => {
  const { request, scenario, frames } = data
  self.postMessage({ request, result: searchWithAlternatives(scenario, frames) })
}
