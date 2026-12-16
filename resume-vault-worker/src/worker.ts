export interface Env {
  VAULT_KV: KVNamespace;
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_WEBHOOK_SECRET: string;
  TELEGRAM_CHAT_ID: string;
  ALLOWED_ORIGIN?: string;
  RESUME_KV_KEY?: string;
  RESUME_DOWNLOAD_NAME?: string;
  RESEND_API_KEY?: string;
  FROM_EMAIL?: string;
}

interface ResumeRequestRecord {
  id: string;
  name: string;
  company: string;
  email: string;
  purpose: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'declined';
}

interface DownloadTokenRecord {
  requestId: string;
  name: string;
  company: string;
  email: string;
  createdAt: string;
}

function corsHeaders(env: Env, request: Request): Record<string, string> {
  const origin = request.headers.get('Origin') || '*';
  const allowed = env.ALLOWED_ORIGIN && env.ALLOWED_ORIGIN !== '*' ? env.ALLOWED_ORIGIN : origin;
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function json(data: unknown, status: number, env: Env, request: Request): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(env, request),
    },
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function randomHex(bytes = 24): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function telegramApi(env: Env, method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json() as Promise<{ ok: boolean; description?: string; result?: unknown }>;
}

async function sendResendEmail(
  env: Env,
  toEmail: string,
  recipientName: string,
  downloadUrl: string
): Promise<{ sent: boolean; error?: string }> {
  if (!env.RESEND_API_KEY || !env.FROM_EMAIL) {
    return { sent: false, error: 'RESEND_API_KEY or FROM_EMAIL not configured' };
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.FROM_EMAIL,
      to: [toEmail],
      subject: 'Private Resume Access — Single-Use Link (24h)',
      html: `
        <div style="background:#050505;color:#d2d2d7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:36px 28px;max-width:520px;margin:0 auto;border:1px solid #1e1e22;">
          <p style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#8e8e93;margin:0 0 18px;">NOIRHOLM · PRIVATE VAULT</p>
          <p style="font-size:15px;line-height:1.6;margin:0 0 16px;">Hi ${escapeHtml(recipientName)},</p>
          <p style="font-size:14px;line-height:1.65;color:#a1a1a6;margin:0 0 26px;">Your request for private resume access has been approved. Use the button below to download the PDF. This link is valid for <strong>24 hours</strong> and expires immediately after a single download.</p>
          <a href="${downloadUrl}" style="display:inline-block;background:#9a0002;color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:0.12em;text-transform:uppercase;padding:13px 24px;">Download Resume PDF</a>
          <p style="font-size:12px;color:#636366;margin:28px 0 0;word-break:break-all;">Direct link: ${downloadUrl}</p>
        </div>
      `,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    return { sent: false, error: `Resend HTTP ${res.status}: ${errText.slice(0, 180)}` };
  }
  return { sent: true };
}

