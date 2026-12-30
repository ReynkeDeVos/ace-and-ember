import type { Cue, Sound } from '#/games/cues'

import { getProfile, updateProfile } from './profile'

const file = (name: string) => `/sfx/${name}.mp3`
/** A card never slides twice in the same way. */
const FILES: Record<Sound, string[]> = {
  slide: [file('slide-1'), file('slide-2'), file('slide-3')],
  deal: [file('deal')],
  turn: [file('turn')],
  strike: [file('strike')],
  hit: [file('hit')],
  fall: [file('fall')],
  block: [file('block')],
  coins: [file('coins')],
  drink: [file('drink')],
  trap: [file('trap')],
  win: [file('win')],
  lose: [file('lose')],
}
/** The recordings, so the credits page can name them. */
export const SOUND_SOURCES = [
  {
    title: 'Casino Audio',
    artist: 'Kenney',
    source: 'https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips',
  },
  {
    title: 'RPG Audio',
    artist: 'Kenney',
    source: 'https://opengameart.org/content/50-rpg-sound-effects',
  },
  {
    title: '100 CC0 SFX',
    artist: 'rubberduck',
    source: 'https://opengameart.org/content/100-cc0-sfx',
  },
]

let context: AudioContext | null = null
const loaded = new Map<string, AudioBuffer>()

async function load(target: AudioContext, url: string) {
  try {
    const response = await fetch(url)
    if (response.ok) loaded.set(url, await target.decodeAudioData(await response.arrayBuffer()))
  } catch {
    // A missing sound is no reason to disturb the game.
  }
}

/** Browsers only allow sound that begins with a touch. A phone call or a locked screen ends it. */
function unlock() {
  if (!getProfile().sounds) return
  if (!context) {
    context = new AudioContext()
    for (const url of Object.values(FILES).flat()) void load(context, url)
  }
  if (context.state !== 'running') context.resume().catch(() => undefined)
}

export function startSound() {
  document.addEventListener('pointerup', unlock)
  document.addEventListener('keydown', unlock)
  return () => {
    document.removeEventListener('pointerup', unlock)
    document.removeEventListener('keydown', unlock)
  }
}

function beatInSeconds() {
  const beat = getComputedStyle(document.documentElement).getPropertyValue('--beat').trim()
  const value = Number.parseFloat(beat) || 0
  return beat.endsWith('ms') ? value / 1000 : value
}

export function playCues(cues: Cue[]) {
  if (context?.state !== 'running' || !getProfile().sounds) return
  if (document.visibilityState === 'hidden') return
  const beat = beatInSeconds()
  for (const [sound, at] of cues) {
    const files = FILES[sound]
    const buffer = loaded.get(files[Math.floor(Math.random() * files.length)] ?? '')
    if (!buffer) continue
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(context.destination)
    source.start(context.currentTime + at * beat)
  }
}

export function toggleSounds() {
  updateProfile({ sounds: !getProfile().sounds })
}
