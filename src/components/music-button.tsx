import { Music, SkipForward, VolumeX } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { nextTrack, toggleMusic, TRACKS, useTrack, type Scene } from '#/lib/music'
import { useProfile } from '#/lib/profile'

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
      {on ? <Music className="size-6" /> : <VolumeX className="size-6 opacity-80" />}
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
        {on ? <Music /> : <VolumeX />}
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
