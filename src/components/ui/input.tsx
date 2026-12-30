import { Input as InputPrimitive } from '@base-ui/react/input'
import { cn } from 'cn'
import type { ComponentProps } from 'react'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <InputPrimitive
      className={cn(
        'h-14 w-full min-w-0 rounded-md border-2 border-paper/60 bg-black/40 px-4 text-xl font-bold text-paper caret-light placeholder:font-medium placeholder:text-paper-dim',
        className,
      )}
      {...props}
    />
  )
}
