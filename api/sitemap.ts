interface SimpleReq {
  headers: Record<string, string | string[] | undefined>;
}

interface SimpleRes {
  status(code: number): SimpleRes;
  setHeader(name: string, value: string): void;
  send(body: string): void;
}

interface FirestoreField {
  stringValue?: string;
}

interface FirestoreRow {
  document?: {
    fields?: Record<string, FirestoreField>;
    updateTime?: string;
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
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

export default async function handler(req: SimpleReq, res: SimpleRes) {
  const base = getOrigin(req);
  const nowIso = new Date().toISOString().split('T')[0];

  const staticPaths = ['/', '/insights/', '/work', '/about', '/services', '/contact'];
  const entries: { loc: string; lastmod: string; priority: string }[] = staticPaths.map((p) => ({
    loc: `${base}${p}`,
    lastmod: nowIso,
    priority: p === '/' ? '1.0' : p === '/insights/' ? '0.9' : '0.8',
  }));

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'gen-lang-client-0977836831';
  const databaseId = process.env.FIRESTORE_DATABASE_ID || 'ai-studio-338437a1-68a2-4bb3-8d33-407df6adb8e9';

  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents:runQuery`;
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(6_000),
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'blogPosts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          limit: 100,
        },
      }),
    });

    if (r.ok) {
      const rows = (await r.json()) as FirestoreRow[];
      for (const row of rows) {
        const slug = row.document?.fields?.slug?.stringValue;
        if (!slug) continue;
        const canonical = row.document?.fields?.canonicalUrl?.stringValue;
        const loc = canonical && /^https?:\/\//.test(canonical) ? canonical : `${base}/insights/${slug}/`;
        const lastmod = (row.document?.updateTime || new Date().toISOString()).split('T')[0];
        entries.push({ loc, lastmod, priority: '0.8' });
      }
    }
  } catch {
    // Fall back to static routes only if Firestore is unreachable
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (e) =>
        `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n    <lastmod>${escapeXml(e.lastmod)}</lastmod>\n    <priority>${e.priority}</priority>\n  </url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(xml);
}
