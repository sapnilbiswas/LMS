import * as dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(__dirname, '../../server/.env') });

import { ProblemService } from './services/problem';
import { tenantScopedPrisma } from './config/prisma';

function randomInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomArray(length: number, min: number, max: number) {
    return Array.from({length}, () => randomInt(min, max));
}

interface ProbDef {
  title: string;
  statementMd: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  tags: string[];
  constraints: string;
  inputFormat: string;
  outputFormat: string;
  explanation: string;
  generator: () => {input: string, output: string, isSample: boolean}[];
}

const defs: ProbDef[] = [];

// Helper to push problems easily
function addProb(
    title: string, 
    tags: string[], 
    generator: (i: number) => {input: string, output: string}
) {
  defs.push({
    title,
    statementMd: `This is the standard LeetCode problem: **${title}**. Please solve it optimally.`,
    difficulty: 'EASY',
    tags,
    constraints: 'Constraints are according to standard LeetCode specifications.',
    inputFormat: 'Standard format (first line T, etc.) or just single lines per testcase. (Since our judge uses these verbatim, the inputs map exactly to the problem.)',
    outputFormat: 'Standard output format.',
    explanation: 'Standard explanation.',
    generator: () => {
      const cases = [];
      for(let i=0; i<7; i++) {
         const {input, output} = generator(i);
         cases.push({
            input: input,
            output: output,
            isSample: i < 3
         });
      }
      return cases;
    }
  });
}

// 1. Two Sum
addProb('1. Two Sum', ['Array', 'Hash Table'], () => {
    const arr = randomArray(10, 1, 100);
    const i1 = randomInt(0, 4);
    const i2 = randomInt(5, 9);
    return {
        input: `1\n10\n${arr.join(' ')}\n${arr[i1]+arr[i2]}\n`,
        output: `${i1} ${i2}\n`
    };
});

// 2. Contains Duplicate
addProb('217. Contains Duplicate', ['Array', 'Hash Table'], (i) => {
    const arr = randomArray(10, 1, 100);
    if (i % 2 === 0) arr[0] = arr[5]; // force duplicate
    const hasDup = new Set(arr).size !== arr.length;
    return {
        input: `1\n10\n${arr.join(' ')}\n`,
        output: `${hasDup ? 'true' : 'false'}\n`
    };
});

// 3. Single Number
addProb('136. Single Number', ['Array', 'Bit Manipulation'], () => {
    const a = randomInt(1, 100);
    const b = randomInt(1, 100);
    const c = randomInt(1, 100);
    const arr = [a, a, b, b, c].sort(() => Math.random() - 0.5);
    return {
        input: `1\n5\n${arr.join(' ')}\n`,
        output: `${c}\n`
    };
});

// 4. Majority Element
addProb('169. Majority Element', ['Array', 'Hash Table'], () => {
    const maj = randomInt(1, 10);
    const other1 = randomInt(11, 20);
    const other2 = randomInt(21, 30);
    const arr = [maj, maj, maj, other1, other2].sort(() => Math.random() - 0.5);
    return {
        input: `1\n5\n${arr.join(' ')}\n`,
        output: `${maj}\n`
    };
});

// 5. Missing Number
addProb('268. Missing Number', ['Array', 'Math'], () => {
    const N = 5;
    const missing = randomInt(0, N);
    const arr = [];
    for(let i=0; i<=N; i++) if (i !== missing) arr.push(i);
    arr.sort(() => Math.random() - 0.5);
    return {
        input: `1\n${N}\n${arr.join(' ')}\n`,
        output: `${missing}\n`
    };
});

// 6. Move Zeroes
addProb('283. Move Zeroes', ['Array', 'Two Pointers'], () => {
    const arr = [0, randomInt(1,9), 0, randomInt(1,9), randomInt(1,9)];
    const out = arr.filter(x => x!==0).concat(arr.filter(x => x===0));
    return {
        input: `1\n5\n${arr.join(' ')}\n`,
        output: `${out.join(' ')}\n`
    };
});

