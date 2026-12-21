/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { useTranslation } from 'react-i18next';
import { ExternalLink } from 'lucide-react';
import { viewPath } from '@/components/layout/navTree';
import { useJmapObject } from '@/data/objects';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useAuthStore, selectActiveAccount } from '@/stores/authStore';
import { IdMark, WordMark } from '../Brand';
import { PageHead, PageRows } from '../Page';
import { Row, RowGroup, rowClass } from '../Rows';
import { ACCOUNT_AREA } from '../shape';
import { countValue, useCount } from '../useFigures';
import { useParts } from '../useParts';

function to(viewName: string): string {
  return viewPath(ACCOUNT_AREA, viewName);
}

/** Where Solel//id keeps a person's own account pages, worked out from where this session got its token. */
function providerHome(tokenEndpoint: string | null): { host: string; href: string } | null {
  if (!tokenEndpoint) return null;
  try {
    const url = new URL(tokenEndpoint, window.location.href);
    return { host: url.host, href: `${url.origin}/account` };
  } catch {
    return null;
  }
}

function languageName(locale: unknown, shownIn: string): string | undefined {
  if (typeof locale !== 'string' || !locale) return undefined;
  try {
    const tag = locale.replace('_', '-');
    const name = new Intl.DisplayNames([shownIn], { type: 'language' }).of(tag);
    return name ? name.charAt(0).toUpperCase() + name.slice(1) : locale;
  } catch {
    return locale;
  }
}

function placeName(timeZone: unknown): string | undefined {
  if (typeof timeZone !== 'string' || !timeZone) return undefined;
  return (timeZone.split('/').pop() ?? timeZone).replace(/_/g, ' ');
}

