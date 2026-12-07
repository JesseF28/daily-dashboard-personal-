import http from 'node:http';
import { Readable } from 'node:stream';

const addresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const hiddenHeaders = /^(oai-|x-forwarded-|forwarded$|x-daily-life-|connection$|transfer-encoding$)/i;

// This is a single-person, loopback-only gateway. It is not a public login system.
export function allowedRequest(request, port) {
  const authorities = new Set([`127.0.0.1:${port}`, `localhost:${port}`, `[::1]:${port}`]);
  if (!addresses.has(request.socket.remoteAddress) || !authorities.has(request.headers.host)) return false;
  if (!request.url?.startsWith('/') || request.url.startsWith('//')) return false;
  if (request.headers['sec-fetch-site'] === 'cross-site') return false;
  if (request.headers.origin && request.headers.origin !== `http://${request.headers.host}`) return false;
  return true;
}

export function trustedHeaders(incoming, token) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(incoming)) {
    if (!hiddenHeaders.test(key) && value !== undefined) {
      for (const part of Array.isArray(value) ? value : [value]) headers.append(key, part);
    }
  }
  headers.set('oai-authenticated-user-id', 'daily-life-local-owner');
  headers.set('oai-authenticated-user-email', 'owner@daily-life.local');
  headers.set('oai-authenticated-user-full-name', 'Local owner');
  headers.set('oai-authenticated-user-full-name-encoding', 'percent-encoded-utf-8');
  headers.set('x-daily-life-local-token', token);
  return headers;
}

export function createLocalGateway({ dispatch, token, port, health }) {
  const server = http.createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (!allowedRequest(request, port)) {
      response.writeHead(403).end('This dashboard is available only on this computer.');
      return;
    }
    if (request.url === '/__daily_life/health') {
      if (request.method !== 'GET') { response.writeHead(405).end(); return; }
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(health()));
      return;
    }
    // There is no ChatGPT authentication round trip in standalone mode.
    if (['/signin-with-chatgpt', '/signout-with-chatgpt', '/callback'].includes(request.url.split('?')[0])) {
      response.writeHead(302, { Location: '/' }).end();
      return;
    }
    try {
      const chunks = []; let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > 2_000_000) { response.writeHead(413).end('Request too large.'); return; }
        chunks.push(chunk);
      }
      const result = await dispatch(`http://${request.headers.host}${request.url}`, {
        method: request.method,
        headers: trustedHeaders(request.headers, token),
        ...(!['GET', 'HEAD'].includes(request.method) ? { body: Buffer.concat(chunks) } : {}),
        redirect: 'manual',
      });
      response.statusCode = result.status;
      // dispatchFetch decodes compressed bodies; do not forward stale wire metadata.
      for (const [name, value] of result.headers) {
        if (!['content-encoding', 'content-length', 'transfer-encoding', 'set-cookie'].includes(name)) response.setHeader(name, value);
      }
      const cookies = result.headers.getSetCookie?.();
      if (cookies?.length) response.setHeader('Set-Cookie', cookies);
      response.setHeader('Cache-Control', 'private, no-store');
      if (request.method === 'HEAD' || !result.body) response.end();
      else {
        const stream = Readable.fromWeb(result.body);
        stream.on('error', () => response.destroy());
        response.on('close', () => stream.destroy());
        stream.pipe(response);
      }
    } catch {
      if (!response.headersSent) response.writeHead(503, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ error: 'The local app could not complete this request. Check the terminal and try again.' }));
    }
  });
  server.requestTimeout = 120_000;
  return server;
}
