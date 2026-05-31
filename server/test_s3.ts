import dotenv from 'dotenv';
dotenv.config();
import { s3 } from './src/config/s3';
import { PutObjectCommand } from '@aws-sdk/client-s3';

async function testS3() {
  console.log("TESTING S3 CONNECTION WITH:");
  console.log("ENDPOINT:", process.env.S3_ENDPOINT);
  try {
    const res = await s3.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET || 'contestplateformbucket',
      Key: 'test/upload.txt',
      Body: 'Hello World'
    }));
    console.log("UPLOAD SUCCESS:", res);
  } catch (err) {
    console.error("EXPECTED ERROR OR S3 ERROR:", err);
  }
}

testS3();
