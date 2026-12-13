import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler, { websiteOrigin, checkHomepage } from '../netlify/functions/website-check.mjs';

const html = '<title>Studio</title><meta name="description" content="A local studio"><meta name="viewport" content="width=device-width, initial-scale=1">';
test('normalizes bare domains and checks only the homepage without sending input path or parameters', async () => {
  assert.equal(websiteOrigin('jdsstudio.ca').href, 'https://jdsstudio.ca/');
  const result = await checkHomepage('https://jdsstudio.ca/services?private=value', async url => {
    assert.equal(url.href, 'https://jdsstudio.ca/');
    return { status: 200, html };
  });
  assert.deepEqual(result, { status: 'reached', score: { passed: 5, total: 5 } });
  assert.equal(JSON.stringify(result).includes('Studio'), false);
});
test('reports broad signals only, and a failed request is not presented as a site outage', async () => {
  assert.deepEqual(await checkHomepage('jdsstudio.ca', async () => ({ status: 200, html, robots: 'noindex' })), { status: 'reached', score: { passed: 4, total: 5 } });
  assert.deepEqual(await checkHomepage('jdsstudio.ca', async () => ({ status: 403 })), { status: 'not-checked' });
  assert.deepEqual(await checkHomepage('jdsstudio.ca', async () => ({ status: 200 })), { status: 'reached', score: null });
});
test('nonpublic domains and non-HTTPS inputs are rejected without making requests', async () => {
  for (const value of ['http://jdsstudio.ca', 'https://jdsstudio.ca:8443', 'https://localhost/', 'https://example.internal', 'https://user@jdsstudio.ca']) {
    let called = false;
    assert.equal((await checkHomepage(value, async () => { called = true; })).status, 400);
    assert.equal(called, false);
  }
});
test('redirect destinations are checked again; failures and loops remain unverified', async () => {
  let attempts = 0;
  const result = await checkHomepage('jdsstudio.ca', async () => { attempts++; return { status: 302, location: 'https://app.internal' }; });
  assert.equal(attempts, 1);
  assert.equal(result.status, 'not-checked');
});
test('handler rejects wrong methods, cross-site submissions, oversized input, and sends no cache directive', async () => {
  const request = (body, headers = {}) => new Request('https://jdsstudio.ca', { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body });
  assert.equal((await handler(new Request('https://jdsstudio.ca'))).status, 405);
  assert.equal((await handler(request('{}', { 'sec-fetch-site': 'cross-site' }))).status, 415);
  assert.equal((await handler(request('a'.repeat(4100)))).status, 413);
  const invalid = await handler(request('{"website":"not a website"}'));
  assert.equal(invalid.status, 400);
  assert.equal(invalid.headers.get('cache-control'), 'no-store');
});

test('preview only permits selected examples, including on redirects', async () => {
  let attempts = 0;
  const get = async () => { attempts++; return { status: 302, location: 'https://example.com/' }; };
  const allowed = host => host === 'jdsstudio.ca';
  assert.equal((await checkHomepage('example.com', get, allowed)).status, 400);
  assert.equal(attempts, 0);
  assert.equal((await checkHomepage('jdsstudio.ca', get, allowed)).status, 'not-checked');
  assert.equal(attempts, 1);
  const response = await handler(new Request('https://jdsstudio.ca/api/website-check', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ website: 'example.com' }),
  }));
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /test version/);
});

test('missing basics lower the score without sending source details or a checklist', async () => {
  const result = await checkHomepage('jdsstudio.ca', async () => ({ status: 200, html: '<title>Fixture Site</title>' }));
  assert.deepEqual(result, { status: 'reached', score: { passed: 3, total: 5 } });
  assert.equal(JSON.stringify(result).includes('Fixture Site'), false);
});
