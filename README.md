# Tisacode

Next.js App Router, React, strict TypeScript, Payload and Postgres. Use Node 26 and pnpm 10.

## Run locally

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open [the homepage](http://localhost:3000) or [the guide](http://localhost:3000/guide). No model key is needed for a self-guided worksheet or the worked sample. Try the club waitlist, edit the offer, then choose **I tried it** and report a double booking. To return later choose **Save on device**, or export a JSON backup and import it under **Projects**.

Live advice is off by default. Leave `GUIDE_LIVE_ENABLED` unset or `false` to run the worksheet and sample only, even when API keys exist. See [the guide setup and architecture](GUIDE.md) for enabling DeepSeek or OpenAI, production limits, privacy, practice notes and the synthetic evaluation. [.env.example](.env.example) has placeholders for both providers.

## Check changes

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm eval:guide
pnpm build
pnpm exec playwright install chromium
pnpm test:ui
```

The existing workshop page prerenders from Payload. A full build needs a configured **local** Postgres database with the Payload schema, a media item with alt text `workshop-may-2025` and a usable URL, and the site’s CMS settings. The subscribers module constructs a Resend client at import time. A non-empty local placeholder suffices for builds and tests. Never point local development at a production database.

Playwright starts the production build on loopback port 4318, disables live guidance and intercepts external traffic. Set `PLAYWRIGHT_CHANNEL=msedge` to use installed Edge instead of downloading Chromium. Set `GUIDE_SCREENSHOTS` to an output directory to capture the four layouts. Set `GUIDE_TEST_CMS=1` only for a loopback fixture to exercise the existing media endpoint as well.
