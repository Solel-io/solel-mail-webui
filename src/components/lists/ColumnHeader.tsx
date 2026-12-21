/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Changed for Solel//mail in December 2026.
 */

import { useTranslation } from 'react-i18next';
import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { Column } from '@/types/schema';
import type { ListSort } from './listUrlState';

export const HEADER_CELL = 'px-3.5 py-2.5 first:pl-3 last:pr-3 text-left text-xs font-semibold text-muted-foreground';

interface ColumnHeaderProps {
  column: Column;
  sortable: boolean;
  sort: ListSort | null;
  onSort: (field: string) => void;
  className?: string;
}

export function ColumnHeader({ column, sortable, sort, onSort, className: extra }: ColumnHeaderProps) {
  const { t } = useTranslation();
  const direction = sort?.field === column.name ? (sort.ascending ? 'ascending' : 'descending') : 'none';
  const className = cn(HEADER_CELL, extra);

  if (!sortable) {
    return (
      <th scope="col" role="columnheader" className={className}>
        {column.label}
      </th>
    );
  }

  const hint =
    direction === 'none'
      ? t('list.sortAscending', 'Sort ascending')
      : direction === 'ascending'
        ? t('list.sortDescending', 'Sort descending')
        : t('list.sortClear', 'Clear sort');

  return (
    <th scope="col" role="columnheader" aria-sort={direction} className={className}>
      <button
        type="button"
        onClick={() => onSort(column.name)}
        title={hint}
        className="-mx-1 inline-flex items-center gap-1 rounded-md px-1 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {column.label}
        {direction === 'ascending' ? (
          <ChevronUp className="h-3.5 w-3.5" aria-hidden />
        ) : direction === 'descending' ? (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden />
        ) : (
          <ArrowUpDown className="h-3 w-3" aria-hidden />
        )}
      </button>
    </th>
  );
}
