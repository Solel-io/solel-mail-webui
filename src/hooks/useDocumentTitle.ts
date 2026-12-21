/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Changed for Solel//mail in December 2026.
 */

import { useEffect } from 'react';
import { useBrand } from '@/data/branding';

const APP_NAME = 'Solel//mail';

export function documentTitle(title: string | null | undefined, appName: string | null | undefined): string {
  const name = appName || APP_NAME;
  return title ? `${title} · ${name}` : name;
}

export function useDocumentTitle(title?: string | null) {
  const { brand } = useBrand();
  const appName = brand?.displayName ?? null;
  useEffect(() => {
    document.title = documentTitle(title, appName);
    return () => {
      document.title = documentTitle(null, appName);
    };
  }, [title, appName]);
}
