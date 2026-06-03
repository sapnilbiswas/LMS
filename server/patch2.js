const fs = require('fs');
const path = '/Users/harsh/project/LMS_Mirai/server/src/controllers/student.ts';
let code = fs.readFileSync(path, 'utf8');

if (!code.includes('const startTotal = Date.now();')) {
  code = code.replace(
    'static async getDashboardStats(req: Request, res: Response) {',
    'static async getDashboardStats(req: Request, res: Response) {\n    const startTotal = Date.now();\n    const logFile = require("fs").createWriteStream("latency.log", {flags: "a"});\n    logFile.write(`[Start] Dashboard request\\n`);'
  );
}

if (!code.includes('logFile.write(`[Redis Get]')) {
  code = code.replace(
    'const cached = await redis.get(cacheKey);',
    'const startRedisGet = Date.now();\n      const cached = await redis.get(cacheKey);\n      logFile.write(`[Redis Get] took ${Date.now() - startRedisGet}ms\\n`);'
  );
}

if (!code.includes('logFile.write(`[Cache HIT]')) {
  code = code.replace(
    'return res.json(JSON.parse(cached));',
    'logFile.write(`[Cache HIT] Total time: ${Date.now() - startTotal}ms\\n`);\n        return res.json(JSON.parse(cached));'
  );
}

if (!code.includes('logFile.write(`[Mega Query]')) {
  code = code.replace(
    'console.log(`[Dashboard] Database queries took ${Date.now() - startDb}ms`);',
    'logFile.write(`[Mega Query] took ${Date.now() - startDb}ms\\n`);'
  );
}

if (!code.includes('logFile.write(`[End]')) {
  code = code.replace(
    'res.json(responseData);',
    'logFile.write(`[End] Total time: ${Date.now() - startTotal}ms\\n`);\n      res.json(responseData);'
  );
}

fs.writeFileSync(path, code);
