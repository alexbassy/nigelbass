# Nigel Bass — Plumbing & Heating website

Marketing site for Nigel Bass, a plumbing and heating engineer.

## The business

- **Who:** Nigel Bass, plumbing and heating engineer, 30+ years' experience.
- **Registration:** Gas Safe registered. Registration number not known yet; add it once Nigel provides it.
- **Based:** Enfield, London. **Covers:** all of London.
- **Domestic work:** standard plumbing and heating jobs for individual clients. Diagnosis visits and phone estimates are free. If he’s called out to fix something, the callout charge is **£120** plus the cost of the job.
- **Larger work:** renovations, office and corporate/commercial projects, quoted per job.
- Copy is British English (colour, licence, centre) and prices are in £.

## Site

- **Home:** who Nigel is, experience, area covered, callout charge, call to action.
- **Services:** a "What I do" section on the homepage (`services` in `src/data/home.ts`), no separate pages. Exact list to be agreed with Nigel.
- **Blog:** Laura writes the posts as Markdown in `src/content/blog/` (no CMS, no login). Frontmatter: `title`, `description`, `pubDate`, `author`, optional `cover` (image next to the post), `coverAlt`, `coverCredit`, `draft`. Drafts show in `pnpm dev` only.
- **Blog voice** (learned from Laura's edits to the first three posts). Every post is in Nigel's first person, British English, and opens with the disclaimer blockquote: educational content, not plumbing advice; get in touch for an emergency callout with Nigel or another plumber; don't attempt a fix if unsure; for gas, ring 0800 111 999. Around 1,300 to 1,450 words is fine.
  - Plain-spoken and a bit cheeky, more conversational than formal: "dodgy", "bodge job", "make a few quid", "sharpish", "by my reckoning", "a fair share of", "I'm betting", "to be honest", "pardon my French", "out the eyeballs". To young plumbers he says "mate".
  - Mild swearing is fine and in character: "bloody" (a "bloody dirty job", "bloody extortionate"), "for Christ's sake". Use it sparingly, a couple of times a post at most.
  - Catchphrases: "You may be thinking…", "proper job", "lovely jubbly" (two b's, can start with "Well,"), "he who dares wins". One or two a post, placed where they land naturally.
  - He adds asides from his own experience and his opinions: London parking is a running pet hate; hands-on experience beats textbook qualifications; as an independent plumber, "it's me who shows up every time"; "like myself" when he mentions being Gas Safe registered or honest.
  - He adds practical, customer-friendly tips: get a visitor's parking permit for the plumber, ask for a price range when an exact quote isn't possible, pay invoices promptly (commercial jobs typically within 30 days or at month end).
  - He's blunt about danger: "dangerous stuff, not to be messed with", "there is no grey area", "don't wait around".
  - He explains trade terms in brackets, e.g. "domestic (meaning non-business premises)".
  - Headings can be punchy: "The bottom line: …", "warning signs not to mess about with".
  - Avoid the "it's not this, it's that" setup.
  - Say "in the trade", never "on the tools".
- **Design:** copied from `../atlantic-editorial` (fonts, colours, components, home sections), minus its Packages/plans, Coaching and testimonials. Hero facts, FAQ and bio are draft copy in `src/data/` and `src/components/home/About.astro`, to check with Nigel.
- **Contact:** contact form, plus phone and email. The form requires a phone number, because Nigel calls people back.
- **Photos:** Unsplash, credited where the licence asks for it. Replace with Nigel's own job photos when available.
- **No tracking or analytics** for now, so no consent banner is needed.

## Stack

Copy the setup from `../atlantic-editorial` unless there's a reason not to, minus what this site doesn't need (EmDash CMS, D1/R2/KV, PostHog, consent banner, Vue/React).

- **Astro**, static output (`build.format: "file"`, no-slash URLs). Fonts via Astro's `fonts` config.
- **Content:** blog posts are a Markdown content collection (`src/content.config.ts`, `src/content/blog/`), rendered by `src/pages/blog/[slug].astro`.
- **TypeScript 6**, pinned because `astro check` doesn't support TS 7 yet.
- **pnpm**, Node 24 (`.nvmrc`).
- **Biome** for formatting and linting, run with `pnpm exec biome check --write`. Husky + lint-staged pre-commit.
- **Vitest** for tests, `astro check` for types.
- **Cloudflare Workers** (free plan): `wrangler.jsonc` serves `dist/` as static assets. A small Worker (`main`) will be added for the contact form. `pnpm preview` builds and serves through Wrangler on port 8787.
- **Contact form** (`worker/index.ts`, ported from atlantic-editorial): `POST /api/contact` → origin and size checks → rate limiter (2/min per IP) → honeypot → Turnstile → validation → email via Resend. Only `/api/*` runs the Worker (`run_worker_first`); pages stay static. Job types and error messages are shared in `src/shared/contact.ts`. Secrets (`TURNSTILE_SECRET`, `RESEND_API_KEY`) are set in Cloudflare, never committed; dev values go in `.dev.vars` (copy `.dev.vars.example`, which has Turnstile's test keys). The form only works under `pnpm preview` (port 8787), not `pnpm dev`; without `RESEND_API_KEY` the local server logs the email instead of sending. The real Turnstile site key is in `src/pages/contact.astro`; local builds use the test key from `.env` (copy `.env.example`). Form emails go to Nigel's Gmail and are sent from `mail.atlanticeditorial.com`, the one domain on the Resend free plan (shared with atlantic-editorial).
- **Deploy:** Cloudflare Workers Builds (Git integration) builds and deploys every push to `main`; no GitHub Actions. It doesn't run `pnpm check` or `pnpm test`, so run them before pushing (the pre-commit hook runs the tests). Worker secrets are per Worker, set in the dashboard or with `wrangler secret put` from the Mac.

## Development

- Code runs in the OrbStack `dev` machine. Dev server on port 4321.
- If the user already has the dev server running, don't start or stop it.
- No production secrets in this machine; deploys run from CI or the Mac.
- Astro docs: https://docs.astro.build

## Open questions

- Phone number, and whether Nigel's email (nigel.plumber.bass@gmail.com) should be shown on the site.
- Final list of services.
- Gas Safe registration number, and any trade memberships to display.
- Domain is `nigelbassplumbing.co.uk` (`src/lib/site.ts`). Not yet a custom-domain route in `wrangler.jsonc`.
- Who writes blog articles and how often.
