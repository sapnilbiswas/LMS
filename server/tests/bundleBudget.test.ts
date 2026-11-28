import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const REPO_ROOT = path.resolve(__dirname, '../..');
const APPS = ['student', 'admin', 'superadmin'] as const;
const MAX_ENTRY_JS_GZIP_BYTES = 100 * 1024; // 100 KB gzipped budget for initial entry chunk

describe('Frontend Bundle & Code-Splitting Regression Guards', () => {
  it.each(APPS)('%s App.tsx uses React.lazy and Suspense for route-level splitting', (appName) => {
    const appFile = path.join(REPO_ROOT, 'apps', appName, 'src', 'App.tsx');
    const source = fs.readFileSync(appFile, 'utf8');

    expect(source).toContain('lazy(');
    expect(source).toContain('<Suspense');
  });

  it.each(APPS)('%s vite.config.ts configures manualChunks vendor splitting', (appName) => {
    const configFile = path.join(REPO_ROOT, 'apps', appName, 'vite.config.ts');
    const source = fs.readFileSync(configFile, 'utf8');

    expect(source).toContain('manualChunks');
  });

  it.each(APPS)('%s built entry chunk stays within 100 KB gzipped budget (when dist exists)', (appName) => {
    const assetsDir = path.join(REPO_ROOT, 'apps', appName, 'dist', 'assets');
    if (!fs.existsSync(assetsDir)) return;

    const entryFiles = fs
      .readdirSync(assetsDir)
      .filter((f) => /^index-[A-Za-z0-9_-]+\.js$/.test(f));

    expect(entryFiles.length).toBeGreaterThan(0);

    for (const file of entryFiles) {
      const raw = fs.readFileSync(path.join(assetsDir, file));
      const gzippedBytes = zlib.gzipSync(raw).length;
      expect(gzippedBytes).toBeLessThanOrEqual(MAX_ENTRY_JS_GZIP_BYTES);
    }
  });
});
