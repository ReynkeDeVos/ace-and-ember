import { chromium, type Browser, type Page } from 'playwright-core'
import { preview, type PreviewServer } from 'vite'
import { afterAll, beforeAll, describe, test } from 'vitest'

import { GAMES, isSolo, type GameId } from '#/games/catalog'

/** The smallest phone that matters, moving, and a tablet upright with a play mat, kept still. */
const SCREENS = {
  phone: { viewport: { width: 375, height: 600 }, reducedMotion: 'no-preference' },
  tablet: { viewport: { width: 820, height: 1180 }, reducedMotion: 'reduce' },
} as const

let server: PreviewServer
let browser: Browser
beforeAll(async () => {
  server = await preview({ preview: { port: 4317 }, logLevel: 'error' })
  browser = await chromium.launch({ channel: 'chrome' })
})
afterAll(async () => {
  await browser.close()
  await server.close()
})

/** Every game is dealt alike each time. Runs in the page before everything else. */
function dealAlike() {
  let seed = 7
  const next = () => (seed = (Math.imul(seed, 48_271) >>> 0) % 2_147_483_647)
  Math.random = () => next() / 2_147_483_647
  crypto.getRandomValues = (list) => {
    if (list instanceof Int32Array) list[0] = next()
    return list
  }
  // 52 Duels asks for a password, which only the server knows.
  localStorage.setItem('ace-and-ember:unlocked', '1')
}

/** What no table may ever show. Runs in the page. */
function flaws() {
  const found: string[] = []
  const words = document.body.innerText
  for (const odd of ['undefined', 'NaN', '[object', 'null'])
    if (words.includes(odd)) found.push(`The words hold “${odd}”.`)
  for (const image of document.images)
    if (image.complete && image.naturalWidth === 0 && image.currentSrc)
      found.push(`There is no picture ${image.currentSrc}.`)
  for (const button of document.querySelectorAll('button:enabled')) {
    const { left, right, top, bottom, width } = button.getBoundingClientRect()
    if (button.closest('[role=dialog]') || width === 0) continue
    if (left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1)
      found.push(`“${button.ariaLabel ?? button.textContent}” reaches out of the screen.`)
  }
  return found
}

/**
 * Taps anything that can be tapped, like somebody who never read the rules. Every move is saved on the
 * phone, so that tells how many there were.
 */
/* oxlint-disable no-await-in-loop -- one tap after the other */
async function play(page: Page) {
  const saved = () => page.evaluate(() => JSON.stringify(localStorage))
  let seed = 3
  let last = await saved()
  let moves = 0
  const found = new Set<string>()
  for (let taps = 0; taps < 80 && moves < 6; taps++) {
    const dialog = page.locator('[role=dialog]:not([data-ending-style])')
    const place = (await dialog.count()) > 0 ? dialog.last() : page.locator('body')
    // Most games ask for a card first, and then for the button below that plays it. A switch there is
    // an option, and no move.
    const panel = place.locator(
      'section:has(> div > [aria-live]) button:enabled:not([aria-pressed])',
    )
    const buttons =
      taps % 2 === 1 && (await panel.count()) > 0
        ? panel
        : place.locator('button:enabled:not(header *, section:has(> div > [aria-live]) *)')
    const count = await buttons.count()
    seed = (seed * 48_271) % 2_147_483_647
    // While cards move or the computer plays, a tap can miss. The next one will not.
    if (count > 0)
      await buttons
        .nth(seed % count)
        .tap({ timeout: 1000 })
        .catch(() => undefined)
    await page.waitForTimeout(150)
    for (const flaw of await page.evaluate(flaws)) found.add(flaw)
    const now = await saved()
    if (now === last) continue
    last = now
    moves += 1
    if (await page.locator('#ending').count()) break
  }
  return { moves, found: [...found] }
}
/* oxlint-enable no-await-in-loop */

const addressOf = (game: GameId) => (isSolo(game) ? `/${game}` : `/computer/${game}`)

describe.each(Object.entries(SCREENS))('%s', (_, screen) => {
  test.concurrent.for(GAMES)('%s can be played', async (game, { expect }) => {
    const context = await browser.newContext({
      ...screen,
      baseURL: server.resolvedUrls!.local[0]!,
      locale: 'en',
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
    })
    const page = await context.newPage()
    const problems: string[] = []
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('console', (line) => {
      if (['error', 'warning'].includes(line.type())) problems.push(line.text())
    })
    await page.addInitScript(dealAlike)
    await page.goto(addressOf(game))
    await page.locator('header h1').waitFor()
    if (!isSolo(game)) {
      const deal = page.getByRole('button', { name: 'Deal the cards' })
      await deal.tap()
      await deal.waitFor({ state: 'hidden' })
    }
    await page.locator('button:enabled:not(header *)').first().waitFor()
    await page.waitForTimeout(1500)
    expect(await page.evaluate(flaws), 'at the start').toEqual([])
    const { moves, found } = await play(page)
    expect([...problems, ...found]).toEqual([])
    expect(moves, 'moves').toBeGreaterThan(2)
    await context.close()
  })
})
