import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import {
  buildRobotsTxt,
  buildSitemapXml,
  fetchPublishedPostsForServer,
  injectInsightsSeoHtml,
} from './src/lib/seoServer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const PROJECT_TYPES = [
  'Short-form video',
  'Long-form video',
  'Social media content',
  'Promotional video',
  'Visual storytelling',
  'Something else',
] as const;

const notifyPayloadSchema = z.object({
  idempotencyKey: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/),
  fullName: z.string().trim().min(1).max(120),
  email: z
    .string()
    .trim()
    .min(3)
    .max(200)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
  company: z.string().trim().max(120).optional().default(''),
  website: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || /^https?:\/\/.+/.test(v))
    .optional()
    .default(''),
  projectType: z.enum(PROJECT_TYPES),
  collaboration: z.string().trim().max(80).optional().default(''),
  budget: z.string().trim().max(120).optional().default(''),
  message: z.string().trim().min(1).max(5000),
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

// Bounded in-memory deduplication & basic per-IP rate limiting for email notifications.
const sentKeys = new Set<string>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const maxRequests = 10;
  const existing = rateBuckets.get(ip);
  if (!existing || now > existing.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) return false;
  existing.count += 1;
  return true;
}

function rememberSentKey(key: string): void {
  if (sentKeys.size >= 500) {
    const first = sentKeys.values().next().value;
    if (first) sentKeys.delete(first);
  }
  sentKeys.add(key);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/time', (_req, res) => {
    const now = Date.now();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ now, iso: new Date(now).toISOString() });
  });

  app.get('/api/email/status', (_req, res) => {
    const configured = Boolean(
      process.env.RESEND_API_KEY?.trim() && process.env.NOTIFICATION_EMAIL?.trim(),
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured,
      provider: 'resend',
      recipientConfigured: Boolean(process.env.NOTIFICATION_EMAIL?.trim()),
      fromConfigured: Boolean(process.env.RESEND_FROM_EMAIL?.trim()),
    });
  });

  app.post('/api/inquiries/notify', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        configured: false,
        sent: false,
        error: 'Too many notification requests. Please wait a few minutes.',
      });
      return;
    }

    const parsed = notifyPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        configured: false,
        sent: false,
        error: 'Invalid inquiry payload.',
      });
      return;
    }

    const data = parsed.data;
    if (sentKeys.has(data.idempotencyKey)) {
      res.json({ configured: true, sent: true, duplicate: true });
      return;
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    const toEmail = process.env.NOTIFICATION_EMAIL?.trim();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'onboarding@resend.dev';

    if (!apiKey || !toEmail) {
      res.status(200).json({
        configured: false,
        sent: false,
        message:
          'Email notifications are not configured yet. Set RESEND_API_KEY and NOTIFICATION_EMAIL on the server to enable delivery.',
      });
      return;
    }

    const subject = sanitizeHeader(
      `New project inquiry from ${data.fullName} — ${data.projectType}`,
    );
    const replyTo = sanitizeHeader(data.email);
    const textLines = [
      'New inquiry on aqeel creates',
      '',
      `Name: ${data.fullName}`,
      `Email: ${data.email}`,
      ...(data.company ? [`Company: ${data.company}`] : []),
      ...(data.website ? [`Website: ${data.website}`] : []),
      `Project type: ${data.projectType}`,
      ...(data.collaboration ? [`Collaboration: ${data.collaboration}`] : []),
      ...(data.budget ? [`Budget range: ${data.budget}`] : []),
      '',
      'Project details:',
      data.message,
    ];
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #111; line-height: 1.55; max-width: 600px;">
        <h2 style="margin: 0 0 14px; font-size: 20px;">New inquiry on aqeel creates</h2>
        <table style="border-collapse: collapse; width: 100%; margin-bottom: 18px;">
          <tr><td style="padding: 6px 0; color: #555; width: 150px;">Name</td><td style="padding: 6px 0;"><strong>${escapeHtml(data.fullName)}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #555;">Email</td><td style="padding: 6px 0;"><a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a></td></tr>
          ${data.company ? `<tr><td style="padding: 6px 0; color: #555;">Company</td><td style="padding: 6px 0;">${escapeHtml(data.company)}</td></tr>` : ''}
          ${data.website ? `<tr><td style="padding: 6px 0; color: #555;">Website</td><td style="padding: 6px 0;"><a href="${escapeHtml(data.website)}">${escapeHtml(data.website)}</a></td></tr>` : ''}
          <tr><td style="padding: 6px 0; color: #555;">Project type</td><td style="padding: 6px 0;">${escapeHtml(data.projectType)}</td></tr>
          ${data.collaboration ? `<tr><td style="padding: 6px 0; color: #555;">Collaboration</td><td style="padding: 6px 0;">${escapeHtml(data.collaboration)}</td></tr>` : ''}
          ${data.budget ? `<tr><td style="padding: 6px 0; color: #555;">Budget range</td><td style="padding: 6px 0;">${escapeHtml(data.budget)}</td></tr>` : ''}
        </table>
        <div style="border-top: 1px solid #e5e5e5; padding-top: 14px;">
          <p style="margin: 0 0 6px; color: #555; font-size: 13px;">Project details</p>
          <p style="margin: 0; white-space: pre-wrap;">${escapeHtml(data.message)}</p>
        </div>
      </div>
    `;

    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: replyTo,
          subject,
          text: textLines.join('\n'),
          html,
        }),
      });

      if (!resendRes.ok) {
        res.status(502).json({
          configured: true,
          sent: false,
          error: 'Email provider rejected the notification request.',
        });
        return;
      }

      rememberSentKey(data.idempotencyKey);
      res.json({ configured: true, sent: true });
    } catch {
      res.status(502).json({
        configured: true,
        sent: false,
        error: 'Could not reach the email provider.',
      });
    }
  });

  const resolveOrigin = (req: express.Request): string => {
    const envUrl = process.env.APP_URL?.trim();
    if (envUrl && /^https?:\/\//.test(envUrl)) return envUrl.replace(/\/$/, '');
    const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol;
    const host = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
    return `${proto}://${host}`;
  };

  app.get('/robots.txt', (req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildRobotsTxt(resolveOrigin(req)));
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const posts = await fetchPublishedPostsForServer();
      const xml = buildSitemapXml(resolveOrigin(req), posts);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(xml);
    } catch {
      res.status(500).send('Unable to generate sitemap.');
    }
  });

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get(['/insights', '/insights/', '/insights/:slug', '/insights/:slug/'], async (req, res, next) => {
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const rawTemplate = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const { html, status } = await injectInsightsSeoHtml(
          transformed,
          req.originalUrl,
          resolveOrigin(req),
        );
        res.status(status).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(['/insights', '/insights/', '/insights/:slug', '/insights/:slug/'], async (req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) {
        res.status(404).send('Build output not found.');
        return;
      }
      const rawTemplate = fs.readFileSync(indexFile, 'utf-8');
      const { html, status } = await injectInsightsSeoHtml(
        rawTemplate,
        req.originalUrl,
        resolveOrigin(req),
      );
      res.status(status).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    });
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
