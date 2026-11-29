// The built site (build/) as the tests see it. base: '' or '/name', the BASE_PATH the build was made with.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.avif': 'image/avif', '.woff2': 'font/woff2',
};

/** every file of the build as the address the site asks for (pages without .html), except the service worker itself
 *  and the page for unknown addresses (left out of the cache on purpose, see vite.config.ts) */
export function builtAddresses(base = '') {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) walk(p);
      else out.push('/' + path.relative('build', p).split(path.sep).join('/'));
    }
  };
  walk('build');
  return out
    .filter((u) => u !== '/sw.js' && !/^\/workbox-[\w-]+\.js$/.test(u) && u !== '/404.html')
    .map((u) => base + (u === '/index.html' ? '/' : u.replace(/\.html$/, '')));
}

/** A copy of build/ served the way GitHub Pages serves a site: under its base path, an address without .html finds the
 *  page file, a folder without a trailing slash is redirected to one, and anything else gets 404.html with status 404.
 *  The tests can change the copy (a newer version) without touching build/. */
export async function pagesServer(base = '') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'garden-pages-'));
  fs.cpSync('build', root, { recursive: true });
  const send = (res: http.ServerResponse, file: string, status = 200) => {
    res.writeHead(status, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  };
  const isFile = (f: string) => fs.existsSync(f) && fs.statSync(f).isFile();
  const server = http.createServer((req, res) => {
    const { pathname, search } = new URL(req.url ?? '/', 'http://localhost');
    const redirect = (to: string) => res.writeHead(301, { location: to + search }).end();
    if (base && pathname === base) return redirect(`${base}/`);
    if (!pathname.startsWith(`${base}/`)) return res.writeHead(404).end();
    const file = path.join(root, decodeURIComponent(pathname.slice(base.length)));
    const notFound = () => send(res, path.join(root, '404.html'), 404);
    if (!file.startsWith(root)) return notFound();
    if (pathname.endsWith('/')) return isFile(path.join(file, 'index.html')) ? send(res, path.join(file, 'index.html')) : notFound();
    if (isFile(file)) return send(res, file);
    if (isFile(`${file}.html`)) return send(res, `${file}.html`);
    if (fs.existsSync(file)) return redirect(`${pathname}/`);
    notFound();
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    root,
    origin,
    /** the site's home address */
    home: `${origin}${base}/`,
    close: () => {
      server.closeAllConnections();
      server.close();
      fs.rmSync(root, { recursive: true, force: true });
    },
  };
}
