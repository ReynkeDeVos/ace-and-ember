import { cn } from 'cn'
import type { ComponentProps } from 'react'

import type { AnySuit } from '#/games/cards'

const PATHS: Record<AnySuit, string> = {
  stars: 'M12 1 15.3 8.1 23.5 9 17.5 14.5 19.1 22.5 12 18.5 4.9 22.5 6.5 14.5.5 9 8.7 8.1z',
  hearts:
    'M12 21.6 3.1 12.4C.6 9.7 1.2 5.300 4.500 3.600 7.300 2.200 10.500 3.300 12 6.200c1.500-2.900 4.700-4 7.500-2.600 3.300 1.700 3.900 6.100 1.400 8.800z',
  diamonds: 'M12 1.500 20.300 12 12 22.500 3.700 12z',
  spades:
    'M12 1.500c2.300 3.900 9 7.200 9 12.200 0 4.300-5.200 5.600-7.700 2.600.3 2.300 1 4.200 2.700 6.200H8c1.700-2 2.400-3.900 2.700-6.200-2.500 3-7.700 1.700-7.700-2.600 0-5 6.700-8.300 9-12.200z',
  clubs:
    'M12 1.500c2.900 0 5 2.200 5 4.900 0 1.300-.5 2.500-1.300 3.300 3.500-1 6.800 1.300 6.800 4.600 0 2.700-2.200 4.700-4.900 4.700-1.900 0-3.500-1-4.300-2.500.3 2.200 1.100 4.100 2.700 6H8c1.600-1.900 2.400-3.800 2.700-6-.8 1.500-2.400 2.500-4.300 2.500-2.700 0-4.900-2-4.900-4.700 0-3.300 3.300-5.600 6.800-4.600A4.700 4.700 0 0 1 7 6.400c0-2.700 2.100-4.900 5-4.900z',
}

export const SUIT_INK: Record<AnySuit, string> = {
  stars: 'text-suit-stars',
  clubs: 'text-suit-clubs',
  diamonds: 'text-suit-diamonds',
  hearts: 'text-suit-hearts',
  spades: 'text-suit-spades',
}
export const SUIT_GLOW: Record<AnySuit, string> = {
  stars: 'text-glow-stars',
  clubs: 'text-glow-clubs',
  diamonds: 'text-glow-diamonds',
  hearts: 'text-glow-hearts',
  spades: 'text-glow-spades',
}

export function SuitShape({ suit, className, ...rest }: { suit: AnySuit } & ComponentProps<'svg'>) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn('aspect-square shrink-0', className)}
      {...rest}
    >
      <path fill="currentColor" d={PATHS[suit]} />
    </svg>
  )
}
