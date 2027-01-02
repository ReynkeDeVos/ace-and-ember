import { t } from '#/lib/language'

import type { GameId } from './catalog'

export interface About {
  /** What kind of game it is. */
  kind: string
  /** Who invented it. */
  by: string
  /** A year, or the day when the rules name it. */
  published: string
  /** Which edition of the rules is played here, where they have a number. */
  version?: string
  deck: string
  /** What it is about, for somebody who has never heard of it. */
  what: string
  how: string[]
  /** Games it reminds of. */
  like: string
  links: {
    bgg: string
    /** The page of its author. */
    site?: string
    /** Where its makers sell it, and what they are called. */
    shop?: { name: string; url: string }
    /**
     * Not every game has rules or a video in both languages. A booklet that its author offers only
     * behind an account lies in `public/rules`, made small.
     */
    rules: { en?: string; de?: string }
    video: { en?: string; de?: string }
    /** Anything else worth a look, and what it is called. */
    more?: { name: string; en?: string; de?: string }[]
  }
}

/** They sell all games of the Regicide family. Single products there change their address. */
const BADGERS = {
  name: 'Badgers from Mars',
  url: 'https://badgersfrommars.com/collections/all-products',
}
const bgg = (path: string) => `https://boardgamegeek.com/${path}`
const youtube = (id: string) => `https://www.youtube.com/watch?v=${id}`
/** The free booklet with three of these games, opened at the page where one begins. */
const isaludo = (page: number) => `/rules/isaludo.pdf#page=${page}`

