import { z } from 'zod';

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

interface ServerlessReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
}

export default async function handler(
  req: ServerlessReq,
  res: ServerlessRes,
): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ configured: false, sent: false, error: 'Method not allowed.' });
    return;
  }

  const forwarded = req.headers?.['x-forwarded-for'];
  const firstIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]?.trim()
      : undefined;
  const clientIp = firstIp || req.socket?.remoteAddress || 'unknown';

  if (!checkRateLimit(clientIp)) {
    res.status(429).json({
      configured: false,
      sent: false,
      error: 'Too many notification requests. Please wait a few minutes.',
    });
    return;
  }

  let rawBody: unknown = req.body;
  if (typeof rawBody === 'string') {
    try {
      rawBody = JSON.parse(rawBody);
    } catch {
      res.status(400).json({ configured: false, sent: false, error: 'Invalid JSON body.' });
      return;
    }
  }

  const parsed = notifyPayloadSchema.safeParse(rawBody);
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
    res.status(200).json({ configured: true, sent: true, duplicate: true });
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
    res.status(200).json({ configured: true, sent: true });
  } catch {
    res.status(502).json({
      configured: true,
      sent: false,
      error: 'Could not reach the email provider.',
    });
  }
}
