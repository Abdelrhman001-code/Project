---
task: sidebar-ai-chat
depends_on: none
---
# Task: Sidebar Chat AI page with OpenRouter free models, streaming replies and one image

> Stop and report — never work around — if the DB contract, an Auth or Storage setting, or an env var doesn't match this brief. No database changes, elevated keys or invented fields. Follow the project structure; implementation is your call.

## 1. Goal
A signed-in user clicks `Chat AI` in the sidebar to open `/chat`, picks a free OpenRouter model from a dropdown next to the composer, sends a text message with an optional single image, and watches the assistant reply stream in token by token.

## 2. Out of Scope
- Any table, view, enum, RPC, RLS or Storage change in Supabase (user-owned); no persistence of messages or images.
- Per-user message/image quotas, billing, paid models, or model management screens.
- Image generation, web search, tools, voice, or markdown/HTML rendering of assistant output beyond safe plain text.
- Changes to the existing sign-out / delete-account settings popover, `/login`, or `proxy.ts` redirect rules.

## 3. DB Contract
Types: `src/lib/supabase/database.types.ts`
- No table or RPC access; no new database types. `proxy.ts` already gates all matched app routes, including `/chat`, to signed-in users.
- Env: existing `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, plus server-only `OPENROUTER_API_KEY` supplied by the user.
- External API (OpenRouter, server-to-server only):
  - `GET https://openrouter.ai/api/v1/models` with `Authorization: Bearer <key>`, query `max_price=0&endpoints=/api/v1/chat/completions`, returns `data[]` with `id`, `name`, `pricing` (`prompt`, `completion`, optional `request`/`image`/`audio`), `architecture.input_modalities`, `architecture.output_modalities`, `endpoints`.
  - Free text-chat filter: `pricing.prompt` and `pricing.completion` are `"0"` with no non-zero other pricing field, `output_modalities` includes `"text"`, `input_modalities` includes `"text"`. Each item exposes `id`, `name`, and `supportsImage` (`input_modalities` includes `"image"`).
  - `POST https://openrouter.ai/api/v1/chat/completions` with `Authorization: Bearer <key>`, `model` (one ID from the free catalog), `messages` (OpenAI chat shape; user content array with text plus optional `image_url` data URL), `user` (authenticated Supabase user ID), `stream: true`. SSE chunks carry `choices[0].delta.content` and terminate with `[DONE]`.
Assumed (user-owned, not in the types): `OPENROUTER_API_KEY` is set in the server environment for an OpenRouter account eligible for `:free` models · free-model rate limits are enforced by OpenRouter · messages and images are not stored by this app.

## 4. Build (bottom → top)

### Layer 1 — Types & rules
- Types for catalog item (`id`, `name`, `supportsImage`), chat message (user/assistant, text, optional image data URL), and streaming request; no `Database` changes.
- Composer rules: non-empty trimmed text or an attached image is required to send; one image per message, PNG/JPEG/WebP/GIF only, max 4 MB; invalid type or size shows an inline error before upload.
- Model selection persists in `sessionStorage` for the current browser session; if the saved ID is no longer in the live free catalog, fall back to the first available model.
- UI copy stays English, matching the existing sidebar and auth screens.

### Layer 2 — Data & actions
- `GET /api/chat/models` (server-only): authenticates the caller, fetches the free catalog server-side with the key, filters as specified in section 3, returns only `id`, `name`, `supportsImage`. Catalog fetch failure returns a safe 502/500 without the key or provider error text.
- `POST /api/chat` (server-only): authenticates the caller, validates the request body (message text, optional single validated image data URL, model ID must exist in the live free catalog), builds the OpenAI-compatible message array from the current in-page conversation, relays the streamed text deltas from OpenRouter to the browser, and maps 400/401/402/403/429/5xx to short safe errors. Never forwards client-supplied headers, URLs, or arbitrary model IDs.
- `src/lib/env.server.ts` validates `OPENROUTER_API_KEY`; OpenRouter calls live only in server-only files (`import 'server-only'`).
- Files: `src/lib/env.server.ts` (existing, empty), `src/app/api/chat/route.ts` (new), `src/app/api/chat/models/route.ts` (new), `src/features/ai-chat/api.ts` (new), `src/features/ai-chat/server/` (new), `src/features/ai-chat/types.ts` (new), `src/config/app.ts`.

