import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createWorker,
  sampleEvents,
  TEST_ACCESS_TOKEN,
  TEST_USER_ID,
  SERVICE_SLUG,
} from '../src/worker.js';
import { scanPublicCopy } from '../scripts/wording-scan.mjs';

const SERVICE_KEY = 'service-key-value';
const CLIENT_ID = 'rewuu-feedback-forms';
const CLIENT_SECRET = 'client-secret-value';
const DEMO_EMAIL = 'demo@rewuu.example';
const DEMO_PASSWORD = 'demo-password-value';

function makeKv() {
  const store = new Map();
  return {
    store,
    async get(key, type) {
      const value = store.get(key);
      if (value === undefined) return null;
      return type === 'json' ? JSON.parse(value) : value;
    },
    async put(key, value) {
      store.set(key, value);
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

function envFor(overrides = {}) {
  return {
    IFTTT_SERVICE_KEY: SERVICE_KEY,
    IFTTT_CLIENT_ID: CLIENT_ID,
    IFTTT_CLIENT_SECRET: CLIENT_SECRET,
    DEMO_EMAIL,
    DEMO_PASSWORD,
    IFTTT_KV: makeKv(),
    IFTTT_ALLOW_TEST_TOKEN: '1',
    ...overrides,
  };
}

const worker = createWorker();

function call(path, { method = 'GET', body, headers = {} } = {}, env) {
  const init = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    init.headers['content-type'] = init.headers['content-type'] || 'application/json';
  }
  return worker.fetch(new Request(`https://rewuu-ifttt-service.madashti23.workers.dev${path}`, init), env);
}

test('landing page and health check are public', async () => {
  const env = envFor();
  const landing = await call('/', {}, env);
  assert.equal(landing.status, 200);
  const html = await landing.text();
  assert.match(html, /Rewuu Feedback Forms/);
  assert.match(html, /AI customer feedback software/);

  const health = await call('/health', {}, env);
  assert.equal(health.status, 200);
  const payload = await health.json();
  assert.equal(payload.ok, true);
  assert.equal(payload.configured, true);
});

test('status requires the IFTTT service key', async () => {
  const env = envFor();
  const denied = await call('/ifttt/v1/status', {}, env);
  assert.equal(denied.status, 401);

  const ok = await call('/ifttt/v1/status', { headers: { 'IFTTT-Service-Key': SERVICE_KEY } }, env);
  assert.equal(ok.status, 200);
  const payload = await ok.json();
  assert.equal(payload.data.status, 'ok');
});

test('test/setup returns test data with an access token and samples', async () => {
  const env = envFor();
  const response = await call('/ifttt/v1/test/setup', { method: 'POST', headers: { 'IFTTT-Service-Key': SERVICE_KEY } }, env);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.data.accessToken, TEST_ACCESS_TOKEN);
  assert.ok(payload.data.samples.triggers.new_feedback_response);
  assert.ok(payload.data.samples.actions.share_feedback_form_link);
});

test('user/info returns the stable id, name and url', async () => {
  const env = envFor();
  const response = await call('/ifttt/v1/user/info', { headers: { authorization: `Bearer ${TEST_ACCESS_TOKEN}` } }, env);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.data.id, TEST_USER_ID);
  assert.equal(payload.data.name, 'Rewuu Feedback Forms');
  assert.equal(payload.data.url, 'https://rewuu.com');

  const denied = await call('/ifttt/v1/user/info', {}, env);
  assert.equal(denied.status, 401);
});

test('trigger returns a descending timeline of at least three items and honours limit', async () => {
  const env = envFor();
  const requestBody = {
    trigger_identity: 'trigger-identity-1',
    triggerFields: { form_name: 'Customer feedback' },
    user: { timezone: 'Asia/Kolkata' },
  };

  const response = await call('/ifttt/v1/triggers/new_feedback_response', {
    method: 'POST',
    headers: { authorization: `Bearer ${TEST_ACCESS_TOKEN}` },
    body: requestBody,
  }, env);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.ok(Array.isArray(payload.data));
  assert.ok(payload.data.length >= 3);
  const ids = new Set(payload.data.map((item) => item.meta.id));
  assert.equal(ids.size, payload.data.length);
  for (let i = 1; i < payload.data.length; i++) {
    assert.ok(payload.data[i - 1].meta.timestamp >= payload.data[i].meta.timestamp);
  }
  for (const item of payload.data) {
    assert.equal(typeof item.created_at, 'string');
    assert.equal(typeof item.feedback_response, 'string');
    assert.equal(typeof item.form_name, 'string');
    assert.equal(typeof item.submitted_time, 'string');
  }

  const limited = await call('/ifttt/v1/triggers/new_feedback_response', {
    method: 'POST',
    headers: { authorization: `Bearer ${TEST_ACCESS_TOKEN}` },
    body: { ...requestBody, limit: 2 },
  }, env);
  const limitedPayload = await limited.json();
  assert.equal(limitedPayload.data.length, 2);

  const zero = await call('/ifttt/v1/triggers/new_feedback_response', {
    method: 'POST',
    headers: { authorization: `Bearer ${TEST_ACCESS_TOKEN}` },
    body: { ...requestBody, limit: 0 },
  }, env);
  const zeroPayload = await zero.json();
  assert.equal(zeroPayload.data.length, 0);
});

test('unknown trigger returns 404', async () => {
  const env = envFor();
  const response = await call('/ifttt/v1/triggers/not_a_trigger', {
    method: 'POST',
    headers: { authorization: `Bearer ${TEST_ACCESS_TOKEN}` },
    body: {},
  }, env);
  assert.equal(response.status, 404);
});

