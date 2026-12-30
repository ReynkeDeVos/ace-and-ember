import { Music, SkipForward, Volume2, VolumeX } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { nextTrack, toggleMusic, TRACKS, useTrack, type Scene } from '#/lib/music'
import { useProfile } from '#/lib/profile'
import { toggleSounds } from '#/lib/sound'

/** A speaker would promise silence, but the cards have their own switch. */
function MusicOff({ className }: { className?: string }) {
  return (
    <span className="relative inline-flex opacity-80 after:absolute after:inset-x-0 after:top-1/2 after:h-0.5 after:-rotate-45 after:rounded-full after:bg-current">
      <Music className={className} />
    </span>
  )
}

export function MusicButton() {
  const on = useProfile()?.music ?? false
  return (
    <Button
      variant="bare"
      size="icon"
      aria-pressed={on}
      aria-label={on ? 'Turn music off' : 'Turn music on'}
      onClick={toggleMusic}
    >
      {on ? <Music className="size-6" /> : <MusicOff className="size-6" />}
    </Button>
  )
}

/** The music part of a game's menu: on or off, and the next track. */
export function MusicSettings({ scene }: { scene: Scene }) {
  const on = useProfile()?.music ?? false
  const track = useTrack()
  return (
    <div className="flex gap-3">
      <Button variant="quiet" className="flex-1" onClick={toggleMusic}>
        {on ? <Music /> : <MusicOff />}
        {on ? `Playing: ${track?.title ?? TRACKS[scene][0]?.title}` : 'Turn music on'}
      </Button>
      {on && TRACKS[scene].length > 1 && (
        <Button variant="quiet" size="icon" aria-label="Next track" onClick={nextTrack}>
          <SkipForward />
        </Button>
      )}
    </div>
  )
}

export function SoundSettings() {
  const on = useProfile()?.sounds ?? true
  return (
    <Button variant="quiet" onClick={toggleSounds}>
      {on ? <Volume2 /> : <VolumeX />}
      {on ? 'Turn card sounds off' : 'Turn card sounds on'}
    </Button>
  )
}
