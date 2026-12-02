import { Difficulty, ProblemVisibility } from '@prisma/client';
import { s3, getBucketName } from '../config/s3';
import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import crypto from 'crypto';

const S3_BATCH_CONCURRENCY = 10;

/**
 * Runs async work across items with bounded concurrency to avoid sequential
 * network waterfalls while preventing socket exhaustion on large testcase sets.
 */
async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await fn(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

export class ProblemService {
  static async createProblem(prisma: any, createdById: string, collegeId: string | null, data: {
    title: string;
    statementMd: string;
    difficulty: Difficulty;
    tags: string[];
    cpuTimeLimit?: number;
    memoryLimit?: number;
    constraints?: string | null;
    inputFormat?: string | null;
    outputFormat?: string | null;
    explanation?: string | null;
    url?: string | null;
  }) {
    const existing = await prisma.problem.findFirst({ where: { title: data.title } });
    if (existing) {
      throw new Error('A problem with this title already exists');
    }

    const slug = `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(4).toString('hex')}`;
    
    // Uses the injected prisma which is tenantScoped to either a specific college or unscoped for SUPER_ADMIN
    return prisma.problem.create({
      data: {
        ...data,
        slug,
        createdById,
        collegeId,
        visibility: data.url ? 'PUBLIC' : 'DRAFT'
      }
    });
  }

  static async listProblems(prisma: any, filters: { status?: ProblemVisibility; tag?: string; q?: string; difficulty?: Difficulty }, page: number = 1, limit: number = 20) {
    const where: any = {};
    if (filters.status) where.visibility = filters.status;
    if (filters.difficulty) where.difficulty = filters.difficulty;
    if (filters.tag) where.tags = { has: filters.tag };
    if (filters.q) {
      const qNum = parseInt(filters.q, 10);
      if (!isNaN(qNum)) {
        where.OR = [
          { displayId: qNum },
          { title: { contains: filters.q, mode: 'insensitive' } }
        ];
      } else {
        where.title = { contains: filters.q, mode: 'insensitive' };
      }
    }
    
    const skip = (page - 1) * limit;
    
    // Note: tenantScopedPrisma handles the collegeId and includeGlobal automatically
    const [data, total] = await Promise.all([
      prisma.problem.findMany({ 
        where, 
        orderBy: { displayId: 'asc' },
        skip,
        take: limit
      }),
      prisma.problem.count({ where })
    ]);
    
    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  static async getProblem(prisma: any, id: string) {
    const problem = await prisma.problem.findUnique({
      where: { id },
      include: { testcases: { orderBy: { ordering: 'asc' } } }
    });
    if (!problem) throw new Error('Problem not found');

    const bucket = getBucketName();
    if (problem.testcases && problem.testcases.length > 0) {
      await mapWithConcurrency(problem.testcases, S3_BATCH_CONCURRENCY, async (tc: any) => {
        try {
          const [inRes, outRes] = await Promise.all([
            s3.send(new GetObjectCommand({ Bucket: bucket, Key: tc.inputKey })),
            s3.send(new GetObjectCommand({ Bucket: bucket, Key: tc.outputKey })),
          ]);
          const [input, output] = await Promise.all([
            inRes.Body?.transformToString(),
            outRes.Body?.transformToString(),
          ]);
          tc.input = input;
          tc.output = output;
        } catch (err) {
          console.error(`Failed to fetch testcase ${tc.id} from S3`, err);
        }
      });
    }

    return problem;
  }

  static async updateProblem(prisma: any, id: string, data: any) {
    return prisma.problem.update({
      where: { id },
      data
    });
  }

  static async uploadTestcases(prisma: any, problemId: string, files: any[]) {
    // Basic array of cases since multipart JSON is complex to parse via purely Multer,
    // assuming here we get inputX.txt and outputX.txt.
    // In a real zip upload scenario, we'd use adm-zip to extract in memory and upload.
    // For simplicity, we expect JSON payload `{cases: [{input: "1 2", output: "3", isSample: true}]}` handled by the controller, 
    // and this service will take the extracted string data and upload to S3.
    throw new Error('Not implemented for file arrays directly. Use uploadTestcasesFromJson instead.');
  }

  static async uploadTestcasesFromJson(prisma: any, problemId: string, cases: { input: string; output: string; isSample?: boolean }[]) {
    // 1. Verify problem exists and user owns it (prisma will enforce tenant scope)
    const problem = await prisma.problem.findUnique({ where: { id: problemId } });
    if (!problem) throw new Error('Problem not found');

    // 2. Delete existing testcases in DB
    await prisma.testcase.deleteMany({ where: { problemId } });

    // 3. Upload new cases to S3 concurrently and batch-insert rows to DB
    if (cases.length === 0) return 0;

    const bucket = getBucketName();
    const testcaseRows = await mapWithConcurrency(cases, S3_BATCH_CONCURRENCY, async (tc, idx) => {
      const ordering = idx + 1;
      const inputKey = `problems/${problemId}/testcases/${ordering}_in.txt`;
      const outputKey = `problems/${problemId}/testcases/${ordering}_out.txt`;

      await Promise.all([
        s3.send(new PutObjectCommand({ Bucket: bucket, Key: inputKey, Body: tc.input })),
        s3.send(new PutObjectCommand({ Bucket: bucket, Key: outputKey, Body: tc.output })),
      ]);

      return {
        problemId,
        inputKey,
        outputKey,
        isSample: tc.isSample || false,
        ordering,
      };
    });

    await prisma.testcase.createMany({ data: testcaseRows });

    return testcaseRows.length;
  }

  static async validateProblem(prisma: any, id: string) {
    const problem = await prisma.problem.findUnique({ where: { id }, include: { testcases: true } });
    if (!problem) throw new Error('Problem not found');
    if (problem.testcases.length === 0) throw new Error('Cannot validate problem without testcases');
    
    return prisma.problem.update({
      where: { id },
      data: { visibility: 'READY' }
    });
  }

  static async publishProblem(prisma: any, id: string, scheduleAt?: Date) {
    // publish to practice
    return prisma.problem.update({
      where: { id },
      data: { 
        visibility: 'PUBLIC',
        publishedAt: scheduleAt || new Date()
      }
    });
  }

  static async unpublishProblem(prisma: any, id: string) {
    return prisma.problem.update({
      where: { id },
      data: { 
        visibility: 'DRAFT',
        publishedAt: null
      }
    });
  }
  
  static async archiveProblem(prisma: any, id: string) {
    return prisma.problem.update({
      where: { id },
      data: { visibility: 'ARCHIVED' }
    });
  }

  static async deleteProblem(prisma: any, id: string, userId: string, role: string) {
    const problem = await prisma.problem.findUnique({ where: { id } });
    if (!problem) throw new Error('Problem not found');
    
    // Only SUPER_ADMIN or the original creator can delete the problem
    if (role !== 'SUPER_ADMIN' && problem.createdById !== userId) {
      throw new Error('You can only delete problems you created');
    }
    
    return prisma.problem.delete({ where: { id } });
  }
}
