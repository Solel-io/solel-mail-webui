/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Changed for Solel//mail in December 2026.
 */

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Door, DoorLine } from '@/solel/Door';

import { useAuthStore } from '@/stores/authStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getBasePath } from '@/lib/basePath';
import { errorMessage } from '@/lib/jmapErrors';
import { exchangeCode, getStoredOAuthData, clearStoredOAuthData, getOAuthRedirectUri } from '@/services/auth/oauth';

const exchanges = new Map<string, ReturnType<typeof exchangeCode>>();

function exchangeCodeOnce(...args: Parameters<typeof exchangeCode>): ReturnType<typeof exchangeCode> {
  const code = args[0];
  let pending = exchanges.get(code);
  if (!pending) {
    pending = exchangeCode(...args);
    exchanges.set(code, pending);
  }
  return pending;
}

export default function OAuthCallback() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useDocumentTitle(t('oauth.title', 'Signing in'));

  useEffect(() => {
    let cancelled = false;
    async function handleCallback() {
      try {
        const code = searchParams.get('code');
        const stateParam = searchParams.get('state');
        const errorParam = searchParams.get('error');
        const errorDescription = searchParams.get('error_description');

        if (errorParam) {
          throw new Error(errorDescription || errorParam);
        }

        if (!code || !stateParam) {
          throw new Error(t('oauth.missingParams', 'Missing authorization code or state parameter'));
        }

        const { codeVerifier, tokenEndpoint, state, returnUrl, endSessionEndpoint, clientId, resource } =
          getStoredOAuthData();

        if (!state || state !== stateParam) {
          throw new Error(t('oauth.stateMismatch', 'State parameter mismatch. Please try logging in again.'));
        }

        if (!codeVerifier || !tokenEndpoint || !clientId) {
          throw new Error(t('oauth.missingData', 'Missing OAuth session data. Please try logging in again.'));
        }

        const redirectUri = getOAuthRedirectUri();
        const tokenResponse = await exchangeCodeOnce(
          code,
          codeVerifier,
          tokenEndpoint,
          redirectUri,
          clientId,
          resource,
        );
        if (cancelled) return;

        useAuthStore
          .getState()
          .setTokens(
            tokenResponse.access_token,
            tokenResponse.refresh_token ?? null,
            tokenResponse.expires_in ?? Number.NaN,
            tokenEndpoint,
            endSessionEndpoint,
            clientId,
            resource,
          );

        clearStoredOAuthData();

        const basePath = getBasePath();
        const stripBase = (p: string) => (basePath && p.startsWith(basePath) ? p.slice(basePath.length) || '/' : p);
        const candidate = returnUrl ? stripBase(returnUrl) : '/';
        const isAuthPath =
          candidate === '/login' ||
          candidate.startsWith('/login?') ||
          candidate === '/oauth/callback' ||
          candidate.startsWith('/oauth/callback?');
        const destination = isAuthPath ? '/' : candidate;
        navigate(destination, { replace: true });
      } catch (err) {
        if (cancelled) return;
        clearStoredOAuthData();
        setError(errorMessage(err, t('oauth.error', 'Authentication failed')));
      }
    }

    void handleCallback();
    return () => {
      cancelled = true;
    };
  }, [navigate, searchParams, t]);

  if (error) {
    return (
      <Door
        role="alert"
        title={t('solel.door.failed', 'That didn’t finish.')}
        lede={t('solel.door.failedLede', 'Solel//id didn’t sign you in, so nothing has changed.')}
        note={error}
      >
        <DoorLine label={t('solel.door.again', 'Try again')} href={`${getBasePath()}/login`} />
      </Door>
    );
  }

  return (
    <Door role="status" title={t('solel.door.going', 'One moment.')}>
      <DoorLine label={t('solel.door.finishing', 'Letting you in')} busy />
    </Door>
  );
}
