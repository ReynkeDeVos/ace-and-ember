import { Deck } from '#/components/deck'
import { ToAllGames } from '#/components/ending'
import { Button } from '#/components/ui/button'
import { newSeed } from '#/games/cards'
import { duel52Cues } from '#/games/cues'
import { duel52, PLAIN, type Duel52Action, type Duel52State } from '#/games/duel52'
import { t } from '#/lib/language'
import { useRounds } from '#/lib/use-rounds'

import { DUEL_TABLES } from './duel-tables'
import { SoloFrame, useSolo, type SoloRules } from './solo'
import { tableTale } from './table-tale'

/** Alone you play both sides after a bet. The board never turns around, side 1 stays at the bottom. */
const RULES: SoloRules<Duel52State, Duel52Action> = {
  create: () => duel52.create(newSeed(), 2, { ...PLAIN, solo: true }),
  play: (state, action) => duel52.play(state, state.turn, action),
  isFresh: ({ step }) => step === 'bet',
  endOf(state) {
    const outcome = duel52.outcomeFor(state, 0)
    return outcome && { won: outcome === 'won', score: null }
  },
  cues: (_, __, after) => duel52Cues(after),
  tell: (before, _, after) =>
    tableTale('duel52', duel52.viewFor(before, 0), duel52.viewFor(after, 0), String),
}
const Table = DUEL_TABLES.duel52

export function Duel52Game() {
  const [round, restart] = useRounds('duel52')
  return <Battle key={round} onRestart={restart} />
}

function Battle({ onRestart }: { onRestart: () => void }) {
  const { state, final, dealt, end, refusal, act, replay } = useSolo('duel52', RULES)
  if (!dealt)
    return (
      <SoloFrame game="duel52" what="battle" over={false} replay={replay} onRestart={onRestart}>
        <div className="relative min-h-0 flex-1">
          <Deck game="duel52" />
        </div>
      </SoloFrame>
    )
  return (
    <SoloFrame game="duel52" what="battle" over={!!end} replay={replay} onRestart={onRestart}>
      <Table
        view={duel52.viewFor(state, 0)}
        final={duel52.viewFor(final, 0)}
        moves={end ? [] : duel52.movesOf(state)}
        seats={[]}
        notice={refusal}
        onAction={(action) => act(duel52.actionSchema.parse(action))}
        actions={
          <>
            <ToAllGames />
            <Button size="large" onClick={onRestart}>
              {t('New battle', 'Neues Spiel')}
            </Button>
          </>
        }
      />
    </SoloFrame>
  )
}
