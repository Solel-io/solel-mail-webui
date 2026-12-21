/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { layoutNavNodes, viewPath } from '@/components/layout/navTree';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { partLabel } from '../labels';
import { PageHead, PageRows } from '../Page';
import { partGroups } from '../partGroups';
import { Row, RowGroup } from '../Rows';
import { useParts } from '../useParts';

/** Every setting the server has, by group, with a line to find one. Each row opens that setting's page. */
export function SettingsPage() {
  const { t } = useTranslation();
  const { settings, partVisible } = useParts();
  const [find, setFind] = useState('');

  useDocumentTitle(t('solel.settings.title', 'Settings'));

  const other = t('solel.settings.other', 'More');
  const wanted = find.trim().toLowerCase();
  const groups = (settings ? partGroups(layoutNavNodes(settings), partVisible) : [])
    .map((group) => {
      const title = group.title || other;
      const whole = wanted === '' || title.toLowerCase().includes(wanted);
      const rows = group.links
        .map((node) => ({ viewName: node.viewName, label: partLabel(node.viewName, node.name) }))
        .filter((row) => whole || row.label.toLowerCase().includes(wanted));
      return { title, rows };
    })
    .filter((group) => group.rows.length > 0);

  return (
    <div>
      <PageHead
        title={t('solel.settings.title', 'Settings')}
        lede={t('solel.settings.lede', 'Everything the mail server does. Changes apply when you save each page.')}
      />
      <div className="mt-3 max-w-[760px] min-[2400px]:max-w-[1040px]">
        <label className="flex h-11 items-center gap-3 border-b-2 border-border-strong text-icon-quiet focus-within:border-foreground">
          <Search aria-hidden="true" className="h-4 w-4 flex-none" />
          <input
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder={t('solel.settings.find', 'Find a setting, like spam or TLS')}
            aria-label={t('solel.settings.findLabel', 'Find a setting')}
            className="h-full min-w-0 flex-1 bg-transparent text-[17px] text-foreground outline-none placeholder:text-dim [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
      </div>
      <PageRows className="mt-7">
        {groups.map((group) => (
          <RowGroup key={group.title} title={group.title}>
            {group.rows.map((row) => (
              <Row key={row.viewName} to={viewPath('Settings', row.viewName)} label={row.label} />
            ))}
          </RowGroup>
        ))}
        {groups.length === 0 && (
          <p role="status" className="text-[15px] text-muted-foreground">
            {settings
              ? t('solel.settings.nothing', 'No setting goes by “{{find}}”.', { find: find.trim() })
              : t('solel.settings.none', 'There are no settings you can open.')}
          </p>
        )}
      </PageRows>
    </div>
  );
}
