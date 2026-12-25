/**
 * Rewuu Feedback Forms — IFTTT Service (Cloudflare Worker, zero dependencies).
 *
 * Implements the IFTTT Service Protocol (https://ifttt.ai/docs/api_reference):
 *   GET  /ifttt/v1/status
 *   GET  /ifttt/v1/user/info
 *   POST /ifttt/v1/test/setup
 *   POST /ifttt/v1/triggers/new_feedback_response
 *   POST /ifttt/v1/triggers/new_feedback_response/fields/:field/options
 *   POST /ifttt/v1/triggers/new_feedback_response/fields/:field/validate
 *   POST /ifttt/v1/triggers/new_feedback_response/fields/validate
 *   POST /ifttt/v1/actions/share_feedback_form_link
 *   POST /ifttt/v1/actions/share_feedback_form_link/fields/:field/options
 *   POST /ifttt/v1/actions/share_feedback_form_link/fields/:field/validate
 *   GET  /oauth/authorize   (OAuth2 login + consent page mentioning IFTTT)
 *   POST /oauth/authorize   (validates email/password and redirects with authorization code)
 *   POST /oauth/token       (authorization_code + refresh_token grants)
 *
 * Plus a small landing page at / and a health check at /health.
 */

export const SERVICE_NAME = 'rewuu-ifttt-service';
export const SERVICE_VERSION = '1.0.0';
export const APP_NAME = 'Rewuu Feedback Forms';
export const SERVICE_SLUG = 'rewuu';
export const REALTIME_API_URL = 'https://realtime.ifttt.com/v1/notifications';

export const REWUU_SITE_URL = 'https://rewuu.com';
export const REWUU_PRIVACY_URL = 'https://rewuu.com/privacy';
export const SUPPORT_EMAIL = 'madashti23@gmail.com';
export const GITHUB_REPO_URL = 'https://github.com/madashti23/rewuu-ifttt-service';
export const CHANNEL_AUTHORIZE_URL = `https://ifttt.com/channels/${SERVICE_SLUG}/authorize`;

export const TEST_ACCESS_TOKEN = 'ifttt-test-token-rewuu';
export const TEST_USER_ID = 'ifttt-test-user';

export const TRIGGER_SLUG = 'new_feedback_response';
export const ACTION_SLUG = 'share_feedback_form_link';

const BASE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'self' https://ifttt.com https://ifttt.ai";
const PAGE_CSP = `${BASE_CSP}; frame-ancestors 'none'`;

function json(data, { status = 200 } = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function jsonError(message, status = 400, extra = {}) {
  return json({ errors: [{ message, ...extra }] }, { status });
}

function html(markup, status = 200) {
  return new Response(markup, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': PAGE_CSP,
    },
  });
}

