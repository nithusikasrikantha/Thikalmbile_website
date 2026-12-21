import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import worker from '../worker/index';

function localVars(): Record<string, string> {
  try {
    return Object.fromEntries(readFileSync('.dev.vars', 'utf8').split(/\r?\n/)
      .map(line => line.trim()).filter(line => line && !line.startsWith('#'))
      .map(line => {
        const split = line.indexOf('=');
        if (split < 0) return ['', ''];
        return [line.slice(0, split).trim(), line.slice(split + 1).trim().replace(/^(['"])(.*)\1$/, '$2')];
      }).filter(([key]) => Boolean(key)));
  } catch { return {}; }
}

const env = {
  DATABASE_URL: localVars().DATABASE_URL ?? '',
  ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) },
};

const server = createServer(async (incoming, outgoing) => {
  try {
    const chunks: Buffer[] = [];
    for await (const chunk of incoming) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const headers = new Headers();
    for (const [key, value] of Object.entries(incoming.headers)) {
      if (Array.isArray(value)) value.forEach(item => headers.append(key, item));
      else if (value !== undefined) headers.set(key, value);
    }
    const request = new Request(`http://${incoming.headers.host ?? '127.0.0.1:8787'}${incoming.url ?? '/'}`, {
      method: incoming.method,
      headers,
      body: incoming.method === 'GET' || incoming.method === 'HEAD' ? undefined : body,
    });
    const response = await worker.fetch(request, env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers.entries()));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    outgoing.writeHead(500, { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' });
    outgoing.end(JSON.stringify({ error: 'Local API request failed.' }));
  }
});

server.listen(8787, '127.0.0.1', () => console.log('Local Worker API ready at http://127.0.0.1:8787'));
