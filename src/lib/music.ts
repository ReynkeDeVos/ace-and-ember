import { useSyncExternalStore } from 'react'

import type { GameId } from '#/games/catalog'

import { getProfile, updateProfile } from './profile'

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
const JUNGLE = track('loop-battle', 'Jungle Battle Loop', 'omfgdude', 'jungle-battle-loop')

/**
 * The music keeps the pace of the game: room to think in Regicide, a brisk threat in Scoundrel, drums
 * that push on in Loot the Loop. All tracks are CC0. They are credited on the credits page anyway.
 */
export const TRACKS: Record<Scene, Track[]> = {
  home: [INN],
  regicide: [EXPLORATION, BARD, FEAST],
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
/** After a defeat the music is silent until the next game. */
let hushed = false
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

function start() {
  const list = TRACKS[scene]
  const next = list[index % list.length]
  if (!next) return
  const element = player()
  if (playing !== next) element.src = next.file
  else if (element.ended) element.currentTime = 0
  playing = next
  // Browsers refuse sound before the first touch. The next touch tries again.
  element.play().catch(() => undefined)
  for (const listener of listeners) listener()
}

export function setScene(next: Scene) {
  if (scene === next && playing) return
  scene = next
  index = 0
  if (getProfile().music) start()
}

export function toggleMusic() {
  const music = !getProfile().music
  updateProfile({ music })
  if (music) start()
  else player().pause()
}

export function nextTrack() {
  index += 1
  start()
}

function resume() {
  if (hushed) return
  if (getProfile().music && document.visibilityState === 'visible' && player().paused) start()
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

export function wakeMusic() {
  if (!hushed) return
  hushed = false
  clearInterval(fade)
  if (audio) audio.volume = VOLUME
  resume()
}

/** Resumes after the first touch and pauses while the phone is locked. */
export function startMusic() {
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') audio?.pause()
    else resume()
  }
  document.addEventListener('pointerup', resume)
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    document.removeEventListener('pointerup', resume)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}

export const useTrack = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => playing,
    () => null,
  )
