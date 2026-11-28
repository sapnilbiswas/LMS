import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockPrisma: any = {
  contest: { findUnique: vi.fn() },
  contestRegistration: { findMany: vi.fn(), findUnique: vi.fn() },
  submission: { findMany: vi.fn() },
};

vi.mock('../src/config/prisma', () => ({
  prisma: mockPrisma,
}));

const mockPipeline = { zadd: vi.fn(), exec: vi.fn().mockResolvedValue([]) };
vi.mock('../src/config/queue', () => ({
  redisConnection: {
    zadd: vi.fn().mockResolvedValue(1),
    pipeline: vi.fn(() => mockPipeline),
  },
}));

describe('LeaderboardService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POINTS mode picks max score per problem, applies time tie-breaker, and subtracts penalty', async () => {
    const { LeaderboardService } = await import('../src/services/leaderboard');
    const startTime = new Date('2026-01-01T10:00:00Z');
    const contest = {
      scoringMode: 'POINTS',
      startTime,
      contestProblems: [
        { problemId: 'p1', points: 100 },
        { problemId: 'p2', points: 200 },
      ],
    };

    const submissions = [
      {
        problemId: 'p1',
        verdict: 'WA',
        passedCount: 1,
        totalCount: 4, // ceil(25) = 25
        createdAt: new Date(startTime.getTime() + 60_000),
        judgedAt: new Date(startTime.getTime() + 60_000),
      },
      {
        problemId: 'p1',
        verdict: 'AC', // 100
        passedCount: 4,
        totalCount: 4,
        createdAt: new Date(startTime.getTime() + 120_000),
        judgedAt: new Date(startTime.getTime() + 120_000),
      },
      {
        problemId: 'p2',
        verdict: 'WA', // ceil(0.5 * 200) = 100
        passedCount: 2,
        totalCount: 4,
        createdAt: new Date(startTime.getTime() + 180_000),
        judgedAt: new Date(startTime.getTime() + 180_000),
      },
    ];

    const score = LeaderboardService.calculateUserScore(contest, submissions, 5);
    expect(Math.round(score)).toBe(195);
    expect(score).toBeLessThan(195); // small tie-breaker deduction
  });

  it('ICPC mode counts wrong attempts before first AC and ignores submissions after AC', async () => {
    const { LeaderboardService } = await import('../src/services/leaderboard');
    const startTime = new Date('2026-01-01T10:00:00Z');
    const contest = {
      scoringMode: 'ICPC',
      startTime,
      contestProblems: [{ problemId: 'p1', points: 100 }],
    };

    const submissions = [
      { problemId: 'p1', verdict: 'WA', createdAt: new Date(startTime.getTime() + 60_000) },
      { problemId: 'p1', verdict: 'TLE', createdAt: new Date(startTime.getTime() + 120_000) },
      { problemId: 'p1', verdict: 'AC', createdAt: new Date(startTime.getTime() + 10 * 60_000) },
      { problemId: 'p1', verdict: 'WA', createdAt: new Date(startTime.getTime() + 15 * 60_000) },
    ];

    // 1 solved = 10,000,000; timePenalty = 10 min; wrongPenalty = 2 * 20 = 40 -> 9,999,950
    const score = LeaderboardService.calculateUserScore(contest, submissions, 0);
    expect(score).toBe(10_000_000 - 50);
  });

  it('getLeaderboard excludes submissions after contest endTime, sorts descending, and respects limit', async () => {
    const { LeaderboardService } = await import('../src/services/leaderboard');
    const startTime = new Date('2026-01-01T10:00:00Z');
    const endTime = new Date('2026-01-01T12:00:00Z');

    mockPrisma.contest.findUnique.mockResolvedValue({
      id: 'c1',
      scoringMode: 'POINTS',
      startTime,
      endTime,
      contestProblems: [{ problemId: 'p1', points: 100 }],
    });
    mockPrisma.contestRegistration.findMany.mockResolvedValue([
      { userId: 'u1', scorePenalty: 0, user: { id: 'u1', name: 'Slow' } },
      { userId: 'u2', scorePenalty: 0, user: { id: 'u2', name: 'Fast' } },
    ]);
    mockPrisma.submission.findMany.mockResolvedValue([
      {
        userId: 'u1',
        problemId: 'p1',
        verdict: 'AC',
        createdAt: new Date('2026-01-01T13:00:00Z'), // after endTime -> ignored
        judgedAt: new Date('2026-01-01T13:00:00Z'),
      },
      {
        userId: 'u2',
        problemId: 'p1',
        verdict: 'AC',
        createdAt: new Date('2026-01-01T10:30:00Z'),
        judgedAt: new Date('2026-01-01T10:30:00Z'),
      },
    ]);

    const lb = await LeaderboardService.getLeaderboard('c1', 1);
    expect(lb).toHaveLength(1);
    expect(lb[0]).toEqual({ userId: 'u2', name: 'Fast', score: 100 });
  });
});
