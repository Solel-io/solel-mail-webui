/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

/** The head of a bare page: a light, large title, a line under it, and the ink rule that closes the head. */
export function PageHead({ title, lede, mono }: { title: ReactNode; lede?: ReactNode; mono?: boolean }) {
  return (
    <header className="page-head">
      <h1 className="page-title">{title}</h1>
      {lede && (
        <p
          className={cn(
            'mt-3 [overflow-wrap:anywhere]',
            mono ? 'font-mono text-[15px]' : 'text-base text-muted-foreground',
          )}
        >
          {lede}
        </p>
      )}
    </header>
  );
}

/** The groups of rows under a page's head, kept to a width that reads well. */
export function PageRows({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('mt-5 flex max-w-[760px] flex-col gap-8 min-[2400px]:max-w-[1040px]', className)}>
      {children}
    </div>
  );
}

/** The quiet way back that sits above a page's title. */
export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-1 mb-1 inline-flex h-11 items-center gap-1 rounded-sm pr-2 text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:h-9"
    >
      <ChevronLeft aria-hidden="true" className="h-4 w-4" />
      {label}
    </button>
  );
}
