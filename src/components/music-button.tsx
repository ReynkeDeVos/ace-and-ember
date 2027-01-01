import { Music, SkipForward, Volume2, VolumeX } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { t } from '#/lib/language'
import { nextTrack, toggleMusic, TRACKS, useMusicOn, useTrack, type Scene } from '#/lib/music'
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
  const on = useMusicOn()
  return (
    <Button
      variant="bare"
      size="icon"
      data-music=""
      aria-pressed={on}
      aria-label={t('Music', 'Musik')}
      title={
        on ? t('Turn music off', 'Musik ausschalten') : t('Turn music on', 'Musik einschalten')
      }
      onClick={toggleMusic}
    >
      {on ? <Music className="size-6" /> : <MusicOff className="size-6" />}
    </Button>
  )
}

/** The music part of a game's menu: on or off, and the next track. */
export function MusicSettings({ scene }: { scene: Scene }) {
  const on = useMusicOn()
  const track = useTrack()
  return (
    <div className="flex gap-3">
      <Button variant="quiet" data-music="" className="flex-1" onClick={toggleMusic}>
        {on ? <Music /> : <MusicOff />}
        <span>
          {on ? t('Turn music off', 'Musik ausschalten') : t('Turn music on', 'Musik einschalten')}
          {on && (
            <span className="block text-base font-medium">
              {track?.title ?? TRACKS[scene][0]?.title}
            </span>
          )}
        </span>
      </Button>
      {on && TRACKS[scene].length > 1 && (
        <Button
          variant="quiet"
          size="icon"
          className="h-auto"
          aria-label={t('Next track', 'Nächstes Stück')}
          onClick={nextTrack}
        >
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
      {on
        ? t('Turn card sounds off', 'Kartentöne ausschalten')
        : t('Turn card sounds on', 'Kartentöne einschalten')}
    </Button>
  )
}