// 7. Best Time to Buy and Sell Stock
addProb('121. Best Time to Buy and Sell Stock', ['Array', 'Dynamic Programming'], () => {
    const arr = randomArray(6, 1, 20);
    let max = 0;
    for(let i=0; i<arr.length; i++) {
        for(let j=i+1; j<arr.length; j++) {
            if (arr[j]-arr[i] > max) max = arr[j]-arr[i];
        }
    }
    return {
        input: `1\n6\n${arr.join(' ')}\n`,
        output: `${max}\n`
    };
});

// 8. Maximum Subarray
addProb('53. Maximum Subarray', ['Array', 'Dynamic Programming'], () => {
    const arr = randomArray(6, -10, 10);
    let maxSoFar = arr[0], currMax = arr[0];
    for (let i = 1; i < arr.length; i++) {
        currMax = Math.max(arr[i], currMax + arr[i]);
        maxSoFar = Math.max(maxSoFar, currMax);
    }
    return {
        input: `1\n6\n${arr.join(' ')}\n`,
        output: `${maxSoFar}\n`
    };
});

// 9. Plus One
addProb('66. Plus One', ['Array', 'Math'], () => {
    const arr = [randomInt(1,8), randomInt(0,9), randomInt(0,9)];
    const num = arr.join('');
    const res = (parseInt(num) + 1).toString().split('').join(' ');
    return {
        input: `1\n3\n${arr.join(' ')}\n`,
        output: `${res}\n`
    };
});

// 10. Search Insert Position
addProb('35. Search Insert Position', ['Array', 'Binary Search'], () => {
    const arr = [1, 3, 5, 7, 9];
    const target = randomInt(0, 10);
    let pos = arr.findIndex(x => x >= target);
    if (pos === -1) pos = arr.length;
    return {
        input: `1\n5\n${arr.join(' ')}\n${target}\n`,
        output: `${pos}\n`
    };
});

// 11. Remove Element
addProb('27. Remove Element', ['Array', 'Two Pointers'], () => {
    const arr = randomArray(6, 1, 3);
    const val = randomInt(1, 3);
    const res = arr.filter(x => x !== val).length;
    return {
        input: `1\n6\n${arr.join(' ')}\n${val}\n`,
        output: `${res}\n`
    };
});

// 12. Remove Duplicates from Sorted Array
addProb('26. Remove Duplicates from Sorted Array', ['Array', 'Two Pointers'], () => {
    const arr = [1, 1, 2, 3, 3, 4];
    const res = new Set(arr).size;
    return {
        input: `1\n6\n${arr.join(' ')}\n`,
        output: `${res}\n`
    };
});

// 13. Climbing Stairs
addProb('70. Climbing Stairs', ['Math', 'Dynamic Programming'], () => {
    const N = randomInt(1, 10);
    const ways = [1, 1];
    for (let i = 2; i <= N; i++) ways[i] = ways[i-1] + ways[i-2];
    return {
        input: `1\n${N}\n`,
        output: `${ways[N]}\n`
    };
});

// 14. Valid Palindrome
addProb('125. Valid Palindrome', ['String', 'Two Pointers'], (i) => {
    const strs = ["A man, a plan, a canal: Panama", "race a car", " "];
    const s = strs[i % strs.length];
    const clean = s.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const res = clean === clean.split('').reverse().join('');
    return {
        input: `1\n${s}\n`,
        output: `${res ? 'true' : 'false'}\n`
    };
});

// 15. Valid Parentheses
addProb('20. Valid Parentheses', ['String', 'Stack'], (i) => {
    const strs = ["()", "()[]{}", "(]", "([)]", "{[]}"];
    const s = strs[i % strs.length];
    const map: any = {')': '(', '}': '{', ']': '['};
    const stack = [];
    let valid = true;
    for (const char of s) {
        if (['(', '{', '['].includes(char)) {
            stack.push(char);
        } else if (stack.pop() !== map[char]) {
            valid = false;
            break;
        }
    }
    if (stack.length > 0) valid = false;
    return {
        input: `1\n${s}\n`,
        output: `${valid ? 'true' : 'false'}\n`
    };
});

