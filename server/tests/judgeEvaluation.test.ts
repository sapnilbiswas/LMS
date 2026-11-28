import { describe, it, expect } from 'vitest';
import {
  normalizeOutput,
  mapJudge0Status,
  evaluateTestcaseResult,
  aggregateSubmissionResults,
} from '../src/utils/judgeEvaluation';

describe('judgeEvaluation utilities', () => {
  describe('normalizeOutput', () => {
    it('returns empty string for null or undefined', () => {
      expect(normalizeOutput(null)).toBe('');
      expect(normalizeOutput(undefined)).toBe('');
    });

    it('normalizes CRLF to LF and trims surrounding whitespace', () => {
      expect(normalizeOutput('  hello\r\nworld\r\n  ')).toBe('hello\nworld');
    });
  });

  describe('mapJudge0Status', () => {
    it('maps standard Judge0 status codes to Prisma Verdict enum values', () => {
      expect(mapJudge0Status(3)).toBe('AC');
      expect(mapJudge0Status(4)).toBe('WA');
      expect(mapJudge0Status(5)).toBe('TLE');
      expect(mapJudge0Status(6)).toBe('CE');
      expect(mapJudge0Status(7)).toBe('RE');
      expect(mapJudge0Status(11)).toBe('RE');
      expect(mapJudge0Status(12)).toBe('RE');
      expect(mapJudge0Status(1)).toBe('PENDING');
      expect(mapJudge0Status(2)).toBe('PENDING');
      expect(mapJudge0Status(99)).toBe('PENDING');
    });
  });

  describe('evaluateTestcaseResult', () => {
    it('passes when status is 3 and normalized stdout matches expected output', () => {
      const res = evaluateTestcaseResult(
        { status: { id: 3 }, stdout: '1 2 3\r\n' },
        '1 2 3\n'
      );
      expect(res).toEqual({ verdict: 'AC', passed: true });
    });

    it('downgrades status 3 to WA when stdout differs from expected output', () => {
      const res = evaluateTestcaseResult(
        { status: { id: 3 }, stdout: '42\n' },
        '43\n'
      );
      expect(res).toEqual({ verdict: 'WA', passed: false });
    });

    it('preserves TLE/CE/RE statuses without marking passed', () => {
      expect(evaluateTestcaseResult({ status: { id: 5 }, stdout: '' }, '1')).toEqual({
        verdict: 'TLE',
        passed: false,
      });
      expect(evaluateTestcaseResult({ status: { id: 6 }, stdout: '' }, '1')).toEqual({
        verdict: 'CE',
        passed: false,
      });
    });
  });

  describe('aggregateSubmissionResults', () => {
    it('returns AC with max runtimeMs and memoryKb when all testcases pass', () => {
      const summary = aggregateSubmissionResults([
        { verdict: 'AC', passed: true, time: '0.015', memory: 1024 },
        { verdict: 'AC', passed: true, time: 0.042, memory: 2048.4 },
      ]);

      expect(summary).toEqual({
        verdict: 'AC',
        runtimeMs: 42,
        memoryKb: 2048,
        passedCount: 2,
        totalCount: 2,
      });
    });

    it('records the first failing verdict while counting all passed testcases', () => {
      const summary = aggregateSubmissionResults([
        { verdict: 'AC', passed: true, time: '0.010', memory: 512 },
        { verdict: 'WA', passed: false, time: '0.020', memory: 1024 },
        { verdict: 'TLE', passed: false, time: '2.000', memory: 4096 },
      ]);

      expect(summary).toEqual({
        verdict: 'WA',
        runtimeMs: 2000,
        memoryKb: 4096,
        passedCount: 1,
        totalCount: 3,
      });
    });
  });
});
