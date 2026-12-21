/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Changed for Solel//mail in December 2026.
 */

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-[color,background-color,box-shadow] duration-200 ease-bento focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'btn-flare',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive-hover',
        outline: 'btn-quiet',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-highlight hover:text-highlight-foreground',
        ghost: 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
        link: 'text-brand-text underline-offset-4 hover:underline',
        ink: 'text-ink-muted hover:bg-ink-2 hover:text-ink-foreground',
        'ink-danger': 'text-ink-danger hover:bg-ink-danger/12',
        'ghost-danger': 'text-muted-foreground hover:bg-destructive-soft hover:text-destructive',
        field:
          'field-surface rounded-lg font-normal text-foreground focus-visible:ring-4 focus-visible:ring-highlight focus-visible:ring-offset-0 focus-visible:inset-ring-[1.5px] focus-visible:inset-ring-ring focus-visible:aria-invalid:inset-ring-destructive',
      },
      size: {
        default: 'h-11 px-[18px] md:h-9 md:px-4',
        sm: 'h-11 px-3.5 text-[13px] md:h-[34px]',
        lg: 'h-11 px-7',
        icon: 'h-11 w-11 md:h-9 md:w-9',
        'icon-sm': 'h-11 w-11 md:h-8 md:w-8',
        'icon-lg': 'h-11 w-11 md:h-10 md:w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
export type { ButtonProps };
