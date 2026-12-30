import { Input as InputPrimitive } from '@base-ui/react/input'
import { cn } from 'cn'
import type { ComponentProps } from 'react'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <InputPrimitive
      className={cn(
        'h-14 w-full min-w-0 rounded-md bg-paper px-4 text-xl font-bold text-ink caret-accent placeholder:font-medium placeholder:text-ink/65',
        className,
      )}
      {...props}
    />
  )
}
