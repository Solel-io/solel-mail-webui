/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { Form, Layout, LayoutItem, LayoutSubItem, List, Schema } from '@/types/schema';
import {
  groupLabel,
  MAILBOX_VIEW,
  nameInSentence,
  ownLede,
  ownName,
  partLabel,
  plain,
  SERVER_VIEW,
  SETTINGS_VIEW,
} from './labels';

/** The server's names for its three areas. */
export const ACCOUNT_AREA = 'Account';
export const SERVER_AREA = 'Management';
export const SETTINGS_AREA = 'Settings';

const ORDER = [ACCOUNT_AREA, SERVER_AREA, SETTINGS_AREA];

function hasLink(layout: Layout, viewName: string): boolean {
  return layout.items.some((item) => 'link' in item && item.link.viewName === viewName);
}

function link(name: string, viewName: string): LayoutItem {
  return { link: { name, icon: '', viewName } };
}

function labelled<T extends object>(item: T): T {
  return 'label' in item && typeof item.label === 'string' ? { ...item, label: plain(item.label) } : item;
}

/** The server writes its titles and labels in title case; Solel//mail writes in sentence case. */
function plainList(list: List, viewName: string): List {
  return {
    ...list,
    title: ownName(viewName) ?? plain(list.title),
    subtitle: ownLede(viewName) ?? list.subtitle,
    singularName: nameInSentence(list.singularName),
    pluralName: nameInSentence(list.pluralName),
    columns: list.columns.map(labelled),
    filters: list.filters?.map(labelled),
    itemActions: list.itemActions?.map(labelled),
    massActions: list.massActions?.map(labelled),
  };
}

function plainForm(form: Form, viewName: string): Form {
  return {
    ...form,
    title: form.title ? (ownName(viewName) ?? plain(form.title)) : form.title,
    subtitle: form.subtitle ? (ownLede(viewName) ?? form.subtitle) : form.subtitle,
    sections: form.sections.map((section) => ({
      ...section,
      title: section.title ? plain(section.title) : section.title,
      fields: section.fields.map(labelled),
    })),
  };
}

/** Parts and groups go by Solel//mail's names everywhere they are read: the list of parts, search, the tab's title. */
function namedSubItems(items: LayoutSubItem[]): LayoutSubItem[] {
  return items.map((item) =>
    item.type === 'link'
      ? { ...item, name: partLabel(item.viewName, item.name) }
      : { ...item, name: groupLabel(item.name), items: namedSubItems(item.items) },
  );
}

function namedItems(items: LayoutItem[]): LayoutItem[] {
  return items.map((item) =>
    'link' in item
      ? { link: { ...item.link, name: partLabel(item.link.viewName, item.link.name) } }
      : {
          container: {
            ...item.container,
            name: groupLabel(item.container.name),
            items: namedSubItems(item.container.items),
          },
        },
  );
}

function mapValues<T>(record: Record<string, T>, change: (value: T, key: string) => T): Record<string, T> {
  return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, change(value, key)]));
}

/**
 * The server describes its pages; Solel//mail arranges them. Your mailbox comes first and gets an overview of
 * its own; the server's overview is Solel//mail's own page; and the server's long list of settings is reached as
 * one part of the server area, where its own page lists every setting.
 */
export function shapeSchema(schema: Schema): Schema {
  const layouts = schema.layouts.map((layout): Layout => {
    if (layout.name === ACCOUNT_AREA && !hasLink(layout, MAILBOX_VIEW)) {
      return { ...layout, items: [link('Your mailbox', MAILBOX_VIEW), ...layout.items] };
    }
    if (layout.name === SERVER_AREA) {
      const items = hasLink(layout, SERVER_VIEW) ? layout.items : [link('Overview', SERVER_VIEW), ...layout.items];
      const withSettings =
        schema.layouts.some((other) => other.name === SETTINGS_AREA) && !hasLink(layout, SETTINGS_VIEW)
          ? [...items, link('Settings', SETTINGS_VIEW)]
          : items;
      return { ...layout, items: withSettings };
    }
    return layout;
  });
  const rank = (layout: Layout) => {
    const at = ORDER.indexOf(layout.name);
    return at === -1 ? ORDER.length : at;
  };
  return {
    ...schema,
    lists: mapValues(schema.lists, plainList),
    forms: mapValues(schema.forms, plainForm),
    layouts: [...layouts]
      .sort((a, b) => rank(a) - rank(b))
      .map((layout) => ({ ...layout, items: namedItems(layout.items) })),
  };
}
