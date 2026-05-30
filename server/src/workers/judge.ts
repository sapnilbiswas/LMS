import { Worker } from 'bullmq';
import { redisConnection } from '../config/queue';
import { prisma } from '../config/prisma';
import { getS3Text } from '../config/s3';
import { Judge0Service } from '../services/judge0';
import { io } from '../server-student';
import { logger } from '../utils/logger';
import { Verdict } from '@prisma/client';

// Map Judge0 status IDs to our enum
const mapJudge0Status = (statusId: number): Verdict => {
  if (statusId === 3) return 'AC';
  if (statusId === 4) return 'WA';
  if (statusId === 5) return 'TLE';
  if (statusId === 6) return 'CE';
  if (statusId >= 7 && statusId <= 12) return 'RE';
  return 'PENDING';
};

export const judgeWorker = new Worker('judge', async (job) => {
  const { submissionId, problemId, judge0LangId, codeKey } = job.data;
  logger.info(`Processing submission: ${submissionId}`);

  try {
    // 1. Fetch source code from S3
    const sourceCode = await getS3Text(codeKey);

    // 2. Fetch problem limits and testcases
    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
      include: { testcases: { orderBy: { ordering: 'asc' } } }
    });

    if (!problem) throw new Error('Problem not found');

    const testcases = problem.testcases;
    if (testcases.length === 0) {
      throw new Error('Problem has no testcases');
    }

    // 3. Prepare submissions batch for Judge0
    const judge0Payloads = [];
    for (const tc of testcases) {
      const stdin = await getS3Text(tc.inputKey);
      const expectedOutput = await getS3Text(tc.outputKey);
      
      judge0Payloads.push({
        source_code: sourceCode,
        language_id: judge0LangId,
        stdin,
        expected_output: expectedOutput,
        cpu_time_limit: problem.cpuTimeLimit || 2.0,
        memory_limit: (problem.memoryLimit || 128) * 1024, // judge0 uses KB
      });
    }

    // 4. Submit to Judge0
    const tokens = await Judge0Service.submitBatch(judge0Payloads);

    // 5. Poll for results
    let pending = true;
    let results: any[] = [];
    let attempts = 0;
    while (pending && attempts < 30) {
      await new Promise(r => setTimeout(r, 2000)); // wait 2s
      results = await Judge0Service.getBatchSubmissions(tokens);
      pending = results.some(r => r.status.id <= 2); // 1 In Queue, 2 Processing
      attempts++;
    }

    if (pending) {
      throw new Error('Judge0 timeout');
    }

    // 6. Aggregate results
    let finalStatus: Verdict = 'AC';
    let maxTime = 0;
    let maxMemory = 0;
    let passedCount = 0;

    for (let i = 0; i < results.length; i++) {
      const res = results[i];
      const status = mapJudge0Status(res.status.id);
      
      const time = parseFloat(res.time || '0');
      const memory = res.memory || 0;
      
      maxTime = Math.max(maxTime, time);
      maxMemory = Math.max(maxMemory, memory);

      if (status === 'AC') {
        passedCount++;
      } else if (finalStatus === 'AC') {
        finalStatus = status;
      }
    }

    // 7. Update DB
    const updatedSubmission = await prisma.submission.update({
      where: { id: submissionId },
      data: {
        verdict: finalStatus,
        runtimeMs: Math.round(maxTime * 1000),
        memoryKb: Math.round(maxMemory),
        passedCount,
        totalCount: testcases.length,
        judgedAt: new Date(),
      }
    });

    // Update Leaderboard if in CONTEST
    if (updatedSubmission.context === 'CONTEST' && updatedSubmission.contestId) {
      const { LeaderboardService } = require('../services/leaderboard');
      await LeaderboardService.recalculateUserScore(updatedSubmission.contestId, updatedSubmission.userId);
    }

    // 8. Emit WS event to user
    io.to(`user:${updatedSubmission.userId}`).emit('submission_update', {
      submissionId: updatedSubmission.id,
      verdict: updatedSubmission.verdict,
      runtimeMs: updatedSubmission.runtimeMs,
      memoryKb: updatedSubmission.memoryKb,
      passedCount: updatedSubmission.passedCount,
      totalCount: updatedSubmission.totalCount
    });

    logger.info(`Submission ${submissionId} finished with verdict ${finalStatus}`);
    
  } catch (error: any) {
    logger.error(`Failed to process submission ${submissionId}`, error);
    
    // Mark as system error
    const errored = await prisma.submission.update({
      where: { id: submissionId },
      data: { verdict: 'SE', judgedAt: new Date() }
    });
    
    io.to(`user:${errored.userId}`).emit('submission_update', {
      submissionId: errored.id,
      verdict: 'SE'
    });
    throw error;
  }
}, { connection: redisConnection as any });

judgeWorker.on('failed', (job, err) => {
  logger.error(`Job ${job?.id} failed with error ${err.message}`);
});
