# VideoVault — Protected 4K Digital Video Platform

A member-gated digital video platform built with **Next.js (App Router)**, **Tailwind CSS**, **Prisma**, **Cloudflare R2 / S3 Signed URLs**, and a **Midtrans / Xendit** payment adapter.

## Key Features
- **Member Accounts:** Email/password sign-up & sign-in with bcrypt hashing and HTTP-only JWT session cookies.
- **Multi-Video Selection & Checkout:** Members select one or more videos from the catalog and proceed to checkout.
- **Midtrans & Xendit Ready:** Built-in mock payment simulator for local testing; flip `PAYMENT_PROVIDER` to `midtrans` or `xendit` in `.env` and add your keys to go live. Webhooks are pre-wired at:
  - `POST /api/webhooks/midtrans` (SHA-512 signature verification)
  - `POST /api/webhooks/xendit` (`x-callback-token` verification)
- **500 GB+ Video Storage (Cloudflare R2 / S3):** Issues short-lived presigned URLs (`R2_SIGNED_URL_TTL_SECONDS`, default 300s) only after verifying member ownership (`Entitlement`) and logging a forensic `PlaybackLog` entry.
- **Fullscreen-Only Playback:** Video is obscured until the viewer enters fullscreen mode; exiting fullscreen (`Esc` or button) immediately pauses and hides playback.
- **Dynamic Tamper-Resistant Email Watermark:** Renders the viewer's email, member ID, session code, and live clock moving across the screen plus a subtle diagonal grid, guarded by a `MutationObserver` that pauses playback if tampered with in DevTools.

## Quick Start

```bash
npm install
npm run db:push
npm run db:seed
npm run dev
```

Demo account seeded automatically:
- **Email:** `member@videovault.demo`
- **Password:** `DemoPass123!`

## Testing With Real Local Video Files
Place any `.mp4` file at `storage/sample.mp4` (or match a video's `storageKey`, e.g. `storage/videos/cinema-lighting-vol1.mp4`) and the local signed stream endpoint (`/api/stream/[videoId]`) will stream it with HTTP Range support. Without a local `.mp4`, the player automatically renders a synthesized preview stream so you can test fullscreen enforcement and dynamic watermarking immediately.

## Production Configuration (500 GB on Cloudflare R2 + Midtrans/Xendit)
1. Update `DATABASE_URL` and switch `provider = "postgresql"` in `prisma/schema.prisma` for production Postgres.
2. Upload your 500 GB video library to a private **Cloudflare R2** bucket and set:
   ```env
   STORAGE_DRIVER="r2"
   R2_ACCOUNT_ID="your-cloudflare-account-id"
   R2_ACCESS_KEY_ID="..."
   R2_SECRET_ACCESS_KEY="..."
   R2_BUCKET_NAME="video-vault-media"
   ```
3. Configure **Midtrans** or **Xendit** in `.env`:
   ```env
   PAYMENT_PROVIDER="midtrans" # or "xendit"
   MIDTRANS_SERVER_KEY="..."
   MIDTRANS_IS_PRODUCTION="true"
   ```
