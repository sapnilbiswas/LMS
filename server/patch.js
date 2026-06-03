const fs = require('fs');
const path = '/Users/harsh/project/LMS_Mirai/server/src/controllers/student.ts';
let code = fs.readFileSync(path, 'utf8');

code = code.replace(
  'const [megaQueryResult, recentACs] = await Promise.all([',
  'const startDb = Date.now();\n      const [megaQueryResult, recentACs] = await Promise.all(['
);

code = code.replace(
  ']);\n\n      const mega = (megaQueryResult as any[])[0] || {};',
  ']);\n      console.log(`[Dashboard] Database queries took ${Date.now() - startDb}ms`);\n\n      const mega = (megaQueryResult as any[])[0] || {};'
);

code = code.replace(
  'await redis.setex(cacheKey, 43200, JSON.stringify(responseData));\n      res.json(responseData);',
  'const startRedis = Date.now();\n      await redis.setex(cacheKey, 43200, JSON.stringify(responseData));\n      console.log(`[Dashboard] Redis set took ${Date.now() - startRedis}ms`);\n      res.json(responseData);'
);

code = code.replace(
  'if (cached) {\n        return res.json(JSON.parse(cached));\n      }',
  'if (cached) {\n        console.log(`[Dashboard] Cache HIT for ${userId}`);\n        return res.json(JSON.parse(cached));\n      }\n      console.log(`[Dashboard] Cache MISS for ${userId}`);'
);

fs.writeFileSync(path, code);
