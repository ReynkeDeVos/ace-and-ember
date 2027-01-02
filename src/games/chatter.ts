import { spoken, t } from '#/lib/language'

import { isTeam, type TableGame } from './catalog'
import { hasWalked, type CollapsiView } from './collapsi'
import type { CrownView } from './crown'
import { isCupView, type CupView } from './cup'
import { areFoes, goalFor, pointsOf, type CuttleView } from './cuttle'
import { sideOf, type Duel52View } from './duel52'
import type { DuelsView } from './duels'
import type { GinView } from './gin'
import type { GinTeamsView } from './gin-teams'
import { newsOf, type InfernoView } from './inferno'
import type { RegicideEvent, RegicideView } from './regicide'

/**
 * What the computer players may say. It is written from the view of the person at the phone, so
 * nothing can be said that this person could not see.
 */
export interface Remark {
  /** Who says it. */
  seat: number
  /** 1 is small talk, 3 is hardly ever kept back. */
  weight: 1 | 2 | 3
  lines: string[]
}

/** What was said last, so the others talk now and then and do not repeat themselves. */
export interface Talked {
  at: number
  lines: string[]
}
/** How often a remark is made, and how long it has to be quiet before it, by weight. */
const CHANCE = [0, 0.25, 0.5, 0.85]
const QUIET = [0, 25_000, 14_000, 7000]

/** The remark that is made, if any, and which of its lines. Among equals anybody may speak up. */
export function chooseRemark(
  remarks: readonly Remark[],
  talked: Talked,
  now: number,
): { remark: number; line: number } | null {
  const most = Math.max(0, ...remarks.map(({ weight }) => weight))
  // Small talk changes nothing in the game, so it may be different every time.
  // oxlint-disable-next-line no-restricted-properties
  if (most === 0 || now - talked.at < QUIET[most]! || Math.random() > CHANCE[most]!) return null
  const fresh = remarks.flatMap(({ weight, lines }, remark) =>
    weight < most
      ? []
      : lines.flatMap((text, line) => (talked.lines.includes(text) ? [] : [{ remark, line }])),
  )
  // oxlint-disable-next-line no-restricted-properties
  return fresh[Math.floor(Math.random() * fresh.length)] ?? null
}

const say = (seat: number | undefined, weight: Remark['weight'], ...lines: string[]): Remark[] =>
  seat === undefined ? [] : [{ seat, weight, lines }]

/** At a table inside another one the seats count from 0 again. */
const seated = (remarks: readonly Remark[], at: readonly number[]) =>
  remarks.map(({ seat, weight, lines }): Remark => ({ seat: at[seat] ?? seat, weight, lines }))

/**
 * Regicide forbids every hint about the own hand and every wish. Players may only name what all can
 * see, so these lines look back at a move or count cards that lie open.
 */
type Battle = Pick<RegicideView, 'me' | 'turn' | 'handCounts' | 'castleCount' | 'tavernCount'> & {
  enemy: { rank: number }
  events: readonly Told[]
}
/** What both battles have in common. */
type Told =
  | { type: 'attack'; player: number; damage: number; drawn: number; healed: number }
  | { type: 'suffered'; player: number; cards: readonly unknown[] }
  | { type: 'defeated'; player: number; exact: boolean }
  | { type: Exclude<RegicideEvent['type'], 'attack' | 'suffered' | 'defeated'>; player: number }
