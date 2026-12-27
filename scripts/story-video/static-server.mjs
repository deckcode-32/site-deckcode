import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

/**
 * Starts a lightweight local HTTP static server supporting multiple mount prefixes
 * and full HTTP Range (206 Partial Content) requests for smooth <video> playback.
 */
export async function startStaticServer(mounts, fallbackDir = null) {
  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(reqUrl.pathname);

      let filePath = null;
      for (const { prefix, dir } of mounts) {
        if (pathname === prefix || pathname.startsWith(prefix === '/' ? '/' : `${prefix}/`)) {
          const rel = prefix === '/' ? pathname.slice(1) : pathname.slice(prefix.length).replace(/^\/+/, '');
          const candidate = path.resolve(dir, rel || 'index.html');
          if (candidate.startsWith(path.resolve(dir))) {
            try {
              const st = await fsp.stat(candidate);
              if (st.isFile()) {
                filePath = candidate;
                break;
              }
            } catch {
              // continue to next mount or SPA fallback
            }
          }
        }
      }

      if (!filePath && fallbackDir) {
        const spaIndex = path.join(fallbackDir, 'index.html');
        if (fs.existsSync(spaIndex)) {
          filePath = spaIndex;
        }
      }

      if (!filePath) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      const stat = await fsp.stat(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const range = req.headers.range;

      if (range) {
        const match = /bytes=(\d*)-(\d*)/.exec(range);
        const start = match && match[1] ? Number.parseInt(match[1], 10) : 0;
        const end = match && match[2] ? Math.min(stat.size - 1, Number.parseInt(match[2], 10)) : stat.size - 1;
        const chunkSize = end - start + 1;

        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(chunkSize),
          'Content-Type': contentType,
          'Cache-Control': 'no-cache',
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
      } else {
        res.writeHead(200, {
          'Content-Length': String(stat.size),
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-cache',
        });
        fs.createReadStream(filePath).pipe(res);
      }
    } catch (err) {
      res.writeHead(500);
      res.end(String(err));
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const url = `http://127.0.0.1:${addr.port}`;

  return {
    url,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
