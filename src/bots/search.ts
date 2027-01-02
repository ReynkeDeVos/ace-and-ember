import type { MoveResult } from '#/games/cards'

/** A random number from 0 up to 1. Tests bring their own, so they always play the same game. */
export type Random = () => number

/** What a computer player knows about a game besides its rules. */
export interface Mind<State, Action> {
  turnOf: (state: State) => number | null
  play: (state: State, seat: number, action: Action) => MoveResult<State>
  movesOf: (state: State) => Action[]
  /**
   * The table as this seat sees it, with every card it cannot see dealt anew. The computer thinks
   * about such tables only, so it never knows more than a player.
   */
  imagine: (state: State, seat: number, random: Random) => State
  /** How good it looks for a seat, from 0 (lost) to 1 (won). */
  rate: (state: State, seat: number) => number
  /** Moves that are played at random after the known ones, before the table is rated. */
  depth: number
  /** A sensible move without thinking, for these moves. Any move will do when it is missing. */
  guess?: (state: State, moves: Action[], random: Random) => Action
}

interface Node {
  visits: number
  /** How often this move could have been chosen. Not every imagined table allows it. */
  chances: number
  /** The sum of all ratings for whoever made this move. */
  sum: number
  next: Map<string, Node>
}
const node = (): Node => ({ visits: 0, chances: 0, sum: 0, next: new Map() })
const CURIOSITY = 0.5

export const pick = <T>(items: readonly T[], random: Random): T =>
  items[Math.floor(random() * items.length)]!

/**
 * Finds a good move by playing on in the head, again and again, each time with other hidden
 * cards. Moves that turned out well are looked at more often. (Information Set MCTS.)
 */
export function search<State, Action>(
  mind: Mind<State, Action>,
  state: State,
  goOn: (rounds: number, options: number) => boolean,
  random: Random,
): Action | null {
  const me = mind.turnOf(state)
  const options = mind.movesOf(state)
  if (me === null || options.length <= 1) return options[0] ?? null
  const root = node()

  for (let rounds = 0; goOn(rounds, options.length); rounds++) {
    let table = mind.imagine(state, me, random)
    let here = root
    const way: [node: Node, seat: number][] = []
    let left = mind.depth
    let inTree = true
    for (;;) {
      const seat = mind.turnOf(table)
      if (seat === null || (!inTree && left <= 0)) break
      const moves = mind.movesOf(table)
      if (moves.length === 0) break
      let move: Action
      if (inTree) {
        const known = moves.map((action) => {
          const key = JSON.stringify(action)
          let child = here.next.get(key)
          if (!child) here.next.set(key, (child = node()))
          child.chances += 1
          return { action, child }
        })
        const fresh = known.filter(({ child }) => child.visits === 0)
        const worth = ({ child }: (typeof known)[number]) =>
          child.sum / child.visits + CURIOSITY * Math.sqrt(Math.log(child.chances) / child.visits)
        const chosen =
          fresh.length > 0
            ? pick(fresh, random)
            : known.reduce((best, other) => (worth(other) > worth(best) ? other : best))
        if (fresh.length > 0) inTree = false
        move = chosen.action
        here = chosen.child
        way.push([here, seat])
      } else {
        move = mind.guess?.(table, moves, random) ?? pick(moves, random)
        left -= 1
      }
      const result = mind.play(table, seat, move)
      if (!result.ok) break
      table = result.state
    }
    const ratings = new Map<number, number>()
    for (const [visited, seat] of way) {
      const rating = ratings.get(seat) ?? mind.rate(table, seat)
      ratings.set(seat, rating)
      visited.visits += 1
      visited.sum += rating
    }
  }
  // Whoever looks at each move only once goes by how that looked.
  const worthOf = (action: Action) => {
    const { visits, sum } = root.next.get(JSON.stringify(action)) ?? node()
    return visits + (visits && sum / visits / 2)
  }
  return options.reduce((best, other) => (worthOf(other) > worthOf(best) ? other : best))
}