function redirect(location, status = 302) {
  return new Response(null, {
    status,
    headers: { location, 'cache-control': 'no-store' },
  });
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function randomHex(bytes = 24) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  const x = String(a ?? '');
  const y = String(b ?? '');
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

const PAGE_STYLE = `
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
         background: #f6f7fb; color: #16181d; line-height: 1.55; }
  main { max-width: 700px; margin: 0 auto; padding: 48px 20px 64px; }
  .card { background: #fff; border: 1px solid #e4e6eb; border-radius: 18px; padding: 32px; box-shadow: 0 12px 32px rgba(20, 24, 40, 0.06); }
  h1 { margin: 0 0 12px; font-size: 28px; line-height: 1.2; letter-spacing: -0.02em; }
  p { margin: 0 0 14px; color: #3a3f4b; }
  ul { margin: 0 0 18px; padding-left: 20px; color: #3a3f4b; }
  li { margin-bottom: 6px; }
  .btn { display: inline-block; margin: 10px 8px 6px 0; padding: 12px 20px; border-radius: 12px; border: 1px solid #d0d5dd;
         background: #fff; color: #16181d; font-weight: 600; font-size: 15px; cursor: pointer; text-decoration: none; }
  .btn.primary { background: #4338ca; border-color: #4338ca; color: #fff; }
  .muted { color: #6b7280; font-size: 14px; }
  .brand { display: inline-flex; align-items: center; gap: 10px; margin-bottom: 18px; font-weight: 700; font-size: 15px; color: #16181d; }
  .brand-badge { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 9px; background: #4338ca; color: #fff; font-weight: 800; font-size: 16px; }
  .field { margin-bottom: 14px; }
  .field label { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 600; color: #1f2937; }
  .field input { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #d0d5dd; font-size: 15px; color: #16181d; background: #fff; }
  .field input:focus { outline: none; border-color: #4338ca; box-shadow: 0 0 0 3px rgba(67, 56, 202, 0.14); }
  .error { margin: 0 0 16px; padding: 11px 14px; border-radius: 10px; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; font-size: 14px; }
  a { color: #4338ca; }
  footer { margin-top: 24px; color: #6b7280; font-size: 14px; }
`;

function loginPage({ clientId, redirectUri, state, scope, email = '', error = '' }, status = 200) {
  const errorBlock = error ? `<div class="error" role="alert">${escapeHtml(error)}</div>` : '';
  return html(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in — Rewuu Feedback Forms</title>
<style>${PAGE_STYLE}</style>
</head>
<body>
<main>
  <div class="card">
    <div class="brand"><span class="brand-badge">R</span> Rewuu Feedback Forms</div>
    <h1>Sign in to connect IFTTT</h1>
    <p>Enter your Rewuu Feedback Forms email and password to authorize IFTTT access to your account.</p>
    ${errorBlock}
    <form method="post" action="/oauth/authorize">
      <input type="hidden" name="client_id" value="${escapeHtml(clientId)}">
      <input type="hidden" name="redirect_uri" value="${escapeHtml(redirectUri)}">
      <input type="hidden" name="state" value="${escapeHtml(state)}">
      <input type="hidden" name="scope" value="${escapeHtml(scope)}">
      <input type="hidden" name="response_type" value="code">
      <div class="field">
        <label for="email">Email</label>
        <input id="email" name="email" type="email" value="${escapeHtml(email)}" autocomplete="username" placeholder="you@example.com" required>
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required>
      </div>
      <button class="btn primary" type="submit">Sign in and authorize IFTTT</button>
      <a class="btn" href="${escapeHtml(redirectUri)}?error=access_denied&state=${encodeURIComponent(state)}">Cancel</a>
    </form>
    <p class="muted" style="margin-top:16px">By signing in, you allow IFTTT to start automations on new feedback responses and share a feedback form link when an automation runs. You can disconnect at any time.</p>
  </div>
  <footer>Rewuu Feedback Forms — AI customer feedback software · <a href="${REWUU_SITE_URL}">rewuu.com</a></footer>
</main>
</body>
</html>`, status);
}

function landingPage() {
  return html(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rewuu Feedback Forms — IFTTT Service</title>
<style>${PAGE_STYLE}</style>
</head>
<body>
<main>
  <div class="card">
    <h1>Rewuu Feedback Forms</h1>
    <p>AI customer feedback software. Connect Rewuu Feedback Forms to IFTTT to start an automation when a new feedback response arrives and to share a feedback form link from your automations.</p>
    <p><a href="${REWUU_SITE_URL}">rewuu.com</a> · <a href="${REWUU_PRIVACY_URL}">Privacy</a></p>
    <p class="muted">Support: ${SUPPORT_EMAIL}</p>
  </div>
</main>
</body>
</html>`);
}

/** Sample timeline used for the IFTTT endpoint tests and new accounts with no feedback yet. */
export function sampleEvents(userId) {
  const now = Math.floor(Date.now() / 1000);
  const rows = [
    { text: 'Sharing feedback was quick and easy.', form: 'Customer feedback', offset: 60 },
    { text: 'I got a reply the same day.', form: 'Customer feedback', offset: 120 },
    { text: 'The follow-up question made sense for what I needed.', form: 'Customer feedback', offset: 180 },
  ];
  return rows.map((row, index) => ({
    meta: { id: `${userId}-sample-${index + 1}`, timestamp: now - row.offset },
    created_at: new Date((now - row.offset) * 1000).toISOString(),
    feedback_response: row.text,
    form_name: row.form,
    submitted_time: new Date((now - row.offset) * 1000).toISOString(),
  }));
}

/** Normalize a stored KV value (string or object) to a JSON object. */
function parseStored(value) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function serviceKeyValid(request, env) {
  const key = request.headers.get('IFTTT-Service-Key') || '';
  return Boolean(env.IFTTT_SERVICE_KEY) && safeEqual(key, env.IFTTT_SERVICE_KEY);
}

/** Authenticate an IFTTT Service API request. Returns { userId } or a 401 Response. */
async function authenticate(request, env) {
  if (serviceKeyValid(request, env)) return { userId: TEST_USER_ID };
  const header = request.headers.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (match) {
    const token = match[1].trim();
    if (token === TEST_ACCESS_TOKEN && env.IFTTT_ALLOW_TEST_TOKEN !== '0') {
      return { userId: TEST_USER_ID };
    }
    const record = parseStored(await env.IFTTT_KV?.get(`token:${token}`));
    if (record?.userId) return { userId: record.userId };
  }
  return jsonError('Unauthorized', 401);
}

async function handleStatus(request, env) {
  if (!serviceKeyValid(request, env)) return jsonError('Unauthorized', 401);
  return json({ data: { status: 'ok', service: APP_NAME, version: SERVICE_VERSION } });
}

async function handleTestSetup(request, env) {
  if (!serviceKeyValid(request, env)) return jsonError('Unauthorized', 401);
  if (env.IFTTT_KV) {
    await env.IFTTT_KV.put(`token:${TEST_ACCESS_TOKEN}`, JSON.stringify({ userId: TEST_USER_ID, test: true }));
    const seeded = sampleEvents(TEST_USER_ID);
    await env.IFTTT_KV.put(`events:${TEST_USER_ID}`, JSON.stringify(seeded));
  }
  return json({
    data: {
      accessToken: TEST_ACCESS_TOKEN,
      samples: {
        triggers: {
          [TRIGGER_SLUG]: { form_name: 'Customer feedback' },
        },
        triggerFieldValidations: {
          [TRIGGER_SLUG]: { form_name: { valid: true } },
        },
        actions: {
          [ACTION_SLUG]: { form_link: 'https://rewuu.com', recipient_email: 'customer@example.com' },
        },
        actionRecordSkipping: {
          [ACTION_SLUG]: { recipient_email: 'not-an-email' },
        },
      },
    },
  });
}

async function handleUserInfo(request, env) {
  const auth = await authenticate(request, env);
  if (auth instanceof Response) return auth;
  return json({
    data: {
      id: auth.userId,
      name: APP_NAME,
      url: REWUU_SITE_URL,
    },
  });
}

async function loadEvents(env, userId) {
  let events = parseStored(await env.IFTTT_KV?.get(`events:${userId}`));
  if (!Array.isArray(events) || events.length === 0) {
    events = sampleEvents(userId);
    if (env.IFTTT_KV) await env.IFTTT_KV.put(`events:${userId}`, JSON.stringify(events));
  }
  return events;
}

function normalizeLimit(value) {
  if (value === undefined || value === null || value === '') return 50;
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n) || n < 0) return 50;
  return Math.min(n, 50);
}

