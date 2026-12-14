import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@team-sync/config";
import type { PresignedUpload } from "@team-sync/types";

export const s3 = new S3Client({
  region: env.S3_REGION,
  endpoint: env.MINIO_ENDPOINT,
  // MinIO serves buckets as path segments, not virtual hosts.
  forcePathStyle: true,
  credentials: {
    accessKeyId: env.MINIO_ROOT_USER,
    secretAccessKey: env.MINIO_ROOT_PASSWORD,
  },
});

export const BUCKET = env.MINIO_BUCKET;

/** URL the browser can use for objects under a public prefix (avatars, logos). */
export function publicUrl(key: string): string {
  return `${env.S3_PUBLIC_URL.replace(/\/+$/, "")}/${key.replace(/^\/+/, "")}`;
}

/**
 * POST policy upload: unlike a presigned PUT, the policy can enforce a maximum
 * size and an exact content type, so a client cannot upload a 1 GB "avatar".
 */
export async function createPresignedUpload({
  key,
  contentType,
  maxBytes,
  expiresIn = 300,
}: {
  key: string;
  contentType: string;
  maxBytes: number;
  expiresIn?: number;
}): Promise<PresignedUpload> {
  const { url, fields } = await createPresignedPost(s3, {
    Bucket: BUCKET,
    Key: key,
    Expires: expiresIn,
    Fields: { "Content-Type": contentType },
    Conditions: [
      ["content-length-range", 1, maxBytes],
      ["eq", "$Content-Type", contentType],
    ],
  });

  return { url, fields, key };
}

export async function objectExists(key: string): Promise<boolean> {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    return true;
  } catch {
    return false;
  }
}

/** Short-lived download link for private objects (resumes, offer letters). */
export async function getDownloadUrl(
  key: string,
  expiresIn = 300
): Promise<string> {
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: BUCKET, Key: key }),
    { expiresIn }
  );
}

export async function getObjectBytes(key: string): Promise<Buffer> {
  const response = await s3.send(
    new GetObjectCommand({ Bucket: BUCKET, Key: key })
  );

  if (!response.Body) {
    throw new Error(`Object ${key} has no body`);
  }

  const bytes = await response.Body.transformToByteArray();
  return Buffer.from(bytes);
}

export async function deleteObject(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

export async function putObject({
  key,
  body,
  contentType,
}: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}): Promise<void> {
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
}

export function buildKey(prefix: string, ownerId: string, extension: string) {
  return `${prefix}/${ownerId}/${randomUUID()}.${extension}`;
}
