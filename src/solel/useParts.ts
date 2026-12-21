/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { useLayoutNavigation } from '@/components/layout/useLayoutNavigation';
import { getApiBaseUrl } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import type { Layout } from '@/types/schema';
import { SETTINGS_VIEW } from './labels';
import { SERVER_AREA, SETTINGS_AREA } from './shape';

/** Pages that only make sense when the mail server keeps the password itself. With Solel//id they live there. */
const KEPT_BY_PROVIDER = new Set(['x:AccountPassword', 'x:Passkey']);

/** True when this session was signed in somewhere other than the mail server: with Solel//id. */
export function signedInOutside(tokenEndpoint: string | null): boolean {
  if (!tokenEndpoint) return false;
  try {
    const base = window.location.href;
    return new URL(tokenEndpoint, base).origin !== new URL(getApiBaseUrl(), base).origin;
  } catch {
    return false;
  }
}

/** What the list of parts and the overview pages need to know about where the person may go. */
export function useParts() {
  const { layouts, isVisible, firstPath, landingPath } = useLayoutNavigation();
  const outside = useAuthStore((s) => signedInOutside(s.tokenEndpoint));
  const settings = layouts.find((layout) => layout.name === SETTINGS_AREA) ?? null;
  const server = layouts.find((layout) => layout.name === SERVER_AREA) ?? null;

  /** The areas the switch in the bar offers. Settings is reached from inside the server area. */
  const areas: Layout[] = layouts.filter((layout) => layout.name !== SETTINGS_AREA || !server);

  return {
    layouts,
    areas,
    settings,
    /** True when sign-in is Solel//id's job. */
    outside,
    firstPath,
    landingPath,
    /** The layout whose parts are listed while `section` is open. */
    listedLayout: (section: string): Layout | null => {
      const name = section === SETTINGS_AREA && server ? SERVER_AREA : section;
      return layouts.find((layout) => layout.name === name) ?? null;
    },
    partVisible: (viewName: string): boolean => {
      if (viewName === SETTINGS_VIEW) return settings !== null;
      if (outside && KEPT_BY_PROVIDER.has(viewName)) return false;
      return isVisible(viewName);
    },
  };
}
