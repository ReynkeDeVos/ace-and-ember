import { useState, type ComponentProps } from 'react'

import { CardFace } from '#/components/card-face'
import { Button } from '#/components/ui/button'
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from '#/components/ui/drawer'
import { cardName, FIVE_SUITS } from '#/games/cards'
import { card, type HelperSuits, type InfernoCard } from '#/games/inferno'
import { t } from '#/lib/language'

/** A card to choose in a drawer. Nothing there moves with the cards on the table. */
const Pick = ({
  card: shown,
  ...button
}: Omit<ComponentProps<'button'>, 'className' | 'children'> & { card: InfernoCard }) => (
  <button
    {...button}
    type="button"
    aria-label={shown.rank === 0 ? t('Jester', 'Narr') : cardName(shown)}
    className="aspect-[5/7] min-w-[44px] rounded-card opacity-45 outline-offset-1 transition-opacity hover:opacity-80 aria-pressed:opacity-100 aria-pressed:outline-3 aria-pressed:outline-light short:aspect-square"
  >
    <CardFace card={shown} game="inferno" />
  </button>
)

/** Two numbers never share a suit, so a suit that is taken changes places with the old one. */
export function withSuit(suits: HelperSuits, i: number, suit: HelperSuits[number]): HelperSuits {
  const old = suits[i]!
  return suits.map((other, n) => (n === i ? suit : other === suit ? old : other))
}

/** Alone: which five helpers lie beside the table. The cards are dealt again for them. */
export function HelperChoice({
  suits,
  onDeal,
}: {
  suits: HelperSuits
  /** Null leaves the helpers to chance, now and in the next games. */
  onDeal: (suits: HelperSuits | null) => void
}) {
  const [chosen, setChosen] = useState(suits)
  return (
    <Drawer onOpenChange={(open) => open && setChosen(suits)}>
      <DrawerTrigger
        render={<Button variant="quiet">{t('Choose helpers', 'Helfer wählen')}</Button>}
      />
      <DrawerContent
        title={t('Choose your helpers', 'Such dir deine Helfer aus')}
        description={t(
          'One of each number, all of different suits.',
          'Einer je Zahl, alle mit anderer Farbe.',
        )}
        footer={
          <>
            <DrawerClose
              render={
                <Button variant="quiet" onClick={() => onDeal(null)}>
                  {t('Random', 'Zufällig')}
                </Button>
              }
            />
            <DrawerClose
              render={
                <Button onClick={() => onDeal(chosen)}>{t('Deal again', 'Neu austeilen')}</Button>
              }
            />
          </>
        }
      >
        <div className="mx-auto mt-4 grid max-w-80 gap-2">
          {chosen.map((own, i) => (
            <div
              // The place is the number of the helper.
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              role="group"
              aria-label={t(`Helper ${i + 2}`, `Helfer ${i + 2}`)}
              className="grid grid-cols-5 gap-2"
            >
              {FIVE_SUITS.map((suit) => (
                <Pick
                  key={suit}
                  card={card(i + 2, suit)}
                  aria-pressed={suit === own}
                  onClick={() => setChosen(withSuit(chosen, i, suit))}
                />
              ))}
            </div>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

/** The order of the cards that a mage leaves is free. Only the top one can matter. */
export function TopChoice({
  cards,
  top,
  fed,
  onChoose,
}: {
  cards: readonly InfernoCard[]
  top: InfernoCard
  /** Whether the enemy takes it at once. */
  fed: boolean
  onChoose: (card: InfernoCard) => void
}) {
  return (
    <Drawer>
      <DrawerTrigger
        render={
          <Button variant="quiet">
            {fed ? t('Give another', 'Andere geben') : t('Order the rest', 'Rest ordnen')}
          </Button>
        }
      />
      <DrawerContent
        title={
          fed
            ? t('Which card does the enemy take?', 'Welche Karte bekommt der Gegner?')
            : t('Which card goes on top?', 'Welche Karte kommt nach oben?')
        }
        description={
          fed
            ? t(
                'You block the whole hit, so it takes the top one of the cards you leave.',
                'Du wehrst den ganzen Treffer ab. Darum nimmt er die oberste der übrigen Karten.',
              )
            : t(
                'The rest goes on the discard pile. Later an enemy may take its top card.',
                'Der Rest kommt auf die Ablage. Deren oberste Karte kann später ein Gegner bekommen.',
              )
        }
      >
        <div className="mx-auto mt-4 grid max-w-80 grid-cols-5 gap-2">
          {cards.map((other) => (
            <DrawerClose
              key={other.id}
              render={
                <Pick card={other} aria-pressed={other === top} onClick={() => onChoose(other)} />
              }
            />
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
