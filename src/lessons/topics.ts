import type { GameId } from '#/games/catalog'
import { t } from '#/lib/language'

/** What a lesson is about: the base game, or something that only some players want to know. */
const IDS = ['base', 'variants', 'oklahoma', 'group', 'solo', 'nemesis'] as const
export type TopicId = (typeof IDS)[number]
export const isTopicId = (id: unknown): id is TopicId => IDS.some((each) => each === id)

export interface Topic {
  id: TopicId
  title: string
  line: string
}

const base = (line: string): Topic => ({ id: 'base', title: t('Base game', 'Basisspiel'), line })
const everyRule = () => base(t('The whole game, move by move.', 'Das ganze Spiel, Zug für Zug.'))
const alone = () => base(t('Alone, move by move.', 'Allein, Zug für Zug.'))
const withFriends = (): Topic => ({
  id: 'group',
  title: t('With friends', 'Mit Freunden'),
  line: t('The rules for two to four.', 'Die Regeln für zwei bis vier.'),
})
const threeOrFour = (line: string): Topic => ({
  id: 'group',
  title: t('With three or four', 'Zu dritt oder viert'),
  line,
})

const TOPICS: Partial<Record<GameId, () => Topic[]>> = {
  regicide: () => [alone(), withFriends()],
  inferno: () => [alone(), withFriends()],
  gin: () => [
    everyRule(),
    {
      id: 'oklahoma',
      title: 'Oklahoma',
      line: t('The first card sets the limit.', 'Die erste Karte setzt das Limit.'),
    },
    threeOrFour(t('Taking turns, or as teams.', 'Mit Pause oder als Team.')),
  ],
  cuttle: () => [
    everyRule(),
    {
      id: 'variants',
      title: t('Variants', 'Varianten'),
      line: t('Jokers, and matches for two.', 'Joker und Partien zu zweit.'),
    },
    threeOrFour(t('Other goals, teams or a cup.', 'Andere Ziele, Teams, Pokal.')),
  ],
  duel52: () => [
    everyRule(),
    {
      id: 'variants',
      title: t('Expansion', 'Erweiterung'),
      line: t('Heroes, banners and forts.', 'Helden, Banner, Festungen.'),
    },
    threeOrFour(t('Four lanes, teams or a cup.', 'Vier Bahnen, Teams, Turniere.')),
    {
      id: 'solo',
      title: t('Alone', 'Allein'),
      line: t('A bet, and you play both sides.', 'Eine Wette, und du spielst beide.'),
    },
  ],
  duels: () => [
    everyRule(),
    {
      id: 'nemesis',
      title: t('The Nemesis', 'Die Nemesis'),
      line: t('An automaton for solo play.', 'Ein Automat fürs Spiel allein.'),
    },
  ],
  collapsi: () => [
    everyRule(),
    {
      id: 'variants',
      title: t('Variants', 'Varianten'),
      line: t('Free start and sliding stones.', 'Freier Start, rutschende Steine.'),
    },
    threeOrFour(t('The big board with 36 stones.', 'Das große Brett mit 36 Steinen.')),
  ],
}

/** Everything there is to learn about a game, the base game first. */
export const topicsOf = (game: GameId): Topic[] => TOPICS[game]?.() ?? [everyRule()]
export const topicOf = (game: GameId, id: TopicId) =>
  topicsOf(game).find((topic) => topic.id === id)
