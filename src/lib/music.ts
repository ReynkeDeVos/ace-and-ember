import { useSyncExternalStore } from 'react'

import type { GameId } from '#/games/catalog'

import { getProfile, updateProfile, useProfile } from './profile'

export type Scene = GameId | 'home'

export interface Track {
  file: string
  title: string
  artist: string
  source: string
}
const track = (file: string, title: string, artist: string, page: string): Track => ({
  file: `/music/${file}.mp3`,
  title,
  artist,
  source: `https://opengameart.org/content/${page}`,
})
const INN = track('home-inn', 'The Old Tower Inn', 'RandomMind', 'medieval-the-old-tower-inn')
const EXPLORATION = track(
  'regicide-exploration',
  'Exploration',
  'RandomMind',
  'medieval-exploration',
)
const BARD = track('regicide-bard', 'The Bard’s Tale', 'RandomMind', 'medieval-the-bards-tale')
const FEAST = track('regicide-feast', 'King’s Feast', 'RandomMind', 'medieval-kings-feast')
const PURSUIT = track('scoundrel-pursuit', 'Vicegrip of Pursuit', 'Sudocolon', 'pursuit')
const AUTUMN = track('scoundrel-autumn', 'Medieval Autumn', 'Eldritch Grim', 'medieval-autumn')
const BATTLE = track('scoundrel-battle', 'Battle', 'RandomMind', 'medieval-battle')
const BAMBOO = track('loop-bamboo', 'Bamboo Blitz', 'Tsorthan Grove', 'bamboo-blitz')
const KRAKATOA = track('loop-krakatoa', 'Krakatoa', 'Kistol', 'krakatoa')
/** Made for this site, so it has no page of its own. */
const ASH: Track = {
  file: '/music/inferno-ash.mp3',
  title: 'Beneath the Ash',
  artist: 'Ace & Ember, OpenAI Sound',
  source: '/music/inferno-ash.mp3',
}
const JUNGLE = track('loop-battle', 'Jungle Battle Loop', 'omfgdude', 'jungle-battle-loop')

/**
 * The music keeps the pace of the game: room to think in Regicide, a brisk threat in Scoundrel, drums
 * that push on in Loot the Loop. All tracks but the one made for Inferno are CC0. They are credited on the credits page anyway.
 */
export const TRACKS: Record<Scene, Track[]> = {
  home: [INN],
  regicide: [EXPLORATION, BARD, FEAST],
  inferno: [ASH, BATTLE, EXPLORATION],
  scoundrel: [PURSUIT, AUTUMN, BATTLE],
  loop: [BAMBOO, KRAKATOA, JUNGLE],
  gin: [BARD, INN],
  cuttle: [AUTUMN, EXPLORATION],
  duel52: [BATTLE, JUNGLE],
  crown: [FEAST, PURSUIT],
  duels: [BATTLE, FEAST],
  treasure: [KRAKATOA, BAMBOO],
  capture: [JUNGLE, AUTUMN],
  emissary: [EXPLORATION, FEAST],
  dead: [PURSUIT, AUTUMN],
  collapsi: [BAMBOO, INN],
}

let audio: HTMLAudioElement | null = null
let scene: Scene = 'home'
let index = 0
let playing: Track | null = null
/** When the track was last asked for. */
let asked = 0
/** After a defeat the music is silent until the next game. */
let hushed = false
/** Browsers refuse sound before the first touch, although the music is turned on. */
let blocked = true
/** Only the last try to play decides whether the music is blocked. */
let tries = 0
let fade: ReturnType<typeof setInterval> | undefined
const VOLUME = 0.6
const listeners = new Set<() => void>()

function player() {
  if (!audio) {
    audio = new Audio()
    audio.volume = VOLUME
    audio.addEventListener('ended', () => {
      index += 1
      start()
    })
  }
  return audio
}

/**
 * A track that did not load is asked for again once there is a connection, but not with every touch:
 * the file can be missing, and on a train the connection can lead nowhere.
 */
const hasFailed = () => !!audio?.error && navigator.onLine && Date.now() - asked > 10_000

function start() {
  const list = TRACKS[scene]
  const next = list[index % list.length]
  if (!next) return
  const element = player()
  if (playing !== next || hasFailed()) {
    element.src = next.file
    asked = Date.now()
  } else if (element.ended) element.currentTime = 0
  playing = next
  tries += 1
  const own = tries
  element
    .play()
    .then(() => own === tries && setBlocked(false))
    .catch((error: unknown) => {
      // The next touch tries again.
      if (own === tries && error instanceof DOMException && error.name === 'NotAllowedError')
        setBlocked(true)
    })
  for (const listener of listeners) listener()
}

function setBlocked(next: boolean) {
  if (blocked === next) return
  blocked = next
  for (const listener of listeners) listener()
}

export function setScene(next: Scene) {
  if (scene === next && playing) return
  scene = next
  index = 0
  if (getProfile().music) start()
}

export function toggleMusic() {
  // The button shows silence then, so it turns the music on.
  const music = blocked || !getProfile().music
  if (music !== getProfile().music) updateProfile({ music })
  // The button answers at once, also while a slow network still loads the track.
  setBlocked(false)
  if (music) {
    endHush()
    start()
  } else {
    tries += 1
    player().pause()
  }
}

export function nextTrack() {
  index += 1
  endHush()
  start()
}

function resume() {
  if (hushed) return
  if (!getProfile().music || document.visibilityState !== 'visible') return
  if (player().paused || hasFailed()) start()
}

export function hushMusic() {
  hushed = true
  let left = 10
  clearInterval(fade)
  // iPhones ignore the volume, so the end does not depend on it.
  fade = setInterval(() => {
    left -= 1
    if (audio) audio.volume = (VOLUME * left) / 10
    if (left > 0) return
    clearInterval(fade)
    audio?.pause()
  }, 70)
}

/** Whoever presses a button wants to hear something, also after a defeat. */
function endHush() {
  hushed = false
  clearInterval(fade)
  if (audio) audio.volume = VOLUME
}

export function wakeMusic() {
  if (!hushed) return
  endHush()
  resume()
}

function onVisibility() {
  if (document.visibilityState === 'hidden') audio?.pause()
  else resume()
}
function onTouch({ target }: Event) {
  // Its button decides by itself. Otherwise one tap would turn the music on and off again.
  if (!(target instanceof Element && target.closest('[data-music]'))) resume()
}
const TOUCHES = ['pointerup', 'click', 'keydown']
/** Resumes after the first touch and pauses while the phone is locked. */
export function startMusic() {
  for (const touch of TOUCHES) document.addEventListener(touch, onTouch)
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    for (const touch of TOUCHES) document.removeEventListener(touch, onTouch)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}

function listen(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export const useTrack = () =>
  useSyncExternalStore(
    listen,
    () => playing,
    () => null,
  )
/** Whether the music is turned on and the browser lets it play. */
export function useMusicOn(): boolean {
  const silent = useSyncExternalStore(
    listen,
    () => blocked,
    () => false,
  )
  return (useProfile()?.music ?? false) && !silent
}
