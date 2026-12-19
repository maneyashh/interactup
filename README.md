# InteractUp

A locally runnable, multi-page Next.js rebuild of InteractUp. Public copy, program listings, event listings, reach labels, FAQs, gallery entries, and editable pages are stored in Prisma-backed database records and initialized from `prisma/seed.ts` plus the JSON data files under `data/`. The logo and media files already present in `public/` are retained project assets; verify their subjects and publication rights before use.

## Requirements

- Node.js 20.9 or later (Node 22 LTS recommended)
- npm
- SQLite for local setup (bundled with Prisma; no separate server), or a PostgreSQL database

## Install and run locally

```sh
npm install
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Edit `.env` as described below, then initialize the database and run the development server:

```sh
npm run db:setup
npm run dev
```

Open <http://localhost:3000>. The default database URL in `.env.example` is `file:./dev.db`; Prisma resolves this relative to `prisma/schema.prisma`, so the local database is `prisma/dev.db`. This file is ignored by Git.

`npm run db:setup` generates a Prisma Client for the selected provider, applies the current schema with `prisma db push`, then adds any missing seed records. The seed is intentionally non-destructive: it does not replace edits already made in the admin, or erase submissions and event registrations. After changing `DATABASE_URL` between SQLite and PostgreSQL, rerun `npm run db:setup` so the client and schema match the selected provider.

Useful commands:

```sh
npm run dev          # Generate Prisma Client, then start Next.js in development
npm run build        # Generate Prisma Client and make a production build
npm start            # Serve the production build
npm run lint         # ESLint
npm run typecheck    # TypeScript check
npm run content:audit # List seeded sample content; check event sources and dates
npx playwright install chromium # first run only; CI installs Chromium automatically
npm run e2e          # Production browser, accessibility, route, and size-budget checks
npm run db:generate  # Generate Prisma Client for DATABASE_URL's provider
npm run db:push      # Apply schema to the configured database
npm run db:seed      # Add missing initial content
npm run db:studio    # Open Prisma Studio for the configured database
```

The Next.js dev/build commands use the webpack builder for this project. The Prisma wrapper chooses SQLite or PostgreSQL from `DATABASE_URL`; SQLite is the default. Database setup and seeding load `.env` automatically.

## Environment variables

Copy `.env.example` to `.env`. Do not commit `.env` or put credentials in source code.

| Variable | Required? | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Prisma connection. Local SQLite: `file:./dev.db`. PostgreSQL: `postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public`. URL-encode reserved characters in credentials. |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Public canonical origin used for metadata, structured event links, `robots.txt`, and the sitemap; include `https://` in production. |
| `ADMIN_SESSION_SECRET` | Yes for admin | Private random key used to sign the HTTP-only admin session cookie. Use a different, long random value in every environment. |
| `ADMIN_PASSWORD_HASH` | Yes in production | bcrypt hash of the admin password. Never store the production password itself in source control. |
| `ADMIN_PASSWORD` | Local development only | Optional plain passphrase accepted only outside production, to make local setup easier. Production deliberately refuses this fallback. |
| `RESEND_API_KEY` | No | Optional Resend API key for email notifications when public forms are submitted. Without it, submissions are still saved in the database. |
| `NOTIFICATION_EMAIL` | No | Destination email for optional form notifications. Configure together with `RESEND_API_KEY`. |
| `EMAIL_FROM` | No | Optional verified sender shown on notification emails. Configure a sender accepted by your email account/provider before production use. |

### Configure admin sign-in

Generate a strong session secret locally and put the output in `ADMIN_SESSION_SECRET` (do not share it):

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

For **local development only**, set `ADMIN_PASSWORD` in `.env` to a passphrase of your choice. The admin is at <http://localhost:3000/admin>. The development fallback is disabled in production.

For **production**, generate a bcrypt hash locally, copy only the resulting hash into `ADMIN_PASSWORD_HASH`, and leave `ADMIN_PASSWORD` empty:

```sh
node -e "require('bcryptjs').hash('replace-this-with-a-long-unique-passphrase', 12).then(console.log)"
```

Replace the example passphrase before running the command. Keep both the real passphrase and session secret private; configure them through your hosting environment's secret manager. There is no built-in default admin account.

### Use PostgreSQL

Create an empty PostgreSQL database, set `DATABASE_URL`, for example:

```dotenv
DATABASE_URL="postgresql://interactup:URL_ENCODED_PASSWORD@localhost:5432/interactup?schema=public"
```

