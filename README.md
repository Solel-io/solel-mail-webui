# Solel//mail

The web pages of Solel's mail server: where someone with a solel.io mailbox looks after it, and where the people
who run the server look after that.

Solel//mail is a fork of [Stalwart's web interface](https://github.com/stalwartlabs/webui), redrawn in Solel's
Daybreak design language and set up for sign-in with Solel//id. It talks to an unchanged
[Stalwart](https://stalw.art) mail server, which serves it at `/account` and `/admin`.

Solel//io is not affiliated with Stalwart Labs, and Stalwart Labs does not endorse this fork. "Stalwart" is their
name; it appears here only to say what Solel//mail is built on and what server it works with.

## Licence

Solel//mail is free software under the **GNU Affero General Public License, version 3 only**
(`LICENSES/AGPL-3.0-only.txt`).

Stalwart Labs offers its web interface under either the AGPL or its own Stalwart Enterprise License. This fork
takes the AGPL. Files that Stalwart Labs wrote keep its copyright line; a file that Solel//io changed also carries
Solel//io's line, the licence `AGPL-3.0-only`, and a note saying it was changed and when. Files that are only
under the Stalwart Enterprise License are not part of Solel//mail (see below).

The source of the Solel//mail that a server is running is this repository:
<https://github.com/Solel-io/solel-mail-webui>. Every page links to it at its foot.

## What Solel//io changed

From Stalwart's web interface 2.3.1, in December 2026:

- **Left out everything that is Enterprise-only.** The dashboard (`src/features/dashboard`), live tracing
  (`src/features/tracing`), `src/extensions/pages.sel.ts`, and the marked Enterprise snippets in four other files
  are gone, with the chart component and the "Try Enterprise" advert that only they used. Pages and fields that
  need a Stalwart Enterprise licence on the server are hidden instead of being shown with a lock.
- **A new look.** Solel's colours and typefaces (Unbounded, Instrument Sans, IBM Plex Mono), bare pages in place
  of cards, the Solel//mail tile and word mark, and Solel's wording: sentence case and plain names.
- **A new frame.** A bar with a switch between "Your mailbox" and "Server", a bare list of the parts of each at
  the side (at the foot on a phone), and a line at the foot of every page that links to this source.
- **Three pages of its own** (`src/solel/pages`): an overview of your mailbox, an overview of the server made
  only from figures the open-source server has, and one page that lists every server setting.
- **Sign-in without an address step.** A signed-out visitor goes straight to Solel//id; if Solel//id is not
  answering, or a sign-in does not finish, the page says so and offers to try again.

New files are under `src/solel`; the rest of the changes are in the files whose headers say so.

## Working on it

You need Node.js 22 and a Stalwart server (1.2.4 or later) to talk to.

```
npm ci
npm run dev
```

`.env.development` names the server the development pages talk to (`VITE_API_BASE_URL`); `VITE_ACCESS_TOKEN`
can hold an API key so that you skip sign-in while developing. Never commit a real key.

Before you open a pull request:

```
npm run typecheck
npm run lint
npm run format:check
npm run build
```

`./build.sh` builds and zips `dist` to `.ignore/webui.zip`. A Stalwart server installs that zip when its Web
application's resource address points at it and the server's "Update applications" action runs.
