# Noirholm Private Resume Vault (100% Free KV-Only — Zero Card Needed)

Zero-exposure resume delivery backend using only **Cloudflare Workers + KV + Telegram** (no R2, no credit card).

## PowerShell Deploy Steps (Windows)

### 1. Install Dependencies (Wrangler v4)
```powershell
npm install
```

### 2. Reuse Your Existing `VAULT_KV` Namespace ID
Paste the `id` from `npx wrangler kv namespace create VAULT_KV` into `wrangler.toml` (`REPLACE_WITH_KV_NAMESPACE_ID`).
*(If you haven't created it yet, run `npx wrangler kv namespace create VAULT_KV` first.)*

### 3. Upload Your Resume PDF Privately into KV (up to 25 MB)
```powershell
npx wrangler kv key put --binding=VAULT_KV "file:resume.pdf" --path ".\your-resume.pdf" --remote
```
*(To update your resume later, just re-run this exact command.)*

### 4. Set Encrypted Secrets
```powershell
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
```
*(Generate any random secret for `TELEGRAM_WEBHOOK_SECRET`, e.g. in PowerShell: `[guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")`)*

Optional — auto-email via [Resend](https://resend.com):
```powershell
npx wrangler secret put RESEND_API_KEY
```
And set `FROM_EMAIL` in `wrangler.toml`. If you skip Resend, approving a request drops the 24h single-use link straight into your Telegram chat.

### 5. Deploy Worker
```powershell
npx wrangler deploy
```

### 6. Register Telegram Webhook (PowerShell)
Replace `<BOT_TOKEN>`, `<WORKER_URL>`, and `<WEBHOOK_SECRET>`:
```powershell
$body = @{
  url = "https://<WORKER_URL>/telegram-webhook"
  secret_token = "<WEBHOOK_SECRET>"
} | ConvertTo-Json

Invoke-RestMethod -Method Post -Uri "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" -ContentType "application/json" -Body $body
```

### 7. Wire to Your Portfolio
Send me your deployed `https://noirholm-resume-vault.<subdomain>.workers.dev` URL and I will wire `RESUME_WORKER_URL` straight into `noirholm_portfolio.html`.
