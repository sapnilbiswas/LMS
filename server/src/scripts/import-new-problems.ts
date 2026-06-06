import fs from 'fs';
import path from 'path';
import { PrismaClient, Difficulty } from '@prisma/client';
import AdmZip from 'adm-zip';
import { ProblemService } from '../services/problem';

const prisma = new PrismaClient();

async function main() {
  const mdPath = path.join(__dirname, '../../scratch/testcases_tmp/AlgoNexus-New-Problems-31-40.md');
  const tmpDir = path.join(__dirname, '../../scratch/testcases_tmp');

  if (!fs.existsSync(mdPath)) {
    console.error('Markdown file not found:', mdPath);
    process.exit(1);
  }

  const superAdmin = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN' }
  });

  if (!superAdmin) {
    console.error('SUPER_ADMIN user not found.');
    process.exit(1);
  }

  const mdContent = fs.readFileSync(mdPath, 'utf-8');
  
  // Split the file by horizontal rule `---` or `## `
  const blocks = mdContent.split('\n---\n').map(b => b.trim()).filter(b => b.length > 0 && b.startsWith('## '));

  for (const block of blocks) {
    const lines = block.split('\n');
    let titleLine = lines.find(l => l.startsWith('## '));
    if (!titleLine) continue;

    // e.g., "## 31. Prefix Sum Range Query"
    const titleMatch = titleLine.match(/##\s*\d+\.\s*(.+)/);
    if (!titleMatch) continue;
    let title = titleMatch[1].trim();

    const diffLine = lines.find(l => l.includes('Difficulty:'));
    let difficulty = 'EASY' as Difficulty;
    if (diffLine) {
      const match = diffLine.match(/Difficulty:\*\*\s*([A-Za-z]+)/) || diffLine.match(/Difficulty:\s*\*\*\s*([A-Za-z]+)/);
      if (match) difficulty = match[1].trim().toUpperCase() as Difficulty;
    }

    const tagsLine = lines.find(l => l.includes('Tags:'));
    let tags: string[] = [];
    if (tagsLine) {
      const match = tagsLine.match(/Tags:\*\*\s*(.+)/) || tagsLine.match(/Tags:\s*\*\*\s*(.+)/);
      if (match) {
        tags = match[1].split(',').map(t => t.trim());
      }
    }

    const tcLine = lines.find(l => l.includes('Test cases:'));
    const tcZipNameMatch = tcLine?.match(/`([^`]+)`/);
    const tcZipName = tcZipNameMatch ? tcZipNameMatch[1] : null;

    // The markdown content inside ```markdown ... ```
    const mdBlockStart = lines.findIndex(l => l.startsWith('```markdown'));
    const mdBlockEnd = lines.findIndex((l, i) => i > mdBlockStart && l.startsWith('```'));
    
    let statementMd = '';
    if (mdBlockStart !== -1 && mdBlockEnd !== -1) {
      statementMd = lines.slice(mdBlockStart + 1, mdBlockEnd).join('\n');
    }

    console.log(`Processing problem: ${title} | Diff: ${difficulty} | Tags: ${tags.join(', ')}`);
    
    let problem: any = null;
    
    try {
      problem = await ProblemService.createProblem(
        prisma,
        superAdmin.id,
        null, // Global problem
        {
          title,
          statementMd,
          difficulty,
          tags,
          cpuTimeLimit: 2,
          memoryLimit: 256000
        }
      );
    } catch (e: any) {
      if (e.message.includes('already exists')) {
         console.log(`⚠️ Problem "${title}" exists, appending " 2" and retrying...`);
         title = title + ' 2';
         problem = await ProblemService.createProblem(
          prisma,
          superAdmin.id,
          null, // Global problem
          {
            title,
            statementMd,
            difficulty,
            tags,
            cpuTimeLimit: 2,
            memoryLimit: 256000
          }
        );
      } else {
        throw e;
      }
    }

    console.log(`✅ Created problem in DB: ${problem.id}`);

    // 2. Upload testcases if zip exists
    if (tcZipName) {
      const zipPath = path.join(tmpDir, tcZipName);
      if (fs.existsSync(zipPath)) {
        const zip = new AdmZip(zipPath);
        const zipEntries = zip.getEntries();
        
        const casesMap = new Map<string, { in?: string, out?: string }>();

        for (const entry of zipEntries) {
          if (entry.isDirectory) continue;
          
          const entryName = entry.entryName; // e.g. "in/01.txt", "out/01.txt"
          const match = entryName.match(/^(in|out)\/(.+)$/);
          if (match) {
            const type = match[1]; // 'in' or 'out'
            const name = match[2]; // '01.txt'
            
            if (!casesMap.has(name)) {
              casesMap.set(name, {});
            }
            const caseObj = casesMap.get(name)!;
            if (type === 'in') caseObj.in = entry.getData().toString('utf-8');
            if (type === 'out') caseObj.out = entry.getData().toString('utf-8');
          }
        }

        const cases = Array.from(casesMap.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([name, data]) => ({
            input: data.in || '',
            output: data.out || '',
            isSample: name === '01.txt' || name === '1_in.txt'
          }))
          .filter(c => c.input && c.output);

        if (cases.length > 0) {
          const count = await ProblemService.uploadTestcasesFromJson(prisma, problem.id, cases);
          console.log(`✅ Uploaded ${count} test cases for ${title}`);
        } else {
          console.warn(`⚠️ No test cases found in zip ${tcZipName}`);
        }
      } else {
        console.warn(`⚠️ Zip file not found: ${zipPath}`);
      }
    }

    // 3. Make problem PUBLIC
    await ProblemService.publishProblem(prisma, problem.id);
    console.log(`✅ Published problem: ${title}`);

  }

  console.log('🎉 Done importing new problems.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
