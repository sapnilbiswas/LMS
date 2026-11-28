import compression from 'compression';
import express, { Express } from 'express';
import path from 'path';

/**
 * Enables gzip/deflate HTTP response compression for payloads >= 1KB.
 */
export function applyCompression(app: Express): void {
  app.use(compression({ threshold: 1024 }));
}

/**
 * Serves a built Vite SPA with long-lived immutable caching for hashed assets
 * and no-cache headers for index.html fallback routes.
 */
export function serveStaticSpa(app: Express, distPath: string): void {
  const indexHtmlPath = path.join(distPath, 'index.html');

  app.use(
    express.static(distPath, {
      setHeaders: (res, filePath) => {
        const normalized = filePath.replace(/\\/g, '/');
        if (normalized.endsWith('/index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        } else if (normalized.includes('/assets/')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );

  app.use((_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(indexHtmlPath);
  });
}
