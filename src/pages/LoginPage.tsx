/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs <hello@stalw.art>
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Rewritten for Solel//mail in December 2026: no address step, sign-in goes straight to Solel//id.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { startAuthFlow } from '@/services/auth/oauth';
import { Door, DoorLine, DoorLink } from '@/solel/Door';
import { clearSignedOut, findDoor, wasSignedOut, type Door as FoundDoor } from '@/solel/signIn';

type Stage =
  /** Asking the server where sign-in happens, then leaving for it. */
  | { at: 'going' }
  /** The person signed out here; wait to be asked before going anywhere. */
  | { at: 'out' }
  /** Solel//id isn't answering. `own` is the server's own sign-in, when it offered one. */
  | { at: 'down'; own: FoundDoor | null };

export default function LoginPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const originalPath = (location.state as { from?: string } | null)?.from ?? null;
  const [stage, setStage] = useState<Stage>(() => (wasSignedOut() ? { at: 'out' } : { at: 'going' }));
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  useDocumentTitle(t('login.title', 'Sign in'));

  const go = useCallback(async () => {
    setBusy(true);
    try {
      const door = await findDoor();
      if (!door.outside) {
        setStage({ at: 'down', own: door });
        return;
      }
      clearSignedOut();
      await startAuthFlow(door.name, originalPath, { discovery: door.discovery, hint: false });
    } catch {
      setStage({ at: 'down', own: null });
    } finally {
      setBusy(false);
    }
  }, [originalPath]);

  useEffect(() => {
    if (started.current || stage.at !== 'going') return;
    started.current = true;
    void go();
  }, [go, stage.at]);

  if (stage.at === 'going') {
    return (
      <Door role="status" title={t('solel.door.going', 'One moment.')}>
        <DoorLine label={t('solel.door.goingLine', 'Taking you to Solel//id')} busy />
      </Door>
    );
  }

  if (stage.at === 'out') {
    return (
      <Door
        role="status"
        title={t('solel.door.out', 'You’re signed out.')}
        lede={t('solel.door.outLede', 'Solel//mail has let go of this browser. Your mail is safe and still arriving.')}
      >
        <DoorLine label={t('solel.door.signIn', 'Sign in again')} busy={busy} onGo={() => void go()} />
      </Door>
    );
  }

  const own = stage.own;
  return (
    <Door
      role="alert"
      title={t('solel.door.down', 'Nobody’s at the door.')}
      lede={t(
        'solel.door.downLede',
        'Solel//id isn’t answering, so Solel//mail can’t sign you in. Your mail is safe and still arriving.',
      )}
      note={
        <>
          {t('solel.door.downNote', 'Mail apps with an app password keep working.')}
          {own && (
            <>
              {' '}
              <DoorLink
                onClick={() => {
                  clearSignedOut();
                  void startAuthFlow(own.name, originalPath, { discovery: own.discovery, hint: false }).catch(() =>
                    setStage({ at: 'down', own: null }),
                  );
                }}
              >
                {t('solel.door.ownSignIn', 'Look after this server? Sign in on the server itself')}
              </DoorLink>
            </>
          )}
        </>
      }
    >
      <DoorLine label={t('solel.door.again', 'Try again')} busy={busy} onGo={() => void go()} />
    </Door>
  );
}
