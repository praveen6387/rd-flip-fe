import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "@/lib/api/cookie-names";
import { getS3Config, publicObjectUrl } from "@/lib/s3/config";
import { presignPutObject } from "@/lib/s3/presign";

export const runtime = "nodejs";

const TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

async function sessionToken(request) {
  const header = request.headers.get("authorization");
  if (header) return header.replace(/^Bearer\s+/i, "");
  return (await cookies()).get(ACCESS_COOKIE)?.value || "";
}

export async function POST(request, { params }) {
  const { albumId } = await params;
  if (!(await sessionToken(request))) {
    return Response.json(
      { status: "fail", message: "Please sign in again." },
      { status: 401 }
    );
  }

  try {
    if (!/^[a-zA-Z0-9-]+$/.test(albumId)) throw new Error("Invalid selection folder.");
    const body = await request.json().catch(() => null);
    const secret = process.env.PHOTO_SELECTION_UPLOAD_SECRET;
    const config = getS3Config();
    if (!secret) throw new Error("Photo selection upload signing is not configured.");
    if (!config) throw new Error("Photo storage is not configured.");

    const signOne = (item) => {
      const name = String(item?.name || "");
      const originalRelativePath = String(item?.originalRelativePath || name);
      const contentType = String(item?.contentType || "");
      const size = Number(item?.size) || 0;
      const extension = TYPES[contentType];
      if (!extension || size < 1 || size > 15 * 1024 * 1024) {
        throw new Error("Each photo must be 15 MB or smaller.");
      }
      if (/[\\/]/.test(name) || name.length > 255 || name === "." || name === "..") {
        throw new Error("Invalid original filename.");
      }
      if (
        originalRelativePath.length > 2048 ||
        originalRelativePath.includes("\\") ||
        originalRelativePath.split("/").some((part) => !part || part === "." || part === "..") ||
        originalRelativePath.split("/").at(-1) !== name
      ) {
        throw new Error("Invalid original relative path.");
      }
      const objectKey = `photo-selection/${albumId}/${crypto.randomUUID()}.${extension}`;
      const uploadUrl = presignPutObject({
        ...config,
        key: objectKey,
        contentType,
        expiresIn: 3600,
      });
      const uploadExpires = Math.floor(Date.now() / 1000) + 3600;
      const uploadProof = createHmac("sha256", secret)
        .update(`${albumId}:${objectKey}:${name}:${originalRelativePath}:${uploadExpires}`)
        .digest("hex");
      return {
        name,
        originalRelativePath,
        uploadProof,
        uploadExpires,
        objectKey,
        imageUrl: publicObjectUrl(config, objectKey),
        uploadUrl,
        contentType,
      };
    };

    if (Array.isArray(body?.files)) {
      if (!body.files.length || body.files.length > 20) throw new Error("Sign between 1 and 20 photos at a time.");
      return Response.json({ status: "success", data: { files: body.files.map(signOne) } });
    }

    return Response.json({ status: "success", data: signOne(body) });
  } catch (error) {
    return Response.json(
      { status: "fail", message: error.message || "Could not prepare the photo upload." },
      { status: 400 }
    );
  }
}
