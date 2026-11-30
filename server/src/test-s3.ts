import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getBucketName } from './config/s3';
import * as dotenv from 'dotenv';
dotenv.config();

async function main() {
  const bucket = getBucketName();
  console.log("Bucket:", bucket);
  
  const s3 = new S3Client({
    region: process.env.S3_REGION || 'ap-southeast-2',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
    }
  });

  try {
    const res = await s3.send(new PutObjectCommand({
      Bucket: bucket,
      Key: 'test/test.txt',
      Body: 'hello world'
    }));
    console.log("Uploaded successfully!", res);
  } catch (err) {
    console.error("Upload failed", err);
  }
}
main();
