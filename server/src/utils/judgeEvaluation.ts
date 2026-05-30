import { Verdict } from '@prisma/client';

export function normalizeOutput(output: string | null | undefined): string {
  if (!output) return '';
  return output.replace(/\r\n/g, '\n').trim();
}

export function mapJudge0Status(statusId: number): Verdict {
  if (statusId === 3) return 'AC';
  if (statusId === 4) return 'WA';
  if (statusId === 5) return 'TLE';
  if (statusId === 6) return 'CE';
  if (statusId >= 7 && statusId <= 12) return 'RE';
  return 'PENDING';
}

export function evaluateTestcaseResult(
  result: { status?: { id: number }; stdout?: string | null },
  expectedOutput: string
): { verdict: Verdict; passed: boolean } {
  let statusId = result.status?.id ?? 13;

  if (statusId === 3) {
    const actual = normalizeOutput(result.stdout);
    const expected = normalizeOutput(expectedOutput);
    if (actual !== expected) {
      statusId = 4;
    }
  }

  const verdict = mapJudge0Status(statusId);
  return { verdict, passed: verdict === 'AC' };
}

export function aggregateSubmissionResults(
  results: Array<{ verdict: Verdict; passed: boolean; time?: string | number; memory?: number }>
) {
  let finalStatus: Verdict = 'AC';
  let maxTime = 0;
  let maxMemory = 0;
  let passedCount = 0;

  for (const result of results) {
    const time = typeof result.time === 'string' ? parseFloat(result.time || '0') : (result.time || 0);
    const memory = result.memory || 0;

    maxTime = Math.max(maxTime, time);
    maxMemory = Math.max(maxMemory, memory);

    if (result.passed) {
      passedCount++;
    } else if (finalStatus === 'AC') {
      finalStatus = result.verdict;
    }
  }

  return {
    verdict: finalStatus,
    runtimeMs: Math.round(maxTime * 1000),
    memoryKb: Math.round(maxMemory),
    passedCount,
    totalCount: results.length
  };
}
