const { PrismaClient } = require('@prisma/client');
require('dotenv').config();
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DIRECT_URL || "postgresql://postgres.hgywrfjhzkfzpvvdbqsx:syed_sir_the_ultimate_coder@aws-1-ap-northeast-2.pooler.supabase.com:5432/postgres?sslmode=require"
    }
  }
});

async function run() {
  try {
    console.log("Applying migrations manually via Prisma $executeRawUnsafe...");
    await prisma.$executeRawUnsafe(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "leetcodeUsername" TEXT;`);
    await prisma.$executeRawUnsafe(`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "codeforcesHandle" TEXT;`);
    console.log("Added columns to User table.");
    
    await prisma.$executeRawUnsafe(`DO $$ BEGIN CREATE TYPE "ExternalPlatform" AS ENUM ('LEETCODE', 'CODEFORCES'); EXCEPTION WHEN duplicate_object THEN null; END $$;`);
    
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "ExternalProfile" (
        "id" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "platform" "ExternalPlatform" NOT NULL,
        "username" TEXT NOT NULL,
        "syncedAt" TIMESTAMP(3),
        "rating" INTEGER,
        "maxRating" INTEGER,
        "rank" TEXT,
        "problemsSolved" INTEGER,
        "easySolved" INTEGER,
        "mediumSolved" INTEGER,
        "hardSolved" INTEGER,
        "contestCount" INTEGER,
        "avatarUrl" TEXT,
        "country" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL,
        CONSTRAINT "ExternalProfile_pkey" PRIMARY KEY ("id")
      );
    `);
    
    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        ALTER TABLE "ExternalProfile" ADD CONSTRAINT "ExternalProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "ExternalProfile_platform_username_key" ON "ExternalProfile"("platform", "username");`);
    await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "ExternalProfile_userId_platform_key" ON "ExternalProfile"("userId", "platform");`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "ExternalProfile_userId_idx" ON "ExternalProfile"("userId");`);
    
    console.log("Migration complete!");
  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}
run();
