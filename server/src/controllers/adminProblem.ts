import { Request, Response } from 'express';
import { z } from 'zod';
import { ProblemService } from '../services/problem';
import { toProblemDto } from '../views';
import { Judge0Service } from '../services/judge0';

export class AdminProblemController {
  static async createProblem(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().min(1),
        statementMd: z.string().min(1),
        difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
        tags: z.array(z.string()).default([]),
        cpuTimeLimit: z.number().int().positive().optional(),
        memoryLimit: z.number().int().positive().optional(),
        constraints: z.string().nullable().optional(),
        inputFormat: z.string().nullable().optional(),
        explanation: z.string().nullable().optional(),
        url: z.string().nullable().optional(),
      });
      const data = schema.parse(req.body);
      const problem = await ProblemService.createProblem(
        req.prisma,
        req.user!.id,
        req.collegeId!, // Scope the problem to the admin's college
        data
      );
      
      const { redis } = require('../config/redis');
      await redis.keys('problems:global:*').then((keys: string[]) => {
        if (keys.length > 0) redis.del(...keys);
      });

      res.status(201).json(toProblemDto(problem));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') } });
      }
      console.error("ADMIN PROBLEM CREATE ERROR:", err); 
      const statusCode = err.message && err.message.includes('already exists') ? 400 : 500;
      res.status(statusCode).json({ error: { code: statusCode === 400 ? 'BAD_REQUEST' : 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listProblems(req: Request, res: Response) {
    try {
      const status = req.query.status as any;
      const tag = req.query.tag as string;
      const q = req.query.q as string;
      const difficulty = req.query.difficulty as any;
      const page = parseInt(req.query.page as string) || 1;
      
      const { data, meta } = await ProblemService.listProblems(req.prisma, { status, tag, q, difficulty }, page);
      res.json({ data: data.map(toProblemDto), meta });
    } catch (err: any) {
      console.error("ADMIN PROBLEM CREATE ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getProblem(req: Request, res: Response) {
    try {
      const problem = await ProblemService.getProblem(req.prisma, req.params.id as string);
      res.json(toProblemDto(problem));
    } catch (err: any) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: err.message } });
    }
  }

  static async updateProblem(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().optional(),
        statementMd: z.string().optional(),
        difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
        tags: z.array(z.string()).optional(),
        editorialMd: z.string().nullable().optional(),
        cpuTimeLimit: z.number().int().positive().optional(),
        memoryLimit: z.number().int().positive().optional(),
        constraints: z.string().nullable().optional(),
        inputFormat: z.string().nullable().optional(),
        explanation: z.string().nullable().optional(),
        url: z.string().nullable().optional(),
      });
      const data = schema.parse(req.body);
      const problem = await ProblemService.updateProblem(req.prisma, req.params.id as string, data);
      
      const { redis } = require('../config/redis');
      await redis.keys('problems:global:*').then((keys: string[]) => {
        if (keys.length > 0) redis.del(...keys);
      });

      res.json(toProblemDto(problem));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') } });
      }
      console.error("ADMIN PROBLEM UPDATE ERROR:", err);
      const statusCode = err.message && err.message.includes('already exists') ? 400 : 500;
      res.status(statusCode).json({ error: { code: statusCode === 400 ? 'BAD_REQUEST' : 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async uploadTestcases(req: Request, res: Response) {
    try {
      const schema = z.object({
        cases: z.array(z.object({
          input: z.string(),
          output: z.string(),
          isSample: z.boolean().optional()
        })).min(1)
      });
      const data = schema.parse(req.body);
      
      const count = await ProblemService.uploadTestcasesFromJson(req.prisma, req.params.id as string, data.cases);
      res.json({ count });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') } });
      }
      console.error("ADMIN PROBLEM CREATE ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async validateProblem(req: Request, res: Response) {
    try {
      const problem = await ProblemService.validateProblem(req.prisma, req.params.id as string);
      res.json({ visibility: problem.visibility });
    } catch (err: any) {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async publishProblem(req: Request, res: Response) {
    try {
      const schema = z.object({ scheduleAt: z.string().datetime().optional() });
      const data = schema.parse(req.body);
      const scheduleDate = data.scheduleAt ? new Date(data.scheduleAt) : undefined;
      
      const problem = await ProblemService.publishProblem(req.prisma, req.params.id as string, scheduleDate);
      res.json(toProblemDto(problem));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') } });
      }
      console.error("ADMIN PROBLEM PUBLISH ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async unpublishProblem(req: Request, res: Response) {
    try {
      const problem = await ProblemService.unpublishProblem(req.prisma, req.params.id as string);
      res.json(toProblemDto(problem));
    } catch (err: any) {
      console.error("ADMIN PROBLEM UNPUBLISH ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async archiveProblem(req: Request, res: Response) {
    try {
      const problem = await ProblemService.archiveProblem(req.prisma, req.params.id as string);
      res.json(toProblemDto(problem));
    } catch (err: any) {
      console.error("ADMIN PROBLEM ARCHIVE ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async deleteProblem(req: Request, res: Response) {
    try {
      await ProblemService.deleteProblem(req.prisma, req.params.id as string, req.user!.id, req.user!.role);
      
      const { redis } = require('../config/redis');
      await redis.keys('problems:global:*').then((keys: string[]) => {
        if (keys.length > 0) redis.del(...keys);
      });

      res.json({ success: true });
    } catch (err: any) {
      console.error("ADMIN PROBLEM DELETE ERROR:", err);
      const statusCode = err.message === 'You can only delete problems you created' ? 403 : 500;
      res.status(statusCode).json({ error: { code: statusCode === 403 ? 'FORBIDDEN' : 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async generateTestcases(req: Request, res: Response) {
    try {
      const schema = z.object({
        description: z.string().min(1),
        constraints: z.string().optional(),
        inputFormat: z.string().optional(),
        outputFormat: z.string().optional(),
        count: z.number().int().min(1).max(1000).default(30)
      });
      const data = schema.parse(req.body);

      if (!process.env.NVIDIA_API_KEY) {
        return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'NVIDIA_API_KEY is not configured on the server.' } });
      }

      const axios = require('axios');

      const prompt = `
You are an expert competitive programming platform architect.
You need to generate ${data.count} testcases for the following problem.
Because we need ${data.count} testcases, do NOT output the testcases directly!
Instead, write a COMPLETE, BUG-FREE PYTHON 3 SCRIPT that will generate exactly ${data.count} highly rigorous, randomized testcases (including edge cases).

The Python script must:
1. Implement a correct solver function for the problem to compute the expected output for any given input.
2. Loop ${data.count} times to generate random inputs according to the constraints.
3. Compute the expected output for each input using the solver.
4. Format the input and output exactly as strings (matching the input/output format).
5. Append a dict {"input": input_str, "output": output_str} to a list.
6. At the very end, print the JSON array: \`print(json.dumps(testcases))\`

CRITICAL RESTRICTIONS:
- Do NOT import sys, os, subprocess, or math. Only import json and random.
- Ensure the script prints absolutely nothing except the final JSON array.

Problem Description:
${data.description}

Constraints:
${data.constraints || 'None provided'}

Input Format:
${data.inputFormat || 'Infer from description'}

Return ONLY the raw Python code. Do not wrap it in markdown block quotes (\`\`\`python). Just the raw code.
`;

      const response = await axios.post('https://integrate.api.nvidia.com/v1/chat/completions', {
        model: 'meta/llama-3.1-70b-instruct',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        top_p: 0.7,
        max_tokens: 2048,
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.NVIDIA_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });
      
      let pyScript = response.data.choices[0].message.content;
      
      // Try to extract from python code block
      const codeBlockMatch = pyScript.match(/```(?:python)?\n([\s\S]*?)```/);
      if (codeBlockMatch) {
        pyScript = codeBlockMatch[1].trim();
      } else {
        pyScript = pyScript.replace(/```python/g, '').replace(/```/g, '').trim();
      }

      // Execute Python script via Judge0 securely
      const judgeResults = await Judge0Service.runSynchronousBatch([{
        source_code: pyScript,
        language_id: 71, // Python 3
        cpu_time_limit: 10 // Give it 10 seconds to generate 1000 testcases
      }]);

      const judgeOutput = judgeResults[0];
      if (judgeOutput.status.id !== 3 && judgeOutput.status.id !== 4) {
        console.error("Judge0 Script Execution Failed:", judgeOutput.stdout);
        const errMsg = judgeOutput.stdout ? judgeOutput.stdout.substring(0, 300) : 'Unknown error';
        return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: `AI Script failed: ${errMsg}` } });
      }

      let testcases = [];
      try {
        testcases = JSON.parse(judgeOutput.stdout.trim());
      } catch (parseErr) {
        console.error("Failed to parse script output as JSON:", judgeOutput.stdout.substring(0, 200));
        return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Generated script did not output valid JSON. Please try again.' } });
      }

      res.json({ testcases: testcases.map((tc: any) => ({ ...tc, isSample: false })) });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') } });
      }
      console.error("ADMIN GENERATE TESTCASES ERROR:", err);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
// trigger restart