export function regicideTalk(before: Battle, after: Battle): Remark[] {
  const { me } = after
  /** Whoever moved speaks, or the next one in line when it was the person at the phone. */
  const mate = (seat: number) => (seat === me ? (me + 1) % after.handCounts.length : seat)
  const remarks = after.events.flatMap((event): Remark[] => {
    const mine = event.player === me
    const who = mate(event.player)
    switch (event.type) {
      case 'defeated': {
        const isQueen = before.enemy.rank === 12
        return event.exact
          ? say(
              who,
              3,
              t('Exactly to the point!', 'Auf den Punkt genau!'),
              t(
                'That one fights for us now.',
                isQueen ? 'Die kämpft jetzt für uns.' : 'Der kämpft jetzt für uns.',
              ),
            )
          : say(
              who,
              2,
              t('One less.', isQueen ? 'Eine weniger.' : 'Einer weniger.'),
              t('Well done, all of us.', 'Gut gemacht, wir alle.'),
              t(
                `Only ${after.castleCount + 1} to go.`,
                after.castleCount === 0 ? 'Nur noch einer!' : `Noch ${after.castleCount + 1}.`,
              ),
            )
      }
      case 'attack':
        if (event.damage >= 14)
          return say(
            who,
            2,
            ...(mine
              ? [
                  t('What a blow!', 'Was für ein Schlag!'),
                  t('That must have hurt.', 'Das hat gesessen.'),
                ]
              : [t('Take that!', 'Nimm das!'), t('With all my might!', 'Mit voller Wucht!')]),
          )
        if (event.drawn > 1 && mine)
          return say(who, 1, t('Thanks for the cards!', 'Danke für die Karten!'))
        if (event.healed > 2)
          return say(who, 1, t('The tavern fills up again.', 'Die Taverne füllt sich wieder.'))
        return []
      case 'suffered': {
        const left = after.handCounts[event.player] ?? 0
        if (event.cards.length < 2) return []
        return mine
          ? say(who, 1, t('That was a hard hit.', 'Das war ein harter Treffer.'))
          : say(
              who,
              2,
              t('Ouch.', 'Autsch.'),
              left === 1
                ? t('I have one card left.', 'Ich habe noch eine Karte.')
                : t(`I have ${left} cards left.`, `Ich habe noch ${left} Karten.`),
            )
      }
      case 'jester':
        return mine ? [] : say(who, 3, t('Who wants to go next?', 'Wer möchte als Nächstes?'))
      default:
        return []
    }
  })
  const speaker = mate(before.turn)
  if (after.tavernCount <= 4 && before.tavernCount > 4)
    remarks.push(
      ...say(
        speaker,
        3,
        after.tavernCount === 0
          ? t('The tavern is empty!', 'Die Taverne ist leer!')
          : t(
              after.tavernCount === 1
                ? 'Only one card left in the tavern!'
                : `Only ${after.tavernCount} cards left in the tavern!`,
              after.tavernCount === 1
                ? 'Nur noch eine Karte in der Taverne!'
                : `Nur noch ${after.tavernCount} Karten in der Taverne!`,
            ),
      ),
    )
  if (after.enemy.rank > before.enemy.rank)
    remarks.push(
      ...say(
        speaker,
        3,
        after.enemy.rank === 12
          ? t('Here come the Queens.', 'Jetzt kommen die Damen.')
          : t('The Kings. Now it gets serious.', 'Die Könige. Jetzt wird es ernst.'),
      ),
    )
  return remarks
}

const battle = (view: InfernoView, events: readonly Told[]) => ({ ...view, events })
/** The same rule on talking holds in Inferno. */
export function infernoTalk(before: InfernoView, after: InfernoView): Remark[] {
  const { me, phase, waiting, handCounts } = after
  const news = newsOf(before, after)
  const remarks = regicideTalk(
    battle(before, []),
    battle(
      after,
      news.flatMap((event): Told[] =>
        event.type === 'attack' ||
        event.type === 'suffered' ||
        event.type === 'defeated' ||
        event.type === 'jester'
          ? [event]
          : [],
      ),
    ),
  )
  for (const event of news) {
    const other = (event.player === me ? me + 1 : event.player) % handCounts.length
    if (event.type === 'joined')
      remarks.push(
        ...say(
          other,
          2,
          ...(event.player === me
            ? [t('Together!', 'Zusammen!'), t('Well timed!', 'Genau im richtigen Moment!')]
            : [t('I am with you!', 'Ich bin dabei!'), t('And one more!', 'Und noch eine dazu!')]),
        ),
      )
    if (event.type === 'claimed' && event.player !== me)
      remarks.push(...say(event.player, 3, ...SIGNALS().ready))
    if (event.type === 'fed' && after.zone.length >= 4)
      remarks.push(
        ...say(
          other,
          1,
          t('The flames grow higher.', 'Die Flammen schlagen immer höher.'),
          t('It gets stronger with every turn.', 'Mit jedem Zug wird es stärker.'),
        ),
      )
  }
  // Whoever leaves the Jester to the others says so, unless the hand is empty anyway.
  const asked = before.phase === 'claim' ? before.waiting : handCounts.map((_, seat) => seat)
  if (phase === 'claim')
    for (const seat of asked)
      if (seat !== me && !waiting.includes(seat) && handCounts[seat])
        remarks.push(...say(seat, 3, ...SIGNALS().pass))
  return remarks
}

