/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Check, ChevronRight, Loader2, Minus, Plus, TriangleAlert, X } from 'lucide-react';
import { ListError, ListSpinner } from '@/components/lists/ListStates';
import { Button } from '@/components/ui/button';
import { jmapKeys } from '@/data/keys';
import { useJmapObject } from '@/data/objects';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useCanAccess, useHasObjectPermission, usePermissionCheckers } from '@/hooks/usePermissions';
import { errorMessage } from '@/lib/jmapErrors';
import { jmapQueryAndGet } from '@/services/jmap/client';
import { cn } from '@/lib/utils';
import type { PageProps } from '@/extensions/types';
import { checkRecords, parseZone, RESOLVER, wantedRecords, type CheckedRecord, type WantedRecord } from '../dns';
import { RowGroup, rowClass } from '../Rows';
import { Sheet, WithSheet } from '../Sheet';
import { useCount } from '../useFigures';

const OBJECT = 'x:Domain';
const PREFIX = 'sysDomain';
const ZONE_VIEW = 'x:Domain/DomainZone';
/** Which sheet is open, kept in the address so Back closes it. */
const OPEN = 'open';
/** How many domains one request brings. "Show more" brings the next lot. */
const AT_ONCE = 100;
/** Past this many, a row waits to be opened before its records are looked up, so the list isn't a flood of lookups. */
const LOOK_UP_AT_MOST = 20;

interface Domain {
  id: string;
  name: string;
  on: boolean;
  wanted: WantedRecord[];
}

type Dns =
  | { state: 'none' }
  | { state: 'waiting' }
  | { state: 'checking' }
  | { state: 'failed' }
  | { state: 'done'; records: CheckedRecord[]; bad: number };