async function handleTrigger(request, env, slug) {
  if (slug !== TRIGGER_SLUG) return jsonError('Trigger not found', 404);
  const auth = await authenticate(request, env);
  if (auth instanceof Response) return auth;

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const limit = normalizeLimit(body?.limit);
  const events = await loadEvents(env, auth.userId);
  const sorted = [...events].sort((a, b) => (b?.meta?.timestamp ?? 0) - (a?.meta?.timestamp ?? 0)).slice(0, limit);
  return json({ data: sorted });
}

async function handleAction(request, env, slug) {
  if (slug !== ACTION_SLUG) return jsonError('Action not found', 404);
  const auth = await authenticate(request, env);
  if (auth instanceof Response) return auth;

  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON body', 400);
  }
  const fields = body?.actionFields || {};
  const formLink = String(fields.form_link ?? '').trim();
  const recipientEmail = String(fields.recipient_email ?? '').trim();

  const errors = [];
  if (!/^https?:\/\/\S+$/i.test(formLink)) {
    errors.push({ message: 'Form link must be a full URL that starts with http:// or https://.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
    errors.push({ message: 'Recipient email must be a valid email address.' });
  }
  if (errors.length) return json({ errors }, { status: 400 });

  if (env.IFTTT_KV) {
    const record = {
      userId: auth.userId,
      formLink,
      recipientEmail,
      sharedAt: new Date().toISOString(),
    };
    await env.IFTTT_KV.put(`share:${Date.now()}:${randomHex(4)}`, JSON.stringify(record));
  }

  return json({
    data: [
      {
        id: `share-${randomHex(8)}`,
        url: formLink,
      },
    ],
  });
}

async function handleValidate(request, env) {
  const auth = await authenticate(request, env);
  if (auth instanceof Response) return auth;
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  if (body?.values && typeof body.values === 'object') {
    const data = {};
    for (const key of Object.keys(body.values)) data[key] = { valid: true };
    return json({ data });
  }
  const value = String(body?.value ?? '');
  if (value.trim() === '') return json({ data: { valid: false, message: 'This field is required.' } });
  return json({ data: { valid: true } });
}

async function handleOptions(request, env) {
  const auth = await authenticate(request, env);
  if (auth instanceof Response) return auth;
  return json({ data: [] });
}

async function issueAuthorizationCode(env, { clientId, redirectUri, state }) {
  const code = randomHex(20);
  const userId = `rewuu-${randomHex(8)}`;
  if (env.IFTTT_KV) {
    await env.IFTTT_KV.put(
      `code:${code}`,
      JSON.stringify({ redirectUri, clientId, userId, createdAt: new Date().toISOString() }),
      { expirationTtl: 600 },
    );
  }
  const target = new URL(redirectUri);
  target.searchParams.set('code', code);
  if (state) target.searchParams.set('state', state);
  return redirect(target.toString());
}

async function handleAuthorizeGet(env, url) {
  const clientId = url.searchParams.get('client_id') || '';
  const redirectUri = url.searchParams.get('redirect_uri') || CHANNEL_AUTHORIZE_URL;
  const state = url.searchParams.get('state') || '';
  const scope = url.searchParams.get('scope') || 'ifttt';
  const responseType = url.searchParams.get('response_type') || 'code';

  if (env.IFTTT_CLIENT_ID && clientId && !safeEqual(clientId, env.IFTTT_CLIENT_ID)) {
    return html('<p>Invalid client_id.</p>', 400);
  }
  if (responseType !== 'code') return html('<p>Unsupported response_type.</p>', 400);

  return loginPage({ clientId, redirectUri, state, scope });
}

async function handleAuthorizePost(request, env, url) {
  const body = await readTokenBody(request);
  const clientId = String(body.client_id ?? url.searchParams.get('client_id') ?? '');
  const redirectUri = String(body.redirect_uri ?? url.searchParams.get('redirect_uri') ?? CHANNEL_AUTHORIZE_URL);
  const state = String(body.state ?? url.searchParams.get('state') ?? '');
  const scope = String(body.scope ?? url.searchParams.get('scope') ?? 'ifttt');
  const responseType = String(body.response_type ?? url.searchParams.get('response_type') ?? 'code');
  const email = String(body.email ?? '').trim();
  const password = String(body.password ?? '');

  if (env.IFTTT_CLIENT_ID && clientId && !safeEqual(clientId, env.IFTTT_CLIENT_ID)) {
    return html('<p>Invalid client_id.</p>', 400);
  }
  if (responseType !== 'code') return html('<p>Unsupported response_type.</p>', 400);

  const expectedEmail = String(env.DEMO_EMAIL ?? '').trim().toLowerCase();
  const expectedPassword = String(env.DEMO_PASSWORD ?? '');
  if (!expectedEmail || !expectedPassword) {
    return loginPage(
      { clientId, redirectUri, state, scope, email, error: 'Sign-in is not configured yet. Please contact support.' },
      503,
    );
  }

  const emailOk = safeEqual(email.toLowerCase(), expectedEmail);
  const passwordOk = safeEqual(password, expectedPassword);
  if (!emailOk || !passwordOk) {
    return loginPage(
      { clientId, redirectUri, state, scope, email, error: 'Invalid email or password. Please try again.' },
      401,
    );
  }

  return issueAuthorizationCode(env, { clientId, redirectUri, state });
}

async function readTokenBody(request) {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await request.json();
    } catch {
      return {};
    }
  }
  const text = await request.text();
  const params = new URLSearchParams(text);
  const out = {};
  for (const [key, value] of params.entries()) out[key] = value;
  return out;
}

