/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Changed for Solel//mail in December 2026.
 */

import { useAccountStore } from '@/stores/accountStore';
import { useSchemaStore } from '@/stores/schemaStore';
import { useIsCommunity, usePermissionCheckers } from '@/hooks/usePermissions';
import { findFirstAccessibleLinkInLayout, isLinkEnterprise, isLinkVisible, visibleLayouts } from '@/lib/layout';
import { sectionLandingLink } from '@/lib/lastVisited';
import type { Layout } from '@/types/schema';
import { viewPath } from './navTree';

export function useLayoutNavigation() {
  const schema = useSchemaStore((s) => s.schema);
  const edition = useAccountStore((s) => s.edition);
  const isCommunity = useIsCommunity();
  const { canGet, hasPermission } = usePermissionCheckers();

  const layouts = schema ? visibleLayouts(schema, canGet, hasPermission) : [];

  return {
    layouts,
    isVisible: (viewName: string) =>
      !schema ||
      (isLinkVisible(schema, viewName, canGet, hasPermission) && !(isCommunity && isLinkEnterprise(schema, viewName))),
    firstPath: (layout: Layout): string | null => {
      if (!schema) return null;
      const link = findFirstAccessibleLinkInLayout(schema, layout, edition, canGet, hasPermission);
      return link ? viewPath(layout.name, link) : null;
    },
    landingPath: (layout: Layout): string | null => {
      if (!schema) return null;
      const link = sectionLandingLink(schema, layout, edition, canGet, hasPermission);
      return link ? viewPath(layout.name, link) : null;
    },
  };
}
