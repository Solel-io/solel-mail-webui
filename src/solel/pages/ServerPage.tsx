/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { viewPath } from '@/components/layout/navTree';
import { useJmapList, useJmapObject } from '@/data/objects';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PageHead, PageRows } from '../Page';
import { Row, RowGroup } from '../Rows';
import { SERVER_AREA, SETTINGS_AREA } from '../shape';
import { countValue, useCount } from '../useFigures';
import { useParts } from '../useParts';

function Figure({ value, label, to }: { value: number | null; label: string; to: string }) {
  return (
    <Link
      to={to}
      className="group flex min-w-0 flex-col gap-1.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <span className="font-display text-[34px] font-light leading-none tracking-[-0.025em] tabular-nums md:text-[44px]">
        {value === null ? <span className="text-icon-quiet">–</span> : value.toLocaleString()}
      </span>
      <span className="text-[13px] leading-[1.4] text-muted-foreground underline-offset-4 group-hover:text-foreground group-hover:underline">
        {label}
      </span>
    </Link>
  );
}

function hostOf(url: unknown): string | null {
  if (typeof url !== 'string' || !url) return null;
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

/** A daily schedule as the server keeps it, said as a time of day. */
function daily(schedule: unknown): string | null {
  const s = schedule as { '@type'?: string; hour?: number; minute?: number } | null | undefined;
  if (!s || s['@type'] !== 'Daily' || typeof s.hour !== 'number') return null;
  return `${String(s.hour).padStart(2, '0')}:${String(s.minute ?? 0).padStart(2, '0')}`;
}

export function ServerPage() {
  const { t } = useTranslation();
  const { partVisible, settings: settingsArea } = useParts();
  const inSettings = (viewName: string) => settingsArea !== null && partVisible(viewName);

  const can = {
    accounts: partVisible('x:Account/User'),
    domains: partVisible('x:Domain'),
    queue: partVisible('x:QueuedMessage'),
    failed: partVisible('x:Task/TaskFailed'),
    signIn: inSettings('x:Authentication'),
    certificates: inSettings('x:Certificate'),
    backup: inSettings('x:DataRetention/DataBackup'),
    apps: inSettings('x:Application'),
    system: inSettings('x:SystemSettings'),
  };

  const system = useJmapObject('x:SystemSettings', 'singleton', ['defaultHostname'], { enabled: can.system }).data;
  const hostname =
    typeof system?.defaultHostname === 'string' && system.defaultHostname
      ? system.defaultHostname
      : window.location.hostname;

  const accounts = useCount('x:Account', { enabled: can.accounts, filter: { '@type': 'User' } });
  const domainCount = useCount('x:Domain', { enabled: can.domains });
  const queue = useCount('x:QueuedMessage', { enabled: can.queue });
  const failed = useCount('x:Task', { enabled: can.failed, filter: { status: 'Failed' } });
  const certificates = useCount('x:Certificate', { enabled: can.certificates });

  const domains = useJmapList(
    'x:Domain',
    { limit: 4, properties: ['name'] },
    { enabled: can.domains, staleTime: 30_000 },
  ).data;
  const authentication = useJmapObject('x:Authentication', 'singleton', ['directoryId'], { enabled: can.signIn }).data;
  const directoryId = typeof authentication?.directoryId === 'string' ? authentication.directoryId : null;
  const directory = useJmapObject('x:Directory', directoryId, undefined, { enabled: can.signIn && !!directoryId }).data;
  const retention = useJmapObject('x:DataRetention', 'singleton', ['backupTarget', 'backupSchedule'], {
    enabled: can.backup,
  }).data;

  useDocumentTitle(hostname);

  const names = (domains?.list ?? []).map((d) => d.name).filter((n): n is string => typeof n === 'string');
  const lede =
    names.length === 0
      ? undefined
      : names.length > 3 || (domainCount !== null && domainCount > names.length)
        ? t('solel.server.ledeMany', 'Mail for {{first}} and {{count}} more.', {
            first: names[0],
            count: (domainCount ?? names.length) - 1,
          })
        : t('solel.server.lede', 'Mail for {{names}}.', {
            names: new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(names),
          });

  const issuer = hostOf(directory?.issuerUrl);
  const backupType = (retention?.backupTarget as { '@type'?: string } | undefined)?.['@type'];
  const backupOn = backupType !== undefined && backupType !== 'Disabled';
  const backupAt = daily(retention?.backupSchedule);

  const figures = can.accounts || can.domains || can.queue || can.failed;
  const rows = can.signIn || can.certificates || can.backup || can.apps;

  return (
    <div>
      <PageHead title={hostname} lede={lede} />

      {figures && (
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-7 md:grid-cols-4">
          {can.accounts && (
            <Figure
              value={accounts}
              label={t('solel.server.mailboxes', 'Mailboxes')}
              to={viewPath(SERVER_AREA, 'x:Account/User')}
            />
          )}
          {can.domains && (
            <Figure
              value={domainCount}
              label={t('solel.server.domains', 'Domains')}
              to={viewPath(SERVER_AREA, 'x:Domain')}
            />
          )}
          {can.queue && (
            <Figure
              value={queue}
              label={t('solel.server.queue', 'Waiting to send')}
              to={viewPath(SERVER_AREA, 'x:QueuedMessage')}
            />
          )}
          {can.failed && (
            <Figure
              value={failed}
              label={t('solel.server.failed', 'Tasks that failed')}
              to={viewPath(SERVER_AREA, 'x:Task/TaskFailed')}
            />
          )}
        </div>
      )}

      {rows && (
        <PageRows className="mt-9 max-w-none min-[2400px]:max-w-none">
          <RowGroup title={t('solel.server.thisServer', 'This server')}>
            {can.signIn && (
              <Row
                to={viewPath(SETTINGS_AREA, 'x:Authentication')}
                label={t('solel.server.signIn', 'Sign-in')}
                description={
                  authentication === undefined
                    ? undefined
                    : directoryId
                      ? issuer
                        ? t('solel.server.signInThrough', 'Through {{host}}', { host: issuer })
                        : t('solel.server.signInOutside', 'Through a sign-in service')
                      : t('solel.server.signInOwn', 'The server keeps its own passwords')
                }
                value={
                  authentication === undefined
                    ? undefined
                    : directoryId
                      ? t('solel.server.signInService', 'Sign-in service')
                      : t('solel.server.signInServer', 'This server')
                }
                dot={authentication === undefined ? undefined : 'on'}
              />
            )}
            {can.certificates && (
              <Row
                to={viewPath(SETTINGS_AREA, 'x:Certificate')}
                label={t('solel.server.certificates', 'Certificates')}
                description={hostname}
                value={countValue(certificates, t('solel.server.noCertificates', 'None kept here'))}
              />
            )}
            {can.backup && (
              <Row
                to={viewPath(SETTINGS_AREA, 'x:DataRetention/DataBackup')}
                label={t('solel.server.backup', 'Backup')}
                description={
                  retention && backupOn && backupAt
                    ? t('solel.server.backupDaily', 'The server’s own, every day at {{time}}', { time: backupAt })
                    : t('solel.server.backupMore', 'The server’s own backup of mail and settings')
                }
                value={retention ? (backupOn ? t('solel.on', 'On') : t('solel.off', 'Off')) : undefined}
                dot={retention ? (backupOn ? 'on' : 'off') : undefined}
              />
            )}
            {can.apps && (
              <Row
                to={viewPath(SETTINGS_AREA, 'x:Application')}
                label={t('solel.server.web', 'Web interface')}
                description={t('solel.server.webMore', 'This page, Solel//mail')}
                value={t('solel.server.version', 'Version {{version}}', { version: __APP_VERSION__ })}
              />
            )}
          </RowGroup>
        </PageRows>
      )}
    </div>
  );
}