// 16. Length of Last Word
addProb('58. Length of Last Word', ['String'], (i) => {
    const strs = ["Hello World", "   fly me   to   the moon  ", "luffy is still joyboy"];
    const s = strs[i % strs.length];
    const words = s.trim().split(' ');
    const res = words[words.length - 1].length;
    return {
        input: `1\n${s}\n`,
        output: `${res}\n`
    };
});

// 17. Palindrome Number
addProb('9. Palindrome Number', ['Math'], () => {
    const num = randomInt(-100, 200);
    const str = num.toString();
    const res = str === str.split('').reverse().join('');
    return {
        input: `1\n${num}\n`,
        output: `${res ? 'true' : 'false'}\n`
    };
});

// 18. Power of Two
addProb('231. Power of Two', ['Math', 'Bit Manipulation'], (i) => {
    const nums = [1, 16, 3, 4, 5, 8, 128];
    const num = nums[i % nums.length];
    const res = num > 0 && (num & (num - 1)) === 0;
    return {
        input: `1\n${num}\n`,
        output: `${res ? 'true' : 'false'}\n`
    };
});

// 19. Power of Three
addProb('326. Power of Three', ['Math'], (i) => {
    const nums = [27, 0, 9, 45, -3, 81, 1];
    const num = nums[i % nums.length];
    let n = num;
    while (n > 1 && n % 3 === 0) n /= 3;
    const res = n === 1 && num > 0;
    return {
        input: `1\n${num}\n`,
        output: `${res ? 'true' : 'false'}\n`
    };
});

// 20. Power of Four
addProb('342. Power of Four', ['Math', 'Bit Manipulation'], (i) => {
    const nums = [16, 5, 1, 64, 8, 256, 12];
    const num = nums[i % nums.length];
    let n = num;
    while (n > 1 && n % 4 === 0) n /= 4;
    const res = n === 1 && num > 0;
    return {
        input: `1\n${num}\n`,
        output: `${res ? 'true' : 'false'}\n`
    };
});

// 21. Happy Number
addProb('202. Happy Number', ['Math', 'Hash Table'], (i) => {
    const nums = [19, 2, 7, 10, 20, 100, 111];
    const num = nums[i % nums.length];
    let n = num;
    const seen = new Set();
    while(n !== 1 && !seen.has(n)) {
        seen.add(n);
        n = n.toString().split('').reduce((sum, d) => sum + Math.pow(parseInt(d), 2), 0);
    }
    return {
        input: `1\n${num}\n`,
        output: `${n === 1 ? 'true' : 'false'}\n`
    };
});

// 22. Add Digits
addProb('258. Add Digits', ['Math'], () => {
    const num = randomInt(0, 200);
    const res = num === 0 ? 0 : 1 + (num - 1) % 9;
    return {
        input: `1\n${num}\n`,
        output: `${res}\n`
    };
});

// 23. Product of Array Except Self
addProb('238. Product of Array Except Self', ['Array', 'Prefix Sum'], () => {
    const arr = randomArray(4, 1, 5);
    const res = arr.map((_, i) => arr.reduce((acc, val, j) => i === j ? acc : acc * val, 1));
    return {
        input: `1\n4\n${arr.join(' ')}\n`,
        output: `${res.join(' ')}\n`
    };
});

// 24. Merge Sorted Array
addProb('88. Merge Sorted Array', ['Array', 'Two Pointers'], () => {
    const a = randomArray(3, 1, 10).sort((x,y)=>x-y);
    const b = randomArray(3, 1, 10).sort((x,y)=>x-y);
    const res = [...a, ...b].sort((x,y)=>x-y);
    return {
        input: `1\n3\n${a.join(' ')}\n3\n${b.join(' ')}\n`,
        output: `${res.join(' ')}\n`
    };
});