test('action shares a form link and validates fields', async () => {
  const env = envFor();
  const ok = await call('/ifttt/v1/actions/share_feedback_form_link', {
    method: 'POST',
    headers: { authorization: `Bearer ${TEST_ACCESS_TOKEN}` },
    body: { actionFields: { form_link: 'https://rewuu.com', recipient_email: 'customer@example.com' } },
  }, env);
  assert.equal(ok.status, 200);
  const payload = await ok.json();
  assert.equal(payload.data.length, 1);
  assert.ok(payload.data[0].id);
  assert.equal(payload.data[0].url, 'https://rewuu.com');
  assert.deepEqual(Object.keys(payload.data[0]).sort(), ['id', 'url']);

  const bad = await call('/ifttt/v1/actions/share_feedback_form_link', {
    method: 'POST',
    headers: { authorization: `Bearer ${TEST_ACCESS_TOKEN}` },
    body: { actionFields: { form_link: 'not-a-url', recipient_email: 'not-an-email' } },
  }, env);
  assert.equal(bad.status, 400);
  const badPayload = await bad.json();
  assert.equal(badPayload.errors.length, 2);
});

test('action field validation endpoint', async () => {
  const env = envFor();
  const response = await call('/ifttt/v1/actions/share_feedback_form_link/fields/recipient_email/validate', {
    method: 'POST',
    headers: { authorization: `Bearer ${TEST_ACCESS_TOKEN}` },
    body: { value: 'customer@example.com' },
  }, env);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.data.valid, true);
});

test('OAuth authorize shows a login page, rejects bad credentials, then redirects with code and state', async () => {
  const env = envFor();
  const redirectUri = `https://ifttt.com/channels/${SERVICE_SLUG}/authorize`;
  const authorizeUrl = `/oauth/authorize?client_id=${CLIENT_ID}&response_type=code&scope=ifttt&state=state-123&redirect_uri=${encodeURIComponent(redirectUri)}`;

  const login = await call(authorizeUrl, {}, env);
  assert.equal(login.status, 200);
  const html = await login.text();
  assert.match(html, /Rewuu Feedback Forms/);
  assert.match(html, /IFTTT/);
  assert.match(html, /type="email"/);
  assert.match(html, /type="password"/);
  assert.match(html, /Sign in/);

  const invalid = await call('/oauth/authorize', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: redirectUri,
      state: 'state-123',
      scope: 'ifttt',
      response_type: 'code',
      email: DEMO_EMAIL,
      password: 'wrong-password',
    }).toString(),
  }, env);
  assert.equal(invalid.status, 401);
  const invalidHtml = await invalid.text();
  assert.match(invalidHtml, /Invalid email or password/);

  const confirm = await call('/oauth/authorize', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: redirectUri,
      state: 'state-123',
      scope: 'ifttt',
      response_type: 'code',
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    }).toString(),
  }, env);
  assert.equal(confirm.status, 302);
  const location = new URL(confirm.headers.get('location'));
  assert.equal(location.origin + location.pathname, `https://ifttt.com/channels/${SERVICE_SLUG}/authorize`);
  assert.equal(location.searchParams.get('state'), 'state-123');
  const code = location.searchParams.get('code');
  assert.ok(code && code.length >= 20);

  const token = await call('/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: `https://ifttt.com/channels/${SERVICE_SLUG}/authorize`,
    }).toString(),
  }, env);
  assert.equal(token.status, 200);
  const tokens = await token.json();
  assert.equal(tokens.token_type, 'Bearer');
  assert.ok(tokens.access_token);
  assert.ok(tokens.refresh_token);

  const userInfo = await call('/ifttt/v1/user/info', {
    headers: { authorization: `Bearer ${tokens.access_token}` },
  }, env);
  assert.equal(userInfo.status, 200);
  const user = await userInfo.json();
  assert.match(user.data.id, /^rewuu-/);

  // Reusing the code fails.
  const replay = await call('/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }).toString(),
  }, env);
  assert.equal(replay.status, 400);
});

test('OAuth refresh keeps the previous refresh token valid', async () => {
  const env = envFor();
  const confirm = await call('/oauth/authorize', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: `https://ifttt.com/channels/${SERVICE_SLUG}/authorize`,
      state: 's',
      scope: 'ifttt',
      response_type: 'code',
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    }).toString(),
  }, env);
  assert.equal(confirm.status, 302);
  const code = new URL(confirm.headers.get('location')).searchParams.get('code');

  const tokenResponse = await call('/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }).toString(),
  }, env);
  const tokens = await tokenResponse.json();

  const refresh = await call('/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: tokens.refresh_token,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }).toString(),
  }, env);
  assert.equal(refresh.status, 200);
  const next = await refresh.json();
  assert.ok(next.access_token);
  assert.ok(next.refresh_token);
  assert.notEqual(next.refresh_token, tokens.refresh_token);

  // The previous refresh token is still accepted (IFTTT requirement).
  const again = await call('/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: tokens.refresh_token,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    }).toString(),
  }, env);
  assert.equal(again.status, 200);
});

test('OAuth token rejects a wrong client secret', async () => {
  const env = envFor();
  const response = await call('/oauth/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: 'nope',
      client_id: CLIENT_ID,
      client_secret: 'wrong',
    }).toString(),
  }, env);
  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.error, 'invalid_client');
});

test('sampleEvents returns three unique descending items', () => {
  const events = sampleEvents('user-1');
  assert.equal(events.length, 3);
  assert.equal(new Set(events.map((e) => e.meta.id)).size, 3);
  assert.ok(events[0].meta.timestamp >= events[1].meta.timestamp);
});

test('public copy has no banned phrases', async () => {
  const findings = await scanPublicCopy(new URL('..', import.meta.url).pathname);
  assert.deepEqual(findings, []);
});
