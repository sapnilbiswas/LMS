import { redisConnection } from '../config/queue';
import { prisma } from '../config/prisma';

export class LeaderboardService {
  /**
   * Recalculates and updates the user's score in Redis for a specific contest.
   * Handles both POINTS and ICPC scoring models.
   */
  static async recalculateUserScore(contestId: string, userId: string) {
    const contest = await prisma.contest.findUnique({
      where: { id: contestId },
      include: { contestProblems: true }
    });

    if (!contest) return;

    const submissions = await prisma.submission.findMany({
      where: { contestId, userId },
      orderBy: { createdAt: 'asc' }
    });

    let finalScore = 0;

    if (contest.scoringMode === 'POINTS') {
      const problemMaxScores = new Map<string, number>();
      
      for (const sub of submissions) {
        const cp = contest.contestProblems.find(p => p.problemId === sub.problemId);
        if (!cp) continue;

        let subScore = 0;
        if (sub.verdict === 'AC') {
          subScore = cp.points;
        } else if (sub.passedCount != null && sub.totalCount != null && sub.totalCount > 0) {
          subScore = Math.ceil((sub.passedCount / sub.totalCount) * cp.points);
        }

        const currentMax = problemMaxScores.get(sub.problemId) || 0;
        if (subScore > currentMax) {
          problemMaxScores.set(sub.problemId, subScore);
        }
      }

      for (const score of problemMaxScores.values()) {
        finalScore += score;
      }
    } else if (contest.scoringMode === 'ICPC') {
      let solvedCount = 0;
      let totalPenalty = 0;

      // Group submissions by problem
      const problemSubmissions = new Map<string, typeof submissions>();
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
            // Use judgedAt if available, otherwise createdAt
            const timestamp = sub.judgedAt ? sub.judgedAt.getTime() : sub.createdAt.getTime();
            solveTimeMs = timestamp - contest.startTime.getTime();
            break;
          } else if (['WA', 'TLE', 'MLE', 'RE', 'CE'].includes(sub.verdict)) {
            wrongAttempts++;
          }
        }

        if (solved) {
          solvedCount++;
          // penalty in minutes
          const timePenalty = Math.max(0, Math.floor(solveTimeMs / 60000)); 
          const wrongPenalty = wrongAttempts * 20; // 20 mins per wrong attempt
          totalPenalty += (timePenalty + wrongPenalty);
        }
      }

      // Encode score for Redis Sorted Set: Solved Count * 100,000 - Penalty
      // This ensures higher solved count always wins, and lower penalty wins ties.
      finalScore = (solvedCount * 100000) - totalPenalty;
    }

    const key = `leaderboard:${contestId}`;
    
    const registration = await prisma.contestRegistration.findUnique({
      where: { contestId_userId: { contestId, userId } }
    });
    const scorePenalty = registration?.scorePenalty || 0;
    
    // Apply score penalty
    // In POINTS mode, this directly deducts marks.
    // In ICPC mode, since penalty is subtracted from the 100k multiplier, this acts as additional time penalty (15 penalty points).
    finalScore -= scorePenalty;

    await redisConnection.zadd(key, finalScore, userId);
  }

  /**
   * Fetches the top N users from the contest leaderboard.
   */
  static async getLeaderboard(contestId: string, limit: number = 100) {
    const key = `leaderboard:${contestId}`;
    
    // ZREVRANGE fetches in descending order (highest score first)
    // WITHSCORES returns [userId1, score1, userId2, score2, ...]
    const data = await redisConnection.zrevrange(key, 0, limit - 1, 'WITHSCORES');
    
    const leaderboard = [];
    for (let i = 0; i < data.length; i += 2) {
      leaderboard.push({
        userId: data[i],
        score: parseInt(data[i + 1], 10)
      });
    }

    // Hydrate user names from DB (in a real app, you might cache this mapping)
    if (leaderboard.length > 0) {
      const userIds = leaderboard.map(l => l.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true }
      });
      
      const userMap = new Map(users.map(u => [u.id, u.name]));
      for (const entry of leaderboard) {
        (entry as any).name = userMap.get(entry.userId) || 'Unknown User';
      }
    }

    return leaderboard;
  }
}