export function cuttleTalk(before: CuttleView, after: CuttleView): Remark[] {
  const { me, seats } = after
  const foe = after.players.findIndex((_, seat) => areFoes(seats, me, seat))
  const remarks = after.events.flatMap(({ type, seat, target, card }): Remark[] => {
    const mine = seat === me
    // The owner of the card it hit answers, when that is a computer.
    const owner = target
      ? before.players.findIndex((player) =>
          [...player.points, ...player.royals].some((place) =>
            [place.card, ...place.thieves.map((thief) => thief.card)].some(
              ({ id }) => id === target.id,
            ),
          ),
        )
      : -1
    const victim = owner < 0 || owner === me ? foe : owner
    switch (type) {
      case 'scuttle':
        return mine
          ? say(
              victim,
              2,
              t('Hey, I had plans for that one!', 'He, mit der hatte ich was vor!'),
              t('My lovely points!', 'Meine schönen Punkte!'),
            )
          : say(seat, 2, t('Nothing personal.', 'Nimm es nicht persönlich.'))
      case 'steal':
        return mine
          ? say(victim, 3, t('Thief!', 'Dieb!'), t('I want that back.', 'Die will ich zurück.'))
          : say(seat, 2, t('It looks better on my side.', 'Bei mir liegt sie besser.'))
      case 'counter':
        return mine
          ? say(foe, 3, t('Of course you have a Two.', 'Natürlich hast du eine Zwei.'))
          : say(seat, 3, t('Not so fast.', 'Nicht so schnell.'), t('Denied.', 'Abgelehnt.'))
      case 'royal':
        return card?.rank === 13 && !mine
          ? say(seat, 2, t('The crown suits me.', 'Die Krone steht mir.'))
          : []
      case 'resolved':
        return card?.rank === 1
          ? say(mine ? foe : seat, 2, t('All gone. Fresh start.', 'Alles weg. Neuer Anfang.'))
          : []
      default:
        return []
    }
  })
  const missing = (view: CuttleView) => {
    const own = view.players[me]!
    return goalFor(own, seats) - pointsOf(own)
  }
  // Whoever has won is no longer close to it. In a cup the talk goes on after that.
  if (missing(after) > 0 && missing(after) <= 5 && missing(before) > 5)
    remarks.push(
      ...say(foe, 2, t('You are getting dangerously close.', 'Du bist gefährlich nah dran.')),
    )
  return remarks
}

const ROYALS = spoken(() => [t('Jack', 'Bube'), t('Queen', 'Dame'), t('King', 'König')])
export function crownTalk(before: CrownView, after: CrownView): Remark[] {
  const { me, report } = after
  if (!report) return []
  const foe = me === 0 ? 1 : 0
  const [mine, theirs] = [report[me], report[foe]]
  const darkness = () => say(foe, 3, t('Do you feel the darkness?', 'Spürst du die Dunkelheit?'))
  // Corruption waits until a royal has stood aside or stayed.
  if (after.round === before.round)
    return theirs.turnedCorrupt && !before.report?.[foe].turnedCorrupt ? darkness() : []
  if (theirs.fallen !== null)
    return say(
      foe,
      3,
      t(
        `My ${ROYALS()[theirs.fallen]}! You will pay for that.`,
        `${theirs.fallen === 1 ? 'Meine' : 'Mein'} ${ROYALS()[theirs.fallen]}! Das zahlst du mir heim.`,
      ),
    )
  if (mine.fallen !== null) return say(foe, 3, t('Who is next?', 'Wer ist der Nächste?'))
  if (theirs.turnedCorrupt) return darkness()
  if (theirs.lost > 1) return say(foe, 3, t('That one hurt.', 'Das tat weh.'))
  if (theirs.shattered.length > 1)
    return say(foe, 2, t('My good equipment!', 'Meine gute Ausrüstung!'))
  if (mine.lost > 1) return say(foe, 2, t('Right on target.', 'Volltreffer.'))
  if (theirs.lost === 0 && mine.strength > 0)
    return say(
      foe,
      1,
      t('You will not get through here.', 'Hier kommst du nicht durch.'),
      t('Is that all?', 'Ist das alles?'),
    )
  return theirs.lost > 0 ? say(foe, 1, t('Only a scratch.', 'Nur ein Kratzer.')) : []
}

