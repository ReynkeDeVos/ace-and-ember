import type { Cue, Sound } from '#/games/cues'

import { beatLength } from './beat'
import { getProfile, updateProfile } from './profile'

const file = (name: string) => `/sfx/${name}.mp3`
/** A card never slides twice in the same way. */
export const FILES: Record<Sound, string[]> = {
  slide: [file('slide-1'), file('slide-2'), file('slide-3')],
  shuffle: [file('shuffle')],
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
  step: [file('step')],
  sink: [file('sink')],
  foot: [file('foot-1'), file('foot-2'), file('foot-3')],
  stones: [file('stones')],
  knock: [file('knock')],
  bell: [file('bell')],
  book: [file('book')],
  page: [file('page')],
  creak: [file('creak')],
  spell: [file('spell')],
  glass: [file('glass')],
  blade: [file('blade')],
  cloth: [file('cloth')],
  bomb: [file('bomb')],
}
/**
 * How much of each recording is played, so that they sit at the right height beside each other: what
 * happens all the time is soft, a hit is loud. Measured as the loudest tenth of a second (BS.1770).
 */
const LEVELS: Record<Sound, number> = {
  slide: 0.85,
  shuffle: 1.29,
  turn: 1.35,
  strike: 0.8,
  hit: 0.8,
  fall: 0.46,
  block: 1.38,
  coins: 1.26,
  drink: 0.56,
  trap: 0.9,
  win: 1.07,
  lose: 0.68,
  step: 0.36,
  sink: 0.26,
  foot: 0.6,
  stones: 0.81,
  knock: 0.54,
  bell: 0.43,
  book: 0.87,
  page: 0.81,
  creak: 0.29,
  spell: 0.36,
  glass: 0.43,
  blade: 0.48,
  cloth: 1.01,
  bomb: 1.3,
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
  {
    title: '80 CC0 RPG SFX',
    artist: 'rubberduck',
    source: 'https://opengameart.org/content/80-cc0-rpg-sfx',
  },
  {
    title: '40 CC0 water / splash / slime SFX',
    artist: 'rubberduck',
    source: 'https://opengameart.org/content/40-cc0-water-splash-slime-sfx',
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

/** When each sound began last. Two at the same moment would only be one that is too loud. */
const begun = new Map<Sound, number>()

/** Everything that is planned or sounds right now. */
const planned = new Map<AudioBufferSourceNode, number>()
/** What sounds already may end by itself. */
function silence(sources: Iterable<AudioBufferSourceNode>) {
  for (const source of sources) {
    if ((planned.get(source) ?? 0) <= source.context.currentTime) continue
    source.stop()
    planned.delete(source)
  }
}
/** The table is left, so nothing more is heard of it. */
export const hushAll = () => silence(planned.keys())

/** Returns how to silence what has not been heard yet. */
export function playCues(cues: Cue[]): () => void {
  const sources: AudioBufferSourceNode[] = []
  const hush = () => silence(sources)
  if (context?.state !== 'running' || !getProfile().sounds) return hush
  if (document.visibilityState === 'hidden') return hush
  const beat = beatLength() / 1000
  for (const [sound, at, pitch = 0] of cues) {
    const files = FILES[sound]
    const buffer = loaded.get(files[Math.floor(Math.random() * files.length)] ?? '')
    if (!buffer) continue
    const start = context.currentTime + at * beat
    if (Math.abs(start - (begun.get(sound) ?? -1)) < 0.04) continue
    begun.set(sound, start)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = 2 ** (pitch / 12)
    const level = context.createGain()
    level.gain.value = LEVELS[sound]
    source.connect(level).connect(context.destination)
    source.start(start)
    sources.push(source)
    planned.set(source, start)
    source.addEventListener('ended', () => planned.delete(source))
  }
  return hush
}

export function toggleSounds() {
  updateProfile({ sounds: !getProfile().sounds })
}
