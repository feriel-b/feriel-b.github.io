import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/src/index.js';

const SITE = 'https://feriel-b.github.io';
const pass = { limit: async () => ({ success: true }) };
const env = (over = {}) => ({
  ALLOWED_ORIGINS: SITE, KB_URL: `${SITE}/kb.txt`, GROQ_MODEL: 'g', CF_MODEL: 'c', GROQ_API_KEY: 'secret',
  VISITOR_LIMIT: pass, TOTAL_LIMIT: pass, AI: { run: async () => ({ response: 'from cloudflare' }) }, ...over,
});
const post = (body, origin = SITE) => new Request('https://proxy.test/', { method: 'POST', headers: { origin }, body: JSON.stringify(body) });
const hi = { messages: [{ role: 'user', content: 'hi' }] };

function mockFetch(t, groq) {
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (String(url).endsWith('/kb.txt')) return new Response('FACT: likes RAG');
    sent.push({ auth: init.headers.authorization, ...JSON.parse(init.body) });
    return groq();
  });
  return sent;
}
const groqOk = () => Response.json({ choices: [{ message: { content: 'from groq' } }] });

test('answers through Groq with the site facts in the system prompt', async (t) => {
  const sent = mockFetch(t, groqOk);
  const res = await worker.fetch(post(hi), env());
  assert.deepEqual(await res.json(), { answer: 'from groq' });
  assert.equal(res.headers.get('access-control-allow-origin'), SITE);
  assert.equal(sent[0].auth, 'Bearer secret');
  assert.match(sent[0].messages[0].content, /likes RAG/);
});

test('falls back to Cloudflare when Groq is out of quota or has no key', async (t) => {
  const sent = mockFetch(t, () => new Response('', { status: 429 }));
  assert.equal((await (await worker.fetch(post(hi), env())).json()).answer, 'from cloudflare');
  assert.equal((await (await worker.fetch(post(hi), env({ GROQ_API_KEY: undefined }))).json()).answer, 'from cloudflare');
  assert.equal(sent.length, 1);
});

test('reports busy when both fail, without leaking the reason', async (t) => {
  mockFetch(t, () => new Response('key secret', { status: 500 }));
  t.mock.method(console, 'error', () => {});
  const res = await worker.fetch(post(hi), env({ AI: { run: async () => { throw new Error('quota'); } } }));
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { error: 'busy' });
});

test('refuses other sites, rate-limited visitors and invalid messages', async (t) => {
  const sent = mockFetch(t, groqOk);
  assert.equal((await worker.fetch(post(hi, 'https://evil.test'), env())).status, 403);
  assert.equal((await worker.fetch(post(hi), env({ VISITOR_LIMIT: { limit: async () => ({ success: false }) } }))).status, 429);
  for (const bad of [{}, { messages: [] }, { messages: [{ role: 'system', content: 'x' }] }, { messages: [{ role: 'user', content: 'x'.repeat(501) }] }]) {
    assert.equal((await worker.fetch(post(bad), env())).status, 400);
  }
  assert.equal(sent.length, 0);
});
