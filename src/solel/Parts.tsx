/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * The list of parts of an area. Written for Solel//mail in December 2026, in place of the web interface's
 * sidebar, whose way of reading the server's layout it keeps.
 */

import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { activeViewName, layoutNavNodes, viewPath } from '@/components/layout/navTree';
import { useUIStore } from '@/stores/uiStore';
import { partLabel, SETTINGS_VIEW } from './labels';
import { partGroups } from './partGroups';
import { rowClass } from './Rows';
import { ACCOUNT_AREA, SERVER_AREA, SETTINGS_AREA } from './shape';
import { signOut } from './signIn';
import { useParts } from './useParts';

function useListedParts() {
  const { pathname } = useLocation();
  const section = useUIStore((s) => s.activeSection);
  const { listedLayout, partVisible } = useParts();
  const layout = listedLayout(section);
  if (!layout) return null;
  const nodes = layoutNavNodes(layout);
  const active = section === SETTINGS_AREA ? SETTINGS_VIEW : activeViewName(nodes, pathname, layout.name);
  return { layout, groups: partGroups(nodes, partVisible), active };
}

function SignOut({ className }: { className?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => signOut(navigate)}
      className={cn(
        'rounded-sm text-left text-[15px] font-medium text-destructive outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      {t('solel.signOut', 'Sign out')}
    </button>
  );
}

/** The list at the side of a wide page: bare links, the open one marked with a dash. */
export function SideParts() {
  const listed = useListedParts();
  if (!listed) return null;
  const { layout, groups, active } = listed;
  return (
    <nav
      aria-label={layout.name === ACCOUNT_AREA ? 'Your mailbox' : 'Server'}
      className="hidden min-w-0 pt-3 min-[1100px]:block"
    >
      {groups.map((group, index) => (
        <div
          key={group.title || `loose-${index}`}
          role={group.title ? 'group' : undefined}
          aria-label={group.title || undefined}
          className={cn(!group.title && index > 0 && 'mt-[18px]')}
        >
          {group.title && (
            <p aria-hidden="true" className="truncate pb-1.5 pl-7 pt-[18px] text-xs font-semibold text-dim">
              {group.title}
            </p>
          )}
          <ul>
            {group.links.map((node) => {
              const isActive = node.viewName === active;
              return (
                <li key={node.viewName}>
                  <Link
                    to={viewPath(layout.name, node.viewName)}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'relative flex h-10 items-center rounded-sm pl-7 text-[15px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
                      isActive &&
                        'font-semibold text-foreground before:absolute before:left-0 before:top-1/2 before:h-0.5 before:w-4 before:-translate-y-1/2 before:bg-foreground',
                    )}
                  >
                    <span className="truncate">{partLabel(node.viewName, node.name)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <SignOut className="ml-7 mt-4 flex h-10 items-center" />
    </nav>
  );
}

function FootTitle({ children }: { children: ReactNode }) {
  return <h2 className="section-title mb-1">{children}</h2>;
}

/** The same list at the foot of a narrow page, as rows to press. */
export function FootParts() {
  const { t } = useTranslation();
  const listed = useListedParts();
  if (!listed) return null;
  const { layout, groups, active } = listed;
  const more =
    layout.name === SERVER_AREA
      ? t('solel.parts.moreServer', 'More of the server')
      : t('solel.parts.moreSettings', 'More settings');
  return (
    <nav aria-label={more} className="mt-10 flex flex-col gap-8 min-[1100px]:hidden">
      {groups.map((group, index) => (
        <div key={group.title || `loose-${index}`}>
          {(group.title || index === 0) && <FootTitle>{group.title || more}</FootTitle>}
          <ul>
            {group.links.map((node) => {
              const isActive = node.viewName === active;
              return (
                <li key={node.viewName} className="border-b border-border last:border-b-0">
                  <Link
                    to={viewPath(layout.name, node.viewName)}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(rowClass, 'border-b-0')}
                  >
                    <span
                      className={cn(
                        'min-w-0 flex-1 text-[15px] leading-[1.35]',
                        isActive ? 'font-semibold' : 'font-medium',
                      )}
                    >
                      {partLabel(node.viewName, node.name)}
                    </span>
                    <ChevronRight aria-hidden="true" className="h-5 w-5 flex-none text-icon-quiet" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <SignOut className="-mt-2 flex min-h-11 items-center self-start px-1" />
    </nav>
  );
}
