/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { CopyButton } from '@/components/common/CopyButton';
import { ListError, ListSpinner } from '@/components/lists/ListStates';
import { Button } from '@/components/ui/button';
import { useJmapSet } from '@/data/mutations';
import { useJmapList, useJmapObject } from '@/data/objects';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { toast } from '@/hooks/use-toast';
import { useHasObjectPermission, usePermissionCheckers } from '@/hooks/usePermissions';
import { formatDate } from '@/lib/format';
import { errorMessage, friendlySetError } from '@/lib/jmapErrors';
import type { PageProps } from '@/extensions/types';
import { PageHead } from '../Page';
import { rowClass } from '../Rows';
import { useParts } from '../useParts';

const OBJECT = 'x:AppPassword';
const PREFIX = 'sysAppPassword';
/** More than anyone is allowed to keep, so the page holds them all. */
const MOST = 100;

interface AppPassword {
  id: string;
  name: string;
  made: string | null;
  ends: string | null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null;
}

/** The password, shown the one time the server gives it out. */
function Made({ name, secret, onDone }: { name: string; secret: string; onDone: () => void }) {
  const { t } = useTranslation();
  return (
    <section
      aria-label={t('solel.appPasswords.madeLabel', 'Your new app password')}
      className="flex flex-col items-start gap-3 rounded-2xl bg-muted p-5"
    >
      <p className="text-[15px] font-medium leading-[1.35] [overflow-wrap:anywhere]">
        {t('solel.appPasswords.madeFor', 'The password for {{name}}', { name })}
      </p>
      <div className="flex w-full items-center gap-2">
        <code className="min-w-0 flex-1 select-all break-all rounded-lg bg-card px-3 py-2.5 font-mono text-sm">
          {secret}
        </code>
        <CopyButton value={secret} label={t('solel.appPasswords.password', 'password')} />
      </div>
      <p className="text-[13px] leading-[1.4] text-muted-foreground">
        {t(
          'solel.appPasswords.madeOnce',
          'Copy it into the mail app now. It isn’t shown again; if you lose it, delete this one and make another.',
        )}
      </p>
      <Button type="button" variant="outline" onClick={onDone}>
        {t('solel.appPasswords.done', 'Done')}
      </Button>
    </section>
  );
}

