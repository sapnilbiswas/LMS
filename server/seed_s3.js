const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

const s3 = new S3Client({
  endpoint: 'http://localhost:9000',
  region: 'eu-north-1',
  credentials: {
    accessKeyId: 'AKIA3HWBLUBDXLX4QMHM',
    secretAccessKey: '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'
  },
  forcePathStyle: true
});

async function main() {
  const bucket = 'contestplateformbucket';
  
  // Testcase 1
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: 'problems/cmps2i0jq000112tnq3ic9mwu/testcases/1_in.txt',
    Body: '7\n1 2 3 4 5 6 7\n3\n'
  }));
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: 'problems/cmps2i0jq000112tnq3ic9mwu/testcases/1_out.txt',
    Body: '5 6 7 1 2 3 4'
  }));
  
  // Testcase 2
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: 'problems/cmps2i0jq000112tnq3ic9mwu/testcases/2_in.txt',
    Body: '5\n1 2 3 4 5\n2\n'
  }));
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: 'problems/cmps2i0jq000112tnq3ic9mwu/testcases/2_out.txt',
    Body: '4 5 1 2 3'
  }));

  // Testcase 3
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: 'problems/cmps2i0jq000112tnq3ic9mwu/testcases/3_in.txt',
    Body: '3\n1 2 3\n0\n'
  }));
  await s3.send(new PutObjectCommand({
    Bucket: bucket,
    Key: 'problems/cmps2i0jq000112tnq3ic9mwu/testcases/3_out.txt',
    Body: '1 2 3'
  }));

  console.log('Seeded MinIO with testcases');
}
main().catch(console.error);
