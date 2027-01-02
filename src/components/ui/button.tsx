import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-center font-extrabold select-none transition-[background-color,translate,opacity] duration-150 active:translate-y-px disabled:active:translate-y-0 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        primary:
          'bg-paper text-ink shadow-paper hover:bg-white disabled:bg-black/30 disabled:text-paper-dim disabled:shadow-none',
        accent:
          'bg-[color-mix(in_srgb,var(--accent)_80%,var(--ground))] text-white shadow-paper hover:brightness-105 disabled:bg-black/30 disabled:text-paper-dim disabled:shadow-none',
        quiet:
          'bg-mid text-paper hover:brightness-115 disabled:bg-black/30 disabled:text-paper-dim',
        danger: 'bg-danger text-white shadow-paper hover:brightness-110',
        glow: 'bg-light text-ink shadow-paper hover:brightness-110 disabled:bg-black/30 disabled:text-paper disabled:shadow-none disabled:outline-2 disabled:-outline-offset-2 disabled:outline-paper-dim/50',
        cool: 'bg-glow-spades text-ink shadow-paper hover:brightness-110',
        /** Looks like a disabled button, but tells why when it is tapped. */
        locked: 'bg-black/30 text-paper-dim hover:text-paper',
        bare: 'text-paper hover:bg-paper/10 disabled:opacity-50',
      },
      size: {
        default: 'min-h-12 px-4 py-2 text-lg/tight',
        large: 'min-h-14 px-5 py-2 text-xl/tight',
        small: 'min-h-12 px-2 py-1.5 text-base/tight',
        icon: 'size-12',
        /** The right end of another button, with more to choose from. */
        arrow: 'min-h-12 min-w-11 rounded-l-none px-2.5',
        /** The buttons of the front game. A narrow phone still has room for all of them in one row. */
        stage: 'min-h-14 px-3 py-2 text-xl/tight md:px-5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
)

export function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
