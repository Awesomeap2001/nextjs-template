import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import { env } from "@/lib/env";
import { type StorageDriver } from "./types";

/** Fail fast with a clear message instead of a deep AWS SDK error. */
function requireS3Config() {
  const { S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = env;
  if (!S3_BUCKET || !S3_REGION || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
    throw new Error(
      "STORAGE_DRIVER=s3 requires S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY",
    );
  }
  return {
    bucket: S3_BUCKET,
    region: S3_REGION,
    accessKeyId: S3_ACCESS_KEY_ID,
    secretAccessKey: S3_SECRET_ACCESS_KEY,
  };
}

let client: S3Client | null = null;

function getClient() {
  if (client) return client;
  const config = requireS3Config();
  client = new S3Client({
    region: config.region,
    endpoint: env.S3_ENDPOINT,
    // S3-compatible stores (MinIO, R2) generally need path-style addressing.
    forcePathStyle: !!env.S3_ENDPOINT,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return client;
}

export const s3Driver: StorageDriver = {
  async put(key, body, contentType) {
    const { bucket } = requireS3Config();
    await getClient().send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        // Keys are unique (UUIDv7) — safe to cache forever.
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
  },
  async delete(key) {
    const { bucket } = requireS3Config();
    await getClient().send(
      new DeleteObjectCommand({ Bucket: bucket, Key: key }),
    );
  },
  getUrl(key) {
    const { bucket, region } = requireS3Config();
    if (env.S3_PUBLIC_URL) return `${env.S3_PUBLIC_URL}/${key}`;
    if (env.S3_ENDPOINT) return `${env.S3_ENDPOINT}/${bucket}/${key}`;
    return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
  },
};
