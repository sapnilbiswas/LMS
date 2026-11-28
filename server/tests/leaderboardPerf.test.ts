import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';

const mockRedis = {
  get: vi.fn(),
  setex: vi.fn(),
};

vi.mock('../src/config/redis', () => ({
  redis: mockRedis,
}));

const mockPrismaClient: any = {
  contest: { findUnique: vi.fn() },
  contestRegistration: { findMany: vi.fn(), findUnique: vi.fn() },
  submission: { findMany: vi.fn() },
};

vi.mock('../src/config/prisma', () => ({
  prisma: mockPrismaClient,
  tenantScopedPrisma: vi.fn(),
}));

vi.mock('../src/config/queue', () => ({
  redisConnection: {
    zadd: vi.fn(),
    pipeline: vi.fn(() => ({ zadd: vi.fn(), exec: vi.fn().mockResolvedValue([]) })),
  },
  judgeQueue: {},
}));

vi.mock('../src/middleware/auth', () => ({
  requireAuth: (req: any, _res: any, next: any) => {
    req.user = { id: 'u1', role: 'USER', collegeId: 'college-1' };
    next();
  },
}));

describe('Leaderboard Route DB-level Pagination & Aggregation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRedis.get.mockResolvedValue(null);
    mockRedis.setex.mockResolvedValue('OK');
  });

  it('GET /leaderboard?platform=lms aggregates and paginates in PostgreSQL via $queryRaw instead of user.findMany', async () => {
    const mockReqPrisma: any = {
      $queryRaw: vi
        .fn()
        .mockResolvedValueOnce([
          { userId: 'u2', name: 'Alice', email: 'a@x.com', avatarUrl: null, solvedCount: BigInt(15) },
        ])
        .mockResolvedValueOnce([{ total: BigInt(25) }]),
      user: {
        findMany: vi.fn(),
      },
    };

    vi.doMock('../src/middleware/tenant', () => ({
      withTenant: (req: any, _res: any, next: any) => {
        req.collegeId = 'college-1';
        req.prisma = mockReqPrisma;
        next();
      },
    }));

    const { default: leaderboardRouter } = await import('../src/routes/leaderboard');
    const app = express();
    app.use('/leaderboard', leaderboardRouter);

    const res = await request(app).get('/leaderboard?platform=lms&page=2&limit=10');

    expect(res.status).toBe(200);
    expect(mockReqPrisma.user.findMany).not.toHaveBeenCalled();
    expect(mockReqPrisma.$queryRaw).toHaveBeenCalledTimes(2);
    expect(res.body.data).toEqual([
      { userId: 'u2', name: 'Alice', email: 'a@x.com', avatarUrl: null, solvedCount: 15 },
    ]);
    expect(res.body.meta).toEqual({ totalPages: 3 });
  });

  it('GET /leaderboard?platform=leetcode&timeRange=all_time uses DB skip/take and count()', async () => {
    const mockReqPrisma: any = {
      leetCodeProfile: {
        findMany: vi.fn().mockResolvedValue([
          {
            userId: 'u5',
            username: 'coder5',
            rating: 1950,
            user: { name: 'Bob', email: 'bob@x.com', avatarUrl: null },
          },
        ]),
        count: vi.fn().mockResolvedValue(12),
      },
    };

    vi.resetModules();
    vi.doMock('../src/middleware/tenant', () => ({
      withTenant: (req: any, _res: any, next: any) => {
        req.collegeId = 'college-1';
        req.prisma = mockReqPrisma;
        next();
      },
    }));

    const { default: leaderboardRouter } = await import('../src/routes/leaderboard');
    const app = express();
    app.use('/leaderboard', leaderboardRouter);

    const res = await request(app).get('/leaderboard?platform=leetcode&timeRange=all_time&page=2&limit=5');

    expect(res.status).toBe(200);
    expect(mockReqPrisma.leetCodeProfile.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 5,
        take: 5,
      })
    );
    expect(mockReqPrisma.leetCodeProfile.count).toHaveBeenCalledTimes(1);
    expect(res.body.meta).toEqual({ totalPages: 3 });
  });
});

describe('LeaderboardService Scoring & Query Projections', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getLeaderboard selects minimal projection fields from Submission', async () => {
    const { LeaderboardService } = await import('../src/services/leaderboard');

    mockPrismaClient.contest.findUnique.mockResolvedValue({
      id: 'c1',
      scoringMode: 'POINTS',
      startTime: new Date('2026-01-01T10:00:00Z'),
      endTime: new Date('2026-01-01T12:00:00Z'),
      contestProblems: [{ problemId: 'p1', points: 100 }],
    });
    mockPrismaClient.contestRegistration.findMany.mockResolvedValue([
      { userId: 'u1', scorePenalty: 0, user: { id: 'u1', name: 'Alice' } },
    ]);
    mockPrismaClient.submission.findMany.mockResolvedValue([]);

    await LeaderboardService.getLeaderboard('c1', 50);

    expect(mockPrismaClient.submission.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          userId: true,
          problemId: true,
          verdict: true,
          passedCount: true,
          totalCount: true,
          createdAt: true,
          judgedAt: true,
        }),
      })
    );
  });

  it('calculateUserScore handles 5000 submissions across 100 problems in < 25ms', async () => {
    const { LeaderboardService } = await import('../src/services/leaderboard');
    const startTime = new Date('2026-01-01T10:00:00Z');
    const contest = {
      scoringMode: 'POINTS',
      startTime,
      contestProblems: Array.from({ length: 100 }, (_, i) => ({
        problemId: `prob-${i}`,
        points: 100,
      })),
    };
    const submissions = Array.from({ length: 5000 }, (_, i) => ({
      problemId: `prob-${i % 100}`,
      verdict: i % 5 === 0 ? 'AC' : 'WA',
      passedCount: 5,
      totalCount: 10,
      createdAt: new Date(startTime.getTime() + i * 1000),
      judgedAt: new Date(startTime.getTime() + i * 1000 + 500),
    }));

    const t0 = performance.now();
    const score = LeaderboardService.calculateUserScore(contest, submissions, 10);
    const elapsed = performance.now() - t0;

    expect(score).toBeGreaterThan(5989);
    expect(elapsed).toBeLessThan(25);
  });
});
