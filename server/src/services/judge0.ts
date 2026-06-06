import axios from 'axios';
import { execSync, exec } from 'child_process';
import util from 'util';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import os from 'os';
import { normalizeOutput } from '../utils/judgeEvaluation';

const execAsync = util.promisify(exec);

const JUDGE0_URL = process.env.JUDGE0_URL || 'http://localhost:2358';
const JUDGE0_TOKEN = process.env.JUDGE0_TOKEN || '';

const client = axios.create({
  baseURL: JUDGE0_URL,
  timeout: 3000,
  headers: {
    'Content-Type': 'application/json',
    ...(JUDGE0_TOKEN ? { 'X-Auth-Token': JUDGE0_TOKEN } : {})
  }
});

export class Judge0Service {
  // Returns Judge0 submission token
  static async submitCode(data: {
    source_code: string;
    language_id: number;
    expected_output?: string;
    cpu_time_limit?: number;
    memory_limit?: number;
    stdin?: string;
  }): Promise<string> {
    try {
      const res = await client.post('/submissions?base64_encoded=false&wait=false', data);
      return res.data.token;
    } catch (err: any) {
      console.error('Judge0 submission failed:', err.message);
      throw new Error('Code evaluation service is currently unavailable.');
    }
  }

  // Returns batch tokens
  static async submitBatch(submissions: {
    source_code: string;
    language_id: number;
    expected_output?: string;
    cpu_time_limit?: number;
    memory_limit?: number;
    stdin?: string;
  }[]): Promise<string[]> {
    try {
      const res = await client.post('/submissions/batch?base64_encoded=false&wait=false', {
        submissions
      });
      return res.data.map((item: any) => item.token);
    } catch (err: any) {
      console.error('Judge0 batch submission failed:', err.message);
      throw new Error('Code evaluation service is currently unavailable.');
    }
  }

  static async getSubmission(token: string) {
    try {
      const res = await client.get(`/submissions/${token}?base64_encoded=false`);
      return res.data;
    } catch (err: any) {
      console.error(`Failed to get submission ${token}:`, err.message);
      throw new Error('Failed to retrieve submission result.');
    }
  }

  static async getBatchSubmissions(tokens: string[]) {
    try {
      const tokensParam = tokens.join(',');
      const res = await client.get(`/submissions/batch?tokens=${tokensParam}&base64_encoded=false`);
      return res.data.submissions;
    } catch (err: any) {
      console.error('Failed to get batch submissions:', err.message);
      throw new Error('Failed to retrieve batch submission results.');
    }
  }

  // Polls until all submissions are finished (or max timeout is reached)
  static async runSynchronousBatch(submissions: {
    source_code: string;
    language_id: number;
    expected_output?: string;
    cpu_time_limit?: number;
    memory_limit?: number;
    stdin?: string;
  }[]): Promise<any[]> {
    const tokens = await this.submitBatch(submissions);

    const maxWaitMs = 15000;
    const intervalMs = 250;
    let elapsed = 0;

    while (elapsed < maxWaitMs) {
      const results = await this.getBatchSubmissions(tokens);
      
      const allDone = results.every((r: any) => r.status.id !== 1 && r.status.id !== 2);
      if (allDone) {
        return results;
      }

      await new Promise(res => setTimeout(res, intervalMs));
      elapsed += intervalMs;
    }

    throw new Error('Batch execution timed out');
  }
}
