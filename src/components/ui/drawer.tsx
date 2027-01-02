import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer'
import type { ReactNode } from 'react'

import { PaperEdge } from '#/components/paper-edge'
import type { GameId } from '#/games/catalog'

export const Drawer = DrawerPrimitive.Root
export const DrawerTrigger = DrawerPrimitive.Trigger
export const DrawerClose = DrawerPrimitive.Close

export function DrawerContent({
  title,
  description,
  children,
  footer,
  game,
  container,
}: {
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  /** On a page with many games: the one whose colours it takes. */
  game?: GameId
  /** Where it is drawn. Nothing outside an open modal can be seen or touched. */
  container?: HTMLElement | null
}) {
  return (
    <DrawerPrimitive.Portal container={container ?? undefined}>
      <DrawerPrimitive.Backdrop className="fixed inset-0 z-40 min-h-dvh bg-black/60 opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0" />
      <DrawerPrimitive.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
        <DrawerPrimitive.Popup
          data-game={game}
          className="relative flex max-h-[85dvh] w-full max-w-lg translate-y-(--drawer-swipe-movement-y) flex-col bg-panel text-left text-paper transition-transform duration-350 ease-paper outline-none data-ending-style:translate-y-full data-nested-drawer-open:brightness-40 data-starting-style:translate-y-full data-swiping:duration-0"
        >
          <PaperEdge className="absolute inset-x-0 bottom-full text-panel" />
          <div className="mx-auto mt-1 h-1.5 w-14 shrink-0 rounded-full bg-paper/35" />
          <DrawerPrimitive.Content className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-4 pb-5 wrap-anywhere">
            <DrawerPrimitive.Title className="text-4xl leading-tight short:text-3xl">
              {title}
            </DrawerPrimitive.Title>
            {description && (
              <DrawerPrimitive.Description className="mt-2 text-lg text-pretty text-paper">
                {description}
              </DrawerPrimitive.Description>
            )}
            {children}
          </DrawerPrimitive.Content>
          {footer && (
            <div className="grid shrink-0 auto-cols-fr grid-flow-col gap-3 bg-ground/60 px-5 pt-3 pb-safe max-sm:*:px-2">
              {footer}
            </div>
          )}
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPrimitive.Portal>
  )
}
