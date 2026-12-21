/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

/**
 * The server names its pages in title case ("App Passwords"). Solel//mail writes in sentence case, so a word
 * after the first loses its capital unless it is a name or an abbreviation.
 */
const KEEP = new Set([
  'Sieve',
  'Pyzor',
  'Prometheus',
  'Exchange',
  'Stalwart',
  'Solel',
  'Internet',
  'Milter',
  'Milters',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]);

function lowerWord(word: string): string {
  if (!/^[A-Z][a-z]+$/.test(word) || KEEP.has(word)) return word;
  return word.toLowerCase();
}

/** Names of more than one word that keep their capitals. */
const PHRASES = ['OpenID Connect', 'Let’s Encrypt', "Let's Encrypt"];

export function sentenceCase(text: string): string {
  const kept = PHRASES.find((phrase) => text.includes(phrase));
  if (kept) {
    const at = text.indexOf(kept);
    const before = text.slice(0, at);
    const after = text.slice(at + kept.length);
    return `${before ? `${sentenceCase(before.trimEnd())} ` : ''}${kept}${after ? ` ${lowerRest(after.trimStart())}` : ''}`;
  }
  const words = text.split(' ');
  return words
    .map((word, index) => {
      if (index === 0) return word;
      if (words[index - 1].endsWith(':') || words[index - 1].endsWith('.')) return word;
      return word.split('-').map(lowerWord).join('-');
    })
    .join(' ');
}

function lowerRest(text: string): string {
  return text
    .split(' ')
    .map((word) => word.split('-').map(lowerWord).join('-'))
    .join(' ');
}

/** A thing's name inside a sentence ("New app password"): its first word loses its capital too. */
export function nameInSentence(text: string): string {
  return lowerRest(text);
}

/** The view that Solel//mail adds at the top of the "Your mailbox" area. */
export const MAILBOX_VIEW = 'CustomComponent/Mailbox';
/** The view the server lists first under its management area; Solel//mail draws its own page for it. */
export const SERVER_VIEW = 'CustomComponent/Dashboard';
/** The view that lists every setting of the server, reached as one part of the server area. */
export const SETTINGS_VIEW = 'CustomComponent/Settings';

/** What Solel//mail calls each of the server's areas. Any other area keeps the server's name. */
const AREAS: Record<string, string> = {
  Account: 'Your mailbox',
  Management: 'Server',
  Settings: 'Settings',
};

export function areaLabel(layoutName: string): string {
  return AREAS[layoutName] ?? sentenceCase(layoutName);
}

/** Plainer names for a few of the server's pages, by the view each one opens. */
const PARTS: Record<string, string> = {
  [MAILBOX_VIEW]: 'Your mailbox',
  [SERVER_VIEW]: 'Overview',
  [SETTINGS_VIEW]: 'Settings',
  'x:AccountSettings': 'About you',
  'x:CalendarSettings': 'Working hours',
  Mailbox: 'Folders',
  'x:OAuthGrant': 'Connected apps',
  'x:SpamTrainingSample': 'Spam training',
  VacationResponse: 'Away reply',
  'x:MailRule': 'Filters',
  'x:OAuthClient': 'Sign-in apps',
  'x:QueuedMessage': 'Queue',
};

/** Solel//mail's own name for a page, when it has one, so a page is called what its part is called. */
export function ownName(viewName: string): string | undefined {
  return PARTS[viewName];
}

/** Solel//mail's own line under the name of a page, for the pages people open most. */
const LEDES: Record<string, string> = {
  'x:AccountSettings': 'Your name, language and time zone, and how your mail is stored.',
  'x:AppPassword':
    'A mail app that can’t sign in with Solel//id uses one of these instead. Each is shown once, when you make it.',
  'x:ApiKey': 'For programs that manage this mailbox.',
  'x:OAuthGrant': 'Apps that signed in to this mailbox. Delete one to sign it out.',
  Mailbox: 'The folders in this mailbox.',
  'x:MailRule': 'Rules for mail as it arrives, applied in order.',
  VacationResponse: 'A reply sent for you while you’re away.',
  'x:MaskedEmail': 'Addresses that hide your real one.',
  'x:Account/User': 'Everyone with a mailbox on this server.',
  'x:Domain': 'Addresses this server takes mail for.',
  'x:QueuedMessage': 'Mail waiting to be sent.',
};

export function ownLede(viewName: string): string | undefined {
  return LEDES[viewName];
}

/** Plainer names for a few of the server's groups of pages. */
const GROUPS: Record<string, string> = {
  Credentials: 'Signing in',
  Emails: 'Mail',
};

/** A title or label of the server's, as Solel//mail writes it: sentence case, and "and" for an ampersand. */
export function plain(text: string): string {
  return sentenceCase(text.replace(/\s*&\s*/g, ' and '));
}

/** The name a part goes by in the list of parts. */
export function partLabel(viewName: string, name: string): string {
  return PARTS[viewName] ?? plain(name);
}

/** The name a group of parts goes by. */
export function groupLabel(name: string): string {
  return GROUPS[name] ?? plain(name);
}

/** Up to two letters for the round mark that stands for the person signed in. */
export function initials(name: string | undefined | null): string {
  const base = (name ?? '').split('@')[0].trim();
  if (!base) return '';
  const words = base.split(/[\s._-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : base.slice(0, 2);
  return letters.toUpperCase();
}
