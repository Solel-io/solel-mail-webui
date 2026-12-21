/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

/**
 * The records a domain needs so the world can find this server and trust its mail, and whether each one is
 * published. The server says what it wants in a zone file; what is published is asked of a public resolver
 * from the browser, because the server has no call that looks records up.
 */

export interface ZoneRecord {
  /** Lower case, without the closing dot. */
  name: string;
  type: string;
  /** What follows the type; a TXT record's quoted pieces are joined. */
  data: string;
}

function bare(name: string): string {
  return name.trim().replace(/\.$/, '').toLowerCase();
}

function joinQuoted(data: string): string {
  const pieces = data.match(/"((?:[^"\\]|\\.)*)"/g);
  if (!pieces) return data.trim();
  return pieces.map((piece) => piece.slice(1, -1).replace(/\\(.)/g, '$1')).join('');
}

/** Reads the zone file the server writes: one record a line, a long TXT record spread over lines in brackets. */
export function parseZone(text: string): ZoneRecord[] {
  const records: ZoneRecord[] = [];
  let open: string | null = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith(';')) continue;
    let whole: string;
    if (open !== null) {
      open += ` ${line}`;
      if (!line.includes(')')) continue;
      whole = open.replace(/[()]/g, ' ');
      open = null;
    } else if (line.endsWith('(')) {
      open = line;
      continue;
    } else {
      whole = line;
    }
    const match = /^(\S+)\s+(?:\d+\s+)?(?:IN\s+)?([A-Z]+)\s+(.*)$/i.exec(whole);
    if (!match) continue;
    const type = match[2].toUpperCase();
    records.push({ name: bare(match[1]), type, data: type === 'TXT' ? joinQuoted(match[3]) : match[3].trim() });
  }
  return records;
}

export type RecordKind = 'mx' | 'spf' | 'dkim' | 'dmarc';

export interface WantedRecord {
  kind: RecordKind;
  /** The name to look up. */
  name: string;
  type: 'MX' | 'TXT';
  /** What this server suggests publishing there. */
  suggested: string;
  /** A short way to say which record this is: the mail host, the key's selector. */
  short: string;
}

/** The four kinds of record that decide whether mail arrives and is trusted, out of everything the server lists. */
export function wantedRecords(domain: string, zone: ZoneRecord[]): WantedRecord[] {
  const at = bare(domain);
  const wanted: WantedRecord[] = [];
  for (const record of zone) {
    if (record.type === 'MX' && record.name === at) {
      const host = bare(record.data.split(/\s+/).pop() ?? '');
      if (host) wanted.push({ kind: 'mx', name: at, type: 'MX', suggested: host, short: host });
    }
  }
  const spf = zone.find((r) => r.type === 'TXT' && r.name === at && /^v=spf1(\s|$)/i.test(r.data));
  if (spf) wanted.push({ kind: 'spf', name: at, type: 'TXT', suggested: spf.data, short: spf.data });
  for (const record of zone) {
    if (record.type === 'TXT' && record.name.endsWith(`._domainkey.${at}`)) {
      wanted.push({
        kind: 'dkim',
        name: record.name,
        type: 'TXT',
        suggested: record.data,
        short: record.name.slice(0, -(at.length + 1)),
      });
    }
  }
  const dmarc = zone.find((r) => r.type === 'TXT' && r.name === `_dmarc.${at}` && /^v=DMARC1/i.test(r.data));
  if (dmarc) wanted.push({ kind: 'dmarc', name: dmarc.name, type: 'TXT', suggested: dmarc.data, short: dmarc.data });
  return wanted;
}

/** found: published and right for this server. differs: something is published, but not that. missing: nothing. */
export type RecordState = 'found' | 'differs' | 'missing';

export interface CheckedRecord extends WantedRecord {
  state: RecordState;
  /** What is published at that name now, of this kind. */
  published: string[];
}

