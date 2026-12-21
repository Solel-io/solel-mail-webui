/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Changed for Solel//mail in December 2026.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBrand } from '@/data/branding';
import { MailBrand } from '@/solel/Brand';

/** With no brand of the server's own to show, the mark is Solel//mail's. */
export function DefaultLogo() {
  return <MailBrand />;
}

export default function Logo() {
  const { t } = useTranslation();
  const { brand, loading } = useBrand();
  const [failed, setFailed] = useState<string | null>(null);
  const logo = brand?.logo;

  if (logo && failed !== logo) {
    const alt = brand.displayName ?? t('logo.alt', 'Logo');
    const imgClass = 'h-7 w-auto max-w-[220px] object-contain';
    const onError = () => setFailed(logo);
    return brand.logoDark ? (
      <>
        <img src={logo} alt={alt} className={`${imgClass} dark:hidden`} onError={onError} />
        <img src={brand.logoDark} alt={alt} className={`${imgClass} hidden dark:block`} onError={onError} />
      </>
    ) : (
      <img src={logo} alt={alt} className={imgClass} onError={onError} />
    );
  }

  if (loading) {
    return <span className="block h-7 w-[140px]" aria-hidden="true" />;
  }

  if (brand?.displayName) {
    return (
      <span className="block max-w-[220px] truncate font-display text-xl font-bold leading-7 tracking-tight">
        {brand.displayName}
      </span>
    );
  }

  return <DefaultLogo />;
}
