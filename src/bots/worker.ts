import { think } from './think'
import { PATIENCE, type Answer, type Question } from './worker-protocol'

// The computer thinks beside the page, so animations and touches never wait for it.
addEventListener('message', ({ data }: MessageEvent<Question>) => {
  const { id, game, state, seat, level } = data
  const answer: Answer = {
    id,
    action: think(game, state, level, { seat, until: performance.now() + PATIENCE }),
  }
  postMessage(answer)
})
