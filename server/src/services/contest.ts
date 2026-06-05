import { ScoringMode, ContestType } from '@prisma/client';

export class ContestService {
  static async createContest(prisma: any, data: {
    collegeId: string;
    title: string;
    description?: string;
    startTime: Date;
    endTime: Date;
    scoringMode?: ScoringMode;
    type?: ContestType;
    isPublic?: boolean;
    isGlobal?: boolean;
    isProctored?: boolean;
    classroomId?: string;
    allowedLanguages?: string[];
    allowPaste?: boolean;
    createdById: string;
  }) {
    return prisma.contest.create({
      data: {
        collegeId: data.collegeId,
        title: data.title,
        description: data.description,
        startTime: data.startTime,
        endTime: data.endTime,
        scoringMode: data.scoringMode,
        type: data.type || 'CONTEST',
        isPublic: data.isPublic ?? false,
        isGlobal: data.isGlobal ?? false,
        isProctored: data.isProctored ?? false,
        classroomId: data.classroomId,
        allowedLanguages: data.allowedLanguages ?? ['cpp', 'python', 'java', 'javascript'],
        allowPaste: data.allowPaste ?? true,
        createdById: data.createdById
      }
    });
  }

  static async updateContest(prisma: any, contestId: string, data: {
    title?: string;
    description?: string;
    startTime?: Date;
    endTime?: Date;
    scoringMode?: ScoringMode;
    type?: ContestType;
    isPublic?: boolean;
    isGlobal?: boolean;
    isProctored?: boolean;
    classroomId?: string;
    allowedLanguages?: string[];
    allowPaste?: boolean;
  }) {
    return prisma.contest.update({
      where: { id: contestId },
      data: {
        ...(data.title && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.startTime && { startTime: data.startTime }),
        ...(data.endTime && { endTime: data.endTime }),
        ...(data.scoringMode && { scoringMode: data.scoringMode }),
        ...(data.type && { type: data.type }),
        ...(data.isPublic !== undefined && { isPublic: data.isPublic }),
        ...(data.isGlobal !== undefined && { isGlobal: data.isGlobal }),
        ...(data.isProctored !== undefined && { isProctored: data.isProctored }),
        ...(data.classroomId !== undefined && { classroomId: data.classroomId }),
        ...(data.allowedLanguages !== undefined && { allowedLanguages: data.allowedLanguages }),
        ...(data.allowPaste !== undefined && { allowPaste: data.allowPaste }),
      }
    });
  }

  static async attachProblem(prisma: any, contestId: string, problemId: string, data: {
    label: string;
    points: number;
    ordering: number;
  }) {
    // 1. Verify problem exists
    const problem = await prisma.problem.findUnique({ where: { id: problemId } });
    if (!problem) throw new Error('Problem not found');

    // 2. Attach to contest
    const cp = await prisma.contestProblem.create({
      data: {
        contestId,
        problemId,
        label: data.label,
        points: data.points,
        ordering: data.ordering
      }
    });

    // 3. Update problem visibility to CONTEST_ONLY and set lockedUntil
    const contest = await prisma.contest.findUnique({ where: { id: contestId } });
    if (problem.visibility === 'DRAFT' || problem.visibility === 'READY') {
      await prisma.problem.update({
        where: { id: problemId },
        data: {
          visibility: 'CONTEST_ONLY',
          lockedUntil: contest.endTime
        }
      });
    } else if (problem.visibility === 'PUBLIC') {
      // It's a public problem being reused in a contest, we might temporarily lock it
      await prisma.problem.update({
        where: { id: problemId },
        data: { lockedUntil: contest.endTime }
      });
    }

    return cp;
  }

  static async detachProblem(prisma: any, contestId: string, problemId: string) {
    return prisma.contestProblem.delete({
      where: { contestId_problemId: { contestId, problemId } }
    });
  }

  static async registerUser(prisma: any, contestId: string, userId: string) {
    const contest = await prisma.contest.findUnique({ where: { id: contestId } });
    if (!contest) throw new Error('Contest not found');

    if (!contest.isPublic && !contest.isGlobal) {
      if (!contest.classroomId) throw new Error('Private contest missing classroom mapping');
      
      const member = await prisma.classroomMember.findUnique({
        where: { classroomId_userId: { classroomId: contest.classroomId, userId } }
      });
      if (!member) throw new Error('User is not a member of the required classroom');
    }

    return prisma.contestRegistration.upsert({
      where: { contestId_userId: { contestId, userId } },
      create: { contestId, userId },
      update: {}
    });
  }
}
