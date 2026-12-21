/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { BackLink } from './Page';

/**
 * A page with room for a sheet: one thing from the page, opened beside it. On a wide page the sheet is a
 * column at the right; on a narrower one it takes the page, with a way back.
 */
export function WithSheet({ sheet, children }: { sheet: ReactNode; children: ReactNode }) {
  const open = sheet !== null && sheet !== undefined && sheet !== false;
  return (
    <div
      className={cn(
        open &&
          'min-[1400px]:grid min-[1400px]:grid-cols-[minmax(0,1fr)_400px] min-[1400px]:items-start min-[1400px]:gap-x-14 min-[2400px]:grid-cols-[minmax(0,1fr)_560px] min-[2400px]:gap-x-20',
      )}
    >
      <div className={cn('min-w-0', open && 'hidden min-[1400px]:block')}>{children}</div>
      {open && sheet}
    </div>
  );
}

interface SheetProps {
  title: ReactNode;
  /** What the way back is called on a narrow page: the page this sheet was opened from. */
  back: string;
  onClose: () => void;
  children: ReactNode;
}

export function Sheet({ title, back, onClose, children }: SheetProps) {
  const { t } = useTranslation();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <aside className="flex min-w-0 flex-col gap-[18px] min-[1400px]:mt-2 min-[1400px]:border-l min-[1400px]:border-border min-[1400px]:pl-14 min-[2400px]:pl-20">
      <div className="-mb-3 min-[1400px]:hidden">
        <BackLink label={back} onClick={onClose} />
      </div>
      <div className="flex items-center gap-3">
        <h2
          ref={heading}
          tabIndex={-1}
          className="min-w-0 flex-1 font-display text-[34px] font-light leading-[1.08] tracking-[-0.025em] outline-none [overflow-wrap:anywhere] min-[760px]:max-[1399px]:text-[48px] min-[1400px]:max-[2399px]:text-[28px] min-[1400px]:leading-[1.15] min-[1400px]:tracking-[-0.02em] min-[2400px]:text-[38px]"
        >
          {title}
        </h2>
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          className="hidden flex-none min-[1400px]:inline-flex"
          aria-label={t('solel.sheet.close', 'Close')}
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      {children}
    </aside>
  );
}
