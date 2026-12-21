/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

/** Where this program's source lives. The licence asks that everyone who uses it over a network can get it. */
export const SOURCE_URL = 'https://github.com/Solel-io/solel-mail-webui';

/** The line at the foot of every page: what this is built on, and where its source is. */
export function Foot({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <footer className={cn('flex-none text-[13px] leading-normal text-dim', className)}>
      {t('solel.foot.builtOn', 'Solel//mail is built on Stalwart’s open-source web interface.')}{' '}
      <a
        href={SOURCE_URL}
        target="_blank"
        rel="noreferrer"
        className="whitespace-nowrap rounded-sm font-semibold text-brand-text underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t('solel.foot.source', 'Source code')}
      </a>
    </footer>
  );
}
