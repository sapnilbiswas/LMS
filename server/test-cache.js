const { redis } = require('./src/config/redis');
async function main() {
  const keys = await redis.keys('problems:global:*');
  console.log('Keys:', keys);
  for (const key of keys) {
    const val = await redis.get(key);
    console.log(key, val.substring(0, 100) + '...');
  }
  process.exit(0);
}
main();
