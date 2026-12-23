import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname } from 'node:path';
import { json } from 'node:stream/consumers';
import { promisify } from 'node:util';

import { credentialsSchema, saveCredentials, type TelegramCredentials } from './credentials.js';

const run = promisify(execFile);
const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.wasm': 'application/wasm',
};

async function openBrowser(url: string) {
  try {
    if (process.platform === 'win32') {
      await run('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true });

      return;
    }

    await run(process.platform === 'darwin' ? '/usr/bin/open' : 'xdg-open', [url]);
  } catch {
    throw new Error('Could not open Telegram sign-in. Check the default browser on this computer.');
  }
}

async function serveAsset(path: string, res: ServerResponse) {
  if (path !== '/connect' && path !== '/favicon.svg' && !/^\/assets\/[\w.-]+\.(js|css|svg|png|wasm)$/.test(path)) {
    return res.writeHead(404).end();
  }

  const file = path === '/connect' ? 'index.html' : path.slice(1);
  const asset = await readFile(new URL('./ui/' + file, import.meta.url));

  return res.writeHead(200, { 'Content-Type': contentTypes[extname(file)] }).end(asset);
}

export async function signIn(signal: AbortSignal): Promise<TelegramCredentials> {
  signal.throwIfAborted();

  const token = randomBytes(32).toString('hex');
  const server = createServer({ headersTimeout: 10000, requestTimeout: 10000 }, async (req, res) => {
    try {
      await handleRequest(req, res);
    } catch (error) {
      res.writeHead(error instanceof SyntaxError ? 400 : 500).end();
    }
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  const address = server.address();

  if (!address || typeof address === 'string') {
    throw new Error('Cannot open local Telegram sign-in.');
  }

  const host = '127.0.0.1:' + address.port;
  const origin = 'http://' + host;
  const timeout = setTimeout(stop, 10 * 60 * 1000);
  let saved: TelegramCredentials | undefined;
  let saving = false;

  signal.addEventListener('abort', stop, { once: true });

  try {
    signal.throwIfAborted();

    const closed = once(server, 'close');

    await openBrowser(origin + '/connect#' + token);
    await closed;
    signal.throwIfAborted();

    if (!saved) {
      throw new Error('Telegram sign-in timed out. Ask your assistant to reconnect Telegram.');
    }

    return saved;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', stop);
    stop();
  }

  function stop() {
    server.close();
    server.closeAllConnections();
  }

  async function handleRequest(req: IncomingMessage, res: ServerResponse) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' wss://*.web.telegram.org; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    );

    if (!server.listening || req.headers.host !== host) {
      return res.writeHead(403).end();
    }

    if (req.method === 'GET') {
      return serveAsset(req.url ?? '', res);
    }

    if (
      req.method !== 'POST' ||
      req.url !== '/session' ||
      req.headers.origin !== origin ||
      req.headers.authorization !== 'Bearer ' + token ||
      req.headers['content-type'] !== 'application/json'
    ) {
      return res.writeHead(403).end();
    }

    if (!req.headers['content-length'] || Number(req.headers['content-length']) > 4096) {
      return res.writeHead(413).end();
    }

    const result = credentialsSchema.safeParse(await json(req));

    if (!result.success) {
      return res.writeHead(400).end();
    }

    if (saving || !server.listening) {
      return res.writeHead(409).end();
    }

    saving = true;

    try {
      await saveCredentials(result.data);
      saved = result.data;
      res.writeHead(204, { Connection: 'close' }).end();
      server.close();
    } finally {
      saving = false;
    }
  }
}