### Layer 3 — UI & states
- Add `Chat AI` to `APP_NAV_ITEMS` with a Lucide chat icon so it appears in both the desktop sidebar and the mobile navigation drawer; new thin `/chat` page inside `(app)`.
- Composer at the bottom: model dropdown next to the text input with a loading/error state, attach-image button with preview and remove control, and Send button. When the selected model has `supportsImage: false`, the attach control is disabled with a visible explanation.
- Conversation area: user and assistant bubbles, empty-state prompt before the first message, auto-scroll to the newest content, and a Stop control that aborts the in-flight stream while keeping the partial reply.
- States: catalog loading / ready / error · no free models available · composing · image selected / rejected · sending · streaming · stopped · provider error with retry · disabled send while streaming.
- Files: `src/config/app.ts`, `src/components/shared/app-sidebar.tsx`, `src/app/(app)/chat/page.tsx` (new), `src/features/ai-chat/components/` (new), `src/features/ai-chat/hooks/` (new).
- Libraries (optional): `lucide-react`, `zod`, `sonner`.

## 5. Acceptance
- [ ] `Chat AI` appears in the desktop sidebar and mobile drawer and navigates to `/chat` (unauthenticated visits still land on `/login`).
- [ ] Model dropdown loads free text-chat models from OpenRouter, shows their display names, and remembers the choice for the browser session; saved but unavailable IDs fall back cleanly.
- [ ] Sending text shows a pending state then streams the assistant reply progressively into the conversation; sending is blocked while a reply is in flight, and Stop aborts without breaking the UI.
- [ ] One PNG/JPEG/WebP/GIF image up to 4 MB can be attached, previewed, removed, and sent with the message; oversized or unsupported files are rejected inline.
- [ ] Selecting a model without `supportsImage` disables image attachment with a clear explanation, and no image is sent.
- [ ] Provider failure (rate limit, invalid key, empty credits, upstream error) shows a safe message and allows retry; no raw provider response, key, or stack trace reaches the browser.
- [ ] `OPENROUTER_API_KEY` appears only in server code and is absent from client bundles, responses and logs; no Supabase table, RLS policy, or Storage bucket is touched.

## 6. Security Notes
- **Broken Server Auth:** Authenticate the caller inside both `/api/chat` and `/api/chat/models` with `getUser()` (or claim verification), never `getSession()`; the `proxy.ts` redirect alone is not authorization.
- **Secret Leakage:** `OPENROUTER_API_KEY` only in `src/lib/env.server.ts` and server-only OpenRouter adapters (`import 'server-only'`), never `NEXT_PUBLIC_*`; never return raw provider errors or headers to the client.
- **Prompt Injection / Output XSS:** Treat assistant text as untrusted data and render it as plain text, never raw HTML; never execute instructions contained in model replies.
- **Untrusted Input & Model Allow-list:** Derive the allowed model IDs from the server-side free catalog, not from the client; validate the image MIME type, size, and data-URL shape before forwarding. Never forward user-supplied URLs or headers to OpenRouter.
- **Missing Rate Limit:** Disable send/attach actions while a request is in flight and rely on OpenRouter's key-level limits; a UI busy state is not a security boundary.

## 7. Supabase Notes (for the user, not a task for the Builder)
- Nothing is needed from Supabase: no tables, columns, RLS policies, RPCs, or Storage buckets. `auth.users` is only used by `proxy.ts` and the two server routes to verify the signed-in user.
- Put `OPENROUTER_API_KEY` in the server environment (never in client env or source control); free `:free` models require an eligible OpenRouter account and are rate-limited by OpenRouter.
