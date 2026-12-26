// SPDX-License-Identifier: LicenseRef-AllRightsReserved
// SPDX-FileCopyrightText: 2026 Elija Samuel Friedrich-Ulrich

import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const mime = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
  '.xml': 'application/xml', '.avif': 'image/avif', '.mp4': 'video/mp4', '.webm': 'video/webm'
};

export async function serve(root = '.', port = 0) {
  const base = await realpath(root);
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (path.endsWith('/')) path += 'index.html';
      const file = await realpath(resolve(base, '.' + path));
      const ext = extname(file);
      if (!file.startsWith(base + sep) || !mime[ext]) throw Error('Not a site file');
      let body = await readFile(file);
      // Speculative networking can bypass Playwright's request handlers.
      if (ext === '.html') body = Buffer.from(body.toString().replace(/<link\b[^>]*\brel=["'](?:preconnect|dns-prefetch)["'][^>]*>/gi, ''));
      res.setHeader('Content-Type', mime[ext] + (/^text\//.test(mime[ext]) ? '; charset=utf-8' : ''));
      if (/\bgzip\b/.test(req.headers['accept-encoding']) && /\.(html|js|css|json|txt|svg|xml)$/.test(ext)) {
        body = gzipSync(body);
        res.setHeader('Content-Encoding', 'gzip');
      }
      res.setHeader('Content-Length', body.length);
      res.end(body);
    } catch {
      res.writeHead(404).end('Missing ' + req.url);
    }
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(port, '127.0.0.1', ok));
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise(ok => { server.close(ok); server.closeAllConnections(); })
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await serve('.', 4192);
