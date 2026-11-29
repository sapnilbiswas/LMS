import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockS3Send = vi.fn();
vi.mock('../src/config/s3', () => ({
  s3: { send: mockS3Send },
  getBucketName: () => 'test-bucket',
  getS3Text: vi.fn(),
}));

describe('ProblemService parallel S3 & batched DB operations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getProblem fetches all testcase input/output pairs concurrently from S3', async () => {
    const { ProblemService } = await import('../src/services/problem');

    mockS3Send.mockImplementation(async (cmd: any) => {
      await new Promise((r) => setTimeout(r, 20));
      return {
        Body: {
          transformToString: async () => `data:${cmd.input.Key}`,
        },
      };
    });

    const testcases = Array.from({ length: 6 }, (_, i) => ({
      id: `tc-${i + 1}`,
      inputKey: `in-${i + 1}.txt`,
      outputKey: `out-${i + 1}.txt`,
      ordering: i + 1,
    }));

    const mockPrisma: any = {
      problem: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'prob-1',
          title: 'Two Sum',
          testcases,
        }),
      },
    };

    const start = Date.now();
    const problem = await ProblemService.getProblem(mockPrisma, 'prob-1');
    const elapsed = Date.now() - start;

    // 6 testcases * 2 S3 calls * 20ms sequentially = ~240ms; parallel should finish well under 80ms
    expect(elapsed).toBeLessThan(80);
    expect(mockS3Send).toHaveBeenCalledTimes(12);
    expect(problem.testcases[0].input).toBe('data:in-1.txt');
    expect(problem.testcases[5].output).toBe('data:out-6.txt');
  });

  it('uploadTestcasesFromJson uploads S3 objects concurrently and batches DB inserts with createMany', async () => {
    const { ProblemService } = await import('../src/services/problem');

    mockS3Send.mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 20));
      return {};
    });

    const createMany = vi.fn().mockResolvedValue({ count: 6 });
    const create = vi.fn();
    const deleteMany = vi.fn().mockResolvedValue({ count: 0 });

    const mockPrisma: any = {
      problem: { findUnique: vi.fn().mockResolvedValue({ id: 'prob-1' }) },
      testcase: { deleteMany, createMany, create },
    };

    const cases = Array.from({ length: 6 }, (_, i) => ({
      input: `in-${i + 1}`,
      output: `out-${i + 1}`,
      isSample: i === 0,
    }));

    const start = Date.now();
    const count = await ProblemService.uploadTestcasesFromJson(mockPrisma, 'prob-1', cases);
    const elapsed = Date.now() - start;

    expect(count).toBe(6);
    expect(elapsed).toBeLessThan(80);
    expect(mockS3Send).toHaveBeenCalledTimes(12);
    expect(create).not.toHaveBeenCalled();
    expect(createMany).toHaveBeenCalledTimes(1);
    expect(createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({
          problemId: 'prob-1',
          inputKey: 'problems/prob-1/testcases/1_in.txt',
          outputKey: 'problems/prob-1/testcases/1_out.txt',
          isSample: true,
          ordering: 1,
        }),
        expect.objectContaining({
          problemId: 'prob-1',
          inputKey: 'problems/prob-1/testcases/6_in.txt',
          outputKey: 'problems/prob-1/testcases/6_out.txt',
          isSample: false,
          ordering: 6,
        }),
      ]),
    });
  });

  it('uploadTestcasesFromJson returns 0 without calling createMany when cases array is empty', async () => {
    const { ProblemService } = await import('../src/services/problem');
    const createMany = vi.fn();
    const deleteMany = vi.fn().mockResolvedValue({ count: 0 });

    const mockPrisma: any = {
      problem: { findUnique: vi.fn().mockResolvedValue({ id: 'prob-1' }) },
      testcase: { deleteMany, createMany },
    };

    const count = await ProblemService.uploadTestcasesFromJson(mockPrisma, 'prob-1', []);
    expect(count).toBe(0);
    expect(deleteMany).toHaveBeenCalledWith({ where: { problemId: 'prob-1' } });
    expect(createMany).not.toHaveBeenCalled();
  });
});