/** A function for each game, because the server speaks both languages. */
export const ABOUT: Record<GameId, () => About> = {
  regicide: () => ({
    kind: t('Cooperative battle', 'Kooperatives Kampfspiel'),
    by: t(
      'Paul Abrahams, Luke Badger and Andy Richdale',
      'Paul Abrahams, Luke Badger und Andy Richdale',
    ),
    published: '2020',
    deck: t('52 cards and up to 2 Jokers', '52 Karten und bis zu 2 Joker'),
    what: t(
      'Fight twelve corrupted royals in order: Jacks, Queens, then Kings. You win or lose together.',
      'Besiege zwölf verdorbene Adlige der Reihe nach: erst die Buben, dann die Damen, dann die Könige. Ihr gewinnt oder verliert gemeinsam.',
    ),
    how: [
      t(
        'The number of a card is your attack, its suit a power: hit harder, block, draw or bring cards back.',
        'Die Zahl einer Karte ist dein Angriff, ihre Farbe eine Kraft: härter treffen, abwehren, ziehen oder zurückholen.',
      ),
      t(
        'After each attack the enemy hits back, and you pay with cards from your hand.',
        'Nach jedem Angriff schlägt der Gegner zurück, und du bezahlst mit Handkarten.',
      ),
      t(
        'Take exactly the health an enemy has left, and it joins your side.',
        'Triffst du einen Gegner genau auf null, kämpft er danach für euch.',
      ),
    ],
    like: t(
      'The Crew or Hanabi: you play as a team and may not talk freely about your cards.',
      'Die Crew oder Hanabi: Ihr spielt als Team und dürft nicht frei über eure Karten reden.',
    ),
    links: {
      bgg: bgg('boardgame/307002/regicide'),
      shop: BADGERS,
      rules: {
        en: 'https://www.regicidegame.com/site_files/33132/upload_files/RegicideRulesA4.pdf',
      },
      video: { en: youtube('7XoRlKzLobk'), de: youtube('WcuNwmKXj_Q') },
    },
  }),
  inferno: () => ({
    kind: t('Cooperative battle for experts', 'Kooperatives Kampfspiel für Erfahrene'),
    by: t(
      'Paul Abrahams, Luke Badger and Andy Richdale',
      'Paul Abrahams, Luke Badger und Andy Richdale',
    ),
    published: '2026',
    deck: t(
      '65 cards in five suits and up to 2 Jokers',
      '65 Karten in fünf Farben und bis zu 2 Joker',
    ),
    what: t(
      'Regicide with a fifth suit and a fire that keeps growing. Fifteen royals come at you one after the other, and every turn makes them stronger.',
      'Regicide mit einer fünften Farbe und einem Feuer, das immer weiter wächst. Fünfzehn Adlige greifen nacheinander an, und jeder Zug macht sie stärker.',
    ),
    how: [
      t(
        'Stars are mages: they look into the draw pile and add a card of your choice to the attack.',
        'Sterne sind Magier: Sie sehen in den Nachziehstapel und holen eine Karte deiner Wahl in den Angriff.',
      ),
      t(
        'What you discard last feeds the enemy. From then on it hits harder.',
        'Was du zuletzt ablegst, nährt den Gegner. Ab dann trifft er härter.',
      ),
      t(
        'The others may add cards of the same number to your attack.',
        'Die anderen dürfen Karten mit derselben Zahl zu deinem Angriff legen.',
      ),
    ],
    like: t(
      'Regicide, which you should know first. This one is longer and harder.',
      'Regicide. Das solltest du zuerst kennen, denn hier wird es länger und schwerer.',
    ),
    links: {
      bgg: bgg('boardgame/460927/regicide-inferno'),
      shop: BADGERS,
      rules: { en: '/rules/regicide-inferno.pdf' },
      video: { en: youtube('iHmgdDg_m64') },
    },
  }),
  scoundrel: () => ({
    kind: t('Dungeon adventure', 'Dungeon-Abenteuer'),
    by: t('Zach Gage and Kurt Bieg', 'Zach Gage und Kurt Bieg'),
    published: '2011',
    deck: t(
      '44 cards: no Jokers, and no aces or court cards in hearts and diamonds',
      '44 Karten: ohne Joker, ohne Asse und Bildkarten in Herz und Karo',
    ),
    what: t(
      'The deck is a dungeon full of monsters, weapons and potions. You have 20 health and want to come out alive at the other end.',
      'Das Deck ist ein Dungeon voller Monster, Waffen und Tränke. Du hast 20 Leben und willst am anderen Ende lebend herauskommen.',
    ),
    how: [
      t(
        'Four cards make a room. You take three of them, in the order you like.',
        'Vier Karten sind ein Raum. Drei davon nimmst du, in beliebiger Reihenfolge.',
      ),
      t(
        'A weapon softens the blow, but after each monster it only works on weaker ones.',
        'Eine Waffe fängt Schaden ab, hilft nach jedem Monster aber nur noch gegen schwächere.',
      ),
      t(
        'If a room looks too bad, you can run. But never twice in a row.',
        'Sieht ein Raum zu übel aus, kannst du fliehen. Aber nie zweimal hintereinander.',
      ),
    ],
    like: t(
      'Roguelikes such as Slay the Spire, but over in ten minutes.',
      'Roguelikes wie Slay the Spire, nur in zehn Minuten vorbei.',
    ),
    links: {
      bgg: bgg('boardgame/191095/scoundrel'),
      rules: { en: 'http://stfj.net/art/2011/Scoundrel.pdf' },
      video: { en: youtube('7fP-QLtWQZs') },
    },
  }),
  loop: () => ({
    kind: t('Memory and risk', 'Merken und Risiko'),
    by: 'Wilhelm Su',
    published: '2021',
    deck: t('52 cards and 1 Joker', '52 Karten und 1 Joker'),
    what: t(
      'You are a thief in a temple that is built like a ring. Steal the four jewels and find the exit before you step into a trap.',
      'Du bist auf Raubzug in einem Tempel, der wie ein Ring gebaut ist. Stiehl die vier Juwelen und finde den Ausgang, bevor du in eine Falle trittst.',
    ),
    how: [
      t(
        'An open number tells you how many rooms you can walk.',
        'Eine offene Zahl sagt dir, wie viele Räume weit du gehen kannst.',
      ),
      t(
        'You pass the same rooms again and again, so remember what you have seen.',
        'Du kommst immer wieder an denselben Räumen vorbei. Merk dir also, was du gesehen hast.',
      ),
      t(
        'What you loot leaves the temple. The ring gets smaller, and the traps get closer.',
        'Was du erbeutest, verlässt den Tempel. Der Ring wird kleiner, und die Fallen rücken näher.',
      ),
    ],
    like: t(
      'Palm Island: the whole game fits in one hand. With a good bit of Memory in it.',
      'Palm Island: Das ganze Spiel passt in eine Hand. Dazu kommt eine gute Portion Memory.',
    ),
    links: {
      bgg: bgg('boardgame/358081/loot-the-loop'),
      rules: { en: isaludo(33) },
      video: { en: youtube('IZnZS8XU1GY') },
    },
  }),
  gin: () => ({
    kind: t('Classic rummy game', 'Klassisches Rommé-Spiel'),
    by: 'Elwood T. Baker',
    published: '1909',
    deck: t('52 cards, with 4 players two decks', '52 Karten, zu viert zwei Decks'),
    what: t(
      'A classic from 1909. You turn your ten cards into sets and runs, and you want to be done before the other side is.',
      'Ein Klassiker von 1909. Du machst aus deinen zehn Karten Sätze und Folgen und willst damit schneller fertig sein als die anderen.',
    ),
    how: [
      t(
        'Every turn you draw a card and throw one away.',
        'In jedem Zug ziehst du eine Karte und wirfst eine ab.',
      ),
      t(
        'Cards that fit nowhere are deadwood. With little of it you may knock and end the round.',
        'Karten, die nirgends passen, sind Restpunkte. Hast du nur noch wenige, darfst du klopfen und beendest die Runde.',
      ),
      t(
        'Knock early and risk it, or wait for a perfect hand?',
        'Früh klopfen und etwas riskieren, oder auf die perfekte Hand warten?',
      ),
    ],
    like: t('Rummy and Rummikub, only faster.', 'Rommé und Rummikub, nur schneller.'),
    links: {
      bgg: bgg('boardgame/25574/gin-rummy'),
      rules: {
        en: 'https://www.pagat.com/rummy/ginrummy.html',
        de: 'https://www.pagat.com/de/rummy/ginrummy.html',
      },
      video: { en: youtube('T2W4Ne4LxnE'), de: youtube('3NMvSUZhSMM') },
    },
  }),
  cuttle: () => ({
    kind: t('Card battle', 'Kampfkartenspiel'),
    by: t('Unknown', 'Unbekannt'),
    published: t('In the 1970s', 'In den 1970ern'),
    deck: t(
      '52 cards, with 3 or 4 players also 2 Jokers (with 2 players if you like)',
      '52 Karten, zu dritt und zu viert dazu 2 Joker (zu zweit auf Wunsch)',
    ),
    what: t(
      'Probably the oldest card battle game there is, from the 1970s. Collect 21 points in front of you before somebody destroys them.',
      'Wohl das älteste Kampfkartenspiel überhaupt, aus den 1970ern. Sammle 21 Punkte vor dir, bevor sie dir jemand zerstört.',
    ),
    how: [
      t(
        'A number brings points or casts a spell. A royal stays on the table and helps you.',
        'Eine Zahl bringt Punkte oder zaubert. Eine Bildkarte bleibt liegen und hilft dir.',
      ),
      t(
        'You steal, destroy and protect cards. A Two stops the spell of somebody else.',
        'Du stiehlst, zerstörst und beschützt Karten. Eine Zwei stoppt fremde Zauber.',
      ),
      t('You do only one thing each turn.', 'Pro Zug machst du nur eine einzige Sache.'),
    ],
    like: t(
      'Magic: The Gathering, but with a normal deck and nothing to collect.',
      'Magic: The Gathering, nur mit einem normalen Kartenspiel und ohne Sammeln.',
    ),
    links: {
      bgg: bgg('boardgame/115370/cuttle'),
      rules: { en: 'https://www.cuttle.cards/rules' },
      video: { en: youtube('qOqkNbhMdsI') },
      more: [
        {
          name: t('Overview of the cards', 'Kartenübersicht'),
          en: 'https://www.cuttle.cards/img/cuttle_rules_v7.pdf',
        },
      ],
    },
  }),
  duel52: () => ({
    kind: t('Tactical battle for lanes', 'Taktischer Kampf um Bahnen'),
    by: t('Judd Madden and Nina Riddell', 'Judd Madden und Nina Riddell'),
    published: '2019',
    deck: t('52 cards', '52 Karten'),
    what: t(
      'Two sides fight for three lanes. Cards come in face down, so the other side cannot tell who is waiting there. Win two lanes and you win the game.',
      'Zwei Seiten kämpfen um drei Bahnen. Karten kommen verdeckt ins Spiel, also weiß die andere Seite nicht, wer dort wartet. Wer zwei Bahnen gewinnt, gewinnt das Spiel.',
    ),
    how: [
      t(
        'Three actions a turn: play a card, turn one over or attack.',
        'Drei Aktionen pro Zug: Karte ausspielen, aufdecken oder angreifen.',
      ),
      t(
        'Every number has a role of its own with a special power.',
        'Jede Zahl hat eine eigene Rolle mit einer besonderen Fähigkeit.',
      ),
      t(
        'Heroes, bannermen and forts make it bigger once you know the basics.',
        'Helden, Bannerträger und Festungen machen es größer, sobald du die Grundlagen kennst.',
      ),
    ],
    like: t(
      'Hearthstone and Marvel Snap, played with a normal deck.',
      'Hearthstone und Marvel Snap, gespielt mit einem normalen Kartenspiel.',
    ),
    links: {
      bgg: bgg('boardgame/291674/duel-52'),
      site: 'https://juddmadden.com/duel52/',
      shop: {
        name: t('Printed decks', 'Gedruckte Decks'),
        url: 'https://juddmadden.com/duel52/decks.html',
      },
      rules: { en: 'https://juddmadden.com/duel52/pdf/duel52-instructions.pdf' },
      video: { en: youtube('ev7b5rEi10Q') },
      more: [
        {
          name: t('Overview of the cards', 'Kartenübersicht'),
          en: 'https://juddmadden.com/duel52/pdf/duel52-quickref.pdf',
        },
        {
          name: t('Expansion: rules', 'Erweiterung: Regeln'),
          en: 'https://juddmadden.com/duel52/pdf/duel52-hb-instructions.pdf',
        },
        {
          name: t('Expansion: cards', 'Erweiterung: Karten'),
          en: 'https://juddmadden.com/duel52/pdf/duel52-hb-quickref.pdf',
        },
      ],
    },
  }),
  crown: () => ({
    kind: t('Duel of bluff and tactics', 'Duell mit Bluff und Taktik'),
    by: t('Paul Abrahams and Sketchgoblin', 'Paul Abrahams und Sketchgoblin'),
    published: '2026',
    deck: t('52 cards and 1 Joker', '52 Karten und 1 Joker'),
    what: t(
      'Two royal houses at war. You both lay your cards in secret and turn them over at the same time. Whoever loses the Jack, the Queen and then the King loses the duel.',
      'Zwei Königshäuser im Krieg. Ihr legt beide verdeckt und deckt gleichzeitig auf. Wer erst den Buben, dann die Dame und zuletzt den König verliert, verliert das Duell.',
    ),
    how: [
      t(
        'Each card goes into attack, defence, a spell or corruption, and does something different there.',
        'Jede Karte kommt in Angriff, Abwehr, Zauber oder Verderbnis und wirkt dort anders.',
      ),
      t(
        'Weapons and armour stay and grow over the rounds.',
        'Waffen und Rüstung bleiben liegen und wachsen über die Runden.',
      ),
      t(
        'Guess what the other side is planning, and do not be predictable yourself.',
        'Errate, was die andere Seite vorhat, und sei selbst nicht berechenbar.',
      ),
    ],
    like: t(
      'Rock Paper Scissors with armour, memory and a plan.',
      'Schere, Stein, Papier mit Rüstung, Gedächtnis und Plan.',
    ),
    links: {
      bgg: bgg('boardgame/460930/regicide-crown-duels'),
      shop: BADGERS,
      rules: { en: '/rules/crown-duels.pdf' },
      video: { en: youtube('xWimWhtPvIU') },
    },
  }),
  duels: () => ({
    kind: t('Duel of heroes', 'Heldenduell'),
    by: t('Matthew Dunstan and Rory Muldoon', 'Matthew Dunstan und Rory Muldoon'),
    published: '2025',
    deck: t('Two decks of 52 cards, one for each', 'Ein Deck mit 52 Karten pro Seite'),
    what: t(
      'Two heroes meet in the arena. Your deck is your health: every hit costs you cards, and whoever runs out loses.',
      'Zwei Helden treffen sich in der Arena. Dein Deck ist dein Leben: Jeder Treffer kostet dich Karten, und ohne Karten verlierst du.',
    ),
    how: [
      t(
        'Pairs, runs and cards of one suit set off the abilities of your hero.',
        'Mit Paaren, Folgen und Karten einer Farbe löst du die Fähigkeiten deines Helden aus.',
      ),
      t(
        'The same cards also block hits, work as items or make your hero stronger.',
        'Dieselben Karten wehren auch Treffer ab, dienen als Gegenstände oder machen deinen Helden stärker.',
      ),
      t(
        'Six heroes, all different. Alone: against the computer or the Nemesis, an automaton.',
        'Sechs Helden, alle spielen sich anders. Allein: gegen den Computer oder die Nemesis, einen Automaten.',
      ),
    ],
    like: t(
      'Dice Throne, with cards instead of dice.',
      'Dice Throne, mit Karten statt mit Würfeln.',
    ),
    links: {
      bgg: bgg('boardgame/457611/52-duels'),
      // Its rules come with what they sell.
      shop: { name: 'Postmark Games', url: 'https://www.postmarkgames.com/52-duels' },
      rules: {},
      video: { en: youtube('ciIa0usT7wM') },
      more: [
        {
          name: t('Questions and answers', 'Fragen und Antworten'),
          en: bgg('thread/3631580/official-52-duels-faq'),
        },
      ],
    },
  }),
  treasure: () => ({
    kind: t('Digging puzzle', 'Grabungs-Knobelei'),
    by: 'D. Teuber',
    published: '2026',
    deck: t('52 cards and 2 Jokers', '52 Karten und 2 Joker'),
    what: t(
      'Thirteen jewels lie buried under the earth. You have thirteen spades to dig them all out, and you have to find your way back up.',
      'Unter der Erde liegen dreizehn Juwelen. Du hast dreizehn Spaten, um sie alle auszugraben, und musst danach wieder nach oben finden.',
    ),
    how: [
      t(
        'Soil is free to clear, rock costs a spade.',
        'Erde wegzuräumen ist umsonst, Fels kostet einen Spaten.',
      ),
      t(
        'You can probe, fill holes again and trade jewels for new spades.',
        'Du kannst sondieren, Löcher wieder füllen und Juwelen gegen neue Spaten tauschen.',
      ),
      t(
        'Two traps lie hidden. Do not dig into one, and do not clear too much around it.',
        'Zwei Fallen liegen versteckt. Grab keine an und räum nicht zu viel um sie herum frei.',
      ),
    ],
    like: t('Minesweeper, with a shovel and a way home.', 'Minesweeper, mit Schaufel und Heimweg.'),
    links: {
      bgg: bgg('boardgame/484436/treasure-in-spades'),
      rules: { en: '/rules/treasure-in-spades.pdf' },
      video: { en: youtube('HX8vRg5mfiA') },
    },
  }),
  capture: () => ({
    kind: t('Deck building', 'Deckbau'),
    by: 'Lucas Gentry',
    published: '2018',
    deck: t('52 cards and 2 Jokers', '52 Karten und 2 Joker'),
    what: t(
      'You begin with the weakest cards and catch stronger ones. Every beast you catch then fights for you. No noble may get away.',
      'Du beginnst mit den schwächsten Karten und fängst damit stärkere. Jedes gefangene Wesen kämpft danach für dich. Von den Adligen darf dir keiner entkommen.',
    ),
    how: [
      t(
        'You pay for a beast with cards of its suit that are at least as strong.',
        'Du bezahlst ein Wesen mit Karten seiner Farbe, die zusammen mindestens so stark sind.',
      ),
      t(
        'What you pay comes back later. Your deck gets better and better.',
        'Was du bezahlst, kommt später wieder. Dein Deck wird immer besser.',
      ),
      t(
        'If you can catch nothing, you have to give up a card for good.',
        'Kannst du nichts fangen, musst du eine Karte für immer aufgeben.',
      ),
    ],
    like: t('Dominion and other deck builders.', 'Dominion und andere Deckbauspiele.'),
    links: {
      bgg: bgg('boardgame/264566/card-capture'),
      rules: { en: '/rules/card-capture.pdf' },
      video: { en: youtube('uj-YpWIxK9Y') },
    },
  }),
  emissary: () => ({
    kind: t('Trick taking', 'Stichspiel'),
    by: 'Wilhelm Su',
    published: '2021',
    deck: t('52 cards', '52 Karten'),
    what: t(
      'You travel to eight courts and debate with their rulers. Each of them wants you to win an exact number of debates: not one more and not one less.',
      'Du reist an acht Höfe und debattierst mit den Herrschern dort. Jeder will, dass du genau eine bestimmte Zahl von Debatten gewinnst: keine mehr und keine weniger.',
    ),
    how: [
      t(
        'A debate is a trick: follow the suit if you can. The higher card or a trump wins.',
        'Eine Debatte ist ein Stich: Bediene die Farbe, wenn du kannst. Die höhere Karte oder ein Trumpf gewinnt.',
      ),
      t(
        'Look at your hand first, then choose the court that suits it.',
        'Sieh dir zuerst deine Hand an und wähle dann den Hof, der dazu passt.',
      ),
      t(
        'Advisors help you to draw, discard or swap.',
        'Berater helfen dir beim Ziehen, Abwerfen und Tauschen.',
      ),
    ],
    like: t(
      'Wizard or Skat. For Northwood! grew out of this very game.',
      'Wizard oder Skat. Aus genau diesem Spiel ist später For Northwood! entstanden.',
    ),
    links: {
      bgg: bgg('boardgame/358078/the-emissary'),
      rules: { en: isaludo(48) },
      video: { en: youtube('rt9G6ZpTL10') },
    },
  }),
  dead: () => ({
    kind: t('Puzzle and defence', 'Knobeln und Verteidigen'),
    by: 'Wilhelm Su',
    published: '2021',
    deck: t('52 cards and up to 2 Jokers', '52 Karten und bis zu 2 Joker'),
    what: t(
      'Your cabin is surrounded by twelve zombies. Shoot them all before your cards run out.',
      'Zwölf Zombies haben deine Hütte umstellt. Erledige sie alle, bevor dir die Karten ausgehen.',
    ),
    how: [
      t(
        'You lay cards on nine piles. The colour decides whether the next one has to be higher or lower.',
        'Du legst Karten auf neun Stapel. Rot oder Schwarz bestimmt, ob die nächste höher oder niedriger sein muss.',
      ),
      t(
        'The card you lay does not shoot. The other two in its line do.',
        'Nicht die gelegte Karte schießt, sondern die beiden anderen in ihrer Linie.',
      ),
      t(
        'So every card is a small puzzle: where does it fit, and who gets hit?',
        'So ist jede Karte ein kleines Rätsel: Wo passt sie hin, und wer wird getroffen?',
      ),
    ],
    like: t(
      'Gridcannon by Tom Francis, on which it is based.',
      'Gridcannon von Tom Francis, auf dem es beruht.',
    ),
    links: {
      bgg: bgg('boardgame/385582/dead-center'),
      rules: { en: isaludo(20) },
      video: { en: youtube('D67MZHNRJ9Y') },
    },
  }),
  collapsi: () => ({
    kind: t('Abstract game of moves', 'Abstraktes Laufspiel'),
    by: 'Mark S. Ball',
    published: t('June 7, 2025', '7. Juni 2025'),
    version: t('Version 1.3.1, July 9, 2025', 'Version 1.3.1 vom 9. Juli 2025'),
    deck: t(
      '16 cards, on the big board 36 from two decks',
      '16 Karten, auf dem großen Brett 36 aus zwei Decks',
    ),
    what: t(
      'You hop over a board of cards, and every card you leave falls down. Whoever cannot move any more has lost.',
      'Ihr zieht über ein Brett aus Karten, und jede Karte, die ihr verlasst, stürzt ein. Wer nicht mehr ziehen kann, hat verloren.',
    ),
    how: [
      t(
        'The number below you is exactly how many steps you take.',
        'Die Zahl unter dir sagt genau, wie viele Schritte du gehst.',
      ),
      t(
        'Walk off one edge and you come back in on the other side.',
        'Gehst du an einem Rand hinaus, kommst du gegenüber wieder herein.',
      ),
      t(
        'Two minutes to learn, and nothing depends on luck once the board lies there.',
        'In zwei Minuten gelernt, und sobald das Brett liegt, zählt kein Glück mehr.',
      ),
    ],
    like: t('Hey, That’s My Fish!', 'Packeis am Pol.'),
    links: {
      bgg: bgg('boardgame/447899/collapsi'),
      site: 'https://riffleshuffleandroll.itch.io/collapsi',
      rules: { en: '/rules/collapsi.pdf' },
      video: { en: youtube('6vYEHdjlw3g') },
      more: [
        {
          name: t(
            'Video on the “Sliding stones” variant',
            'Erklärvideo zur Variante „Rutschende Steine“',
          ),
          en: youtube('Qu0ENQbLTjQ'),
        },
      ],
    },
  }),
}