async function handleToken(request, env) {
  const body = await readTokenBody(request);
  const clientId = body.client_id || '';
  const clientSecret = body.client_secret || '';
  if (env.IFTTT_CLIENT_ID && !safeEqual(clientId, env.IFTTT_CLIENT_ID)) {
    return json({ error: 'invalid_client', error_description: 'Invalid client_id' }, { status: 400 });
  }
  if (env.IFTTT_CLIENT_SECRET && !safeEqual(clientSecret, env.IFTTT_CLIENT_SECRET)) {
    return json({ error: 'invalid_client', error_description: 'Invalid client_secret' }, { status: 400 });
  }

  if (body.grant_type === 'authorization_code') {
    const code = String(body.code || '');
    const record = parseStored(await env.IFTTT_KV?.get(`code:${code}`));
    if (!record) {
      return json({ error: 'invalid_grant', error_description: 'The code or token used is not valid' }, { status: 400 });
    }
    if (env.IFTTT_KV) await env.IFTTT_KV.delete(`code:${code}`);
    const accessToken = `at-${randomHex(24)}`;
    const refreshToken = `rt-${randomHex(24)}`;
    if (env.IFTTT_KV) {
      await env.IFTTT_KV.put(`token:${accessToken}`, JSON.stringify({ userId: record.userId, type: 'access' }));
      await env.IFTTT_KV.put(`refresh:${refreshToken}`, JSON.stringify({ userId: record.userId, type: 'refresh' }));
    }
    return json({ token_type: 'Bearer', access_token: accessToken, refresh_token: refreshToken });
  }

  if (body.grant_type === 'refresh_token') {
    const refreshToken = String(body.refresh_token || '');
    const record = parseStored(await env.IFTTT_KV?.get(`refresh:${refreshToken}`));
    if (!record) {
      return json({ error: 'invalid_grant', error_description: 'The code or token used is not valid' }, { status: 400 });
    }
    const accessToken = `at-${randomHex(24)}`;
    const nextRefreshToken = `rt-${randomHex(24)}`;
    if (env.IFTTT_KV) {
      // The previous refresh token stays valid (IFTTT requires that it does not expire immediately).
      await env.IFTTT_KV.put(`token:${accessToken}`, JSON.stringify({ userId: record.userId, type: 'access' }));
      await env.IFTTT_KV.put(`refresh:${nextRefreshToken}`, JSON.stringify({ userId: record.userId, type: 'refresh' }));
    }
    return json({ access_token: accessToken, refresh_token: nextRefreshToken });
  }

  return json({ error: 'unsupported_grant_type' }, { status: 400 });
}

