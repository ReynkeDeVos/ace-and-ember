import { useRouter } from '@tanstack/react-router'
import { cn } from 'cn'

import { Button } from '#/components/ui/button'
import { changeLanguage, language, LANGUAGES } from '#/lib/language'

/** Shows both languages and changes to the other one, in whose words it is announced. */
export function LanguageSwitch() {
  const router = useRouter()
  const other = language() === 'de' ? 'en' : 'de'
  const label = other === 'en' ? 'Switch to English' : 'Auf Deutsch umschalten'
  function change() {
    changeLanguage(other)
    // Lessons that were loaded ahead and the title of the page are still in the old language.
    router.clearCache()
    void router.invalidate()
  }
  return (
    <Button
      variant="bare"
      size="small"
      lang={other}
      aria-label={label}
      title={label}
      onClick={change}
    >
      <span className="flex rounded-sm bg-ground/80 p-0.5" aria-hidden="true">
        {LANGUAGES.map((each) => (
          <span
            key={each}
            className={cn(
              'rounded-sm px-2 py-0.5 leading-snug uppercase',
              each === other ? 'text-paper' : 'bg-paper text-ink',
            )}
          >
            {each}
          </span>
        ))}
      </span>
    </Button>
  )
}
