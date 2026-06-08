import { Worker } from 'bullmq';
import { redisConnection } from '../config/queue';
import { prisma } from '../config/prisma';
import { getS3Text } from '../config/s3';
import { Judge0Service } from '../services/judge0';
import { io } from '../server-student';
import { logger } from '../utils/logger';
import { evaluateTestcaseResult, aggregateSubmissionResults } from '../utils/judgeEvaluation';
import { LeaderboardService } from '../services/leaderboard';

function emitSubmissionUpdate(userId: string, payload: Record<string, unknown>) {
  io.to(`user:${userId}`).emit('submission_update', payload);
}

export const judgeWorker = new Worker('judge', async (job) => {
  const { submissionId, problemId, judge0LangId, codeKey } = job.data;
  logger.info(`Processing submission: ${submissionId}`);

  const submission = await prisma.submission.findUnique({ where: { id: submissionId } });
  if (!submission) throw new Error('Submission not found');

  await prisma.submission.update({
    where: { id: submissionId },
    data: { verdict: 'JUDGING' }
  });

  emitSubmissionUpdate(submission.userId, { submissionId, verdict: 'JUDGING' });

  try {
    const sourceCode = await getS3Text(codeKey);

    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
      include: { testcases: { orderBy: { ordering: 'asc' } } }
    });

    if (!problem) throw new Error('Problem not found');

    const testcases = problem.testcases;
    if (testcases.length === 0) {
      throw new Error('Problem has no testcases');
    }

    const judge0Payloads = [];
    const expectedOutputs: string[] = [];

    const testcasePromises = testcases.map(async (tc) => {
      const stdin = await getS3Text(tc.inputKey);
      const expectedOutput = await getS3Text(tc.outputKey);
      return {
        expectedOutput,
        payload: {
          source_code: sourceCode,
          language_id: judge0LangId,
          stdin,
          expected_output: expectedOutput,
          cpu_time_limit: problem.cpuTimeLimit || 2.0,
          memory_limit: problem.memoryLimit || 256000
        }
      };
    });

    const resolvedTestcases = await Promise.all(testcasePromises);
    for (const res of resolvedTestcases) {
      expectedOutputs.push(res.expectedOutput);
      judge0Payloads.push(res.payload);
    }

    const rawResults = await Judge0Service.runSynchronousBatch(judge0Payloads);

    const evaluated = rawResults.map((result, i) => {
      const { verdict, passed } = evaluateTestcaseResult(result, expectedOutputs[i]);
      return {
        verdict,
        passed,
        time: result.time,
        memory: result.memory
      };
    });

    const summary = aggregateSubmissionResults(evaluated);

    const updatedSubmission = await prisma.submission.update({
      where: { id: submissionId },
      data: {
        verdict: summary.verdict,
        runtimeMs: summary.runtimeMs,
        memoryKb: summary.memoryKb,
        passedCount: summary.passedCount,
        totalCount: summary.totalCount,
        judgedAt: new Date()
      }
    });

    if (updatedSubmission.context === 'CONTEST' && updatedSubmission.contestId) {
      await LeaderboardService.recalculateUserScore(updatedSubmission.contestId, updatedSubmission.userId);
    }

    emitSubmissionUpdate(updatedSubmission.userId, {
      submissionId: updatedSubmission.id,
      verdict: updatedSubmission.verdict,
      runtimeMs: updatedSubmission.runtimeMs,
      memoryKb: updatedSubmission.memoryKb,
      passedCount: updatedSubmission.passedCount,
      totalCount: updatedSubmission.totalCount
    });

    // Invalidate the dashboard cache so the student sees their new streak/submission
    try {
      await redisConnection.del(`dashboard:stats:${updatedSubmission.userId}`);
      
      // Invalidate leaderboard cache
      const keys = await redisConnection.keys('leaderboard:*');
      if (keys.length > 0) {
        await redisConnection.del(...keys);
      }
    } catch (e) {
      logger.error(`Failed to invalidate caches: ${e}`);
    }

    logger.info(`Submission ${submissionId} finished with verdict ${summary.verdict} (${summary.passedCount}/${summary.totalCount})`);
  } catch (error: any) {
    logger.error(`Failed to process submission ${submissionId}`, error);

    const errored = await prisma.submission.update({
      where: { id: submissionId },
      data: { verdict: 'SE', judgedAt: new Date() }
    });

    emitSubmissionUpdate(errored.userId, {
      submissionId: errored.id,
      verdict: 'SE'
    });

    throw error;
  }
}, { connection: redisConnection as any, concurrency: 3 });

judgeWorker.on('failed', (job, err) => {
  logger.error(`Job ${job?.id} failed with error ${err.message}`);
});
