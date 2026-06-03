import { prisma } from './src/config/prisma';
async function main() {
  try {
    const idValue: any = "undefined";
    await prisma.contest.findUnique({ where: { id: idValue } });
    console.log("String 'undefined' worked.");
  } catch (e: any) {
    console.log("String 'undefined' failed:", e.message);
  }

  try {
    const idValue: any = undefined;
    await prisma.contest.findUnique({ where: { id: idValue } });
    console.log("JS undefined worked.");
  } catch (e: any) {
    console.log("JS undefined failed:", e.message);
  }
}
main().finally(() => prisma.$disconnect());
