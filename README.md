# Ingoude AI Development

Standalone landing for Ingoude custom AI development: plain HTML plus a small Next.js API that emails enquiries via Resend.

## What this is

- **Landing:** `public/index.html` (served at `/`)
- **Form API:** `POST /api/ingoude-enquiry/` → Resend email to ops

Formerly lived under CoverB (`uaeinsurancehub.com/ingoude-ai/`). This repo is the shareable / deployable home for that page.

## Local run

```bash
npm install
cp .env.example .env.local
# set RESEND_API_KEY (and optional CONTACT_NOTIFY_* )
npm run dev
```

Open http://127.0.0.1:43177/

## Deploy on Vercel

1. Import this GitHub repo into a Vercel project (team of your choice).
2. Set environment variables (Production):
   - `RESEND_API_KEY` — required for form send
   - `CONTACT_NOTIFY_FROM` — verified Resend From, e.g. `Ingoude <noreply@yourdomain.com>`
   - `CONTACT_NOTIFY_TO` — ops inbox (default `info@coverb.ae`)
   - optional `CONTACT_NOTIFY_CC`, `RESEND_EMAIL_DOMAIN`
3. Deploy. Point a custom domain (e.g. `ai.ingoude.ae`) at the project when ready.

Without `RESEND_API_KEY`, the landing still loads; the form returns 503 and offers a copy-to-clipboard fallback.

## Form contract

`POST /api/ingoude-enquiry/` JSON body:

| Field | Required | Notes |
|-------|----------|-------|
| `name` | yes | |
| `email` | yes | |
| `message` | yes | ≥ 10 chars |
| `company`, `phone`, `topic`, `budget`, `createdAt` | no | |

Cross-site browser POSTs with `Sec-Fetch-Site` other than `same-origin` / `none` are rejected (403).
