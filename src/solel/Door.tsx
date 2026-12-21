/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MailBrand } from './Brand';
import { Foot } from './Foot';

interface DoorProps {
  /** The one big sentence. */
  title: ReactNode;
  lede?: ReactNode;
  /** The line under the lede: what to do next, with its round button. */
  children?: ReactNode;
  note?: ReactNode;
  /** A problem page announces itself to a screen reader; a waiting page speaks politely. */
  role?: 'alert' | 'status';
}

/**
 * A page for someone who is not inside yet: the word mark, one big sentence, one thing to do.
 * It is the page Solel//id shows at its own door, so moving between the two looks like one place.
 */
export function Door({ title, lede, children, note, role }: DoorProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex-none px-5 py-4 md:px-14 md:py-[26px]">
        <MailBrand />
      </header>
      <main className="door-stage flex flex-auto items-start">
        <div role={role} className="mx-auto flex w-full max-w-[760px] flex-col min-[2400px]:max-w-[1040px]">
          <h1 className="door-title">{title}</h1>
          {lede && <p className="door-lede">{lede}</p>}
          {children && <div className="mt-4 md:mt-6">{children}</div>}
          {note && <p className="mt-3 max-w-[44em] text-[13px] leading-normal text-dim md:mt-5">{note}</p>}
        </div>
      </main>
      <Foot className="px-5 pb-5 pt-3 md:px-14 md:pb-6 md:pt-4" />
    </div>
  );
}

interface DoorLineProps {
  label: string;
  busy?: boolean;
  onGo?: () => void;
  href?: string;
}

/** The underlined line with the round flare button at its end. The whole line is the button. */
export function DoorLine({ label, busy = false, onGo, href }: DoorLineProps) {
  const className = cn('door-line group w-full text-left outline-none', busy ? 'cursor-progress' : 'cursor-pointer');
  const body = (
    <>
      <span className="min-w-0 flex-auto truncate">{label}</span>
      <span aria-hidden="true" className="door-go">
        {busy ? <span className="door-ring" /> : <ChevronRight strokeWidth={2.25} />}
      </span>
    </>
  );
  if (href) {
    return (
      <a href={href} className={className}>
        {body}
      </a>
    );
  }
  return (
    <button type="button" className={className} onClick={onGo} aria-busy={busy || undefined} disabled={busy}>
      {body}
    </button>
  );
}

/** A quiet link under a door page's note. */
export function DoorLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-1 block rounded-sm text-left text-dim underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11"
    >
      {children}
    </button>
  );
}