function useDns(domain: Domain, lookUp = true): Dns & { again: () => void; busy: boolean } {
  const query = useQuery({
    queryKey: ['solel', 'dns', domain.name, domain.wanted],
    queryFn: ({ signal }) => checkRecords(domain.wanted, signal),
    enabled: lookUp && domain.wanted.length > 0,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const again = () => void query.refetch();
  const busy = query.isFetching;
  if (domain.wanted.length === 0) return { state: 'none', again, busy };
  if (query.data) {
    const bad = query.data.filter((record) => record.state !== 'found').length;
    return { state: 'done', records: query.data, bad, again, busy };
  }
  if (query.isError) return { state: 'failed', again, busy };
  if (!lookUp) return { state: 'waiting', again, busy };
  return { state: 'checking', again, busy };
}

const LABEL: Record<WantedRecord['kind'], string> = { mx: 'MX', spf: 'SPF', dkim: 'DKIM', dmarc: 'DMARC' };

/** A quiet way on from a sheet. On a phone it is tall enough to press. */
const SHEET_LINK =
  'inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-brand-text underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring';

const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

function DomainRow({
  domain,
  to,
  open,
  signIn,
  canCount,
  lookUp,
}: {
  domain: Domain;
  to: string;
  open: boolean;
  signIn: string | null;
  canCount: boolean;
  lookUp: boolean;
}) {
  const { t } = useTranslation();
  const dns = useDns(domain, lookUp || open);
  const mailboxes = useCount('x:Account', { enabled: canCount, filter: { domainId: domain.id, '@type': 'User' } });

  const about = [
    !domain.on && t('solel.domains.off', 'Turned off'),
    signIn,
    mailboxes !== null &&
      (mailboxes === 1
        ? t('solel.domains.mailbox', '1 mailbox')
        : t('solel.domains.mailboxes', '{{count}} mailboxes', { count: mailboxes })),
  ].filter(Boolean);

  let value: string | null = null;
  let dot: string | null = null;
  if (dns.state === 'checking') value = t('solel.domains.checking', 'Checking DNS');
  else if (dns.state === 'failed') value = t('solel.domains.notChecked', 'DNS not checked');
  else if (dns.state === 'done') {
    value = dns.bad === 0 ? t('solel.domains.allGood', 'DNS all good') : t('solel.domains.look', 'DNS needs a look');
    dot = dns.bad === 0 ? 'bg-success-dot' : 'bg-warning';
  }

  return (
    <Link
      to={to}
      aria-current={open ? 'true' : undefined}
      className={cn(
        rowClass,
        'hover:[&>svg:last-child]:text-foreground',
        open && '-mx-2 rounded-[10px] border-b-transparent bg-muted px-3',
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium leading-[1.35] [overflow-wrap:anywhere]">{domain.name}</span>
        {about.length > 0 && (
          <span className="block text-[13px] leading-[1.4] text-muted-foreground [overflow-wrap:anywhere]">
            {about.join(' · ')}
          </span>
        )}
      </span>
      {value && (
        <span className="flex flex-none items-center gap-2 whitespace-nowrap text-sm text-muted-foreground">
          {dot && <span aria-hidden="true" className={cn('h-2 w-2 flex-none rounded-full', dot)} />}
          {value}
        </span>
      )}
      <ChevronRight aria-hidden="true" className="h-5 w-5 flex-none text-icon-quiet" />
    </Link>
  );
}

function Found({ record, dns }: { record: WantedRecord; dns: Dns }) {
  const { t } = useTranslation();
  const checked =
    dns.state === 'done' ? dns.records.find((r) => r.name === record.name && r.kind === record.kind) : null;
  if (dns.state === 'checking') {
    return (
      <span className="inline-flex text-icon-quiet">
        <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        <span className="sr-only">{t('solel.domains.found.checking', 'Checking')}</span>
      </span>
    );
  }
  if (!checked) {
    return (
      <span className="inline-flex text-icon-quiet" title={t('solel.domains.found.unknown', 'Not checked')}>
        <Minus aria-hidden="true" className="h-4 w-4" />
        <span className="sr-only">{t('solel.domains.found.unknown', 'Not checked')}</span>
      </span>
    );
  }
  const said = {
    found: { Icon: Check, tone: 'text-success', text: t('solel.domains.found.yes', 'Found') },
    differs: {
      Icon: TriangleAlert,
      tone: 'text-warning',
      text: t('solel.domains.found.differs', 'Something else is published'),
    },
    missing: { Icon: X, tone: 'text-destructive', text: t('solel.domains.found.no', 'Not found') },
  }[checked.state];
  return (
    <span className={cn('inline-flex', said.tone)} title={said.text}>
      <said.Icon aria-hidden="true" className="h-4 w-4" />
      <span className="sr-only">{said.text}</span>
    </span>
  );
}

function shown(record: WantedRecord, checked: CheckedRecord | null | undefined): string {
  if (record.kind === 'mx' || record.kind === 'dkim') return record.short;
  return checked?.state === 'found' ? (checked.published[0] ?? record.suggested) : record.suggested;
}

function DnsSheet({
  domain,
  section,
  viewName,
  onClose,
}: {
  domain: Domain;
  section: string;
  viewName: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const dns = useDns(domain);
  const canSeeZone = useCanAccess(ZONE_VIEW);
  const count = domain.wanted.length;

  let status: string;
  if (dns.state === 'none') status = t('solel.domains.sheet.none', 'This server hasn’t listed any for it yet.');
  else if (dns.state === 'checking' || dns.state === 'waiting')
    status = t('solel.domains.sheet.checking', 'Looking them up now.');
  else if (dns.state === 'failed') status = t('solel.domains.sheet.failed', 'They couldn’t be looked up just now.');
  else if (dns.bad === 1 && count === 1) status = t('solel.domains.sheet.badOnly', 'It needs a look.');
  else if (dns.bad === 1)
    status = t('solel.domains.sheet.badOne', 'One of the {{all}} needs a look.', { all: WORDS[count] || count });
  else if (dns.bad > 0) {
    status = t('solel.domains.sheet.bad', '{{bad}} of the {{all}} need a look.', {
      bad: WORDS[dns.bad] ? WORDS[dns.bad].charAt(0).toUpperCase() + WORDS[dns.bad].slice(1) : dns.bad,
      all: WORDS[count] || count,
    });
  } else if (count === 1) status = t('solel.domains.sheet.goodOne', 'It is in place.');
  else if (count === 2) status = t('solel.domains.sheet.goodTwo', 'Both are in place.');
  else status = t('solel.domains.sheet.good', 'All {{all}} are in place.', { all: WORDS[count] || count });

  const differs = dns.state === 'done' && dns.records.some((record) => record.state === 'differs');

  return (
    <Sheet title={domain.name} back={t('solel.domains.title', 'Domains')} onClose={onClose}>
      <p className="text-sm leading-normal text-muted-foreground" role="status">
        {t('solel.domains.sheet.lede', 'The records the world uses to find this server and trust its mail.')} {status}
      </p>

      {count > 0 && (
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs font-semibold text-muted-foreground">
              <th scope="col" className="w-[84px] border-b border-border px-3 py-2 font-semibold">
                {t('solel.domains.sheet.record', 'Record')}
              </th>
              <th scope="col" className="border-b border-border px-3 py-2 font-semibold">
                {t('solel.domains.sheet.value', 'Value')}
              </th>
              <th scope="col" className="w-[64px] border-b border-border px-3 py-2 font-semibold">
                {t('solel.domains.sheet.found', 'Found')}
              </th>
            </tr>
          </thead>
          <tbody>
            {domain.wanted.map((record) => {
              const checked =
                dns.state === 'done' ? dns.records.find((r) => r.name === record.name && r.kind === record.kind) : null;
              const value = shown(record, checked);
              const now =
                checked?.state === 'differs'
                  ? record.kind === 'dkim'
                    ? t('solel.domains.sheet.otherKey', 'Another key is published there.')
                    : record.kind === 'spf' && checked.published.length > 1
                      ? t(
                          'solel.domains.sheet.manySpf',
                          'More than one SPF record is published. There can be only one.',
                        )
                      : t('solel.domains.sheet.now', 'Now: {{value}}', { value: checked.published.join(', ') })
                  : null;
              return (
                <tr key={`${record.kind} ${record.name}`} className="border-b border-border last:border-b-0">
                  <th scope="row" className="h-[46px] px-3 text-left font-semibold">
                    {LABEL[record.kind]}
                  </th>
                  <td className="px-3 py-2">
                    <span className="block truncate font-mono text-xs" title={value}>
                      {value}
                    </span>
                    {now && (
                      <span className="mt-0.5 block text-xs text-muted-foreground [overflow-wrap:anywhere]">{now}</span>
                    )}
                  </td>
                  <td className="px-3">
                    <Found record={record} dns={dns} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {differs && (
        <p className="text-[13px] leading-[1.5] text-dim">
          {t(
            'solel.domains.sheet.differs',
            'A warning mark means something is published there, but not what this server needs.',
          )}
        </p>
      )}

      {count > 0 && (
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="self-start px-[18px]"
          disabled={dns.busy}
          onClick={dns.again}
        >
          {dns.busy && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t('solel.domains.sheet.again', 'Check again')}
        </Button>
      )}

      <div className="-my-2 flex flex-wrap items-center gap-x-6">
        {canSeeZone && (
          <Link to={`/${section}/${ZONE_VIEW}/${domain.id}`} className={SHEET_LINK}>
            {t('solel.domains.sheet.zone', 'Every record to publish')}
          </Link>
        )}
        <Link to={`/${section}/${viewName}/${domain.id}`} className={SHEET_LINK}>
          {t('solel.domains.sheet.settings', 'Domain settings')}
        </Link>
      </div>

      {count > 0 && (
        <p className="text-[13px] leading-[1.5] text-dim">
          {t('solel.domains.sheet.resolver', 'Looked up from your browser with the public resolver {{name}}.', {
            name: RESOLVER.name,
          })}
        </p>
      )}
    </Sheet>
  );
}

export function DomainsPage({ viewName, section }: PageProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { hasPermission } = usePermissionCheckers();
  const canCreate = useHasObjectPermission(PREFIX, 'Create');
  const canCount = hasPermission('sysAccountQuery');

  // Every domain is reachable: the first lot, then the next on "Show more", each starting after the last one shown.
  const listed = useInfiniteQuery({
    queryKey: [...jmapKeys.lists(OBJECT), 'solel-domains'],
    queryFn: ({ pageParam, signal }) =>
      jmapQueryAndGet(
        OBJECT,
        { limit: AT_ONCE, calculateTotal: true, ...(pageParam ? { anchor: pageParam, anchorOffset: 1 } : {}) },
        ['id', 'name', 'enable', 'dnsZoneFile'],
        { signal },
      ),
    initialPageParam: null as string | null,
    getNextPageParam: (last, pages) => {
      const ids = last.query.ids;
      if (ids.length === 0) return undefined;
      const got = pages.reduce((sum, page) => sum + page.query.ids.length, 0);
      const more = typeof last.query.total === 'number' ? got < last.query.total : ids.length >= AT_ONCE;
      return more ? ids[ids.length - 1] : undefined;
    },
    staleTime: 0,
  });
  // How people sign in is one setting for the whole server, which not everyone who sees domains may read.
  const canReadSignIn = hasPermission('sysAuthenticationGet');
  const authentication = useJmapObject('x:Authentication', 'singleton', ['directoryId'], {
    enabled: canReadSignIn,
    staleTime: 60_000,
  }).data;
  const signIn =
    authentication === undefined || authentication === null
      ? null
      : typeof authentication.directoryId === 'string' && authentication.directoryId
        ? t('solel.domains.signInId', 'Signs in with Solel//id')
        : t('solel.domains.signInOwn', 'Signs in with a password kept here');

  const title = t('solel.domains.title', 'Domains');
  useDocumentTitle(title);

  const domains: Domain[] = useMemo(
    () =>
      (listed.data?.pages ?? []).flatMap((page) => {
        const byId = new Map(page.list.map((item) => [String(item.id), item]));
        return page.query.ids.flatMap((id) => {
          const item = byId.get(id);
          if (!item) return [];
          const name = typeof item.name === 'string' ? item.name : id;
          const zone = typeof item.dnsZoneFile === 'string' ? item.dnsZoneFile : '';
          return [{ id, name, on: item.enable !== false, wanted: wantedRecords(name, parseZone(zone)) }];
        });
      }),
    [listed.data],
  );
  const openId = params.get(OPEN);
  const open = domains.find((domain) => domain.id === openId) ?? null;
  const lookUp = domains.length <= LOOK_UP_AT_MOST;

  const close = () => {
    const row = open ? `domain-${open.id}` : null;
    navigate({ search: '' });
    // Closing puts the page back where the person was: on the row they opened.
    if (row) requestAnimationFrame(() => document.getElementById(row)?.querySelector('a')?.focus());
  };

  return (
    <WithSheet
      sheet={open && <DnsSheet key={open.id} domain={open} section={section} viewName={viewName} onClose={close} />}
    >
      <div className="page-head flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="page-title">{title}</h1>
          <p className="mt-3 text-base text-muted-foreground">
            {t('solel.domains.lede', 'Addresses this server takes mail for.')}
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => navigate(`/${section}/${viewName}/new`)}>
            <Plus aria-hidden="true" />
            {t('solel.domains.new', 'New domain')}
          </Button>
        )}
      </div>

      <div className="mt-5 flex max-w-[760px] flex-col gap-5 min-[2400px]:max-w-[1040px]">
        {listed.isError && (
          <ListError
            message={errorMessage(listed.error, t('solel.domains.loadFailed', 'Couldn’t load the domains.'))}
            onRetry={() => void listed.refetch()}
          />
        )}
        {listed.isPending && <ListSpinner />}
        {listed.data &&
          (domains.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">
              {t('solel.domains.none', 'This server takes mail for no domain yet.')}
            </p>
          ) : (
            <RowGroup title={title}>
              {domains.map((domain) => (
                <div key={domain.id} id={`domain-${domain.id}`}>
                  <DomainRow
                    domain={domain}
                    to={`?${OPEN}=${encodeURIComponent(domain.id)}`}
                    open={open?.id === domain.id}
                    signIn={signIn}
                    canCount={canCount}
                    lookUp={lookUp}
                  />
                </div>
              ))}
            </RowGroup>
          ))}
        {listed.hasNextPage && (
          <div>
            <Button variant="outline" disabled={listed.isFetchingNextPage} onClick={() => void listed.fetchNextPage()}>
              {listed.isFetchingNextPage && <Loader2 aria-hidden="true" className="animate-spin" />}
              {t('solel.domains.more', 'Show more')}
            </Button>
          </div>
        )}
      </div>
    </WithSheet>
  );
}
