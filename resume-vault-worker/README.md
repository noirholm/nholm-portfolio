# Noirholm Private Resume Vault (Cloudflare Workers + KV)

A zero-exposure, free-tier resume delivery backend powered by **Cloudflare Workers**, **Cloudflare KV**, and the **Telegram Bot API** (no R2 bucket or billing card required).

## Architecture

- **Private Storage:** The resume PDF is stored privately inside Cloudflare KV (`file:resume.pdf`) and never exposed at a static URL.
- **Human-in-the-Loop Approval:** Incoming `POST /request` submissions notify your Telegram chat with inline **Approve** and **Decline** buttons.
- **Single-Use Expiring Links:** Approving a request mints a cryptographically random, 24-hour single-use download token (`GET /download?token=...`) that automatically invalidates after use.
- **Optional Auto-Email:** Integrates with [Resend](https://resend.com) if `RESEND_API_KEY` and `FROM_EMAIL` are configured; otherwise returns the one-time download link directly inside Telegram.

## Endpoints

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Returns service health and storage mode (`kv`) |
| `POST` | `/request` | Accepts visitor resume requests from the portfolio frontend |
| `POST` | `/telegram-webhook` | Verified Telegram webhook handling inline Approve/Decline callbacks |
| `GET` | `/download` | Streams the private PDF for a valid, unused single-use token |

## Setup & Deployment

### 1. Install Dependencies

```bash
npm install
```

### 2. Create & Bind the KV Namespace

```bash
npx wrangler kv namespace create VAULT_KV
```

Update `wrangler.toml` with the returned KV namespace `id`, your `TELEGRAM_CHAT_ID`, and your production `ALLOWED_ORIGIN` (e.g. `https://noirholm.github.io`).

### 3. Upload Your Resume PDF Privately to KV

```bash
npx wrangler kv key put --binding=VAULT_KV "file:resume.pdf" --path "./your-resume.pdf" --remote
```

Re-run this command anytime you want to replace the stored PDF without redeploying the Worker.

### 4. Configure Encrypted Secrets

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
```

Optional (for automated email delivery via Resend):

```bash
npx wrangler secret put RESEND_API_KEY
```

### 5. Deploy the Worker

```bash
npx wrangler deploy
```

### 6. Register the Telegram Webhook

**macOS / Linux (curl):**
```bash
curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook"   -H "Content-Type: application/json"   -d '{"url":"https://<WORKER_URL>/telegram-webhook","secret_token":"<WEBHOOK_SECRET>"}'
```

**Windows (PowerShell):**
```powershell
$body = @{
  url = "https://<WORKER_URL>/telegram-webhook"
  secret_token = "<WEBHOOK_SECRET>"
} | ConvertTo-Json

Invoke-RestMethod -Method Post -Uri "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" -ContentType "application/json" -Body $body
```

### 7. Connect the Portfolio Frontend

Set `RESUME_WORKER_URL` in `index.html` to your deployed `https://<worker-name>.<subdomain>.workers.dev` URL.
