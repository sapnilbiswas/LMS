import { redis } from './src/config/redis';

async function main() {
  try {
    await redis.flushall();
    console.log('Redis flushed successfully');
  } catch (error: any) {
    console.error("REDIS ERROR:", error.message);
  } finally {
    process.exit(0);
  }
}

main();