const standing = (view: CollapsiView) => view.tiles.filter((tile) => !tile.down).length
export function collapsiTalk(before: CollapsiView, after: CollapsiView): Remark[] {
  const { me, seats } = after
  const others = after.pawns.flatMap((_, seat) =>
    seat === me || after.out.includes(seat) ? [] : [seat],
  )
  const fallen = after.out.find((seat) => !before.out.includes(seat))
  if (fallen !== undefined)
    return fallen === me
      ? say(others[0], 3, t('Mind the gap.', 'Vorsicht, Lücke.'))
      : say(fallen, 3, t('I am stuck!', 'Ich stecke fest!'), t('Well trapped.', 'Gut gefangen.'))
  if (!after.path || !hasWalked(before, after)) return []
  const few = seats * 4
  if (standing(after) <= few && standing(before) > few)
    return say(others[0], 3, t('It is getting tight.', 'Langsam wird es eng.'))
  return after.path.tiles.length > 3
    ? say(
        after.path.seat === me ? others[0] : after.path.seat,
        1,
        t('A long way round.', 'Ein weiter Weg.'),
        t('Something is crumbling.', 'Da bröckelt etwas.'),
      )
    : []
}

function gin(before: GinView, after: GinView): Remark[] {
  const { me, result } = after
  const rival = after.pair.find((seat) => seat !== me) ?? after.pair[0]
  if (result && !before.result) {
    if (result.kind === 'void') return say(rival, 2, t('Nobody dared.', 'Keiner hat sich getraut.'))
    const won = result.winner === rival
    if (result.kind === 'gin')
      return won
        ? say(rival, 3, t('Gin!', 'Gin!'))
        : say(rival, 3, t('Gin? Respect.', 'Gin? Respekt.'))
    if (result.kind === 'undercut')
      return won
        ? say(rival, 3, t('Knocked too early.', 'Zu früh geklopft.'))
        : say(rival, 3, t('I should have waited.', 'Hätte ich bloß gewartet.'))
    return won
      ? say(rival, 2, t('Knock, knock.', 'Klopf, klopf.'))
      : say(rival, 2, t('Next time I knock first.', 'Nächstes Mal klopfe ich zuerst.'))
  }
  // Everybody sees who takes the open card.
  const took = before.top && after.step === 'discard' && after.taken === before.top.id
  if (!took) return []
  return after.turn === me
    ? say(rival, 1, t('Oh, you wanted that one?', 'Ach, die wolltest du?'))
    : say(after.turn, 1, t('Thanks, I will take it.', 'Danke, die nehme ich.'))
}
export function ginTalk(before: GinView | GinTeamsView, after: GinView | GinTeamsView): Remark[] {
  if (!('teams' in after)) return 'teams' in before ? [] : gin(before, after)
  if (!('teams' in before) || before.round !== after.round) return []
  return seated(gin(before.hand, after.hand), after.at)
}

