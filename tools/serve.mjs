#!/usr/bin/env node
/**
 * Zero-dependency cross-platform static dev server for Aggie Simulator.
 * Supports on-the-fly gzip for JSON/JS/CSS/HTML, weak ETag 304 revalidation,
 * automatic port fallback (8000..8020), `--open`, and `--self-test`.
 */
import http from 'node:http';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { spawn } from 'node:child_process';

const gzipAsync = promisify(gzip);

/** @type {Record<string, { type: string, compressible: boolean }>} */
const MIME_TYPES = {
  '.html': { type: 'text/html; charset=utf-8', compressible: true },
  '.js': { type: 'text/javascript; charset=utf-8', compressible: true },
  '.mjs': { type: 'text/javascript; charset=utf-8', compressible: true },
  '.css': { type: 'text/css; charset=utf-8', compressible: true },
  '.json': { type: 'application/json; charset=utf-8', compressible: true },
  '.svg': { type: 'image/svg+xml', compressible: true },
  '.md': { type: 'text/markdown; charset=utf-8', compressible: true },
  '.png': { type: 'image/png', compressible: false },
  '.jpg': { type: 'image/jpeg', compressible: false },
  '.jpeg': { type: 'image/jpeg', compressible: false },
  '.webp': { type: 'image/webp', compressible: false },
  '.ico': { type: 'image/x-icon', compressible: false },
  '.woff2': { type: 'font/woff2', compressible: false },
  '.wasm': { type: 'application/wasm', compressible: false },
};

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT_PREFIX = ROOT_DIR.endsWith(path.sep) ? ROOT_DIR : `${ROOT_DIR}${path.sep}`;
const GZIP_THRESHOLD_BYTES = 1024;

/**
 * Parse CLI flags for the static server.
 * @param {string[]} argv
 */
function parseArgs(argv) {
  let port = Number(process.env.PORT || 8000);
  let host = '127.0.0.1';
  let open = false;
  let strictPort = false;
  let selfTest = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--open') {
      open = true;
    } else if (arg === '--strict-port') {
      strictPort = true;
    } else if (arg === '--self-test') {
      selfTest = true;
    } else if (arg === '--port' && argv[i + 1]) {
      port = Number(argv[++i]);
    } else if (arg.startsWith('--port=')) {
      port = Number(arg.slice(7));
    } else if (arg === '--host' && argv[i + 1]) {
      host = argv[++i];
    } else if (arg.startsWith('--host=')) {
      host = arg.slice(7);
    }
  }

  return {
    port: Number.isInteger(port) && port >= 0 && port <= 65535 ? port : 8000,
    host,
    open,
    strictPort,
    selfTest,
  };
}

/**
 * Resolve a request URL path safely inside ROOT_DIR.
 * @param {string} rawUrl
 * @returns {string | null}
 */
function resolveSafeFilePath(rawUrl) {
  const qIdx = rawUrl.indexOf('?');
  const rawPath = qIdx === -1 ? rawUrl : rawUrl.slice(0, qIdx);
  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return null;
  }
  const normalized = path.posix.normalize(decoded.startsWith('/') ? decoded : `/${decoded}`);
  const rel = normalized === '/' ? 'index.html' : normalized.slice(1);
  const full = path.resolve(ROOT_DIR, rel);
  if (full !== ROOT_DIR && !full.startsWith(ROOT_PREFIX)) return null;
  return full;
}

/**
 * Launch the default OS browser for the running local URL.
 * @param {string} url
 */
function openBrowser(url) {
  if (process.platform === 'win32') {
    const child = spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' });
    child.unref();
    return;
  }
  const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open';
  const child = spawn(cmd, [url], { detached: true, stdio: 'ignore' });
  child.unref();
}

/**
 * Create the HTTP request handler serving static repo assets.
 * @returns {http.Server}
 */
