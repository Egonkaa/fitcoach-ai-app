# Coach: fitness coach web app

A chat app for a personal fitness coach, with a small progress panel (levels shown as a
loaded barbell, a streak, a weekly goal and saved plans) to encourage regular check-ins. The browser talks only to this app's
`/api/chat` route, which adds the webhook secret and forwards the message to an
n8n workflow. The workflow runs an AI agent (OpenRouter `openai/gpt-4.1-mini`) with
Postgres chat memory.

```
Browser ──► /api/chat (Next.js on Vercel) ──► n8n webhook ──► AI agent + Postgres memory ──► Respond to Webhook ──► JSON ──► UI
```

## n8n workflow

- **Workflow:** `Fitness Coach – Web App` (id `HtQPIDMI1zfUekS8`)
- **Webhook:** `POST /webhook/fitness-coach`, Header Auth (`x-webhook-secret`), responds via Respond to Webhook nodes
- **Memory:** Postgres Chat Memory, table `n8n_fitness_coach_chat`, keyed by `sessionId`, last 20 messages
- **Suggestions:** the system prompt makes the coach end every reply with a line
  `<<suggest>> a | b | c`. `Respond Success` splits that line off the reply and returns it as
  `data.suggestions` (up to 3, each ≤ 80 characters, `[]` if the line is missing).

### Request (app → n8n)

`Content-Type: application/json`, header `x-webhook-secret: <N8N_WEBHOOK_SECRET>`

```json
{ "message": "I want to build muscle, 3 days a week, dumbbells only", "sessionId": "0b6f1c3e-1d0a-4b7e-9a1f-5c2d8e7f4a10" }
```

| Field | Type | Rules |
|---|---|---|
| `message` | string | non-empty, max 2000 characters |
| `sessionId` | string | non-empty, max 100 characters. The app sends a UUID per chat. |

### Response (n8n → app)

| Case | Status | Body |
|---|---|---|
| Reply | 200 | `{ "success": true, "message": "<markdown>", "data": { "suggestions": ["Make it 4 days", "Add a warm-up"] } }` |
| Invalid input | 400 | `{ "success": false, "error": "Please send a non-empty 'message' (max 2000 characters) and a 'sessionId'." }` |
| AI agent failed (after 1 retry) | 500 | `{ "success": false, "error": "The coach is unavailable right now. Please try again in a moment." }` |
| Wrong or missing secret | 403 | plain text from n8n: `Authorization data is wrong!` |

`message` is markdown and often contains GFM tables (weekly plans).
`data.suggestions` (optional) holds up to 3 short follow-ups phrased as the user; the app
shows them as tappable chips under the latest reply. The app works the same when it is
missing. The workflow returns no `images` or `videos`.

## App API: `POST /api/chat`

Same request body as above. The route:

- rate-limits each IP to 15 requests per minute (in memory, per instance) → `429` with `Retry-After`
- accepts only JSON bodies up to 16 KB → `415` / `413`
- validates `message` (1–2000 chars) and `sessionId` (`^[A-Za-z0-9-]{8,100}$`) → `400`
- forwards `data.suggestions` only as unique, non-empty strings of at most 80 characters, at most 3
- calls n8n with a 55 s timeout (`maxDuration = 60`) → `504` on timeout, `502` if n8n is unreachable or replies in an unexpected format

Every error uses `{ "success": false, "error": "..." }`.

## Environment variables

Server-only. Never prefix them with `NEXT_PUBLIC_`.

| Name | Value |
|---|---|
| `N8N_WEBHOOK_URL` | `https://<your-n8n-host>/webhook/fitness-coach` |
| `N8N_WEBHOOK_SECRET` | the value stored in the n8n credential "Fitness Coach Web App – Webhook Secret" |

Copy `.env.example` to `.env.local` for local development, and set both variables
in the Vercel project's Environment Variables for deployment.

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint
npm test         # Vitest: progress and plan logic
npx tsc --noEmit
npm run build
```

## Progress and points

Everything is stored in this browser only (no login, no server state). Rules live in
`lib/progress.ts` and are covered by `lib/progress.test.ts`.

- A message earns points only after the coach replies successfully.
- 10 points per message of 15+ characters, or per tapped suggestion of any length. Repeating
  your previous message earns nothing.
- First earning message of the day: +20, plus 5 per streak day (streak bonus capped at 7 days).
- At most 20 earning messages per local day.
- The streak continues when you check in on consecutive days and resets after a missed day.
- Level n → n+1 costs 50 × n points (50, 100, 150, …).
- The weekly goal counts check-in days from Monday to Sunday (target 1–7, default 3).

| localStorage key | Contents |
|---|---|
| `fitness-coach-chat-v1` | current chat and its `sessionId` |
| `fitness-coach-progress-v1` | points, streak, active days, weekly goal |
| `fitness-coach-plans-v1` | saved coach replies (max 20) |

**New chat** clears only the chat. Progress and saved plans stay.

## Notes

- The conversation and its `sessionId` are kept in the browser's `localStorage`, so a
  reload shows the same chat and the coach still remembers it. **New chat** starts a
  fresh session.
- Structure: `app/page.tsx` → `components/AppShell.tsx` (progress and plans state, sidebar on
  ≥1024 px, bottom sheet below) → `Chat.tsx` (chat state and sending), `ProgressPanel.tsx`,
  `Barbell.tsx`, `WeeklyRing.tsx`, `SavedPlans.tsx`, `Suggestions.tsx`, `MessageView.tsx`,
  `Markdown.tsx`, `Composer.tsx`, `Starters.tsx`;
  `app/api/chat/route.ts` (proxy); `lib/n8n.ts` (server-only n8n client);
  `lib/contract.ts` (shared types); `lib/rateLimit.ts`.