export function duel52Talk(before: Duel52View, after: Duel52View): Remark[] {
  const { me, seats } = after
  const isFoe = (seat: number) => sideOf(after, seat) !== sideOf(after, me)
  const foe = Array.from({ length: seats }, (_, seat) => seat).find(isFoe)
  return after.events.flatMap(({ type, seat, lane, targets }): Remark[] => {
    const attacked = isFoe(seat)
    switch (type) {
      case 'trap':
        return attacked
          ? say(seat, 3, t('A trap! I knew it.', 'Eine Falle! Ich wusste es.'))
          : say(foe, 3, t('It is a trap!', 'Es ist eine Falle!'), t('Got you.', 'Reingefallen.'))
      case 'bomb':
        return say(foe, 3, t('Boom!', 'Bumm!'))
      case 'killed':
        return attacked
          ? say(seat, 1, t('One less.', 'Einer weniger.'))
          : say(foe, 1, t('I liked that one.', 'Den mochte ich.'))
      case 'freeze':
        return targets.length > 1
          ? say(
              attacked ? seat : foe,
              2,
              t('Chilly in here, is it not?', 'Ganz schön kalt hier, oder?'),
            )
          : []
      case 'heal':
        return attacked && targets.length > 1 ? say(seat, 1, t('Good as new.', 'Wie neu.')) : []
      case 'lane': {
        const holder = lane === null ? null : after.won[lane]
        if (holder === null || holder === undefined || before.won[lane!] === holder) return []
        return holder === sideOf(after, me)
          ? say(foe, 3, t('Take that lane. I want the others.', 'Die Bahn schenke ich dir.'))
          : say(foe, 3, t('This lane is mine.', 'Diese Bahn gehört mir.'))
      }
      default:
        return []
    }
  })
}
/** What is said about a game whose duels can belong to a cup. */
export const cupTalk =
  <View extends { phase: string }>(talkOf: (before: View, after: View) => Remark[]) =>
  (before: View | CupView<View>, after: View | CupView<View>): Remark[] => {
    if (!isCupView(after)) return isCupView(before) ? [] : talkOf(before, after)
    const [old, now] = [isCupView(before) ? before.mine : null, after.mine]
    if (!old || !now || old.n !== now.n) return []
    // A move in another duel leaves the old events on this table, and a draw is played again.
    if (old.view.phase === 'over' || JSON.stringify(old.view) === JSON.stringify(now.view))
      return []
    return seated(talkOf(old.view, now.view), now.at)
  }

const lifeLeft = ({ theirs }: DuelsView) => theirs.deckCount + theirs.discardCount
export function duelsTalk(before: DuelsView, after: DuelsView): Remark[] {
  const { me, theirs } = after
  // An automaton has nothing to say.
  if (theirs.nemesis) return []
  const foe = me === 0 ? 1 : 0
  const remarks = after.events.flatMap(({ type, seat, n }): Remark[] => {
    const mine = seat === me
    switch (type) {
      case 'hit':
        if (n < 6) return mine ? [] : say(foe, 1, t('Only a scratch.', 'Nur ein Kratzer.'))
        return mine
          ? say(
              foe,
              2,
              t('Right on target.', 'Volltreffer.'),
              t('Did you feel that?', 'Hast du das gespürt?'),
            )
          : say(foe, 2, t('That one hurt.', 'Das tat weh.'), t('Not bad.', 'Nicht schlecht.'))
      case 'level':
        return mine
          ? say(foe, 2, t('You are growing.', 'Du wächst.'))
          : say(foe, 3, t('I grow stronger.', 'Ich werde stärker.'))
      case 'spoil':
        return mine
          ? say(foe, 2, t('You will not need that.', 'Das brauchst du nicht.'))
          : say(foe, 2, t('Hands off my cards!', 'Finger weg von meinen Karten!'))
      case 'ward':
        return mine ? [] : say(foe, 1, t('Not with me.', 'Nicht mit mir.'))
      default:
        return []
    }
  })
  if (lifeLeft(after) <= 10 && lifeLeft(before) > 10)
    remarks.push(...say(foe, 3, t('This is not over yet.', 'Noch ist es nicht vorbei.')))
  return remarks
}

/** The two things that Regicide allows after a Jester. Short, because three may speak at once. */
export const SIGNALS = spoken(() => ({
  ready: [t('I can go.', 'Ich kann.'), t('Let me!', 'Lass mich!')],
  pass: [t('Rather not.', 'Lieber nicht.'), t('Not me.', 'Nicht ich.')],
}))

export const greetings = (game: TableGame): string[] =>
  isTeam(game)
    ? [
        t('Together we can do it.', 'Zusammen schaffen wir das.'),
        t('For the realm!', 'Für das Reich!'),
      ]
    : [
        t('Good luck!', 'Viel Glück!'),
        t('May the better one win.', 'Mögen die besseren Karten gewinnen.'),
        t('Nice to have you here.', 'Schön, dass du da bist.'),
      ]
export const patience = () => [
  t('Take your time.', 'Lass dir Zeit.'),
  t('No rush.', 'Kein Stress.'),
]
