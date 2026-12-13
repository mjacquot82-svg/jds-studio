import { lookup } from 'node:dns/promises';
import https from 'node:https';
import ipaddr from 'ipaddr.js';
import { parse } from 'parse5';

const fail = (status, error) => ({ status, error });
const redirectCodes = new Set([301, 302, 303, 307, 308]);
const empty = () => ({ status: 'not-checked' });
const sizeLimit = 350_000;
const previewHosts = new Set(['jdsstudio.ca', 'www.jdsstudio.ca', 'townsy.ca', 'www.townsy.ca', 'victorlair.com', 'www.victorlair.com']);

export function websiteOrigin(input) {
  if (typeof input !== 'string' || !input.trim() || input.length > 2048) throw Error('domain');
  const value = input.trim();
  if (/[\s\\]/u.test(value)) throw Error('domain');
  const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : 'https://' + value);
  secureTarget(url);
  return new URL(url.origin);
}

function secureTarget(url) {
  const labels = url.hostname.split('.');
  if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      labels.length < 2 || ipaddr.isValid(url.hostname) ||
      !/^[a-z]{2,63}$|^xn--[a-z0-9-]+$/i.test(labels.at(-1)) ||
      labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)) ||
      /\.(local|internal|localhost|test|invalid|example|onion|arpa|lan|home|corp|alt)$/i.test(url.hostname)) throw Error('domain');
}

function publicAddress(record) {
  const address = ipaddr.parse(record.address);
  if (address.kind() === 'ipv6') {
    // Limit IPv6 to global unicast and exclude special ranges classified by ipaddr.js.
    if (!address.match(ipaddr.parse('2000::'), 3)) return false;
  }
  return address.range() === 'unicast';
}

async function fetchHtml(url, signal) {
  // Validate every result and pin the connection to a validated address.
  // No cookies, authentication, custom ports, automatic redirects, or response passthrough.
  const answers = await lookup(url.hostname, { all: true });
  if (!answers.length || !answers.every(publicAddress) || signal.aborted) throw Error('unavailable');
  const address = answers.find(item => item.family === 4) || answers[0];
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      signal, agent: false,
      lookup: (_name, options, callback) => options.all
        ? callback(null, [address]) : callback(null, address.address, address.family),
      headers: { 'user-agent': 'JDS Website Preview/1.0', accept: 'text/html', 'accept-encoding': 'identity' },
    }, res => {
      const status = res.statusCode;
      if (!(status >= 200 && status < 300) || !/^text\/html\b/i.test(res.headers['content-type'] || '') ||
          (res.headers['content-encoding'] && res.headers['content-encoding'] !== 'identity')) {
        resolve({ status, location: res.headers.location });
        res.destroy();
        return;
      }
      const data = [];
      let length = 0;
      res.on('error', reject);
      res.on('aborted', () => reject(Error('response')));
      res.on('data', chunk => {
        length += chunk.length;
        if (length > sizeLimit) {
          resolve({ status });
          res.destroy();
        } else data.push(chunk);
      });
      res.on('end', () => resolve({ status, html: Buffer.concat(data).toString('utf8'), robots: String(res.headers['x-robots-tag'] || '') }));
    });
    req.on('error', reject);
  });
}

function pageSignals(html, robotsHeader = '') {
  const head = parse(html).childNodes.find(node => node.tagName === 'html')?.childNodes.find(node => node.tagName === 'head');
  const nodes = head?.childNodes || [];
  const meta = name => nodes.filter(node => node.tagName === 'meta' && node.attrs.find(attr => attr.name === 'name')?.value.toLowerCase() === name)
    .map(node => node.attrs.find(attr => attr.name === 'content')?.value || '');
  const title = nodes.find(node => node.tagName === 'title')?.childNodes.some(node => node.value?.trim());
  const noindex = [...meta('robots'), robotsHeader].some(value => /\b(?:noindex|none)\b/i.test(value));
  const mobileViewport = meta('viewport').some(value => /(?:^|,)\s*width\s*=\s*device-width(?:\s*,|\s*$)/i.test(value));
  const passed = [true, title, meta('description').some(value => value.trim()), mobileViewport, !noindex].filter(Boolean).length;
  return { passed, total: 5 };
}

export async function checkHomepage(value, get = fetchHtml, allowed = () => true) {
  let url;
  try { url = websiteOrigin(value); } catch { return fail(400, 'Enter a public website address, like jdsstudio.ca.'); }
  if (!allowed(url.hostname)) return fail(400, 'This test version checks jdsstudio.ca, townsy.ca or victorlair.com.');
  const signal = AbortSignal.timeout(5500);
  // Race DNS as well, since the resolver API does not accept a signal.
  const deadline = new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(Error('timeout')), { once: true }));
  try {
    for (let step = 0; step < 4; step++) {
      secureTarget(url);
      if (!allowed(url.hostname)) return empty();
      const page = await Promise.race([get(url, signal), deadline]);
      if (redirectCodes.has(page.status) && page.location) {
        const next = new URL(page.location, url);
        secureTarget(next);
        next.search = '';
        next.hash = '';
        url = next;
        continue;
      }
      if (page.status >= 200 && page.status < 300) {
        return { status: 'reached', score: page.html ? pageSignals(page.html, page.robots || '') : null };
      }
      return empty();
    }
  } catch {
    return empty();
  }
  return empty();
}

export default async function handler(request) {
  const respond = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
  if (request.method !== 'POST') return respond({ error: 'Use the website check form.' }, 405);
  if (!request.headers.get('content-type')?.startsWith('application/json') || request.headers.get('sec-fetch-site') === 'cross-site') return respond({ error: 'Use the website check form.' }, 415);
  try {
    const reader = request.body?.getReader();
    if (!reader) return respond({ error: 'Enter a website address.' }, 400);
    const decoder = new TextDecoder();
    let total = 0;
    let raw = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > 4096) {
        await reader.cancel();
        return respond({ error: 'Enter a shorter website address.' }, 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    const data = JSON.parse(raw + decoder.decode());
    const result = await checkHomepage(data?.website, fetchHtml, host => previewHosts.has(host));
    return respond(result, Number.isInteger(result.status) ? result.status : 200);
  } catch {
    return respond({ error: 'Enter a website address.' }, 400);
  }
}

export const config = {
  path: '/api/website-check',
  rateLimit: { action: 'rate_limit', aggregateBy: ['domain', 'ip'], windowSize: 60, windowLimit: 5 },
};
