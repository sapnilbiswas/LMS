import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import fs from 'fs';
import os from 'os';
import path from 'path';

const mockRedis = {
  get: vi.fn(),
  setex: vi.fn(),
};

vi.mock('../src/config/redis', () => ({
  redis: mockRedis,
}));

describe('HTTP Performance Middleware & Static Caching', () => {
  it('compresses JSON payloads larger than 1KB when Accept-Encoding includes gzip', async () => {
    const { applyCompression } = await import('../src/utils/httpPerf');
    const app = express();
    applyCompression(app);
    app.get('/large', (_req, res) => {
      res.json({ items: Array.from({ length: 100 }, (_, i) => ({ id: i, title: `Problem ${i}` })) });
    });

    const res = await request(app)
      .get('/large')
      .set('Accept-Encoding', 'gzip');

    expect(res.status).toBe(200);
    expect(res.headers['content-encoding']).toBe('gzip');
  });

  it('serves hashed assets with immutable 1y Cache-Control and index.html with no-cache', async () => {
    const { serveStaticSpa } = await import('../src/utils/httpPerf');
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lms-spa-'));
    const assetsDir = path.join(tmpDir, 'assets');
    fs.mkdirSync(assetsDir, { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'index.html'), '<html><body>LMS</body></html>');
    fs.writeFileSync(path.join(assetsDir, 'index-AbCd1234.js'), 'console.log("ok");');

    try {
      const app = express();
      serveStaticSpa(app, tmpDir);

      const assetRes = await request(app).get('/assets/index-AbCd1234.js');
      expect(assetRes.status).toBe(200);
      expect(assetRes.headers['cache-control']).toContain('max-age=31536000');
      expect(assetRes.headers['cache-control']).toContain('immutable');

      const indexRes = await request(app).get('/app/dashboard');
      expect(indexRes.status).toBe(200);
      expect(indexRes.headers['cache-control']).toBe('no-cache');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('StudentController non-blocking I/O optimizations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('getDashboardStats serves cached response without opening a latency.log write stream', async () => {
    const { StudentController } = await import('../src/controllers/student');
    const createWriteStreamSpy = vi.spyOn(fs, 'createWriteStream');
    mockRedis.get.mockResolvedValueOnce(JSON.stringify({ totalSolved: 12, currentStreak: 3 }));

    const req: any = { user: { id: 'user-1' } };
    const res: any = {
      json: vi.fn(),
      status: vi.fn().mockReturnThis(),
    };

    await StudentController.getDashboardStats(req, res);

    expect(createWriteStreamSpy).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ totalSolved: 12, currentStreak: 3 });
  });

  it('scrapeLeetcode caches leetcode-companies.json in memory across repeated requests', async () => {
    const { StudentController, resetCompanyMapCache } = await import('../src/controllers/student');
    resetCompanyMapCache();

    const existsSpy = vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    const readFileSpy = vi
      .spyOn(fs, 'readFileSync')
      .mockReturnValue(JSON.stringify({ 'two-sum': ['Google', 'Amazon'] }) as any);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      json: async () => ({ title: 'Two Sum' }),
    } as any);

    const makeRes = () => ({ json: vi.fn(), status: vi.fn().mockReturnThis() });
    const req: any = { query: { slug: 'two-sum' } };

    const res1 = makeRes();
    const res2 = makeRes();
    await StudentController.scrapeLeetcode(req, res1 as any);
    await StudentController.scrapeLeetcode(req, res2 as any);

    expect(existsSpy).toHaveBeenCalledTimes(1);
    expect(readFileSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(res1.json).toHaveBeenCalledWith({ title: 'Two Sum', companies: ['Google', 'Amazon'] });
    expect(res2.json).toHaveBeenCalledWith({ title: 'Two Sum', companies: ['Google', 'Amazon'] });
  });
});