Then run `npm run db:setup` and use the same URL when building and running the app. The Prisma wrapper generates a PostgreSQL-specific schema/client based on that URL. The included SQLite workflow is the verified local baseline; test the PostgreSQL connection, backups, and deployment environment before accepting live data.

## Seeded content, provenance, and samples

The database seed reflects content reviewed on the official InteractUp site. Gallery assets are retained project files; their subjects, captions, and publication rights have not been verified against the source. It includes thirteen named initiatives, five undated recurring activities (30-Second Speaker Booth, Weekly Fluency Batches, Turncoat Debates, Extempore Sessions, and InteractUp International Meets), and three announcements from May 2026 preserved as historical archive items. Their elapsed availability language is not presented as current. Four old Unstop competition records from the previous seed are archived by `npm run db:seed`; no currently open competition has been verified.

The live homepage states **6,000+ members** and **45+ campuses/reach**; a May 2026 archived source announcement reported **5,000+**. The site uses the current homepage wording and preserves the older number only as attributed historical copy. These are organization-reported figures, not independently audited metrics. The six reach labels come from the source graphic. City coordinates are schematic city-centre markers, not verified campuses. No colleges, partners, team members, or member testimonials are invented. Those admin collections start empty. The local legal copy is explicitly sample copy and needs review before publication.

### All seeded or bundled sample content to replace/review

Items below are intentionally marked `sample: true` in `prisma/seed.ts` or `data/sample-tool-content.json`:

- **Privacy page** (`privacy`): the entire starter body is sample policy text and must be checked against the operator's actual storage, retention, contact, and privacy practices.
- **Terms page** (`terms`): the entire starter body is sample terms text and needs owner/legal review.
- **Accessibility page** (`accessibility`): the statement is sample copy; verify every claim against the deployed experience and add a confirmed contact route.
- **Six speaker-booth practice prompts**: “Describe a small decision that changed your day.”; “Should everyone learn to cook? Make your case.”; “What does a good teammate do when nobody is watching?”; “If your city had one extra public space, what should it become?”; “Is curiosity more useful than certainty?”; “Talk about something you changed your mind about.”
- **Pathfinder recommendation mappings** (`pathfinderMatches`): the three question texts and answer choices reflect the official source. The mapping from profile, priority, and commitment answer to an initiative is a `sample: true` UX recommendation, not an official assessment, eligibility rule, or confirmed program match.
- **Five post-formatter milestone labels**: “Speaking practice”; “Peer learning”; “Live project”; “Community connection”; “Startup experiment.” These are examples users may replace with their own wording.
- **Gallery captions for all 19 bundled media files**: every title is “Sample media caption 01” through “Sample media caption 19,” and each description asks the owner to verify the people, organization, activity, and media rights. The entries use IDs `mock_press_samay`, `mock_press_rahul`, `jam_reel_1`, `jam_reel_2`, `inspire_agam`, `inspire_rajeev`, `cfa_talk`, `volvo_talk`, `paytm_talk`, `darpan_talk`, `bain_talk`, `speaking_battle_intense`, `speaking_battle`, `orators_arena`, `turncoat`, `hustle_market`, `cv_review`, `meetup_bangalore`, and `startup_scaleup`. The IDs/filenames are retained only as asset identifiers, not verified claims about their contents.
- **Three page records**: `privacy`, `terms`, and `accessibility` are sample copy requiring owner review.

The five recurring activity records are sourced from the official InteractUp site; no dated sessions are asserted. The three May 2026 archive announcements are sourced from its historical source copy and explicitly described as historical. No sample partner, college, team, testimonial, or event records are seeded. Sample-only partner/college/testimonial/team collections remain empty until the owner supplies confirmed content. All 19 existing gallery media records are seeded with explicitly marked sample captions; the first re-seed updates these starter captions once, after which admin edits are preserved. The visual subject and reuse rights of the bundled media have not been confirmed. New admin records have a `sample` checkbox; mark placeholders as samples and replace or remove them before publication.

## Content review and release workflow

Run `npm run content:audit` after seeding and before publishing. It prints each database- and JSON-backed item flagged `sample: true`, checks that listed non-sample events have a source URL, and flags listed non-sample events whose date has passed. Source/date findings are review warnings by default. This audit is a review aid—not proof that a source is still current or that an asset is rights-cleared. Refresh sources with the owner before each release.

