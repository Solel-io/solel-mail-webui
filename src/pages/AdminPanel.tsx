/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Changed for Solel//mail in December 2026.
 */

import { lazy, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/authStore';
import { useSchemaStore } from '@/stores/schemaStore';
import { useAccountStore } from '@/stores/accountStore';
import { useUIStore } from '@/stores/uiStore';
import { useSessionInit } from '@/data/session';
import { errorMessage } from '@/lib/jmapErrors';
import { MainContent } from '@/components/layout/MainContent';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { LoadingFallback } from '@/components/common/LoadingFallback';
import {
  findFirstAccessibleLinkInLayout,
  findFirstVisibleLinkInLayout,
  isLinkAccessible,
  layoutContainsLink,
  visibleLayouts,
} from '@/lib/layout';
import { useCanAccess, usePermissionCheckers } from '@/hooks/usePermissions';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { friendlyName } from '@/hooks/useGlobalSearch';
import { rememberLastVisited, sectionLandingLink } from '@/lib/lastVisited';
import { parseAdminRoute } from '@/lib/adminRoute';
import { resolveObject } from '@/lib/schemaResolver';
import { getBasePath } from '@/lib/basePath';
import { Bar } from '@/solel/Bar';
import { Door, DoorLine } from '@/solel/Door';
import { Foot } from '@/solel/Foot';
import { areaLabel, partLabel, SETTINGS_VIEW } from '@/solel/labels';
import { FootParts, SideParts } from '@/solel/Parts';
import { ACCOUNT_AREA, SERVER_AREA, SETTINGS_AREA } from '@/solel/shape';
import { signOut } from '@/solel/signIn';
import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

const BootstrapWizard = lazy(() =>
  import('@/components/bootstrap/BootstrapWizard').then((m) => ({ default: m.BootstrapWizard })),
);

/** A page for when the session is signed in but can't be used: say so, offer the next step and a way out. */
function SessionAlert({ title, detail, children }: { title: string; detail: string; children?: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Door role="alert" title={title} lede={detail}>
      <div className="flex flex-col gap-4">
        {children}
        <DoorLine label={t('solel.signOut', 'Sign out')} onGo={() => signOut(navigate)} />
      </div>
    </Door>
  );
}

/** Which area a visitor lands in when they ask for none: the server for /admin, their mailbox otherwise. */
function preferredArea(): string {
  return getBasePath().endsWith('/admin') ? SERVER_AREA : ACCOUNT_AREA;
}

/** On a setting's page, the way back to the list of every setting. */
function BackToSettings() {
  const { t } = useTranslation();
  return (
    <Link
      to={`/${SERVER_AREA}/${SETTINGS_VIEW}`}
      className="-ml-1 mb-1 inline-flex h-11 items-center gap-1 rounded-sm pr-2 text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:h-9"
    >
      <ChevronLeft aria-hidden="true" className="h-4 w-4" />
      {t('solel.settings.title', 'Settings')}
    </Link>
  );
}

export default function AdminPanel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { section, '*': splat } = useParams<{
    section?: string;
    '*'?: string;
  }>();

  const schema = useSchemaStore((s) => s.schema);

  const { viewName, id } = parseAdminRoute(splat, (name) => !!schema && resolveObject(schema, name) !== null);

  const edition = useAccountStore((s) => s.edition);
  const activeAccountId = useAuthStore((s) => s.activeAccountId);
  const setActiveSection = useUIStore((s) => s.setActiveSection);
  const canViewBootstrap = useCanAccess('x:Bootstrap');
  const { canGet, hasPermission: hasPerm } = usePermissionCheckers();

  const init = useSessionInit();

  const searchIndex = useSchemaStore((s) => s.searchIndex);
  const pageTitle = useMemo(() => {
    if (!section) return 'Solel//mail';
    if (!viewName) return areaLabel(section);
    let label: string | undefined;
    for (const entry of searchIndex) {
      if (entry.type !== 'link' || entry.viewName !== viewName) continue;
      if (entry.section === section) {
        label = entry.text;
        break;
      }
      label ??= entry.text;
    }
    const name = partLabel(viewName, label ?? friendlyName(viewName));
    const one = schema?.lists[viewName]?.singularName ?? name;
    const title = id === 'new' ? t('form.createTitle', 'Create {{name}}', { name: one }) : name;
    return title === areaLabel(section) ? title : `${title} · ${areaLabel(section)}`;
  }, [section, viewName, id, searchIndex, schema, t]);

  useDocumentTitle(pageTitle);

  const hasNoVisiblePages = useMemo(
    () => schema !== null && visibleLayouts(schema, canGet, hasPerm).length === 0,
    [schema, canGet, hasPerm],
  );
  const isBootstrapMode = hasNoVisiblePages && canViewBootstrap;

  useEffect(() => {
    if (!init.isSuccess || !schema) return;
    if (isBootstrapMode) return;
    const layouts = visibleLayouts(schema, canGet, hasPerm);
    const preferred = preferredArea();
    const byPreference = [...layouts].sort((a, b) => Number(b.name === preferred) - Number(a.name === preferred));
    const pickDefault = (): { layoutName: string; link: string | null } | null => {
      for (const layout of byPreference) {
        const link = findFirstAccessibleLinkInLayout(schema, layout, edition, canGet, hasPerm);
        if (link) return { layoutName: layout.name, link };
      }
      if (byPreference[0]) {
        return {
          layoutName: byPreference[0].name,
          link: findFirstVisibleLinkInLayout(schema, byPreference[0], canGet, hasPerm),
        };
      }
      return null;
    };

    const redirectTo = (layoutName: string, link: string | null) => {
      setActiveSection(layoutName);
      if (link) navigate(`/${layoutName}/${link}`, { replace: true });
    };

    if (section && viewName && !isLinkAccessible(schema, viewName, edition, canGet, hasPerm)) {
      const fallback = pickDefault();
      if (fallback && (fallback.layoutName !== section || fallback.link !== viewName)) {
        redirectTo(fallback.layoutName, fallback.link);
        return;
      }
    }

    if (section && viewName) {
      const ownLayout = layouts.find((l) => l.name.toLowerCase() === section.toLowerCase());
      setActiveSection(ownLayout?.name ?? layouts[0]?.name ?? section);
      if (ownLayout && layoutContainsLink(ownLayout, viewName)) rememberLastVisited(ownLayout.name, viewName);
      return;
    }

    if (section) {
      const ownLayout = layouts.find((l) => l.name.toLowerCase() === section.toLowerCase());
      const ownLink = ownLayout ? sectionLandingLink(schema, ownLayout, edition, canGet, hasPerm) : null;
      if (ownLayout && ownLink) {
        redirectTo(ownLayout.name, ownLink);
      } else {
        const target = pickDefault();
        if (target) redirectTo(target.layoutName, target.link);
      }
      return;
    }

    const target = pickDefault();
    if (target) redirectTo(target.layoutName, target.link);
  }, [
    init.isSuccess,
    section,
    viewName,
    schema,
    setActiveSection,
    navigate,
    edition,
    canGet,
    hasPerm,
    isBootstrapMode,
  ]);

  if (init.isPending) {
    return <LoadingFallback fullScreen />;
  }

  if (init.isError) {
    return (
      <SessionAlert title={t('solel.door.noSession', 'That didn’t load.')} detail={errorMessage(init.error)}>
        <DoorLine label={t('solel.door.again', 'Try again')} busy={init.isFetching} onGo={() => void init.refetch()} />
      </SessionAlert>
    );
  }

  if (!schema) return null;

  if (isBootstrapMode) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<LoadingFallback fullScreen />}>
          <BootstrapWizard />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (hasNoVisiblePages) {
    return (
      <SessionAlert
        title={t('solel.door.nothing', 'Nothing here is yours to open.')}
        detail={t(
          'solel.door.nothingMore',
          'You’re signed in, but this account can’t open any page of Solel//mail. Whoever looks after the server can change that.',
        )}
      />
    );
  }

  const onSetting = section === SETTINGS_AREA && !id && schema.layouts.some((layout) => layout.name === SERVER_AREA);

  return (
    <div className="flex min-h-screen flex-col">
      <Bar />
      <div className="app-main">
        <div className="app-grid">
          <SideParts />
          <div className="min-w-0">
            <main>
              {onSetting && <BackToSettings />}
              <ErrorBoundary key={activeAccountId ?? 'none'}>
                <MainContent viewName={viewName} id={id} section={section} />
              </ErrorBoundary>
            </main>
            <FootParts />
          </div>
        </div>
      </div>
      <Foot className="px-5 pb-5 pt-3 md:px-14 md:pb-6 md:pt-4" />
    </div>
  );
}