export function MailboxPage() {
  const { t, i18n } = useTranslation();
  const { partVisible, outside } = useParts();
  const account = useAuthStore(selectActiveAccount);
  const tokenEndpoint = useAuthStore((s) => s.tokenEndpoint);
  const provider = outside ? providerHome(tokenEndpoint) : null;
  const none = t('solel.none', 'None');

  const can = {
    settings: partVisible('x:AccountSettings'),
    password: partVisible('x:AccountPassword'),
    passkeys: partVisible('x:Passkey'),
    appPasswords: partVisible('x:AppPassword'),
    apiKeys: partVisible('x:ApiKey'),
    grants: partVisible('x:OAuthGrant'),
    folders: partVisible('Mailbox'),
    filters: partVisible('x:MailRule'),
    away: partVisible('VacationResponse'),
    masked: partVisible('x:MaskedEmail'),
    publicKeys: partVisible('x:PublicKey'),
  };

  const settings = useJmapObject('x:AccountSettings', 'singleton', undefined, { enabled: can.settings }).data;
  const away = useJmapObject('VacationResponse', 'singleton', ['isEnabled'], { enabled: can.away }).data;
  const passkeys = useCount('x:Passkey', { enabled: can.passkeys });
  const appPasswords = useCount('x:AppPassword', { enabled: can.appPasswords });
  const apiKeys = useCount('x:ApiKey', { enabled: can.apiKeys });
  const grants = useCount('x:OAuthGrant', { enabled: can.grants });
  const folders = useCount('Mailbox', { enabled: can.folders });
  const filters = useCount('x:MailRule', { enabled: can.filters, fetchAll: true });
  const masked = useCount('x:MaskedEmail', { enabled: can.masked });
  const publicKeys = useCount('x:PublicKey', { enabled: can.publicKeys });

  useDocumentTitle(t('solel.mailbox.title', 'Your mailbox'));

  const name = typeof settings?.description === 'string' ? settings.description : undefined;
  const encryption = settings?.encryptionAtRest as { '@type'?: string } | undefined;
  const encrypted = encryption?.['@type'] !== undefined && encryption['@type'] !== 'Disabled';
  const onOff = (on: boolean) => (on ? t('solel.on', 'On') : t('solel.off', 'Off'));

  const signingIn = provider || can.password || can.passkeys || can.appPasswords || can.apiKeys || can.grants;
  const mail = can.folders || can.filters || can.away || can.masked;

  return (
    <div>
      <PageHead title={t('solel.mailbox.title', 'Your mailbox')} lede={account?.name} mono />
      <PageRows>
        {signingIn && (
          <RowGroup title={t('solel.mailbox.signingIn', 'Signing in')}>
            {provider && (
              <div className={rowClass}>
                <IdMark className="h-7 w-7" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium leading-[1.35]">
                    {t('solel.mailbox.withId', 'You sign in with your')}{' '}
                    <WordMark part="id" className="text-[0.93em]" />
                  </span>
                  <span className="block text-[13px] leading-[1.4] text-muted-foreground">
                    {t('solel.mailbox.withIdMore', 'Passkeys, password and two-factor live there.')}
                  </span>
                </span>
                <a
                  href={provider.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t('solel.mailbox.openId', 'Open Solel//id at {{host}}', { host: provider.host })}
                  className="btn-quiet flex h-11 flex-none items-center gap-2 rounded-full px-3.5 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-[34px]"
                >
                  <span className="hidden sm:inline">{provider.host}</span>
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
            {can.password && <Row to={to('x:AccountPassword')} label={t('solel.mailbox.password', 'Password')} />}
            {can.passkeys && (
              <Row
                to={to('x:Passkey')}
                label={t('solel.mailbox.passkeys', 'Passkeys')}
                value={countValue(passkeys, none)}
              />
            )}
            {can.appPasswords && (
              <Row
                to={to('x:AppPassword')}
                label={t('solel.mailbox.appPasswords', 'App passwords')}
                description={
                  provider
                    ? t('solel.mailbox.appPasswordsMoreId', 'For mail apps that can’t use Solel//id.')
                    : t('solel.mailbox.appPasswordsMore', 'For mail apps on your phone and computer.')
                }
                value={countValue(appPasswords, none)}
              />
            )}
            {can.apiKeys && (
              <Row
                to={to('x:ApiKey')}
                label={t('solel.mailbox.apiKeys', 'API keys')}
                value={countValue(apiKeys, none)}
              />
            )}
            {can.grants && (
              <Row
                to={to('x:OAuthGrant')}
                label={t('solel.mailbox.grants', 'Connected apps')}
                value={countValue(grants, none)}
              />
            )}
          </RowGroup>
        )}

        {can.settings && (
          <RowGroup title={t('solel.mailbox.aboutYou', 'About you')}>
            <Row to={to('x:AccountSettings')} label={t('solel.mailbox.name', 'Name')} value={name || undefined} />
            <Row
              to={to('x:AccountSettings')}
              label={t('solel.mailbox.language', 'Language')}
              value={languageName(settings?.locale, i18n.language)}
            />
            <Row
              to={to('x:AccountSettings')}
              label={t('solel.mailbox.timeZone', 'Time zone')}
              value={placeName(settings?.timeZone)}
            />
          </RowGroup>
        )}

        {mail && (
          <RowGroup title={t('solel.mailbox.mail', 'Mail')}>
            {can.folders && (
              <Row to={to('Mailbox')} label={t('solel.mailbox.folders', 'Folders')} value={countValue(folders, none)} />
            )}
            {can.filters && (
              <Row
                to={to('x:MailRule')}
                label={t('solel.mailbox.filters', 'Filters')}
                value={countValue(filters, none)}
              />
            )}
            {can.away && (
              <Row
                to={to('VacationResponse')}
                label={t('solel.mailbox.away', 'Away reply')}
                value={away ? onOff(away.isEnabled === true) : undefined}
                dot={away ? (away.isEnabled === true ? 'on' : 'off') : undefined}
              />
            )}
            {can.masked && (
              <Row
                to={to('x:MaskedEmail')}
                label={t('solel.mailbox.masked', 'Masked addresses')}
                value={countValue(masked, none)}
              />
            )}
          </RowGroup>
        )}

        {(can.settings || can.publicKeys) && (
          <RowGroup title={t('solel.mailbox.privacy', 'Privacy')}>
            {can.settings && (
              <Row
                to={to('x:AccountSettings')}
                label={t('solel.mailbox.encryption', 'Encryption at rest')}
                description={t('solel.mailbox.encryptionMore', 'Mail is stored so only your keys can read it.')}
                value={settings ? onOff(encrypted) : undefined}
                dot={settings ? (encrypted ? 'on' : 'off') : undefined}
              />
            )}
            {can.publicKeys && (
              <Row
                to={to('x:PublicKey')}
                label={t('solel.mailbox.publicKeys', 'Public keys')}
                value={countValue(publicKeys, none)}
              />
            )}
          </RowGroup>
        )}
      </PageRows>
    </div>
  );
}
