import { redisConnection } from '../config/queue';
import { prisma } from '../config/prisma';

export class LeaderboardService {
  /**
   * Pure function to calculate a user's final score for a contest.
   */
  static calculateUserScore(contest: any, submissions: any[], scorePenalty: number = 0) {
    let finalScore = 0;

    if (contest.scoringMode === 'POINTS') {
      const problemMap = new Map<string, any>(
        contest.contestProblems.map((p: any) => [p.problemId, p])
      );
      const problemMaxScores = new Map<string, {score: number, timeMs: number}>();
      
      for (const sub of submissions) {
        const cp = problemMap.get(sub.problemId);
        if (!cp) continue;

        let subScore = 0;
        if (sub.verdict === 'AC') {
          subScore = cp.points;
        } else if (sub.passedCount != null && sub.totalCount != null && sub.totalCount > 0) {
          subScore = Math.ceil((sub.passedCount / sub.totalCount) * cp.points);
        }

        const currentMax = problemMaxScores.get(sub.problemId)?.score || 0;
        if (subScore > currentMax) {
          const timestamp = sub.judgedAt ? sub.judgedAt.getTime() : sub.createdAt.getTime();
          const timeMs = Math.max(0, timestamp - contest.startTime.getTime());
          problemMaxScores.set(sub.problemId, { score: subScore, timeMs });
        }
      }

      let maxScoreTimeMs = 0;
      for (const data of problemMaxScores.values()) {
        finalScore += data.score;
        maxScoreTimeMs = Math.max(maxScoreTimeMs, data.timeMs);
      }
      
      finalScore -= (maxScoreTimeMs / 100000000000);
    } else if (contest.scoringMode === 'ICPC') {
      let solvedCount = 0;
      let totalPenalty = 0;

      const problemSubmissions = new Map<string, any[]>();
      for (const sub of submissions) {
        if (!problemSubmissions.has(sub.problemId)) {
          problemSubmissions.set(sub.problemId, []);
        }
        problemSubmissions.get(sub.problemId)!.push(sub);
      }

      for (const subs of problemSubmissions.values()) {
        let wrongAttempts = 0;
        let solved = false;
        let solveTimeMs = 0;

        for (const sub of subs) {
          if (sub.verdict === 'AC') {
            solved = true;
            const timestamp = sub.judgedAt ? sub.judgedAt.getTime() : sub.createdAt.getTime();
            solveTimeMs = timestamp - contest.startTime.getTime();
            break;
          } else if (['WA', 'TLE', 'MLE', 'RE', 'CE'].includes(sub.verdict)) {
            wrongAttempts++;
          }
        }

        if (solved) {
          solvedCount++;
          const timePenalty = Math.max(0, Math.floor(solveTimeMs / 60000)); 
          const wrongPenalty = wrongAttempts * 20;
          totalPenalty += (timePenalty + wrongPenalty);
        }
      }

      finalScore = (solvedCount * 10000000) - totalPenalty;
    }

    finalScore -= scorePenalty;
    return finalScore;
  }

  static async recalculateUserScore(contestId: string, userId: string) {
    const [contest, allSubmissions, registration] = await Promise.all([
      prisma.contest.findUnique({
        where: { id: contestId },
        select: {
          id: true,
          scoringMode: true,
          startTime: true,
          endTime: true,
          contestProblems: { select: { problemId: true, points: true } }
        }
      }),
      prisma.submission.findMany({
        where: { contestId, userId, context: 'CONTEST' },
        select: {
          problemId: true,
          verdict: true,
          passedCount: true,
          totalCount: true,
          context: true,
          createdAt: true,
          judgedAt: true
        },
        orderBy: { createdAt: 'asc' }
      }),
      prisma.contestRegistration.findUnique({
        where: { contestId_userId: { contestId, userId } },
        select: { scorePenalty: true }
      })
    ]);

    if (!contest) return;

    const submissions = allSubmissions.filter(sub => sub.createdAt <= contest.endTime);
    const finalScore = this.calculateUserScore(contest, submissions, registration?.scorePenalty || 0);
    const key = `leaderboard:${contestId}`;
    await redisConnection.zadd(key, finalScore, userId);
  }

  /**
   * Fetches the top N users from the contest leaderboard directly from the DB.
   */
  static async getLeaderboard(contestId: string, limit: number = 100) {
    const contest = await prisma.contest.findUnique({
      where: { id: contestId },
      select: {
        id: true,
        scoringMode: true,
        startTime: true,
        endTime: true,
        contestProblems: { select: { problemId: true, points: true } }
      }
    });

    if (!contest) return [];

    const [registrations, allSubmissions] = await Promise.all([
      prisma.contestRegistration.findMany({
        where: { contestId },
        select: {
          userId: true,
          scorePenalty: true,
          user: { select: { id: true, name: true } }
        }
      }),
      prisma.submission.findMany({
        where: { contestId, context: 'CONTEST' },
        select: {
          userId: true,
          problemId: true,
          verdict: true,
          passedCount: true,
          totalCount: true,
          createdAt: true,
          judgedAt: true
        },
        orderBy: { createdAt: 'asc' }
      })
    ]);

    const submissionsByUser = new Map<string, any[]>();
    for (const sub of allSubmissions) {
      if (sub.createdAt <= contest.endTime) {
        if (!submissionsByUser.has(sub.userId)) {
          submissionsByUser.set(sub.userId, []);
        }
        submissionsByUser.get(sub.userId)!.push(sub);
      }
    }

    const leaderboard: any[] = [];
    
    for (const reg of registrations) {
      const userSubmissions = submissionsByUser.get(reg.userId) || [];
      const score = this.calculateUserScore(contest, userSubmissions, reg.scorePenalty || 0);
      
      leaderboard.push({
        userId: reg.userId,
        score: Math.max(0, Math.round(score)), // Ensure positive integers for UI display
        name: reg.user.name || 'Unknown User'
      });
    }

    leaderboard.sort((a, b) => b.score - a.score);

    // Sync back to Redis just in case (optional, but good for consistency if other places use it)
    if (leaderboard.length > 0) {
      const key = `leaderboard:${contestId}`;
      const pipeline = redisConnection.pipeline();
      leaderboard.forEach(l => pipeline.zadd(key, l.score, l.userId));
      await pipeline.exec().catch(() => {});
    }

    return leaderboard.slice(0, limit);
  }
}
