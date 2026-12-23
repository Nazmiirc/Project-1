import fs from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let cachedClient = null;
const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".local-uploads");

export function isR2Configured() {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME
  );
}

function getR2Client() {
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
    });
  }
  return cachedClient;
}

/**
 * Upload compressed selfie photo to private Cloudflare R2 bucket
 * (falls back to .local-uploads/ in non-production when R2 is not configured).
 * @param {string} key
 * @param {Buffer} buffer
 * @param {string} [contentType="image/jpeg"]
 * @returns {Promise<string>} Object key stored in database
 */
export async function uploadPrivatePhoto(key, buffer, contentType = "image/jpeg") {
  if (!isR2Configured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Cloudflare R2 environment variables are not configured");
    }
    const targetPath = path.join(LOCAL_UPLOAD_DIR, key);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, buffer);
    return key;
  }

  const client = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );
  return key;
}

/**
 * Generate a short-lived signed URL (default 5 minutes) for viewing a private selfie.
 * In local dev without R2, returns a base64 data URL from .local-uploads/.
 * @param {string} key
 * @param {number} [expiresInSeconds=300]
 * @returns {Promise<string>}
 */
export async function getSignedPhotoUrl(key, expiresInSeconds = 300) {
  if (!isR2Configured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Cloudflare R2 environment variables are not configured");
    }
    const targetPath = path.join(LOCAL_UPLOAD_DIR, key);
    const buf = await fs.readFile(targetPath);
    return `data:image/jpeg;base64,${buf.toString("base64")}`;
  }

  const client = getR2Client();
  const command = new GetObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
  });
  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

/**
 * Delete a photo from R2 (or .local-uploads/ in local dev).
 * @param {string} key
 */
export async function deletePrivatePhoto(key) {
  if (!key) return;
  if (!isR2Configured()) {
    if (process.env.NODE_ENV === "production") return;
    const targetPath = path.join(LOCAL_UPLOAD_DIR, key);
    await fs.unlink(targetPath).catch(() => {});
    return;
  }

  const client = getR2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
    })
  );
}
