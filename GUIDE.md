# The product guide

## Switch on live advice

The website serves the worksheet and sample by default. Only the exact server setting `GUIDE_LIVE_ENABLED=true` enables live requests. Set it to `false` or remove it to disable both live providers, even with all credentials present. On Vercel, scope it to the intended environment and redeploy after changes.

Choose one provider for the server. For local development on loopback, add these lines to an untracked `.env.local` and fill in the key from the [DeepSeek platform](https://platform.deepseek.com/). Never use a `NEXT_PUBLIC_` prefix for these settings.

```dotenv
GUIDE_LIVE_ENABLED=true
GUIDE_PROVIDER=deepseek
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-flash
```

Run `pnpm eval:guide --check` to check the selection, key presence and model name locally. It makes no requests and cannot confirm credentials or available credit. Restart `pnpm dev`. Check the notice above the examples on `/guide` before submitting a synthetic brief. Submitting for live advice incurs provider usage.

- **DeepSeek** uses [Flash by default](https://api-docs.deepseek.com/quick_start/pricing/). Set `DEEPSEEK_MODEL=deepseek-v4-pro` to evaluate Pro. The adapter uses the [Responses API](https://api-docs.deepseek.com/guides/responses_api/) with [thinking disabled](https://api-docs.deepseek.com/guides/thinking_mode/) to keep the token and latency budget for the answer. It omits the unsupported `store` parameter.
- **OpenAI** uses `GUIDE_PROVIDER=openai`, `OPENAI_API_KEY` and optionally `OPENAI_MODEL`. Existing environments with no `GUIDE_PROVIDER` keep the OpenAI default, [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini). The selected model must support the [Responses API with strict structured output](https://developers.openai.com/api/docs/guides/structured-outputs). The adapter sends `store: false`.

The server never falls back from one provider to the other. To switch, change the selector and key and restart the server. To keep only the worksheet and sample, remove the selected key. A missing key or unrecognised provider disables live advice.

**Before public use**, review the selected provider’s API terms, processing locations, retention and training settings. Confirm that visitor submissions are excluded from training and explain the processing in your privacy notice. See [DeepSeek Open Platform terms, sections 3.3 and 5.5](https://cdn.deepseek.com/policies/en-US/deepseek-open-platform-terms-of-service.html). A stateless API alone gives no guarantee of zero retention.

A production server also needs all of the following.

- `GUIDE_ORIGIN` is the exact public origin, for example `https://www.tisacode.com`. Redirect aliases to that origin.
- `GUIDE_DAILY_TURNS` is a positive integer. Set it to the budget you are comfortable with. A turn can cost two generations if the first result is malformed. Set separate provider spend alerts.
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` must point to a shared, writable [Redis REST](https://upstash.com/docs/redis/features/restapi) database supporting EVAL. Use a dedicated store per environment.

Missing configuration leaves the worksheet and sample available. A quota failure refuses the live turn. Redis atomically reserves one request ID for ten minutes, six turns per client per minute and the shared 24-hour allowance from its first use. These are fixed windows. Only keyed digests and counters go to Redis. On Vercel the client bucket uses [x-vercel-forwarded-for](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for). Other hosts share one conservative bucket until a trusted proxy is configured in code. In-memory limiting is only for local development.

## One turn

1. The homepage and `/guide` share a per-tab React session. A GET to `/api/guide` reports availability and the selected provider ID for the notice. Only submitting a live turn starts generation. The POST must include the disclosed `X-Guide-Provider`. A mismatch returns 412 before reading the body or using quota. The visitor can review the new notice and retry or continue with the worksheet. A browser may send [dictation](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) audio to an external service after explicit start. Users review text before insertion.
2. `lib/guide/project.ts` keeps ordered evidence, decisions and editable documents. The brief and constraints are evidence kinds. A decision contains the assumption, exact supporting IDs, versions and an optional immutable test with its own experiment ID. A correction replaces an earlier entry without deleting it. The active plan is derived. A result points to the attempt it tested. A manual change creates a new baseline.
3. `turn.ts` selects the current brief, latest report, constraints and recent entries within a bounded context. It provides previous test terms, up to four earlier decision summaries and an omission count. The full evidence stays in the project. Titles, contact fields, draft documents and the project ID are excluded. Users should omit sensitive details from free text.
4. The dedicated Next route checks the origin, JSON, 64 KiB streamed body limit, validated turn length and quota. The server retrieves up to four practice notes. User material and earlier outputs are untrusted data. `lib/guide/server/providers.ts` sends instructions, compact context and selected notes to the chosen endpoint using the OpenAI SDK, no tools, no network retries and at most 2,600 output tokens per generation. One shape or reference repair shares the 28-second request deadline. New live decisions record the provider and model alongside the prompt and knowledge versions. Older backups remain readable.
5. `guidance.ts` checks the Zod contract, stage, evidence and source IDs. Only references in the retrieved set can be accepted. Fixed local metadata supplies links. Free text is rendered as text. Browser transitions reject stale project IDs, revisions and request IDs. Failed turns remain retryable, with an explicit route to the local worksheet.
6. There is no project content in URLs, analytics events, application logs, shared response caches or Payload. Keep request-body capture disabled in any additional observability tooling. The guide does not pool projects or train on them. Opening **Ask Dalibor** sends nothing. A visitor can add and edit a short suggested message. Only submitting that form sends its fields through Formspree.

## Ownership and boundaries

The IndexedDB repository uses a revision check in each transaction. Saving is per project and opt-in. An opaque session pointer resumes a saved project on refresh. Shared browser profiles share saved data. Clearing site data removes it. A version 1 JSON backup contains the full history, including superseded entries. Import validates sizes, schemas and references and assigns a fresh project ID. The Markdown handover is for reading, not re-import. Both files can contain sensitive information.

A future authenticated repository can implement `ProjectRepository` with owner-scoped reads and conditional writes. Keep access grants separate. Share only a snapshot the owner selects, with an explicit recipient, purpose and expiry. A partnership review must remain independent of which advice was given. The draft action records purpose, inputs, output, success check and required permission. It grants nothing. A later executor could consume an explicitly approved revision and return evidence with its own origin and experiment reference. No executor runs here.

## Add a practice note

Add an original entry to `lib/guide/notes.ts` with a unique stable lowercase ID, discipline, trigger words, risks, stages, principle, limit, useful question and source. Label a local method, an external reference or documented case experience separately. Bump `knowledgeVersion`, keep historical IDs resolvable and add a selection test. `retrieval.ts` filters by stage, awards three points for a risk match and two per matching term up to four terms. Cases and behaviour tests need a text match. Replace the `Retrieve` function to change search. Change `promptVersion` when changing the prompt.

## Evaluation

`pnpm test` runs deterministic transitions, retrieval, network guards and both SDK paths with fake transport. `pnpm eval:guide` rehearses ten synthetic cases offline. The `--check` and `--live` options read `.env.local` with shell variables taking precedence.

For a **billable** run, first confirm the intended provider with `pnpm eval:guide --check`. Then run `pnpm eval:guide --live`. This explicit CLI option works while live advice on the website is disabled. It bypasses the web quota and makes up to twenty requests including repairs. It reads only synthetic cases. Scores and provider-reported token totals stay in the terminal. The cached count is part of the input total. When estimating spend, apply the cache-miss price only to the remaining input and add the costs for cached input and output.

Each applicable check earns one point. Zero flags a case for review and sets a failing exit status. These pattern checks are regression signals, not an assessment of model truth.

| Check | What earns the point |
| --- | --- |
| Relevance | The goal or proposed test addresses the case topic. |
| Evidence | Validated evidence IDs, no flagged invented claims, estimates qualified. |
| Feasibility | A usable draft plus a bounded trial with an actor and timebox, or a defensible stop. |
| Falsifiability | A reversal condition and distinct prediction, measure and four outcomes, or a stop with conditions for reopening. |
| Adaptation | The move responds to the critical constraint. For a branch it changes and explains why. |

Before release, read the actual synthetic advice in a local session. Check whether the strongest objection is fair, the proposed test is possible with the access given and every stated fact can be traced to evidence. An offline pass cannot establish live model quality.
