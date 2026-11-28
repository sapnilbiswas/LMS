import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockSubmitCode = vi.fn();
vi.mock('../src/services/submission', () => ({
  SubmissionService: {
    submitCode: mockSubmitCode,
  },
}));

const mockRunSynchronousBatch = vi.fn();
vi.mock('../src/services/judge0', () => ({
  Judge0Service: {
    runSynchronousBatch: mockRunSynchronousBatch,
  },
}));

const mockGetS3Text = vi.fn();
vi.mock('../src/config/s3', () => ({
  getS3Text: mockGetS3Text,
  s3: { send: vi.fn() },
  getBucketName: () => 'test-bucket',
}));

const mockInvalidateSubmissionListCache = vi.fn();
vi.mock('../src/utils/cache', () => ({
  invalidateSubmissionListCache: mockInvalidateSubmissionListCache,
  deleteByPattern: vi.fn(),
  invalidateLeaderboardCache: vi.fn(),
}));

vi.mock('../src/config/redis', () => ({
  redis: { get: vi.fn(), setex: vi.fn() },
}));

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

describe('SubmissionController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submit returns 400 VALIDATION_ERROR on invalid payload', async () => {
    const { SubmissionController } = await import('../src/controllers/submission');
    const req: any = {
      body: { problemId: '', code: '' },
      user: { id: 'u1', role: 'USER' },
      prisma: {},
    };
    const res = makeRes();

    await SubmissionController.submit(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('submit blocks students from submitting to DRAFT practice problems', async () => {
    const { SubmissionController } = await import('../src/controllers/submission');
    const req: any = {
      body: { problemId: 'p1', language: 'cpp', judge0LangId: 54, code: 'int main(){}' },
      user: { id: 'u1', role: 'USER' },
      prisma: {
        problem: { findUnique: vi.fn().mockResolvedValue({ id: 'p1', visibility: 'DRAFT' }) },
      },
    };
    const res = makeRes();

    await SubmissionController.submit(req, res);

    expect(res.statusCode).toBe(403);
    expect(mockSubmitCode).not.toHaveBeenCalled();
  });

  it('submit enforces contest language restrictions and registration status', async () => {
    const { SubmissionController } = await import('../src/controllers/submission');
    const now = Date.now();
    const req: any = {
      body: {
        problemId: 'p1',
        contestId: 'c1',
        language: 'python',
        judge0LangId: 71,
        code: 'print(1)',
      },
      user: { id: 'u1', role: 'USER' },
      prisma: {
        contest: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'c1',
            startTime: new Date(now - 60000),
            endTime: new Date(now + 60000),
            allowedLanguages: ['cpp'],
            contestProblems: [{ problemId: 'p1' }],
          }),
        },
        contestRegistration: {
          findUnique: vi.fn().mockResolvedValue({ isTerminated: false, timePenaltySeconds: 0 }),
        },
      },
    };
    const res = makeRes();

    await SubmissionController.submit(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.error.message).toContain('Language python is not allowed');
  });

  it('submit enqueues valid practice submission and invalidates submission list cache', async () => {
    const { SubmissionController } = await import('../src/controllers/submission');
    mockSubmitCode.mockResolvedValue({ id: 'sub-1', verdict: 'PENDING' });

    const req: any = {
      body: { problemId: 'p1', language: 'cpp', judge0LangId: 54, code: 'int main(){}' },
      user: { id: 'u1', role: 'USER' },
      prisma: {
        problem: { findUnique: vi.fn().mockResolvedValue({ id: 'p1', visibility: 'PUBLIC' }) },
      },
    };
    const res = makeRes();

    await SubmissionController.submit(req, res);

    expect(res.statusCode).toBe(202);
    expect(res.body).toEqual({ id: 'sub-1', verdict: 'PENDING' });
    expect(mockInvalidateSubmissionListCache).toHaveBeenCalledWith('u1');
  });

  it('runCode executes customInput without querying testcases', async () => {
    const { SubmissionController } = await import('../src/controllers/submission');
    mockRunSynchronousBatch.mockResolvedValue([
      { status: { id: 3, description: 'Accepted' }, stdout: '4\n', time: '0.01', memory: 128 },
    ]);

    const findTestcases = vi.fn();
    const req: any = {
      body: {
        problemId: 'p1',
        language: 'python',
        judge0LangId: 71,
        code: 'print(int(input())*2)',
        customInput: '2',
      },
      prisma: {
        problem: { findUnique: vi.fn().mockResolvedValue({ id: 'p1', cpuTimeLimit: 2, memoryLimit: 256000 }) },
        testcase: { findMany: findTestcases },
      },
    };
    const res = makeRes();

    await SubmissionController.runCode(req, res);

    expect(res.statusCode).toBe(200);
    expect(findTestcases).not.toHaveBeenCalled();
    expect(res.body.results[0]).toMatchObject({
      passed: true,
      isCustom: true,
      input: '2',
      stdout: '4\n',
    });
  });

  it('runCode falls back to non-sample testcases and evaluates stdout via S3', async () => {
    const { SubmissionController } = await import('../src/controllers/submission');
    mockGetS3Text.mockImplementation(async (key: string) => (key.includes('in') ? '5' : '10'));
    mockRunSynchronousBatch.mockResolvedValue([
      { status: { id: 3, description: 'Accepted' }, stdout: '10\r\n', time: '0.01', memory: 128 },
    ]);

    const findMany = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 'tc1', inputKey: 'in1', outputKey: 'out1' }]);

    const req: any = {
      body: { problemId: 'p1', language: 'python', judge0LangId: 71, code: 'print(10)' },
      prisma: {
        problem: { findUnique: vi.fn().mockResolvedValue({ id: 'p1', cpuTimeLimit: 2, memoryLimit: 256000 }) },
        testcase: { findMany },
      },
    };
    const res = makeRes();

    await SubmissionController.runCode(req, res);

    expect(res.statusCode).toBe(200);
    expect(findMany).toHaveBeenCalledTimes(2);
    expect(res.body.results[0].passed).toBe(true);
    expect(res.body.results[0].status.description).toBe('Accepted');
  });
});
