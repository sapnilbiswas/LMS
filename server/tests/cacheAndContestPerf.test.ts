import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockRedis = {
  get: vi.fn(),
  setex: vi.fn(),
  scan: vi.fn(),
  unlink: vi.fn(),
  del: vi.fn(),
  keys: vi.fn(),
};

vi.mock('../src/config/redis', () => ({
  redis: mockRedis,
}));

const mockAxiosGet = vi.fn();
vi.mock('axios', () => ({
  default: {
    get: mockAxiosGet,
  },
}));

const mockGetS3Text = vi.fn();
vi.mock('../src/config/s3', () => ({
  getS3Text: mockGetS3Text,
  s3: { send: vi.fn() },
  getBucketName: () => 'test-bucket',
}));

describe('Non-blocking Redis cache invalidation (SCAN + UNLINK)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deleteByPattern iterates SCAN cursors and uses UNLINK without ever calling KEYS', async () => {
    const cacheMod: any = await import('../src/utils/cache');
    expect(typeof cacheMod.deleteByPattern).toBe('function');

    mockRedis.scan
      .mockResolvedValueOnce(['12', ['leaderboard:lms:c1:1', 'leaderboard:lms:c1:2']])
      .mockResolvedValueOnce(['0', ['leaderboard:lc:c1:1']]);
    mockRedis.unlink.mockResolvedValue(1);

    const deleted = await cacheMod.deleteByPattern(mockRedis, 'leaderboard:*:c1:*');

    expect(mockRedis.keys).not.toHaveBeenCalled();
    expect(mockRedis.scan).toHaveBeenCalledTimes(2);
    expect(mockRedis.scan).toHaveBeenNthCalledWith(1, '0', 'MATCH', 'leaderboard:*:c1:*', 'COUNT', 100);
    expect(mockRedis.scan).toHaveBeenNthCalledWith(2, '12', 'MATCH', 'leaderboard:*:c1:*', 'COUNT', 100);
    expect(mockRedis.unlink).toHaveBeenNthCalledWith(1, 'leaderboard:lms:c1:1', 'leaderboard:lms:c1:2');
    expect(mockRedis.unlink).toHaveBeenNthCalledWith(2, 'leaderboard:lc:c1:1');
    expect(deleted).toBe(3);
  });
});

describe('ContestController parallel fetches and request coalescing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('listExternalContests coalesces concurrent cache misses into a single upstream fetch pair', async () => {
    const contestMod: any = await import('../src/controllers/contest');
    if (typeof contestMod.resetExternalContestsInFlight === 'function') {
      contestMod.resetExternalContestsInFlight();
    }

    mockRedis.get.mockResolvedValue(null);
    mockRedis.setex.mockResolvedValue('OK');

    mockAxiosGet.mockImplementation(async (url: string) => {
      await new Promise((r) => setTimeout(r, 25));
      if (url.includes('competeapi')) {
        return {
          data: [
            { site: 'Codeforces', title: 'CF Round 999', startTime: 2000, duration: 7200, url: 'https://codeforces.com' },
          ],
        };
      }
      return { data: '<html><table id="contest-table-upcoming"><tbody></tbody></table></html>' };
    });

    const req: any = {};
    const res1: any = { json: vi.fn(), status: vi.fn().mockReturnThis() };
    const res2: any = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    const start = Date.now();
    await Promise.all([
      contestMod.ContestController.listExternalContests(req, res1),
      contestMod.ContestController.listExternalContests(req, res2),
    ]);
    const elapsed = Date.now() - start;

    // Concurrent calls should coalesce to 1 competeapi + 1 atcoder request (2 total, not 4)
    // and run both sources in parallel (~25ms, not ~50ms+)
    expect(mockAxiosGet).toHaveBeenCalledTimes(2);
    expect(elapsed).toBeLessThan(80);
    expect(res1.json).toHaveBeenCalledTimes(1);
    expect(res2.json).toHaveBeenCalledTimes(1);
    expect(res1.json.mock.calls[0][0]).toHaveLength(1);
  });

  it('getContest fetches S3 sample testcases across all problems concurrently', async () => {
    const { ContestController } = await import('../src/controllers/contest');

    mockGetS3Text.mockImplementation(async (key: string) => {
      await new Promise((r) => setTimeout(r, 25));
      return `content:${key}`;
    });

    const fakeContest = {
      id: 'contest-1',
      endTime: new Date(Date.now() + 60000),
      contestProblems: [
        {
          problemId: 'p1',
          points: 100,
          problem: {
            id: 'p1',
            title: 'P1',
            testcases: [{ id: 'tc1', isSample: true, inputKey: 'in1', outputKey: 'out1' }],
          },
        },
        {
          problemId: 'p2',
          points: 100,
          problem: {
            id: 'p2',
            title: 'P2',
            testcases: [{ id: 'tc2', isSample: true, inputKey: 'in2', outputKey: 'out2' }],
          },
        },
      ],
    };

    const req: any = {
      params: { id: 'contest-1' },
      query: {},
      user: { id: 'u1', role: 'USER' },
      prisma: {
        contest: { findUnique: vi.fn().mockResolvedValue(fakeContest) },
        contestRegistration: { findUnique: vi.fn().mockResolvedValue({ isTerminated: false, isSubmitted: false }) },
        submission: {
          findMany: vi.fn().mockResolvedValue([]),
          groupBy: vi.fn().mockResolvedValue([]),
        },
      },
    };
    const res: any = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    const start = Date.now();
    await ContestController.getContest(req, res);
    const elapsed = Date.now() - start;

    // 2 problems * 25ms in parallel should finish well under 50ms
    expect(elapsed).toBeLessThan(48);
    expect(res.json).toHaveBeenCalledTimes(1);
    const payload = res.json.mock.calls[0][0];
    expect(payload.contestProblems[0].problem.testcases[0].input).toBe('content:in1');
    expect(payload.contestProblems[1].problem.testcases[0].input).toBe('content:in2');
  });
});
