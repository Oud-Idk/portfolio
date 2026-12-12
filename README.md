# Portfolio

Personal site for Dayton Glenn Japaryo: Next.js App Router, Sanity CMS,
Tailwind, Resend, and Cloudflare R2.

## Getting Started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Cloudflare Workers

The public site runs on Cloudflare Workers through
[`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare). Sanity Studio is
deployed separately, blog search runs server-side against Sanity, and analytics
uses Cloudflare Web Analytics.

### One-time Cloudflare resources

```bash
wrangler login
wrangler r2 bucket create portfolio-next-cache
wrangler d1 create portfolio-tag-cache
wrangler d1 execute portfolio-tag-cache --remote \
  --command "CREATE TABLE IF NOT EXISTS revalidations (tag TEXT NOT NULL, revalidatedAt INTEGER NOT NULL, stale INTEGER, expire INTEGER default NULL, UNIQUE(tag) ON CONFLICT REPLACE);"
```

Copy the D1 `database_id` from the `d1 create` output into `wrangler.jsonc`.

`cf:deploy` bypasses `opennextjs-cloudflare deploy`, so create the D1 table
yourself once (above); the adapter no longer does it for you.

### Environment

```bash
cp .dev.vars.example .dev.vars
```

Fill in the values. `NEXT_PUBLIC_*` values are inlined at build time, so they
must also be present when you run `pnpm cf:build` (use `.env.local` locally or
repository variables in CI). They are also read at runtime, so set
`NEXT_PUBLIC_SANITY_PROJECT_ID` (and any other value not already in
`wrangler.jsonc`) as a Worker secret or var. Everything else is read at runtime.

Set production secrets with `wrangler secret put <NAME>`; the full list is in
`.dev.vars.example`. Non-secret values live in `wrangler.jsonc`.

### Build and preview locally

```bash
pnpm cf:build
pnpm cf:preview
```

`cf:preview` runs the real `workerd` runtime with local R2/D1/Durable Object
bindings, not `next start`.

### Deploy

```bash
pnpm cf:build
pnpm cf:populate-cache   # upload ISR/SSG cache entries to R2
pnpm cf:deploy
```

`cf:deploy` runs all three steps. The cache-populate step is separate because
`opennextjs-cloudflare deploy` uploads cache assets through Wrangler's
remote-bindings proxy, which times out on some networks. `scripts/populate-r2-cache.mjs`
writes the same keys (`sha256` of each Next cache key) with `wrangler r2 object
put` instead, in parallel.

`cf:deploy` calls `wrangler deploy` with `OPEN_NEXT_DEPLOY=true`; without it the
OpenNext Wrangler integration re-runs the populate step that we just replaced.

The first deploy goes to `portfolio.<subdomain>.workers.dev`; production is
served from `https://oud-idk.dev` through the custom domain declared in
`wrangler.jsonc`. Pushing to `main` deploys through
`.github/workflows/deploy.yml`.

### Free-plan notes

Workers Free includes 100,000 requests/day, 10 ms CPU per request, and a 64 MiB
uncompressed bundle limit. Static assets don't consume requests. The current
Worker uploads at roughly 20 MiB, so bundle size is fine.

Real traffic does not fit comfortably in 10 ms: warm ISR cache hits measured
roughly 12-40 ms CPU, and a page that re-renders in the background measured
150-600 ms. Cloudflare lets an isolate exceed the limit occasionally, so the
site does serve on Free, but sustained traffic will eventually be terminated
with error 1102 (`exceededCpu`). For anything beyond a demo, enable Workers Paid
($5/mo) and keep the default 30 s CPU limit. With a warm R2 incremental cache,
most requests are cache hits and only periodic revalidations do the heavy work.

### Sanity Studio

The Studio is no longer bundled into the Worker. Deploy it separately:

```bash
cd studio
SANITY_STUDIO_PROJECT_ID=... SANITY_STUDIO_DATASET=production \
SANITY_STUDIO_HOST=oud-idk pnpm run deploy
```

The Studio is then served from `https://<host>.sanity.studio`. Direct visits
redirect into the Sanity Dashboard (`sanity.io/@…/studio/<appId>`), which embeds
the deployed bundle; the app id is pinned in `studio/sanity.cli.ts`. Uploads stay
at the main site's `/admin/uploads` page.

Pushes to `main` that touch `studio/**` rebuild and redeploy it automatically
via `.github/workflows/studio.yml`. That workflow needs one repository secret,
`SANITY_AUTH_TOKEN` (run `sanity login`, then `sanity debug --secrets` and copy
`authToken`), plus the `SANITY_STUDIO_HOST` repository variable; it reuses
`NEXT_PUBLIC_SANITY_PROJECT_ID` and `NEXT_PUBLIC_SANITY_DATASET`. Deploying by
hand is still fine, but remember `sanity deploy` rebuilds `dist/` while writing
only to the host — editing `schemaTypes/` without redeploying leaves the old
schema live. Never build (`sanity build`) while a deploy is running: both own
`studio/dist/`, and a deploy that packages a half-written folder uploads a
broken, tiny bundle.

### Photography

`/photography` lists `photo` documents as a masonry gallery, featured photos
first and then newest. It loads nine at a time from `/api/photos` and appends the
next page as the reader scrolls. Search (title, alt text, caption, description,
and tags) and every filter run server-side against Sanity: tags support
multi-select with any/all matching, plus orientation (portrait/landscape/square,
with a small tolerance around 1:1), featured-only, and a year filter that appears
once photos span more than one year. Results can be sorted by curated order,
newest, oldest, or title, and search results default to relevance ranking (title

> alt > caption > description, with tags matching but not scoring). Add photos in
> the Studio; each one needs an image and descriptive alt text. The gallery keeps
> each photo's original aspect ratio and serves it from Sanity's CDN through the
> existing custom image loader.

Each card links to `/photography/<slug>`. Set a slug in the Studio for a clean
URL; photos without one fall back to their Sanity document id. The photo page
shows the full-size image, caption, tags, an optional longer description, and
previous/next navigation.

### Analytics

Cloudflare Web Analytics loads from `src/app/layout.tsx` when
`NEXT_PUBLIC_CF_ANALYTICS_TOKEN` is set. If the zone already injects the beacon
automatically, leave the token empty to avoid double-counting.

### Search

The blog listing loads posts in pages from `/api/posts` and appends the next
page when the reader scrolls near the bottom. The same endpoint runs the search
query against Sanity with GROQ (`title`, `excerpt`, `author`, `tags`, and
`content`), so the browser never receives posts marked as hidden and there is no
separate search index to keep in sync. Search results are ranked by relevance
(title, then excerpt, author, and content), with featured/newest as tie-breakers;
requests are debounced and paginated the same way as the unfiltered listing.

### Rate limiting

The public forms (contact, newsletter signup, unsubscribe request) are limited
per IP and per form by the Workers Rate Limiting binding (`FORM_RATE_LIMITER` in
`wrangler.jsonc`, 5 requests/minute). Counters are approximate and local to each
Cloudflare location, and `src/lib/rate-limit.ts` fails open when the binding is
absent (local `next dev`). A strict global limit would need a Durable Object.

## Newsletter (Resend)

Contact signup lives in `src/app/actions/newsletter.ts`; new-post broadcasts are
sent from the Sanity publish webhook (`src/app/api/webhooks/publish`).

- **Config:** set `RESEND_API_KEY`, `RESEND_SEGMENT_ID` and
  `UNSUBSCRIBE_TOKEN_SECRET` in `.env`; see `.dev.vars.example`. Generate the
  last one with `openssl rand -base64 32`.
- **Unsubscribing:** `/api/unsubscribe` takes a signed, expiring `?token=`
  rather than a contact id or email address, so nobody can unsubscribe a
  subscriber by guessing or leaking an identifier. `GET` only renders the
  confirmation step — `POST` is the only handler that mutates, which is also
  what RFC 8058 one-click uses. Tokens fail closed: with no secret configured
  every link reports itself invalid, so set it in any deployed environment.
- **Self-serve:** `/unsubscribe` asks for an address and mails a one-hour
  confirmation link to it. Broadcasts carry no per-recipient token, so the
  emailed link is what proves the requester owns the mailbox.

## Uploads (Cloudflare R2 / S3)

Videos, images, and arbitrary private files live in S3-compatible object
storage (written for Cloudflare R2; any S3-compatible endpoint works).

- **Surface.** `/admin/uploads`. Uploads go straight from the browser to storage
  over a presigned URL, so the file never passes through the Worker. Presigning
  uses [`aws4fetch`](https://github.com/mhart/aws4fetch), not the AWS SDK, so
  the Worker stays small and only needs Web Crypto.
- **Auth.** There are no user accounts and no upload secret. The page and
  `/api/uploads/*` sit behind **Cloudflare Access**, and the API refuses anything
  without a token Access signed. Nothing is stored in the browser, so there is no
  shared credential to leak or rotate. It fails closed: with Access unconfigured,
  `/admin/uploads` 404s and `/api/uploads/*` returns 503.
- **Two scopes.** `media/…` objects are public, immutable, and cached for a year
  — these are what you embed in a post. `files/…` objects have no public URL and
  are read through a signed, expiring `/api/files/<key>?token=…` link, which
  redirects to a short-lived presigned GET. They are stored as
  `application/octet-stream` with `Content-Disposition: attachment`, both signed
  into the upload, so an uploaded SVG or HTML downloads rather than executes
  however it is reached.
- **Embedding.** After an upload the UI hands you copy-paste markdown:
  `:::video{src="…"}` for a clip, `![](…)` for an image.

Config (see `.dev.vars.example`): `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`,
`S3_PRIVATE_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`,
`S3_PUBLIC_BASE_URL`, `FILE_LINK_SECRET` (`openssl rand -base64 32`, server-side
only — it signs private links), and `CF_ACCESS_TEAM_DOMAIN` / `CF_ACCESS_AUD`.

Verification is real, not header-trusting: Cloudflare stamps every request that
passes an Access policy with a `Cf-Access-Jwt-Assertion` header, and
`src/lib/cloudflare-access.ts` checks its signature against Cloudflare's
published keys, plus the issuer and application audience. A header set by hand —
by anything else on the host that can reach the bound port — fails that check.

R2 setup:

1. Create the media bucket, enable public access (an `r2.dev` subdomain or a
   custom domain), and set `S3_PUBLIC_BASE_URL` to that origin.
2. Create a second, **non-public** bucket for private files and point
   `S3_PRIVATE_BUCKET` at it. If you skip this, `files/` objects share the media
   bucket and are only protected by unguessable keys — not actually private.
3. Create an R2 API token with Object Read & Write for the bucket(s). Use it as
   `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY`, and set `S3_ENDPOINT` to the
   account origin, `https://<account-id>.r2.cloudflarestorage.com` — no bucket
   path; the bucket comes from `S3_BUCKET` / `S3_PRIVATE_BUCKET`. `S3_REGION`
   stays `auto`.
4. Allow browser uploads from your origin with CORS on **both** buckets:

```json
[
    {
        "AllowedOrigins": ["https://oud-idk.dev"],
        "AllowedMethods": ["PUT"],
        "AllowedHeaders": [
            "content-type",
            "content-disposition",
            "cache-control"
        ],
        "MaxAgeSeconds": 3600
    }
]
```

Add `http://localhost:3000` to `AllowedOrigins` while developing.

Cloudflare Access setup:

1. In Zero Trust → Access → Applications, add a **Self-hosted** application for
   the site's hostname (`oud-idk.dev` and/or the `workers.dev` one).
2. Create one application per protected path — `/admin` and `/api/uploads` —
   each with an Allow policy for your email. An application has a single path,
   which is why the audiences are a list.
3. Set `CF_ACCESS_TEAM_DOMAIN` to your team domain
   (`https://<team>.cloudflareaccess.com`) and `CF_ACCESS_AUD` to those
   applications' Audience tags, comma-separated.
4. Leave `/api/files/*` **out** of Access: share links exist so someone with no
   account can read a file. Protecting it would make every shared link ask them
   to log in. (One application on the whole hostname with a **Bypass** policy for
   `/api/files/*` works too.)
5. If a surface loads but the panel reports "Not authenticated", the policy is
   too narrow — the API path needs covering as well as the page.

For scripted uploads (curl, CI), create an Access **service token** and send it
as `CF-Access-Client-Id` / `CF-Access-Client-Secret`; the app verifies the token
Access mints from it like any other.

For `pnpm dev` (plain Node), set `CF_ACCESS_DEV_BYPASS=1`. That is deliberately
doubly guarded: it is ignored unless `NODE_ENV` is not `production`, so a stray
variable in a deployed Worker cannot open uploads. `pnpm cf:preview` runs a
production build, where the bypass is ignored — test uploads with a real Access
session or a staging hostname instead.

Notes:

- **Bucket CORS is required.** The browser uploads straight to R2, so each bucket
  must allow the site origin with the headers the presigned `PUT` signs
  (`content-type`, and `cache-control` or `content-disposition`). With no matching
  rule the preflight fails and the upload dies as a CORS/403 error before any
  signature is checked. Set it with:
  `wrangler r2 bucket cors set <bucket> --file cors.json`, where the file is
  `{"rules":[{"allowed":{"origins":["https://oud-idk.dev"],"methods":["GET","HEAD","PUT"],"headers":["content-type","cache-control","content-disposition"]},"maxAgeSeconds":3600}]}`.
- **Limits.** 200 MB for media, 100 MB for other files. The declared length is
  signed into the presigned `PUT`, so a body of any other size is rejected by
  storage with `SignatureDoesNotMatch` — the cap is enforced, not advisory.
- **Keep the media origin separate.** Serve `S3_PUBLIC_BASE_URL` from an `r2.dev`
  subdomain or a custom domain, never from a path on the site's own hostname: an
  SVG in `media/` renders on whatever origin serves it, and a separate origin
  shares no cookies with the site.
- **No rebuild needed.** The `S3_*`, `FILE_LINK_SECRET` and `CF_ACCESS_*` vars are
  read at request time, so a restart is enough — unlike `NEXT_PUBLIC_*`, which is
  inlined at build time.

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [OpenNext Cloudflare adapter](https://opennext.js.org/cloudflare)
- [Sanity Studio deployment](https://www.sanity.io/docs/studio/deployment)