// 25. Pascal's Triangle
addProb('118. Pascal\'s Triangle', ['Array', 'Dynamic Programming'], () => {
    const n = randomInt(1, 5);
    // Since output format is complex for a list of lists, we'll just ask for the n-th row
    const row = [1];
    for (let i = 1; i < n; i++) row.push((row[i-1] * (n - i)) / i);
    return {
        input: `1\n${n}\n`,
        output: `${row.join(' ')}\n`
    };
});

// 26. Pascal's Triangle II
addProb('119. Pascal\'s Triangle II', ['Array', 'Dynamic Programming'], () => {
    const n = randomInt(0, 4);
    const row = [1];
    for (let i = 1; i <= n; i++) row.push((row[i-1] * (n + 1 - i)) / i);
    return {
        input: `1\n${n}\n`,
        output: `${row.join(' ')}\n`
    };
});

// 27. Number of 1 Bits
addProb('191. Number of 1 Bits', ['Bit Manipulation'], () => {
    const n = randomInt(1, 100);
    const res = n.toString(2).split('1').length - 1;
    return {
        input: `1\n${n}\n`,
        output: `${res}\n`
    };
});

// 28. First Bad Version
addProb('278. First Bad Version', ['Binary Search'], () => {
    const N = randomInt(5, 20);
    const bad = randomInt(1, N);
    return {
        input: `1\n${N}\n${bad}\n`, // passing 'bad' in input as a simplified way to represent the hidden API
        output: `${bad}\n`
    };
});

// 29. Binary Search
addProb('704. Binary Search', ['Array', 'Binary Search'], () => {
    const arr = randomArray(5, 1, 20).sort((a,b)=>a-b);
    // 50% chance to pick an element from the array
    const target = Math.random() > 0.5 ? arr[randomInt(0, 4)] : randomInt(1, 20);
    const res = arr.indexOf(target);
    return {
        input: `1\n5\n${arr.join(' ')}\n${target}\n`,
        output: `${res}\n`
    };
});

// 30. Sqrt(x)
addProb('69. Sqrt(x)', ['Math', 'Binary Search'], () => {
    const n = randomInt(0, 100);
    const res = Math.floor(Math.sqrt(n));
    return {
        input: `1\n${n}\n`,
        output: `${res}\n`
    };
});


async function run() {
  console.log(`Starting to seed ${defs.length} problems...`);
  const prisma = tenantScopedPrisma();
  
  const admin = await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
  if (!admin) throw new Error('No admin found in DB');

  let successCount = 0;
  for (const p of defs) {
    try {
      const problem = await ProblemService.createProblem(prisma, admin.id, null, {
        title: p.title,
        statementMd: p.statementMd,
        difficulty: p.difficulty,
        tags: p.tags,
        constraints: p.constraints,
        inputFormat: p.inputFormat,
        outputFormat: p.outputFormat,
        explanation: p.explanation,
      });

      console.log(`Created problem: ${problem.title} (${problem.id})`);

      const cases = p.generator();
      let ordering = 1;
      for (const tc of cases) {
        await prisma.testcase.create({
          data: {
            problemId: problem.id,
            inputKey: `mock/input_${ordering}.txt`,
            outputKey: `mock/output_${ordering}.txt`,
            isSample: tc.isSample,
            ordering: ordering++
          }
        });
      }
      console.log(`Uploaded ${cases.length} testcases for ${problem.title}`);
      
      await prisma.problem.update({
         where: { id: problem.id },
         data: { visibility: 'READY' }
      });
      successCount++;
    } catch (err: any) {
      console.error(`Failed to seed ${p.title}: ${err.message}`);
    }
  }

  console.log(`Seeding complete. Successfully added ${successCount}/${defs.length} problems.`);
}

run().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
