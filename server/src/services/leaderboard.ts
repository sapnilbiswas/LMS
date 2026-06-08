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

    const allSubmissions = await prisma.submission.findMany({
      where: { contestId, userId },
      orderBy: { createdAt: 'asc' }
    });

    const submissions = allSubmissions.filter(sub => sub.context === 'CONTEST' && sub.createdAt <= contest.endTime);

    let finalScore = 0;

    if (contest.scoringMode === 'POINTS') {
      const problemMaxScores = new Map<string, {score: number, timeMs: number}>();
      
      for (const sub of submissions) {
        const cp = contest.contestProblems.find(p => p.problemId === sub.problemId);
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
      
      // Break ties by time: smaller maxScoreTimeMs should give a higher score.
      // We subtract a tiny fraction based on the time taken to not affect the integer score display.
      // Divide by 100 billion to ensure it's safely < 1 even for long contests.
      finalScore -= (maxScoreTimeMs / 100000000000);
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

      // Encode score for Redis Sorted Set: Solved Count * 10,000,000 - Penalty
      // This ensures higher solved count always wins, and lower penalty wins ties.
      finalScore = (solvedCount * 10000000) - totalPenalty;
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
    
    const leaderboard: any[] = [];
    for (let i = 0; i < data.length; i += 2) {
      leaderboard.push({
        userId: data[i],
        score: Math.round(parseFloat(data[i + 1]))
      });
    }

    // Get all registered users and their names
    const registrations = await prisma.contestRegistration.findMany({
      where: { contestId },
      include: { user: { select: { id: true, name: true } } }
    });

    const userMap = new Map();
    registrations.forEach(r => userMap.set(r.user.id, r.user.name));

    // Fetch names for users in Redis that weren't in registrations (e.g. admins or unregistered)
    const missingNameIds = leaderboard.filter(l => !userMap.has(l.userId)).map(l => l.userId);
    if (missingNameIds.length > 0) {
      const extraUsers = await prisma.user.findMany({
        where: { id: { in: missingNameIds } },
        select: { id: true, name: true }
      });
      extraUsers.forEach(u => userMap.set(u.id, u.name));
    }

    // Hydrate names for users in Redis
    for (const entry of leaderboard) {
      entry.name = userMap.get(entry.userId) || 'Unknown User';
    }

    // Find users who registered but are not in Redis (score = 0)
    const redisUserIds = new Set(leaderboard.map(l => l.userId));
    for (const reg of registrations) {
      if (!redisUserIds.has(reg.userId)) {
        leaderboard.push({
          userId: reg.userId,
          score: 0,
          name: reg.user.name || 'Unknown User'
        });
      }
    }

    // Sort to ensure users with 0 score are properly ordered at the bottom
    leaderboard.sort((a, b) => b.score - a.score);

    return leaderboard.slice(0, limit);
  }
}
