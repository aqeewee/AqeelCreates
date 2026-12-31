interface SimpleReq {
  headers: Record<string, string | string[] | undefined>;
}

interface SimpleRes {
  status(code: number): SimpleRes;
  setHeader(name: string, value: string): void;
  send(body: string): void;
}

function getOrigin(req: SimpleReq): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//.test(envUrl)) return envUrl.replace(/\/$/, '');
  const protoHeader = req.headers['x-forwarded-proto'];
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader)?.split(',')[0]?.trim() || 'https';
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader)?.split(',')[0]?.trim() || 'localhost';
  return `${proto}://${host}`;
}

export default function handler(req: SimpleReq, res: SimpleRes) {
  const base = getOrigin(req);
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /auth',
    'Disallow: /api/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.status(200).send(body);
}
