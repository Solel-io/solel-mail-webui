/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** A named group of rows on a bare page. */
export function RowGroup({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('min-w-0', className)}>
      <h2 className="section-title mb-1">{title}</h2>
      <div>{children}</div>
    </section>
  );
}

export const rowClass =
  'flex min-h-14 items-center gap-3.5 border-b border-border px-1 py-2.5 text-foreground outline-none last:border-b-0 focus-visible:rounded-[10px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset';

interface RowProps {
  /** Where the row leads, inside the app. Without it the row is plain. */
  to?: string;
  label: ReactNode;
  description?: ReactNode;
  /** What the row holds now: a count, a name, "Off". */
  value?: ReactNode;
  /** A status dot before the value: on is green, off is quiet. */
  dot?: 'on' | 'off';
  lead?: ReactNode;
  trail?: ReactNode;
}

export function Row({ to, label, description, value, dot, lead, trail }: RowProps) {
  const body = (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium leading-[1.35] [overflow-wrap:anywhere]">{label}</span>
        {description && (
          <span className="block text-[13px] leading-[1.4] text-muted-foreground [overflow-wrap:anywhere]">
            {description}
          </span>
        )}
      </span>
      {value !== undefined && value !== null && (
        <span className="flex min-w-0 max-w-[62%] flex-initial items-center gap-2 whitespace-nowrap text-sm text-muted-foreground">
          {dot && (
            <span
              aria-hidden="true"
              className={cn('h-2 w-2 flex-none rounded-full', dot === 'on' ? 'bg-success-dot' : 'bg-icon-quiet')}
            />
          )}
          <span className="min-w-0 truncate">{value}</span>
        </span>
      )}
      {trail}
      {to && <ChevronRight aria-hidden="true" className="h-5 w-5 flex-none text-icon-quiet" />}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={cn(rowClass, 'hover:[&>svg:last-child]:text-foreground')}>
        {body}
      </Link>
    );
  }
  return <div className={rowClass}>{body}</div>;
}
