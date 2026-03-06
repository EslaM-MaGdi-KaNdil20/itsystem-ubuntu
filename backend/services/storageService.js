/**
 * Storage Service — abstraction over local filesystem and S3/MinIO.
 * 
 * Set STORAGE_TYPE=s3 in .env to use S3/MinIO.
 * Default: 'local' (files stored in backend/uploads/).
 * 
 * S3 env vars: S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY, S3_REGION
 */

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const STORAGE_TYPE = process.env.STORAGE_TYPE || 'local';
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

let s3Client = null;
let s3Bucket = null;

// Lazy-init S3 client only when needed
function getS3() {
  if (s3Client) return s3Client;

  // Dynamic require — only loaded if STORAGE_TYPE=s3
  const { S3Client } = require('@aws-sdk/client-s3');
  s3Bucket = process.env.S3_BUCKET || 'itsys';
  s3Client = new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION || 'us-east-1',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY,
      secretAccessKey: process.env.S3_SECRET_KEY,
    },
    forcePathStyle: true, // Required for MinIO
  });
  return s3Client;
}

/**
 * Upload a file buffer to storage.
 * @param {Buffer} buffer - File content
 * @param {string} key - Storage path (e.g., 'avatars/avatar_1_123.png')
 * @param {string} contentType - MIME type
 * @returns {string} Public path to access the file (e.g., '/uploads/avatars/...')
 */
async function uploadFile(buffer, key, contentType) {
  if (STORAGE_TYPE === 's3') {
    const { PutObjectCommand } = require('@aws-sdk/client-s3');
    const client = getS3();
    await client.send(new PutObjectCommand({
      Bucket: s3Bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }));
    logger.info(`S3 upload: ${key}`);
    return `/uploads/${key}`;
  }

  // Local storage
  const filePath = path.join(UPLOADS_DIR, key);
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, buffer);
  return `/uploads/${key}`;
}

/**
 * Delete a file from storage.
 * @param {string} key - Storage path (e.g., 'avatars/avatar_1_123.png')
 */
async function deleteFile(key) {
  try {
    if (STORAGE_TYPE === 's3') {
      const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
      const client = getS3();
      await client.send(new DeleteObjectCommand({
        Bucket: s3Bucket,
        Key: key,
      }));
      logger.info(`S3 delete: ${key}`);
      return;
    }

    // Local storage
    const filePath = path.join(UPLOADS_DIR, key);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    logger.warn(`Failed to delete file ${key}: ${err.message}`);
  }
}

/**
 * Get a readable stream for a file.
 * @param {string} key - Storage path
 * @returns {ReadableStream|null}
 */
async function getFileStream(key) {
  if (STORAGE_TYPE === 's3') {
    const { GetObjectCommand } = require('@aws-sdk/client-s3');
    const client = getS3();
    const response = await client.send(new GetObjectCommand({
      Bucket: s3Bucket,
      Key: key,
    }));
    return response.Body;
  }

  // Local storage
  const filePath = path.join(UPLOADS_DIR, key);
  if (!fs.existsSync(filePath)) return null;
  return fs.createReadStream(filePath);
}

module.exports = {
  uploadFile,
  deleteFile,
  getFileStream,
  STORAGE_TYPE,
};
