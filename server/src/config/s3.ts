import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';

export const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT, // e.g., https://s3.eu-north-1.amazonaws.com
  region: process.env.S3_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
  },
  // forcePathStyle is generally needed for MinIO, but usually false for real AWS S3.
  // AWS S3 handles path style, but virtual-hosted style is preferred. 
  forcePathStyle: process.env.S3_ENDPOINT?.includes('localhost') || process.env.S3_ENDPOINT?.includes('9000'),
});

export const getBucketName = () => process.env.S3_BUCKET || 'lms-storage';

/** Read text from S3 directly without local fallback. */
export async function getS3Text(key: string, bucket?: string): Promise<string> {
  const primaryBucket = bucket || getBucketName();

  const res = await s3.send(new GetObjectCommand({ Bucket: primaryBucket, Key: key }));
  if (res.Body) {
    return res.Body.transformToString();
  }
  
  throw new Error(`Object not found or empty: ${key}`);
}