- `npm run content:audit -- --strict-samples` exits non-zero while any sample content remains. This is the production release gate after the owner has replaced or removed every sample.
- `npm run content:audit -- --strict-sources` exits non-zero if a listed non-sample event is missing a source URL or has a past start date. CI runs this stricter source/date check.
- The Playwright suite checks every public route in the build sitemap for response, internal-link resolution, hydration/browser errors, mobile horizontal overflow, and WCAG A/AA axe findings; it also covers the mobile menu, Pathfinder, gallery video loading/accessibility attributes, public form and event-registration browser submissions, API validation/honeypots, duplicate registration prevention, confirmation/calendar output, admin login/same-origin CRUD, document size (350 KB), and initial page JS size (900 KB). Temporary test records are deleted in cleanup. These are pragmatic guardrails, not a substitute for a full assistive-technology and device test.
- GitHub Actions runs lint, typecheck, build, the content provenance audit, and the browser suite on pushes and pull requests.

To edit content, use the admin dashboard at `/admin` or change the seed/data source and reseed as appropriate. Keep `sample: true` on provisional records; remove the flag only after the owner has verified the content, source, and (for media) publication rights. The database audit reports sample records as stored in the current database, so seed first when auditing a fresh checkout.

## Editing content

- Use the admin dashboard at `/admin` to create and edit events, initiatives, partners, colleges, testimonials, team profiles, announcements, reach locations, FAQs, gallery items, page copy, and site settings. The `Submissions` and `Registrations` tabs are read-only. Use **Export CSV** to download the admin export.
- The seed upserts the thirteen source-reviewed initiative descriptions, five recurring activities, and three May 2026 archive entries so these records stay aligned with the reviewed source; the four expired competition rows from the previous seed are archived, not deleted. Other existing editorial records are created only when missing. Edit `prisma/seed.ts`, `data/faq.json`, or `data/gallery.json` when changing the initial seed; then seed again. Admin-authored records and submitted data are preserved, except for the one-time source-review update that replaces the 19 built-in gallery captions with marked samples.
- Practice prompts, quiz questions, and formatter examples live in `data/sample-tool-content.json`; replace them there and keep sample flags accurate.
- Use `npm run db:studio` for direct database inspection. Back up the database before manual edits or schema changes.
- Public form and dated event-registration POST endpoints validate on the server, store submissions, use a honeypot and per-process rate limits, and return validation/error responses. Admin writes require an authenticated session, same-origin request, and per-process rate limit. Email notifications are optional and are not a substitute for checking the admin inbox.

## Known limitations and production checklist

- The public-form/admin-login rate limiter is in-memory and per application process. It is useful for a single local instance but is not a distributed limiter; horizontal deployments need a shared rate-limit store and trustworthy proxy/IP configuration.
- This project uses `prisma db push` for a simple local schema setup and does not include a checked-in migration history. Establish and test a migration/backup/restore process before production schema changes.
- Email is best-effort and optional. If it is unconfigured or fails, database submissions remain stored; the application does not provide an email retry queue.
- Admin content image fields accept public asset paths/URLs; there is no upload manager. Place approved assets in `public/` and use their site paths.
- Seeded recurring activities have no dated sessions and do not accept ticket-style registrations; visitors are directed to InteractUp to confirm current schedules. Dated event registration and calendar functionality remains available for future admin-published events with confirmed dates.
- The reach visualization is schematic. It is not a campus directory or evidence of a location-specific chapter.
- Legal text requires owner review. Confirm media usage rights and source content before deployment, and replace all sample-marked content.
- SQLite is the tested local configuration. PostgreSQL is supported through provider selection from `DATABASE_URL`, but the production database connection, credentials, backups, and runtime must be verified in the target environment.
- The speech booth uses the browser's optional speech-recognition API where available. Browser support varies; audio is not submitted to the server. The streak counter is local and self-reported, not an official participation record or score.
- GitHub Actions pins `actions/checkout` and `actions/setup-node` to immutable commit SHAs and runs `npm audit --audit-level=moderate`. Review/update action pins and dependency advisories regularly.
- Video optimization, representative posters, and captions have not been generated: no local encoder is installed, and source subjects/rights and spoken content have not been verified. The gallery is 81.7 MiB total (including clips around 39 MiB and 28 MiB). Before approving the gallery, the owner should verify the files/rights, provide accurate captions/transcripts and posters, and transcode approved clips to web-sized renditions.

## Verification

```sh
npm run db:setup
npm run lint
npm run typecheck
npm run content:audit -- --strict-sources
npm run build
npx playwright install chromium # first run only; CI installs Chromium automatically
npm run e2e
npm audit

# Optional strict publication gates, after owner content review:
npm run content:audit -- --strict-samples --strict-sources
```
