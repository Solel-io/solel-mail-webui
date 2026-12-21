/*
 * SPDX-FileCopyrightText: 2026 Solel//io
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { cn } from '@/lib/utils';

/** The Mail tile, as Solel//os and Solel//id draw it. */
export function MailTile({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={cn('block shrink-0', className)}>
      <rect width="120" height="120" rx="35" fill="#FF9A66" />
      <rect
        x="22"
        y="34"
        width="76"
        height="54"
        rx="10"
        strokeWidth="6"
        fill="none"
        stroke="#1A120D"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 41L60 63L92 41"
        strokeWidth="6"
        fill="none"
        stroke="#1A120D"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="63" r="16" fill="#FF9A66" />
      <path
        d="M49.92 12 29.5 82C18.97 75.24 12 63.44 12 50C12 29.04 28.97 12.05 49.92 12ZM88 50C88 69.58 73.18 85.71 54.15 87.78L73.81 20.38C82.46 27.34 88 38.03 88 50ZM66.78 15.9 45.82 87.77C42.67 87.43 39.64 86.7 36.77 85.63L58 12.84C61.08 13.5 64.03 14.54 66.78 15.9Z"
        transform="translate(44.21 47.21) scale(0.3158)"
        fill="#8A2C08"
      />
      <rect x="0.5" y="0.5" width="119" height="119" rx="34.5" fill="none" stroke="#1A120D" strokeOpacity="0.08" />
    </svg>
  );
}

/** Solel//id's mark: the sun with its two eyes. */
export function IdMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 -55 110 110" aria-hidden="true" className={cn('block shrink-0', className)}>
      <path
        fill="#FF5B1F"
        d="M110 0C110 30.38 85.38 55 55 55C24.62 55 0 30.38 0 0C0 -30.38 24.62 -55 55 -55C85.38 -55 110 -30.38 110 0ZM83.08 -17.08C83.08 -21.08 79.84 -24.32 75.84 -24.32C72.49 -24.32 69.67 -22.04 68.85 -18.95L64.89 -5.36C64.67 -4.68 64.55 -3.94 64.55 -3.18C64.55 0.81 67.79 4.05 71.79 4.05C75.14 4.05 77.96 1.78 78.78 -1.31L82.74 -14.9C82.96 -15.59 83.08 -16.32 83.08 -17.08ZM46.89 -17.08C46.89 -21.08 43.65 -24.32 39.66 -24.32C36.31 -24.32 33.49 -22.04 32.66 -18.95L28.71 -5.36C28.49 -4.68 28.37 -3.94 28.37 -3.18C28.37 0.81 31.61 4.05 35.61 4.05C38.96 4.05 41.77 1.78 42.6 -1.31L46.56 -14.9C46.78 -15.59 46.89 -16.32 46.89 -17.08Z"
      />
    </svg>
  );
}

/**
 * A Solel word mark set in type: lower case, with its slashes in flare whatever the colour of the word.
 * `part` is what follows the slashes: "mail", "id".
 */
export function WordMark({ part, className }: { part: string; className?: string }) {
  return (
    <span role="img" aria-label={`Solel//${part}`} className={cn('wordmark', className)}>
      <span aria-hidden="true">
        solel<span className="text-flare">{'//'}</span>
        {part}
      </span>
    </span>
  );
}

/** The tile and word mark together, as the bar shows them. */
export function MailBrand({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-3 text-[21px] leading-none sm:text-2xl', className)}>
      <MailTile className="h-[30px] w-[30px] sm:h-8 sm:w-8" />
      <WordMark part="mail" className="text-[0.93em]" />
    </span>
  );
}
