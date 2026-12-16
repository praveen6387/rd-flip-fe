import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getS3Client, getS3Config, publicObjectUrl } from "./config";

const COVER_TYPES = new Set(["front", "middle", "back"]);

export async function uploadJpegToS3({ buffer, coverType, batch, index }) {
  const config = getS3Config();
  if (!config) {
    throw new Error(
      "S3 is not configured. Add AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and AWS_S3_BUCKET."
    );
  }

  if (!COVER_TYPES.has(coverType)) {
    throw new Error("Each photo needs a front, middle, or back cover type.");
  }

  const key = `flipbooks/${batch}/${coverType}-${String(index).padStart(3, "0")}.jpg`;
  const s3 = getS3Client(config);

  await s3.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: buffer,
      ContentType: "image/jpeg",
      CacheControl: "private, max-age=31536000",
    })
  );

  return {
    key,
    publicUrl: publicObjectUrl(config, key),
    cover_type: coverType,
  };
}

const SELECTION_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function uploadSelectionImage({ buffer, contentType, albumId }) {
  const config = getS3Config();
  if (!config) {
    throw new Error(
      "S3 is not configured. Add AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and AWS_S3_BUCKET."
    );
  }
  const extension = SELECTION_TYPES[contentType];
  if (!extension) throw new Error("Upload a JPG, PNG, or WebP.");
  if (!/^[a-zA-Z0-9-]+$/.test(albumId)) throw new Error("Invalid selection folder.");

  const key = `photo-selection/${albumId}/${crypto.randomUUID()}.${extension}`;
  const s3 = getS3Client(config);
  await s3.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: "private, max-age=31536000",
    })
  );
  return { key, publicUrl: publicObjectUrl(config, key) };
}

export async function uploadStudioLogo({ buffer, contentType, userId }) {
  const config = getS3Config();
  if (!config) {
    throw new Error(
      "S3 is not configured. Add AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and AWS_S3_BUCKET."
    );
  }
  const extension = SELECTION_TYPES[contentType];
  if (!extension) throw new Error("Upload a JPG, PNG, or WebP logo.");
  if (!/^[0-9a-fA-F-]{36}$/.test(userId)) throw new Error("Invalid studio account.");
  const key = `studio-logo/${userId}/${crypto.randomUUID()}.${extension}`;
  const s3 = getS3Client(config);
  await s3.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: "private, max-age=31536000",
    })
  );
  return { key, publicUrl: publicObjectUrl(config, key) };
}

const MAX_SONG_BYTES = 20 * 1024 * 1024;

function songNameFromFilename(filename) {
  const base = String(filename || "")
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return base.slice(0, 255) || "Song";
}

export async function uploadSongToS3({ buffer, filename }) {
  const config = getS3Config();
  if (!config) {
    throw new Error(
      "S3 is not configured. Add AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and AWS_S3_BUCKET."
    );
  }
  if (!buffer?.length) throw new Error("Choose an MP3 file.");
  if (buffer.length > MAX_SONG_BYTES) {
    throw new Error("Song must be 20 MB or smaller.");
  }
  if (!/\.mp3$/i.test(String(filename || ""))) {
    throw new Error("Upload an MP3 file.");
  }

  const key = `songs/${crypto.randomUUID()}.mp3`;
  const s3 = getS3Client(config);
  await s3.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: buffer,
      ContentType: "audio/mpeg",
      CacheControl: "public, max-age=31536000",
    })
  );
  return {
    key,
    name: songNameFromFilename(filename),
    publicUrl: publicObjectUrl(config, key),
  };
}

export async function deleteSelectionImage(key) {
  const config = getS3Config();
  if (!config || !key) return;
  await getS3Client(config).send(
    new DeleteObjectCommand({ Bucket: config.bucket, Key: key })
  );
}