export function createStaticServer() {
  return http.createServer(async (req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const candidate = resolveSafeFilePath(req.url || '/');
    if (!candidate) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    let filePath = candidate;
    /** @type {import('node:fs').Stats} */
    let info;
    try {
      info = await stat(filePath);
      if (info.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        info = await stat(filePath);
      }
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || { type: 'application/octet-stream', compressible: false };
    const etag = `W/"${info.size}-${Math.trunc(info.mtimeMs)}"`;

    /** @type {Record<string, string | number>} */
    const headers = {
      'Content-Type': mime.type,
      'Cache-Control': 'no-cache',
      ETag: etag,
    };
    if (mime.compressible) {
      headers.Vary = 'Accept-Encoding';
    }

    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, headers);
      res.end();
      return;
    }

    let body = await readFile(filePath);
    const acceptEnc = String(req.headers['accept-encoding'] || '');
    if (mime.compressible && body.length >= GZIP_THRESHOLD_BYTES && /\bgzip\b/i.test(acceptEnc)) {
      body = await gzipAsync(body);
      headers['Content-Encoding'] = 'gzip';
    }
    headers['Content-Length'] = body.length;

    res.writeHead(200, headers);
    if (method === 'HEAD') {
      res.end();
      return;
    }
    res.end(body);
  });
}

/**
 * Listen on requested port, falling forward up to +20 ports on EADDRINUSE unless strict.
 * @param {http.Server} server
 * @param {string} host
 * @param {number} startPort
 * @param {boolean} strictPort
 * @returns {Promise<number>}
 */
function listenWithFallback(server, host, startPort, strictPort) {
  const maxAttempts = strictPort || startPort === 0 ? 1 : 21;
  return new Promise((resolve, reject) => {
    let attempt = 0;

    const tryPort = (port) => {
      const onError = (/** @type {NodeJS.ErrnoException} */ err) => {
        server.off('listening', onListening);
        if (err.code === 'EADDRINUSE' && attempt + 1 < maxAttempts) {
          attempt += 1;
          tryPort(port + 1);
          return;
        }
        reject(err);
      };

      const onListening = () => {
        server.off('error', onError);
        const addr = server.address();
        resolve(typeof addr === 'object' && addr ? addr.port : port);
      };

      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(port, host);
    };

    tryPort(startPort);
  });
}

async function runSelfTest() {
  const server = createStaticServer();
  const actualPort = await listenWithFallback(server, '127.0.0.1', 0, true);
  const baseUrl = `http://127.0.0.1:${actualPort}`;

  try {
    const htmlRes = await fetch(`${baseUrl}/index.html`);
    assert.equal(htmlRes.status, 200);
    const htmlText = await htmlRes.text();
    assert.ok(htmlText.includes('Aggie Simulator'));

    // Test gzip + ETag + 304 using raw http.request so we observe wire Content-Encoding directly.
    const firstJson = await new Promise((resolve, reject) => {
      const r = http.get(
        `${baseUrl}/data/unitrans.json`,
        { headers: { 'Accept-Encoding': 'gzip' } },
        (res) => {
          /** @type {Buffer[]} */
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, bytes: Buffer.concat(chunks).length }));
        },
      );
      r.on('error', reject);
    });
    assert.equal(firstJson.status, 200);
    assert.equal(firstJson.headers['content-encoding'], 'gzip');
    assert.ok(typeof firstJson.headers.etag === 'string' && firstJson.headers.etag.length > 0);
    assert.ok(firstJson.bytes > 0);

    const revalRes = await fetch(`${baseUrl}/data/unitrans.json`, {
      headers: { 'If-None-Match': String(firstJson.headers.etag) },
    });
    assert.equal(revalRes.status, 304);

    // Ensure path traversal outside repo root is rejected
    const escRes = await new Promise((resolve, reject) => {
      const req = http.request(
        { host: '127.0.0.1', port: actualPort, path: '/../../etc/passwd', method: 'GET' },
        (res) => {
          res.resume();
          res.on('end', () => resolve(res.statusCode));
        },
      );
      req.on('error', reject);
      req.end();
    });
    assert.ok(escRes === 403 || escRes === 404);

    console.log('serve self-test ok');
  } finally {
    await new Promise((resolve) => server.close(() => resolve(undefined)));
  }
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.selfTest) {
    await runSelfTest();
  } else {
    const server = createStaticServer();
    const actualPort = await listenWithFallback(server, opts.host, opts.port, opts.strictPort);
    const url = `http://${opts.host}:${actualPort}`;
    console.log(`Aggie Simulator serving ${ROOT_DIR} at ${url} (gzip + ETag enabled)`);
    if (opts.open) openBrowser(url);
  }
}
