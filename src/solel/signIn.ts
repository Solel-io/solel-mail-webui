/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { getApiBaseUrl } from '@/services/api';
import { buildEndSessionUrl, discover, getPostLogoutRedirectUri, type DiscoveryResponse } from '@/services/auth/oauth';
import { useAuthStore } from '@/stores/authStore';

/**
 * Solel//mail has no "what's your address" step: everyone signs in with Solel//id, and Solel//id asks who they
 * are. The server still wants a name before it says where sign-in happens, so the page asks on behalf of a
 * made-up address at the server's own domain. Nothing is sent to that address and it is never a login hint.
 */
export function probeNames(hostname: string): string[] {
  const labels = hostname.split('.').filter(Boolean);
  const names: string[] = [];
  const isAddress = /^[\d.]+$/.test(hostname) || hostname.includes(':');
  if (!isAddress) {
    for (let start = Math.max(labels.length - 2, 0); start >= 0; start--) {
      names.push(`sign-in@${labels.slice(start).join('.')}`);
    }
  }
  if (names.length === 0) names.push(`sign-in@${hostname}`);
  return names;
}

function serverHostname(): string {
  try {
    return new URL(getApiBaseUrl(), window.location.href).hostname;
  } catch {
    return window.location.hostname;
  }
}

/** True when sign-in happens somewhere other than the mail server itself, which is how Solel//id answers. */
export function isOutsideProvider(discovery: DiscoveryResponse): boolean {
  try {
    const provider = new URL(discovery.authorization_endpoint);
    const server = new URL(getApiBaseUrl(), window.location.href);
    return provider.origin !== server.origin;
  } catch {
    return false;
  }
}

export interface Door {
  /** The name discovery was asked about. */
  name: string;
  discovery: DiscoveryResponse;
  /** True when the server sends people to Solel//id; false when only the server's own sign-in answers. */
  outside: boolean;
}

/**
 * Asks the server where sign-in happens. Prefers an answer that points at an outside provider; falls back to the
 * server's own sign-in so the caller can say that Solel//id isn't answering. Throws when the server says nothing.
 */
export async function findDoor(): Promise<Door> {
  let own: Door | null = null;
  let failure: unknown = null;
  for (const name of probeNames(serverHostname())) {
    try {
      const discovery = await discover(name);
      const door = { name, discovery, outside: isOutsideProvider(discovery) };
      if (door.outside) return door;
      own ??= door;
    } catch (err) {
      failure = err;
    }
  }
  if (own) return own;
  throw failure instanceof Error ? failure : new Error('Discovery failed');
}

const SIGNED_OUT_KEY = 'solel-mail-signed-out';

/** Remembers, for this tab, that the person chose to sign out, so the sign-in page waits to be asked. */
export function markSignedOut(): void {
  try {
    sessionStorage.setItem(SIGNED_OUT_KEY, '1');
  } catch {
    return;
  }
}

export function wasSignedOut(): boolean {
  try {
    return sessionStorage.getItem(SIGNED_OUT_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearSignedOut(): void {
  try {
    sessionStorage.removeItem(SIGNED_OUT_KEY);
  } catch {
    return;
  }
}

/** Signs out of Solel//mail, and of Solel//id too when it offers a way to. */
export function signOut(navigate: (to: string) => void): void {
  const { endSessionEndpoint, logout } = useAuthStore.getState();
  const endSessionUrl = endSessionEndpoint ? buildEndSessionUrl(endSessionEndpoint, getPostLogoutRedirectUri()) : null;
  markSignedOut();
  logout();
  if (endSessionUrl) {
    window.location.href = endSessionUrl;
  } else {
    navigate('/login');
  }
}
