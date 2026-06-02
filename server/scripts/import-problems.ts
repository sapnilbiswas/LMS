import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';
import { ProblemService } from '../src/services/problem';

const prisma = new PrismaClient();

async function main() {
  const superAdmin = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
  if (!superAdmin) throw new Error("No SUPER_ADMIN found in DB");

  const mdPath = '/Users/harshkoli/Downloads/AlgoNexus-30-Problems-FULL.md';
  const testcasesDir = '/Users/harshkoli/Mirai_LMS/scratch/testcases';

  const mdContent = fs.readFileSync(mdPath, 'utf8');
  const blocks = mdContent.split('---').slice(1);
  
  for (const block of blocks) {
    if (!block.trim()) continue;
    
    const titleMatch = block.match(/## \d+\.\s+(.+)/);
    if (!titleMatch) continue;
    const title = titleMatch[1].trim();

    const diffMatch = block.match(/\*\*Difficulty:\*\*\s+(EASY|MEDIUM|HARD)/i);
    const difficulty = diffMatch ? diffMatch[1].toUpperCase() : 'MEDIUM';

    const tagsMatch = block.match(/\*\*Tags:\*\*\s+(.+)/);
    const tags = tagsMatch ? tagsMatch[1].split(',').map(t => t.trim()) : [];

    const zipMatch = block.match(/\*\*Test cases:\*\*\s+`([^`]+)`/);
    const zipFilename = zipMatch ? zipMatch[1] : '';

    const descMatch = block.match(/```markdown\n([\s\S]+?)\n```/);
    const statementMd = descMatch ? descMatch[1].trim() : '';

    if (!statementMd) continue;

    console.log(`Processing problem: ${title}...`);

    try {
      // 1. Find or Create DB Record
      let problem = await prisma.problem.findFirst({ where: { title } });
      
      if (!problem) {
        const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomBytes(4).toString('hex')}`;
        problem = await prisma.problem.create({
          data: {
            title,
            statementMd,
            difficulty: difficulty as any,
            tags,
            slug,
            createdById: superAdmin.id,
            visibility: 'DRAFT'
          }
        });
      } else {
        // Update statement MD just in case
        await prisma.problem.update({
          where: { id: problem.id },
          data: { statementMd, difficulty: difficulty as any, tags }
        });
      }

      // 2. Unzip and extract testcases
      if (zipFilename) {
        const zipPath = path.join(testcasesDir, zipFilename);
        const extractDir = path.join(testcasesDir, zipFilename.replace('.zip', ''));
        
        if (fs.existsSync(zipPath)) {
          fs.mkdirSync(extractDir, { recursive: true });
          execSync(`unzip -o -q "${zipPath}" -d "${extractDir}"`);
          
          const inDir = path.join(extractDir, 'in');
          const outDir = path.join(extractDir, 'out');
          
          if (fs.existsSync(inDir) && fs.existsSync(outDir)) {
            const inFiles = fs.readdirSync(inDir).filter(f => !f.startsWith('.')).sort();
            const cases: any[] = [];
            
            for (let i = 0; i < inFiles.length; i++) {
              const file = inFiles[i];
              const inContent = fs.readFileSync(path.join(inDir, file), 'utf8');
              const outPath = path.join(outDir, file);
              let outContent = '';
              if (fs.existsSync(outPath)) {
                outContent = fs.readFileSync(outPath, 'utf8');
              }
              cases.push({
                input: inContent,
                output: outContent,
                isSample: i < 2 // First 2 cases are samples
              });
            }

            if (cases.length > 0) {
              console.log(`  Uploading ${cases.length} testcases to S3...`);
              await ProblemService.uploadTestcasesFromJson(prisma, problem.id, cases);
              
              console.log(`  Validating & Publishing...`);
              await ProblemService.validateProblem(prisma, problem.id);
              await ProblemService.publishProblem(prisma, problem.id);
              console.log(`  SUCCESS: Published ${title}`);
            }
          }
        } else {
          console.log(`  WARNING: Zip file not found: ${zipPath}`);
        }
      }
    } catch (e: any) {
      console.log(`  ERROR processing ${title}: ${e.message}`);
    }
  }

  console.log("Done processing all 30 problems!");
}

main().catch(console.error).finally(() => prisma.$disconnect());