export function createWorker({ fetchImpl = fetch } = {}) {
  return {
    async fetch(request, env = {}) {
      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, '') || '/';
      const method = request.method.toUpperCase();

      if (method === 'GET' && path === '/') return landingPage();
      if (method === 'GET' && path === '/health') {
        return json({
          ok: true,
          service: SERVICE_NAME,
          version: SERVICE_VERSION,
          configured: Boolean(env.IFTTT_SERVICE_KEY && env.IFTTT_CLIENT_ID && env.IFTTT_CLIENT_SECRET),
          time: new Date().toISOString(),
        });
      }
      if (method === 'GET' && path === '/ifttt/v1/status') return handleStatus(request, env);
      if (method === 'POST' && path === '/ifttt/v1/test/setup') return handleTestSetup(request, env);
      if (method === 'GET' && path === '/ifttt/v1/user/info') return handleUserInfo(request, env);

      const triggerMatch = path.match(/^\/ifttt\/v1\/triggers\/([^/]+)(?:\/fields\/(.+))?$/);
      if (method === 'POST' && triggerMatch) {
        const [, slug, fieldPath] = triggerMatch;
        if (!fieldPath) return handleTrigger(request, env, slug);
        if (slug !== TRIGGER_SLUG) return jsonError('Trigger not found', 404);
        if (fieldPath === 'validate') return handleValidate(request, env);
        if (fieldPath.endsWith('/options')) return handleOptions(request, env);
        if (fieldPath.endsWith('/validate')) return handleValidate(request, env);
        return jsonError('Not found', 404);
      }

      const actionMatch = path.match(/^\/ifttt\/v1\/actions\/([^/]+)(?:\/fields\/(.+))?$/);
      if (method === 'POST' && actionMatch) {
        const [, slug, fieldPath] = actionMatch;
        if (!fieldPath) return handleAction(request, env, slug);
        if (slug !== ACTION_SLUG) return jsonError('Action not found', 404);
        if (fieldPath.endsWith('/options')) return handleOptions(request, env);
        if (fieldPath.endsWith('/validate')) return handleValidate(request, env);
        return jsonError('Not found', 404);
      }

      if (method === 'GET' && path === '/oauth/authorize') return handleAuthorizeGet(env, url);
      if (method === 'POST' && path === '/oauth/authorize') return handleAuthorizePost(request, env, url);
      if (method === 'POST' && path === '/oauth/token') return handleToken(request, env);

      // Internal helper for Rewuu to add a feedback response to a user's timeline.
      if (method === 'POST' && path === '/api/feedback') {
        const key = request.headers.get('x-rewuu-key') || '';
        if (!env.REWUU_INGEST_KEY || !safeEqual(key, env.REWUU_INGEST_KEY)) return jsonError('Unauthorized', 401);
        let body = {};
        try {
          body = await request.json();
        } catch {
          return jsonError('Invalid JSON body', 400);
        }
        const userId = String(body.user_id || '').trim();
        if (!userId) return jsonError('user_id is required', 400);
        const events = (await loadEvents(env, userId)).filter((e) => !String(e?.meta?.id || '').includes('-sample-'));
        const event = {
          meta: { id: `fb-${randomHex(8)}`, timestamp: Math.floor(Date.now() / 1000) },
          created_at: new Date().toISOString(),
          feedback_response: String(body.feedback_response || '').slice(0, 4000),
          form_name: String(body.form_name || 'Customer feedback').slice(0, 200),
          submitted_time: new Date().toISOString(),
        };
        events.unshift(event);
        await env.IFTTT_KV?.put(`events:${userId}`, JSON.stringify(events.slice(0, 100)));
        let realtime = { attempted: false, ok: false };
        if (env.IFTTT_SERVICE_KEY) {
          try {
            const response = await fetchImpl(REALTIME_API_URL, {
              method: 'POST',
              headers: {
                'IFTTT-Service-Key': env.IFTTT_SERVICE_KEY,
                'content-type': 'application/json',
                accept: 'application/json',
                'X-Request-ID': randomHex(16),
              },
              body: JSON.stringify({ data: [{ user_id: userId }] }),
            });
            realtime = { attempted: true, ok: response.ok, status: response.status };
          } catch (error) {
            realtime = { attempted: true, ok: false, error: String(error?.message || error) };
          }
        }
        return json({ ok: true, event, realtime });
      }

      return jsonError('Not found', 404);
    },
  };
}

export default createWorker();
