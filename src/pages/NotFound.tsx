/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Redrawn for Solel//mail in December 2026.
 */

import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getBasePath } from '@/lib/basePath';
import { Door, DoorLine } from '@/solel/Door';

export default function NotFound() {
  const { t } = useTranslation();

  useDocumentTitle(t('errors.notFound'));

  return (
    <Door
      title={t('solel.door.notFound', 'There’s no page here.')}
      lede={t('solel.door.notFoundMore', 'The address may be old, or mistyped.')}
    >
      <DoorLine label={t('solel.door.back', 'Back to Solel//mail')} href={`${getBasePath()}/`} />
    </Door>
  );
}
