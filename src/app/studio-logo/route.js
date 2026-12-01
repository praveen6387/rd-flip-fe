import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "@/lib/api/cookie-names";
import { uploadStudioLogo } from "@/lib/s3/upload";

export const runtime = "nodejs";
export const maxDuration = 60;

async function sessionToken(request) {
  const header = request.headers.get("authorization");
  if (header) return header.replace(/^Bearer\s+/i, "");
  return (await cookies()).get(ACCESS_COOKIE)?.value || "";
}

export async function GET(request) {
  const token = await sessionToken(request);
  if (!token) {
    return Response.json({ status: "fail", message: "Please sign in again." }, { status: 401 });
  }
  const origin = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");
  if (!origin) {
    return Response.json({ status: "fail", message: "API is not configured." }, { status: 500 });
  }
  const profile = await fetch(`${origin}/api/auth/me/`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  const account = await profile.json().catch(() => null);
  const logoUrl = account?.data?.user?.watermark_logo_preview || account?.data?.user?.watermark_logo_url || "";
  if (!profile.ok || !logoUrl) {
    return Response.json({ status: "fail", message: "No studio logo is saved." }, { status: 404 });
  }
  const image = await fetch(logoUrl, { cache: "no-store" });
  if (!image.ok) {
    return Response.json({ status: "fail", message: "Could not read the studio logo." }, { status: 502 });
  }
  const type = image.headers.get("content-type") || "image/webp";
  return new Response(await image.arrayBuffer(), { headers: { "Content-Type": type, "Cache-Control": "private, max-age=60" } });
}

export async function POST(request) {
  const token = await sessionToken(request);
  if (!token) {
    return Response.json({ status: "fail", message: "Please sign in again." }, { status: 401 });
  }
  const origin = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");
  if (!origin) {
    return Response.json({ status: "fail", message: "API is not configured." }, { status: 500 });
  }
  try {
    const profile = await fetch(`${origin}/api/auth/me/`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const account = await profile.json().catch(() => null);
    const userId = account?.data?.user?.user_id;
    if (!profile.ok || !userId) {
      return Response.json({ status: "fail", message: "Please sign in again." }, { status: 401 });
    }
    const body = await request.formData();
    const logo = body.get("logo");
    if (!logo || !["image/jpeg", "image/png", "image/webp"].includes(logo.type) || !logo.size || logo.size > 100 * 1024) {
      throw new Error("Upload a JPG, PNG, or WebP logo up to 100 KB.");
    }
    const uploaded = await uploadStudioLogo({
      buffer: Buffer.from(await logo.arrayBuffer()),
      contentType: logo.type,
      userId: String(userId),
    });
    return Response.json({ status: "success", data: { imageUrl: uploaded.publicUrl } });
  } catch (error) {
    return Response.json({ status: "fail", message: error.message || "Logo upload failed." }, { status: 400 });
  }
}
