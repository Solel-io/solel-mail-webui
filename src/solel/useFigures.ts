/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { useQuery } from '@tanstack/react-query';
import { jmapKeys } from '@/data/keys';
import { useJmapList } from '@/data/objects';
import { jmapGet } from '@/services/jmap/client';

/**
 * How many of something there are, asked of the server. `null` until it answers, and when it won't say.
 * Most things can be counted with a query; a few (mail filters) can only be fetched whole.
 */
export function useCount(
  objectName: string,
  options: { enabled?: boolean; filter?: Record<string, unknown>; fetchAll?: boolean } = {},
): number | null {
  const { enabled = true, filter, fetchAll = false } = options;
  const queried = useJmapList(
    objectName,
    { limit: 1, calculateTotal: true, properties: ['id'], ...(filter ? { filter } : {}) },
    { enabled: enabled && !fetchAll, staleTime: 30_000 },
  );
  const fetched = useQuery({
    queryKey: [...jmapKeys.lists(objectName), 'solel-count'],
    queryFn: async ({ signal }) => (await jmapGet(objectName, null, ['id'], { signal })).list?.length ?? 0,
    enabled: enabled && fetchAll,
    staleTime: 30_000,
  });
  if (fetchAll) return fetched.data ?? null;
  return queried.data?.total ?? null;
}

/** A count as a row shows it: the number, or "None". Nothing while the server hasn't answered. */
export function countValue(count: number | null, none: string): string | undefined {
  if (count === null) return undefined;
  return count === 0 ? none : String(count);
}
