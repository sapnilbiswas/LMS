import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProctorController } from '../src/controllers/proctor';

function makeRes() {
  const res: any = {
    statusCode: 200,
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: any) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('ProctorController atomic violations & safety', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('logEvent uses atomic increments for TAB_BLUR and promotes isTerminated at 3 violations', async () => {
    const update = vi.fn().mockResolvedValue({
      contestId: 'c1',
      userId: 'u1',
      proctorViolations: 3,
      timePenaltySeconds: 1800,
      scorePenalty: 45,
      isTerminated: false,
    });
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });

    const req: any = {
      params: { id: 'c1' },
      user: { id: 'u1' },
      body: { type: 'TAB_BLUR', meta: { count: 3 } },
      prisma: {
        contestRegistration: {
          findUnique: vi.fn().mockResolvedValue({
            contestId: 'c1',
            userId: 'u1',
            proctorViolations: 2,
            timePenaltySeconds: 1200,
            scorePenalty: 30,
            isTerminated: false,
          }),
          update,
          updateMany,
        },
        proctorEvent: {
          create: vi.fn().mockResolvedValue({ id: 'ev1', type: 'TAB_BLUR' }),
        },
      },
    };
    const res = makeRes();

    await ProctorController.logEvent(req, res);

    expect(res.statusCode).toBe(201);
    expect(update).toHaveBeenCalledWith({
      where: { contestId_userId: { contestId: 'c1', userId: 'u1' } },
      data: {
        proctorViolations: { increment: 1 },
        timePenaltySeconds: { increment: 600 },
        scorePenalty: { increment: 15 },
      },
    });
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        contestId: 'c1',
        userId: 'u1',
        proctorViolations: { gte: 3 },
        isTerminated: false,
      },
      data: { isTerminated: true },
    });
    expect(res.body.registration.isTerminated).toBe(true);
  });

  it('logEvent does not increment violations for non-major events like COPY', async () => {
    const update = vi.fn();
    const req: any = {
      params: { id: 'c1' },
      user: { id: 'u1' },
      body: { type: 'COPY' },
      prisma: {
        contestRegistration: {
          findUnique: vi.fn().mockResolvedValue({ contestId: 'c1', userId: 'u1', proctorViolations: 0 }),
          update,
        },
        proctorEvent: {
          create: vi.fn().mockResolvedValue({ id: 'ev2', type: 'COPY' }),
        },
      },
    };
    const res = makeRes();

    await ProctorController.logEvent(req, res);

    expect(res.statusCode).toBe(201);
    expect(update).not.toHaveBeenCalled();
  });

  it('heartbeat returns 404 when registration does not exist', async () => {
    const req: any = {
      params: { id: 'c1' },
      user: { id: 'u1' },
      prisma: {
        contestRegistration: {
          update: vi.fn().mockRejectedValue(new Error('Record to update not found.')),
          updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        },
      },
    };
    const res = makeRes();

    await ProctorController.heartbeat(req, res);

    expect(res.statusCode).toBe(404);
  });

  it('listContestEvents bounds query with take (default 200, max 500)', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const req: any = {
      params: { id: 'c1' },
      query: { limit: '2000' },
      prisma: { proctorEvent: { findMany } },
    };
    const res = makeRes();

    await ProctorController.listContestEvents(req, res);

    expect(res.statusCode).toBe(200);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 500,
      })
    );
  });
});
