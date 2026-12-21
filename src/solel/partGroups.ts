/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { NavNode } from '@/components/layout/navTree';
import { groupLabel, nameInSentence } from './labels';

export type LinkNode = Extract<NavNode, { kind: 'link' }>;

export interface Group {
  /** Empty for the parts that stand on their own at the top of the list. */
  title: string;
  links: LinkNode[];
}

/**
 * Flattens the server's tree into named groups. A group of one is just that part; a group inside a group is
 * named after both.
 */
export function partGroups(nodes: NavNode[], visible: (viewName: string) => boolean): Group[] {
  const groups: Group[] = [];
  let loose: LinkNode[] = [];
  const flush = () => {
    if (loose.length > 0) groups.push({ title: '', links: loose });
    loose = [];
  };
  const visit = (node: Extract<NavNode, { kind: 'container' }>, prefix: string) => {
    const title = prefix ? `${prefix}, ${nameInSentence(groupLabel(node.name))}` : groupLabel(node.name);
    const links = node.children.filter((child): child is LinkNode => child.kind === 'link' && visible(child.viewName));
    if (links.length === 1 && !prefix) loose.push(links[0]);
    else if (links.length > 0) {
      flush();
      groups.push({ title, links });
    }
    for (const child of node.children) if (child.kind === 'container') visit(child, title);
  };
  for (const node of nodes) {
    if (node.kind === 'link') {
      if (visible(node.viewName)) loose.push(node);
    } else {
      visit(node, '');
    }
  }
  flush();
  return groups;
}
