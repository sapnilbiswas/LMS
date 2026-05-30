import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import fs from 'fs';
import path from 'path';

const realS3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
  region: process.env.S3_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || 'minio_admin',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || 'minio_password',
  },
  forcePathStyle: true,
});

const STORAGE_DIR = path.join(process.cwd(), 'local_storage');
const LOCAL_FALLBACK_BUCKETS = ['contestplateformbucket', 'lms-storage'];

function readLocalObject(bucket: string, key: string): string | null {
  const filePath = path.join(STORAGE_DIR, bucket, key);
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath, 'utf-8');
}

function writeLocalObject(bucket: string, key: string, body: string | Buffer) {
  const filePath = path.join(STORAGE_DIR, bucket, key);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, body);
}

export const getBucketName = () => process.env.S3_BUCKET || 'lms-storage';

/** Read text from S3 (or local fallback). Tries configured bucket then alternate local buckets. */
export async function getS3Text(key: string, bucket?: string): Promise<string> {
  const primaryBucket = bucket || getBucketName();

  if (process.env.S3_ENDPOINT && process.env.USE_LOCAL_STORAGE !== 'true') {
    try {
      const res = await realS3.send(new GetObjectCommand({ Bucket: primaryBucket, Key: key }));
      if (res.Body) return res.Body.transformToString();
    } catch {
      // fall through to local storage
    }
  }

  const bucketsToTry = [primaryBucket, ...LOCAL_FALLBACK_BUCKETS.filter(b => b !== primaryBucket)];
  for (const b of bucketsToTry) {
    const content = readLocalObject(b, key);
    if (content !== null) return content;
  }

  throw new Error(`Object not found: ${key}`);
}

export const s3 = {
  async send(command: any) {
    try {
      if (!process.env.S3_ENDPOINT || process.env.USE_LOCAL_STORAGE === 'true') {
        throw new Error('S3 bypassed via env configuration');
      }
      return await realS3.send(command);
    } catch (err) {
      const bucket = command.input.Bucket || getBucketName();
      const key = command.input.Key;

      if (command instanceof PutObjectCommand) {
        writeLocalObject(bucket, key, command.input.Body);
        return { $metadata: { httpStatusCode: 200 } };
      }

      if (command instanceof GetObjectCommand) {
        const bucketsToTry = [bucket, ...LOCAL_FALLBACK_BUCKETS.filter(b => b !== bucket)];
        for (const b of bucketsToTry) {
          const content = readLocalObject(b, key);
          if (content !== null) {
            return {
              Body: {
                transformToString: async () => content,
                transformToByteArray: async () => new Uint8Array(Buffer.from(content)),
              }
            };
          }
        }
        throw new Error(`Local object not found: ${key}`);
      }
      throw err;
    }
  }
} as any;
