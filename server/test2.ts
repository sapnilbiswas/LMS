import { PlatformSyncService } from './src/services/platformSync';

async function main() {
  try {
    const lc = await PlatformSyncService.fetchLeetCodeStats('harshtri11');
    console.log('LeetCode:', lc.realName);
  } catch(e:any) { console.log('LC error:', e.message); }

  try {
    const cf = await PlatformSyncService.fetchCodeforcesStats('harshkoli1255');
    console.log('Codeforces:', (cf as any).firstName, (cf as any).lastName);
  } catch(e:any) { console.log('CF error:', e.message); }

  process.exit(0);
}
main();
