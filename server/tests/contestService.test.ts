import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ContestService } from '../src/services/contest';

describe('ContestService', () => {
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      contest: {
        create: vi.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'c1', ...data })),
        update: vi.fn().mockImplementation(({ where, data }) => Promise.resolve({ id: where.id, ...data })),
        findUnique: vi.fn(),
      },
      problem: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      contestProblem: {
        create: vi.fn().mockImplementation(({ data }) => Promise.resolve(data)),
        delete: vi.fn().mockResolvedValue({ deleted: true }),
      },
      classroomMember: {
        findUnique: vi.fn(),
      },
      contestRegistration: {
        upsert: vi.fn().mockImplementation(({ create }) => Promise.resolve(create)),
      },
    };
  });

  it('createContest applies default type, visibility flags, and allowedLanguages', async () => {
    const startTime = new Date('2026-12-01T10:00:00Z');
    const endTime = new Date('2026-12-01T12:00:00Z');

    const contest = await ContestService.createContest(mockPrisma, {
      collegeId: 'col-1',
      title: 'Weekly Round 1',
      startTime,
      endTime,
      createdById: 'admin-1',
    });

    expect(contest.type).toBe('CONTEST');
    expect(contest.isPublic).toBe(false);
    expect(contest.isGlobal).toBe(false);
    expect(contest.allowPaste).toBe(true);
    expect(contest.allowedLanguages).toEqual(['cpp', 'python', 'java', 'javascript']);
  });

  it('attachProblem throws when problem does not exist', async () => {
    mockPrisma.problem.findUnique.mockResolvedValue(null);

    await expect(
      ContestService.attachProblem(mockPrisma, 'c1', 'missing-prob', {
        label: 'A',
        points: 100,
        ordering: 1,
      })
    ).rejects.toThrow('Problem not found');
  });

  it('attachProblem transitions DRAFT problem to CONTEST_ONLY and sets lockedUntil to contest endTime', async () => {
    const endTime = new Date('2026-12-01T12:00:00Z');
    mockPrisma.problem.findUnique.mockResolvedValue({ id: 'p1', visibility: 'DRAFT' });
    mockPrisma.contest.findUnique.mockResolvedValue({ id: 'c1', endTime });

    const cp = await ContestService.attachProblem(mockPrisma, 'c1', 'p1', {
      label: 'A',
      points: 100,
      ordering: 1,
    });

    expect(cp).toEqual({ contestId: 'c1', problemId: 'p1', label: 'A', points: 100, ordering: 1 });
    expect(mockPrisma.problem.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { visibility: 'CONTEST_ONLY', lockedUntil: endTime },
    });
  });

  it('attachProblem preserves PUBLIC visibility while locking until contest endTime', async () => {
    const endTime = new Date('2026-12-01T12:00:00Z');
    mockPrisma.problem.findUnique.mockResolvedValue({ id: 'p2', visibility: 'PUBLIC' });
    mockPrisma.contest.findUnique.mockResolvedValue({ id: 'c1', endTime });

    await ContestService.attachProblem(mockPrisma, 'c1', 'p2', {
      label: 'B',
      points: 200,
      ordering: 2,
    });

    expect(mockPrisma.problem.update).toHaveBeenCalledWith({
      where: { id: 'p2' },
      data: { lockedUntil: endTime },
    });
  });

  it('registerUser allows public or global contests without classroom membership', async () => {
    mockPrisma.contest.findUnique.mockResolvedValue({ id: 'c1', isPublic: true, isGlobal: false });

    const reg = await ContestService.registerUser(mockPrisma, 'c1', 'u1');

    expect(reg).toEqual({ contestId: 'c1', userId: 'u1' });
    expect(mockPrisma.classroomMember.findUnique).not.toHaveBeenCalled();
  });

  it('registerUser rejects private classroom contest registration for non-members', async () => {
    mockPrisma.contest.findUnique.mockResolvedValue({
      id: 'c1',
      isPublic: false,
      isGlobal: false,
      classroomId: 'cls-1',
    });
    mockPrisma.classroomMember.findUnique.mockResolvedValue(null);

    await expect(ContestService.registerUser(mockPrisma, 'c1', 'u1')).rejects.toThrow(
      'User is not a member of the required classroom'
    );
  });

  it('registerUser allows private classroom contest registration for classroom members', async () => {
    mockPrisma.contest.findUnique.mockResolvedValue({
      id: 'c1',
      isPublic: false,
      isGlobal: false,
      classroomId: 'cls-1',
    });
    mockPrisma.classroomMember.findUnique.mockResolvedValue({ classroomId: 'cls-1', userId: 'u1' });

    const reg = await ContestService.registerUser(mockPrisma, 'c1', 'u1');
    expect(reg).toEqual({ contestId: 'c1', userId: 'u1' });
  });
});
