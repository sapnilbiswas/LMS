import * as fs from 'fs';
const schema = fs.readFileSync('server/prisma/schema.prisma', 'utf8');
console.log(schema.substring(0, 3000));
