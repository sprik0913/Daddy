import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { handle, buildRequest } from '../api.mjs';
import models from '../models.mjs';
import { startMock } from './mock.mjs';

let mock, env;
before(async () => { mock = await startMock(); env = { HF_BASE_URL: mock.url, HF_API_KEY_ID: 'id', HF_API_KEY_SECRET: 'secret' }; });
after(() => mock.srv.close());

const call = async (path, { method = 'GET', body, headers = {}, e = env } = {}) => {
  const res = await handle(new Request(`http://x/api/${path}`, {
    method, headers: { 'x-studio': '1', ...headers }, body: body && !(body instanceof Uint8Array) ? JSON.stringify(body) : body,
  }), e);
  return { status: res.status, data: await res.json() };
};
const post = (path, body, o = {}) => call(path, { method: 'POST', body, ...o });

test('every model builds a request with all its required fields', () => {
  for (const m of models) {
    const t = buildRequest({ model: m.id, prompt: 'x' });
    for (const r of m.text.required) assert.ok(r in t.body, `${m.id} text needs ${r}`);
    if (!m.image) continue;
    const i = buildRequest({ model: m.id, prompt: 'x', images: ['https://a.com/1.jpg'] });
    for (const r of m.image.required) assert.ok(r in i.body, `${m.id} image needs ${r}`);
  }
});

test('first and last frame use the field each model names', () => {
  const images = ['https://a.com/1.jpg', 'https://a.com/2.jpg'];
  assert.equal(buildRequest({ model: 'kling3-pro', prompt: 'x', images }).body.last_image_url, images[1]);
  assert.equal(buildRequest({ model: 'seedance25', prompt: 'x', images }).body.end_image_url, images[1]);
  assert.throws(() => buildRequest({ model: 'hailuo', prompt: 'x', images }), /Too many/);
});

test('rejects bad input', () => {
  assert.throws(() => buildRequest({ model: '../requests', prompt: 'x' }), /Unknown model/);
  assert.throws(() => buildRequest({ model: 'soul2', prompt: ' ' }), /Describe/);
  assert.throws(() => buildRequest({ model: 'kling3-pro', prompt: 'x', options: { duration: 99 } }), /duration/);
  assert.throws(() => buildRequest({ model: 'kling3-pro', prompt: 'x', images: ['http://a.com/1.jpg'] }), /photo/);
  assert.equal('evil' in buildRequest({ model: 'soul2', prompt: 'x', options: { evil: 1 } }).body, false);
});

test('generate, poll, finish', async () => {
  const g = await post('generate', { model: 'soul2', prompt: 'x', options: { batch_size: 4 }, key: randomUUID() });
  assert.equal(g.status, 200);
  assert.equal((await call(`requests/${g.data.id}`)).data.status, 'in_progress');
  const done = (await call(`requests/${g.data.id}`)).data;
  assert.equal(done.status, 'completed');
  assert.equal(done.urls.length, 4);
});

test('repeating a submit with the same key does not start a second job', async () => {
  const body = { model: 'soul2', prompt: 'x', key: randomUUID() };
  assert.equal((await post('generate', body)).data.id, (await post('generate', body)).data.id);
});

test('upload sends storage headers and never the Higgsfield key', async () => {
  const r = await post('upload', new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } });
  assert.equal(r.data.url, 'https://cdn.example.com/in.jpg');
  const put = mock.calls.find((c) => c.path === 'storage');
  assert.equal(put.headers['x-amz-tagging'], 'retention=temporary');
  assert.equal(put.headers.authorization, undefined);
});

test('explains a low balance and a bad key', async () => {
  assert.match((await post('generate', { model: 'soul2', prompt: 'broke', key: randomUUID() })).data.error, /balance/i);
  assert.match((await call('styles', { e: { ...env, HF_API_KEY_SECRET: 'no' } })).data.error, /API key/);
});

test('passcode guards everything except config, and is required online', async () => {
  const e = { ...env, APP_PASSCODE: 'pässword' };
  assert.equal((await call('styles', { e })).status, 401);
  assert.equal((await call('styles', { e, headers: { 'x-app-passcode': encodeURIComponent('pässword') } })).status, 200);
  assert.equal((await call('styles', { e: { ...env, REQUIRE_PASSCODE: '1' } })).status, 503);
  const c = await call('config', { e });
  assert.equal(c.status, 200);
  assert.ok(!JSON.stringify(c.data).includes('secret'));
});

test('requests without the app header are refused', async () => {
  const res = await handle(new Request('http://x/api/styles'), env);
  assert.equal(res.status, 403);
});
