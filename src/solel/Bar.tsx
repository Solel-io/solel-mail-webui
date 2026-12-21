/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * The bar across the top of every page. Written for Solel//mail in December 2026, in place of the web
 * interface's top bar, whose search and account menu it keeps.
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogOut, Moon, Search, Sun } from 'lucide-react';
import { CommandPalette } from '@/components/common/CommandPalette';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { MailBrand } from './Brand';
import { areaLabel, initials } from './labels';
import { SERVER_AREA, SETTINGS_AREA } from './shape';
import { signOut } from './signIn';
import { useParts } from './useParts';

const IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);

/** The switch between areas: "Your mailbox" and, for someone who looks after the server, "Server". */
function AreaSwitch({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { areas, firstPath } = useParts();
  const section = useUIStore((s) => s.activeSection);
  if (areas.length < 2) return null;
  const open = section === SETTINGS_AREA && areas.some((area) => area.name === SERVER_AREA) ? SERVER_AREA : section;
  return (
    <nav aria-label={t('solel.areas', 'Areas')} className={cn('flex items-center gap-6', className)}>
      {areas.map((area) => {
        const isOpen = area.name === open;
        return (
          <Link
            key={area.name}
            to={firstPath(area) ?? `/${area.name}`}
            aria-current={isOpen ? 'true' : undefined}
            className={cn(
              'relative flex h-11 items-center whitespace-nowrap rounded-sm text-[15px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
              isOpen
                ? 'font-semibold text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground'
                : 'font-medium text-muted-foreground hover:text-foreground',
            )}
          >
            {areaLabel(area.name)}
          </Link>
        );
      })}
    </nav>
  );
}

export function Bar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const accounts = useAuthStore((s) => s.accounts);
  const primaryAccountId = useAuthStore((s) => s.primaryAccountId);
  const activeAccountId = useAuthStore((s) => s.activeAccountId);
  const switchAccount = useAuthStore((s) => s.switchAccount);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const me = (primaryAccountId && accounts[primaryAccountId]?.name) || '';
  const others = Object.keys(accounts).length > 1;

  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  return (
    <>
      <header className="flex flex-none items-center gap-3 px-5 py-2.5 md:gap-6 md:px-14 md:py-[18px]">
        <Link
          to="/"
          aria-label="Solel//mail"
          className="flex min-h-11 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        >
          <MailBrand />
        </Link>

        <AreaSwitch className="ml-auto hidden md:flex" />

        <div className="ml-auto flex items-center gap-1 md:ml-0 md:gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label={t('common.search', 'Search')}
            title={`${t('common.search', 'Search')} (${IS_MAC ? '⌘K' : 'Ctrl K'})`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-quiet hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:h-[34px] md:w-[34px]"
          >
            <Search aria-hidden="true" className="h-[18px] w-[18px]" />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t('solel.you', 'You: {{name}}', { name: me })}
                className="flex h-11 w-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:h-[34px] md:w-[34px]"
              >
                <span
                  aria-hidden="true"
                  className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-avatar text-xs font-bold tracking-[0.02em] text-avatar-foreground"
                >
                  {initials(me)}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              {me && (
                <>
                  <DropdownMenuLabel className="truncate font-mono text-[13px] font-normal text-muted-foreground">
                    {me}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                </>
              )}

              {others && (
                <>
                  <DropdownMenuLabel>{t('solel.mailboxes', 'Mailboxes you can open')}</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={activeAccountId ?? ''} onValueChange={switchAccount}>
                    {Object.entries(accounts).map(([id, info]) => (
                      <DropdownMenuRadioItem key={id} value={id}>
                        <span className="truncate">{info.name || id}</span>
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                </>
              )}

              <DropdownMenuItem onClick={toggleTheme}>
                {theme === 'light' ? (
                  <Moon aria-hidden="true" className="mr-2 h-4 w-4" />
                ) : (
                  <Sun aria-hidden="true" className="mr-2 h-4 w-4" />
                )}
                {theme === 'light'
                  ? t('solel.lookDark', 'Use the dark look')
                  : t('solel.lookLight', 'Use the light look')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => signOut(navigate)}>
                <LogOut aria-hidden="true" className="mr-2 h-4 w-4" />
                {t('solel.signOut', 'Sign out')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <AreaSwitch className="px-5 md:hidden" />

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </>
  );
}