function renderVaultPage(title: string, message: string, actionUrl?: string): Response {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>${escapeHtml(title)} — Noirholm Vault</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      background: #050505; color: #d2d2d7;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      padding: 24px;
    }
    .card {
      width: 100%; max-width: 440px; padding: 36px 32px;
      background: #0b0b0d; border: 1px solid rgba(255,255,255,0.08);
      box-shadow: 0 24px 70px rgba(0,0,0,0.7);
    }
    .brand { font-size: 11px; letter-spacing: 0.22em; text-transform: uppercase; color: #7c7c82; margin-bottom: 18px; }
    h1 { font-size: 22px; font-weight: 500; margin: 0 0 12px; color: #f2f2f5; }
    p { font-size: 14px; line-height: 1.65; color: #9a9aa2; margin: 0 0 26px; }
    button {
      width: 100%; padding: 14px 20px; border: 0; cursor: pointer;
      background: #9a0002; color: #fff; font-size: 12px;
      letter-spacing: 0.16em; text-transform: uppercase; transition: opacity .2s;
    }
    button:hover { opacity: 0.88; }
  </style>
</head>
<body>
  <div class="card">
    <div class="brand">NHOLM · PRIVATE VAULT</div>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    ${actionUrl ? `<form method="POST" action="${escapeHtml(actionUrl)}"><button type="submit">Download Resume PDF</button></form>` : ''}
  </div>
</body>
</html>`;
  return new Response(html, {
    status: actionUrl ? 200 : 410,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env, request) });
    }

    if (request.method === 'GET' && url.pathname === '/') {
      return json({ status: 'ok', service: 'noirholm-resume-vault', storage: 'kv' }, 200, env, request);
    }

    // 1) Portfolio submits resume request
    if (request.method === 'POST' && url.pathname === '/request') {
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const rlKey = `rl:${ip}`;
      const rlCount = Number((await env.VAULT_KV.get(rlKey)) || '0');
      if (rlCount >= 5) {
        return json({ error: 'Too many requests. Please try again later.' }, 429, env, request);
      }

      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return json({ error: 'Invalid JSON payload' }, 400, env, request);
      }

      const name = String(body.name || '').trim().slice(0, 120);
      const company = String(body.company || '').trim().slice(0, 120);
      const email = String(body.email || '').trim().slice(0, 180);
      const purpose = String(body.purpose || '').trim().slice(0, 600);

      if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: 'Valid name and email are required.' }, 400, env, request);
      }

      await env.VAULT_KV.put(rlKey, String(rlCount + 1), { expirationTtl: 3600 });

      const requestId = randomHex(8);
      const record: ResumeRequestRecord = {
        id: requestId,
        name,
        company: company || 'Independent / Not specified',
        email,
        purpose: purpose || 'Not specified',
        createdAt: new Date().toISOString(),
        status: 'pending',
      };

      await env.VAULT_KV.put(`req:${requestId}`, JSON.stringify(record), { expirationTtl: 604800 });

      const text = [
        `🔐 <b>Private Resume Request</b>`,
        ``,
        `<b>Name:</b> ${escapeHtml(record.name)}`,
        `<b>Company:</b> ${escapeHtml(record.company)}`,
        `<b>Email:</b> ${escapeHtml(record.email)}`,
        `<b>Purpose:</b> ${escapeHtml(record.purpose)}`,
      ].join('\n');

      const tg = await telegramApi(env, 'sendMessage', {
        chat_id: env.TELEGRAM_CHAT_ID,
        text,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [[
            { text: '✅ Approve (24h Single-Use)', callback_data: `approve:${requestId}` },
            { text: '❌ Decline', callback_data: `decline:${requestId}` },
          ]],
        },
      });

      if (!tg.ok) {
        return json({ error: 'Failed to notify Telegram bot.' }, 502, env, request);
      }

      return json({ ok: true, id: requestId }, 200, env, request);
    }

    // 2) Telegram inline button webhook (Approve / Decline)
    if (request.method === 'POST' && url.pathname === '/telegram-webhook') {
      const secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
      if (!env.TELEGRAM_WEBHOOK_SECRET || secret !== env.TELEGRAM_WEBHOOK_SECRET) {
        return new Response('Unauthorized', { status: 401 });
      }

      const update = (await request.json()) as {
        callback_query?: {
          id: string;
          data?: string;
          from?: { id: number };
          message?: { message_id: number; chat: { id: number }; text?: string };
        };
      };

      const cq = update.callback_query;
      if (!cq || !cq.data || !cq.message) {
        return new Response('OK', { status: 200 });
      }

      if (String(cq.message.chat.id) !== String(env.TELEGRAM_CHAT_ID)) {
        await telegramApi(env, 'answerCallbackQuery', {
          callback_query_id: cq.id,
          text: 'Unauthorized chat.',
          show_alert: true,
        });
        return new Response('OK', { status: 200 });
      }

      const [action, requestId] = cq.data.split(':');
      const raw = await env.VAULT_KV.get(`req:${requestId}`);
      if (!raw) {
        await telegramApi(env, 'answerCallbackQuery', {
          callback_query_id: cq.id,
          text: 'Request expired or not found.',
          show_alert: true,
        });
        return new Response('OK', { status: 200 });
      }

      const record = JSON.parse(raw) as ResumeRequestRecord;
      if (record.status !== 'pending') {
        await telegramApi(env, 'answerCallbackQuery', {
          callback_query_id: cq.id,
          text: `Already ${record.status}.`,
        });
        return new Response('OK', { status: 200 });
      }

      if (action === 'decline') {
        record.status = 'declined';
        await env.VAULT_KV.put(`req:${requestId}`, JSON.stringify(record), { expirationTtl: 604800 });
        await telegramApi(env, 'answerCallbackQuery', {
          callback_query_id: cq.id,
          text: 'Request declined.',
        });
        await telegramApi(env, 'editMessageText', {
          chat_id: cq.message.chat.id,
          message_id: cq.message.message_id,
          parse_mode: 'HTML',
          text: [
            `❌ <b>Declined</b>`,
            ``,
            `<b>Name:</b> ${escapeHtml(record.name)}`,
            `<b>Company:</b> ${escapeHtml(record.company)}`,
            `<b>Email:</b> ${escapeHtml(record.email)}`,
          ].join('\n'),
        });
        return new Response('OK', { status: 200 });
      }

      if (action === 'approve') {
        record.status = 'approved';
        await env.VAULT_KV.put(`req:${requestId}`, JSON.stringify(record), { expirationTtl: 604800 });

        const dlToken = randomHex(24);
        const dlRecord: DownloadTokenRecord = {
          requestId,
          name: record.name,
          company: record.company,
          email: record.email,
          createdAt: new Date().toISOString(),
        };
        await env.VAULT_KV.put(`dl:${dlToken}`, JSON.stringify(dlRecord), { expirationTtl: 86400 });

        const downloadUrl = `${url.origin}/download/${dlToken}`;
        const emailResult = await sendResendEmail(env, record.email, record.name, downloadUrl);

        await telegramApi(env, 'answerCallbackQuery', {
          callback_query_id: cq.id,
          text: emailResult.sent ? 'Approved & emailed!' : 'Approved! Single-use link generated.',
        });

        const statusLine = emailResult.sent
          ? `✅ <b>Approved & Emailed</b> (24h single-use link sent to ${escapeHtml(record.email)})`
          : `✅ <b>Approved</b> (Share this 24h single-use link manually):\n<code>${escapeHtml(downloadUrl)}</code>`;

        await telegramApi(env, 'editMessageText', {
          chat_id: cq.message.chat.id,
          message_id: cq.message.message_id,
          parse_mode: 'HTML',
          text: [
            statusLine,
            ``,
            `<b>Name:</b> ${escapeHtml(record.name)}`,
            `<b>Company:</b> ${escapeHtml(record.company)}`,
            `<b>Email:</b> ${escapeHtml(record.email)}`,
          ].join('\n'),
        });
        return new Response('OK', { status: 200 });
      }

      return new Response('OK', { status: 200 });
    }

    // 3) Single-use 24h download gate (GET shows dark-noir button; POST burns token & streams PDF from KV)
    const dlMatch = url.pathname.match(/^\/download\/([a-f0-9]{48})$/);
    if (dlMatch) {
      const token = dlMatch[1];
      const raw = await env.VAULT_KV.get(`dl:${token}`);
      if (!raw) {
        return renderVaultPage(
          'Link Expired or Used',
          'This private resume link has either expired after 24 hours or was already downloaded once.'
        );
      }

      if (request.method === 'GET') {
        return renderVaultPage(
          'Private Document Ready',
          'Click below to download the resume PDF. Once downloaded, this link is permanently invalidated.',
          `/download/${token}`
        );
      }

      if (request.method === 'POST') {
        const dlRecord = JSON.parse(raw) as DownloadTokenRecord;
        await env.VAULT_KV.delete(`dl:${token}`);

        const kvKey = env.RESUME_KV_KEY || 'file:resume.pdf';
        const pdfBytes = await env.VAULT_KV.get(kvKey, 'arrayBuffer');
        if (!pdfBytes) {
          return new Response('Resume PDF not uploaded to VAULT_KV yet.', { status: 404 });
        }

        await telegramApi(env, 'sendMessage', {
          chat_id: env.TELEGRAM_CHAT_ID,
          parse_mode: 'HTML',
          text: `📄 <b>Resume Downloaded</b>\n<b>Recipient:</b> ${escapeHtml(dlRecord.name)} (${escapeHtml(dlRecord.company)})\n<b>Email:</b> ${escapeHtml(dlRecord.email)}`,
        }).catch(() => {});

        const downloadName = env.RESUME_DOWNLOAD_NAME || 'Resume.pdf';
        return new Response(pdfBytes, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${downloadName}"`,
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        });
      }
    }

    return new Response('Not Found', { status: 404 });
  },
};
