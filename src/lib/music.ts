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
/**
 * The music keeps the pace of the game: room to think in Regicide, a brisk threat in Scoundrel, drums
 * that push on in Loot the Loop. All tracks are CC0. They are credited on the credits page anyway.
 */
export const TRACKS: Record<Scene, Track[]> = {
  home: [track('home-inn', 'The Old Tower Inn', 'RandomMind', 'medieval-the-old-tower-inn')],
  regicide: [
    track('regicide-exploration', 'Exploration', 'RandomMind', 'medieval-exploration'),
    track('regicide-bard', 'The Bard’s Tale', 'RandomMind', 'medieval-the-bards-tale'),
    track(
      'regicide-dowland',
      'If My Complaints Could Passions Move',
      'John Dowland, rendered by Of Far Different Nature',
      'historic-renaissance-music-from-1597-if-my-complaints-could-passions-move-by-john-dowland',
    ),
  ],
  scoundrel: [
    track('scoundrel-pursuit', 'Vicegrip of Pursuit', 'Sudocolon', 'pursuit'),
    track('scoundrel-battle', 'Battle', 'RandomMind', 'medieval-battle'),
    track('scoundrel-hunt', 'The Hunt', 'Sudocolon', 'the-hunt'),
  ],
  loop: [
    track(
      'loop-darbuka',
      'Blow the Day with a Darbuka',
      'glitchart and Adiutorium',
      'blow-the-day-with-a-darbuka-chase-adiutorium-remixed',
    ),
    track('loop-bamboo', 'Bamboo Blitz', 'Tsorthan Grove', 'bamboo-blitz'),
    track('loop-desert', 'Desert Chase', 'Spring Spring', 'desert-chase-unfinished'),
    track('loop-jungle', 'Revenge of the Jungle', 'oglsdl', 'revenge-of-the-jungle'),
  ],
}

let audio: HTMLAudioElement | null = null
let scene: Scene = 'home'
let index = 0
let playing: Track | null = null
const listeners = new Set<() => void>()

function player() {
  if (!audio) {
    audio = new Audio()
    audio.volume = 0.6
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
  if (getProfile().music && document.visibilityState === 'visible' && player().paused) start()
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