function tag(record: string, name: string): string | null {
  for (const part of record.split(';')) {
    const [key, ...rest] = part.split('=');
    if (key.trim().toLowerCase() === name) return rest.join('=').replace(/\s+/g, '');
  }
  return null;
}

/** The parts of an SPF record that say who may send, without the closing "all". */
function spfTerms(record: string): string[] {
  return record
    .toLowerCase()
    .split(/\s+/)
    .slice(1)
    .filter((term) => term && !/^[+?~-]?all$/.test(term));
}

export function judge(wanted: WantedRecord, answers: string[]): CheckedRecord {
  let published: string[];
  let state: RecordState;
  switch (wanted.kind) {
    case 'mx': {
      published = answers.map((answer) => bare(answer.split(/\s+/).pop() ?? '')).filter(Boolean);
      state = published.includes(wanted.suggested) ? 'found' : published.length > 0 ? 'differs' : 'missing';
      break;
    }
    case 'spf': {
      published = answers.filter((answer) => /^v=spf1(\s|$)/i.test(answer));
      const names = (record: string) => {
        const terms = spfTerms(record);
        return spfTerms(wanted.suggested).every((term) => terms.includes(term));
      };
      // Two SPF records at one name is an error for whoever receives the mail, even when one of them is right.
      state = published.length === 0 ? 'missing' : published.length === 1 && names(published[0]) ? 'found' : 'differs';
      break;
    }
    case 'dkim': {
      published = answers.filter((answer) => tag(answer, 'p') !== null);
      const key = tag(wanted.suggested, 'p');
      state = published.some((answer) => tag(answer, 'p') === key)
        ? 'found'
        : published.length > 0
          ? 'differs'
          : 'missing';
      break;
    }
    case 'dmarc': {
      published = answers.filter((answer) => /^v=DMARC1/i.test(answer));
      state = published.length > 0 ? 'found' : 'missing';
      break;
    }
  }
  return { ...wanted, state, published };
}

/** The public resolver the browser asks. It answers in JSON and lets any page ask it. */
export const RESOLVER = { name: '1.1.1.1', url: 'https://cloudflare-dns.com/dns-query' };

const TYPE_NUMBER = { MX: 15, TXT: 16 } as const;

interface ResolverAnswer {
  Status?: number;
  Answer?: { type?: number; data?: string }[];
}

/** What is published at a name, as text. An empty list when there is nothing there. */
export async function lookUp(name: string, type: 'MX' | 'TXT', signal?: AbortSignal): Promise<string[]> {
  const url = `${RESOLVER.url}?name=${encodeURIComponent(name)}&type=${type}`;
  const response = await fetch(url, { headers: { accept: 'application/dns-json' }, signal });
  if (!response.ok) throw new Error(`The resolver answered ${response.status}`);
  const body = (await response.json()) as ResolverAnswer;
  // 0 is an answer, 3 is "no such name". Anything else is the resolver failing, not the record missing.
  if (body.Status !== 0 && body.Status !== 3) throw new Error(`The resolver answered status ${body.Status}`);
  return (body.Answer ?? [])
    .filter((answer) => answer.type === TYPE_NUMBER[type] && typeof answer.data === 'string')
    .map((answer) => (type === 'TXT' ? joinQuoted(answer.data as string) : (answer.data as string).trim()));
}

/** Looks up every record a domain needs. Two records at one name share a lookup. */
export async function checkRecords(wanted: WantedRecord[], signal?: AbortSignal): Promise<CheckedRecord[]> {
  const asked = new Map<string, Promise<string[]>>();
  const ask = (record: WantedRecord) => {
    const key = `${record.type} ${record.name}`;
    let answer = asked.get(key);
    if (!answer) {
      answer = lookUp(record.name, record.type, signal);
      asked.set(key, answer);
    }
    return answer;
  };
  return Promise.all(wanted.map(async (record) => judge(record, await ask(record))));
}
