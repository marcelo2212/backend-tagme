import { registerAs } from '@nestjs/config';

export default registerAs('minio', () => ({
  endpoint: process.env.MINIO_ENDPOINT,
  port: parseInt(process.env.MINIO_PORT, 10) || 9000,
  publicEndpoint: process.env.MINIO_PUBLIC_ENDPOINT,
  publicPort: parseInt(process.env.MINIO_PUBLIC_PORT, 10) || 9000,
  accessKey: process.env.MINIO_ACCESS_KEY,
  secretKey: process.env.MINIO_SECRET_KEY,
  bucketName: process.env.MINIO_BUCKET_NAME,
}));