export function AppPasswordsPage({ viewName, section }: PageProps) {
  const { t } = useTranslation();
  const { outside } = useParts();
  const { hasPermission } = usePermissionCheckers();
  const canCreate = useHasObjectPermission(PREFIX, 'Create');
  const canDestroy = useHasObjectPermission(PREFIX, 'Destroy');
  const nameId = useId();

  const listed = useJmapList(OBJECT, {
    limit: MOST,
    properties: ['id', 'description', 'createdAt', 'expiresAt'],
  });
  // The most a person may keep is a setting of the server's, which only those who look after it can read.
  const canReadLimit = hasPermission('sysAuthenticationGet');
  const authentication = useJmapObject('x:Authentication', 'singleton', ['maxAppPasswords'], {
    enabled: canReadLimit,
    staleTime: 60_000,
  }).data;
  const most = typeof authentication?.maxAppPasswords === 'number' ? authentication.maxAppPasswords : null;

  const set = useJmapSet(OBJECT);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [made, setMade] = useState<{ name: string; secret: string } | null>(null);
  const [deleting, setDeleting] = useState<AppPassword | null>(null);

  const title = t('solel.appPasswords.title', 'App passwords');
  useDocumentTitle(title);

  const passwords: AppPassword[] = (listed.data?.list ?? [])
    .map((item) => ({
      id: String(item.id),
      name: text(item.description) ?? t('solel.appPasswords.unnamed', 'No name'),
      made: text(item.createdAt),
      ends: text(item.expiresAt),
    }))
    .sort((a, b) => (a.made ?? '').localeCompare(b.made ?? ''));
  const full = most !== null && listed.data !== undefined && passwords.length >= most;

  const make = async (event: FormEvent) => {
    event.preventDefault();
    const wanted = name.trim();
    if (set.isPending) return;
    if (!wanted) {
      setProblem(t('solel.appPasswords.nameFirst', 'Give it a name first, so you know which app it’s for.'));
      return;
    }
    setProblem(null);
    try {
      const result = await set.mutateAsync({ create: { made: { description: wanted } } });
      const refused = result.notCreated?.made;
      const secret = text(result.created?.made?.secret);
      if (refused) setProblem(friendlySetError(refused));
      else if (!secret) setProblem(t('solel.appPasswords.noSecret', 'The server made it but didn’t say the password.'));
      else {
        setMade({ name: wanted, secret });
        setName('');
      }
    } catch (err) {
      setProblem(errorMessage(err));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    const target = deleting;
    try {
      const result = await set.mutateAsync({ destroy: [target.id] });
      const refused = result.notDestroyed?.[target.id];
      if (refused) throw new Error(friendlySetError(refused));
    } catch (err) {
      toast({
        title: t('solel.appPasswords.deleteFailed', 'Couldn’t delete {{name}}', { name: target.name }),
        description: errorMessage(err),
        variant: 'destructive',
      });
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div>
      <PageHead
        title={title}
        lede={
          outside
            ? t(
                'solel.appPasswords.ledeId',
                'A mail app that can’t sign in with Solel//id, such as Solel Mail on your server or a phone’s Mail app, uses one of these instead. Each is shown once, when you make it.',
              )
            : t(
                'solel.appPasswords.lede',
                'A mail app on your phone or computer uses one of these instead of your own password. Each is shown once, when you make it.',
              )
        }
      />

      <div className="mt-5 flex max-w-[640px] flex-col gap-5 min-[2400px]:max-w-[820px]">
        {made && <Made name={made.name} secret={made.secret} onDone={() => setMade(null)} />}

        {listed.isError && (
          <ListError
            message={errorMessage(
              listed.error,
              t('solel.appPasswords.loadFailed', 'Couldn’t load your app passwords.'),
            )}
            onRetry={() => void listed.refetch()}
          />
        )}
        {listed.isPending && <ListSpinner />}

        {listed.data &&
          (passwords.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">{t('solel.appPasswords.none', 'You have none yet.')}</p>
          ) : (
            <ul aria-label={title}>
              {passwords.map((password) => (
                <li key={password.id} className={rowClass}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium leading-[1.35] [overflow-wrap:anywhere]">
                      {password.name}
                    </span>
                    <span className="block text-[13px] leading-[1.4] text-muted-foreground">
                      {[
                        password.made &&
                          t('solel.appPasswords.madeOn', 'Made {{date}}', { date: formatDate(password.made) }),
                        password.ends &&
                          t('solel.appPasswords.endsOn', 'stops working {{date}}', {
                            date: formatDate(password.ends),
                          }),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </span>
                  {canDestroy && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-none text-destructive shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--destructive)_30%,transparent)] hover:shadow-[inset_0_0_0_1px_var(--destructive)]"
                      aria-label={t('solel.appPasswords.deleteNamed', 'Delete {{name}}', { name: password.name })}
                      onClick={() => setDeleting(password)}
                    >
                      {t('solel.appPasswords.delete', 'Delete')}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          ))}

        {most !== null && (
          <p className="text-[13px] leading-[1.4] text-dim">
            {full
              ? t('solel.appPasswords.full', 'You have {{count}}, the most you can have. Delete one to make another.', {
                  count: most,
                })
              : t('solel.appPasswords.upTo', 'You can have up to {{count}}.', { count: most })}
          </p>
        )}

        {canCreate && !full && (
          <form
            onSubmit={(event) => void make(event)}
            className="flex flex-col items-start gap-5"
            aria-busy={set.isPending}
          >
            <div className="w-full">
              <label htmlFor={nameId} className="block text-[13px] font-semibold leading-[1.4]">
                {t('solel.appPasswords.name', 'Name')}
              </label>
              <input
                id={nameId}
                type="text"
                value={name}
                maxLength={120}
                autoComplete="off"
                placeholder={t('solel.appPasswords.namePlaceholder', 'Like iPhone Mail')}
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? `${nameId}-problem` : undefined}
                onChange={(event) => {
                  setName(event.target.value);
                  setProblem(null);
                }}
                className="field-bare mt-1 w-full"
              />
              {problem && (
                <p id={`${nameId}-problem`} role="alert" className="mt-2 text-[13px] leading-[1.4] text-destructive">
                  {problem}
                </p>
              )}
            </div>
            <Button type="submit" size="lg" disabled={set.isPending}>
              {set.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {t('solel.appPasswords.make', 'Make an app password')}
            </Button>
            <p className="text-[13px] leading-[1.4] text-muted-foreground">
              {t('solel.appPasswords.morePrefix', 'To give one an end date or limit where it works,')}{' '}
              <Link
                to={`/${section}/${viewName}/new`}
                className="rounded-sm font-semibold text-brand-text underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {t('solel.appPasswords.more', 'make it with more choices')}
              </Link>
              .
            </p>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t('solel.appPasswords.deleteTitle', 'Delete {{name}}?', { name: deleting?.name ?? '' })}
        description={t(
          'solel.appPasswords.deleteMore',
          'The mail app that uses it stops getting mail until you give it a new one.',
        )}
        confirmLabel={t('solel.appPasswords.delete', 'Delete')}
        variant="destructive"
        onConfirm={remove}
      />
    </div>
  );
}
