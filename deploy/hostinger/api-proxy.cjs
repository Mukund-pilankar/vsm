// Forwards the website's API-backed paths to api.vsmedu.com on Hostinger.
//
// next.config.ts already rewrites these paths to the API, but behind Hostinger's Node
// server the responses streamed by Next's built-in proxy arrive empty or cut off (images
// with 0 bytes, failed JSON requests). Here the whole response is read first and then
// sent in one piece with its exact length. Keep PATHS in step with the rewrites.
const PATHS = /^\/(?:cms-media\/|api\/v1\/public\/|(?:robots\.txt|sitemap\.xml|blog-sitemap\.xml|gallery-sitemap\.xml)(?:\?|$))/;
const SEO_FILE = /^\/(?:robots\.txt|(?:[\w-]+-)?sitemap\.xml)/;
const MAX_REQUEST_BYTES = 30 * 1024 * 1024;

// Connection-level headers, plus those that describe the hop to the website or the original encoding.
const SKIP_REQUEST = new Set(['host', 'connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'expect', 'te', 'trailer', 'content-length', 'accept-encoding']);
const SKIP_RESPONSE = new Set(['connection', 'keep-alive', 'transfer-encoding', 'content-encoding', 'content-length', 'server', 'alt-svc', 'set-cookie']);

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_REQUEST_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function fail(res, status, message) {
  if (res.headersSent) return res.destroy();
  const body = Buffer.from(JSON.stringify({ error: { message } }));
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
  res.end(body);
}

/** Returns true when the request was taken over, false when Next should handle it. */
function createApiProxy(apiBase) {
  const origin = apiBase ? new URL(apiBase).origin : '';
  return function proxy(req, res) {
    if (!origin || !PATHS.test(req.url)) return false;
    void forward(origin, req, res).catch((error) => {
      console.error(`API proxy failed for ${req.method} ${req.url.split('?')[0]}:`, error instanceof Error ? error.message : error);
      fail(res, 502, 'The service is temporarily unavailable. Please try again.');
    });
    return true;
  };
}

async function forward(origin, req, res) {
  const target = new URL(origin + (SEO_FILE.test(req.url) ? '/api/v1/public/seo' : '') + req.url);
  // The path is matched before ".." segments are resolved, so check the resolved one too.
  if (target.origin !== origin || !/^\/(?:cms-media|api\/v1\/public)\//.test(target.pathname)) return fail(res, 404, 'Not found');

  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value !== undefined && !SKIP_REQUEST.has(name) && !name.startsWith('x-hcdn')) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }
  headers.set('accept-encoding', 'identity');

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const body = hasBody ? await readBody(req) : undefined;
  if (body === null) return fail(res, 413, 'The upload is too large.');

  const upstream = await fetch(target, { method: req.method, headers, body: body?.length ? body : undefined, redirect: 'manual', signal: AbortSignal.timeout(60_000) });
  const data = Buffer.from(await upstream.arrayBuffer());

  const out = {};
  upstream.headers.forEach((value, name) => {
    if (!SKIP_RESPONSE.has(name) && !name.startsWith('x-hcdn')) out[name] = value;
  });
  const cookies = upstream.headers.getSetCookie();
  if (cookies.length) out['set-cookie'] = cookies;
  if (req.method === 'HEAD') {
    const length = upstream.headers.get('content-length');
    if (length) out['content-length'] = length;
  } else if (upstream.status !== 204 && upstream.status !== 304) {
    out['content-length'] = data.length;
  }
  res.writeHead(upstream.status, out);
  res.end(req.method === 'HEAD' ? undefined : data);
}

module.exports = { createApiProxy };
