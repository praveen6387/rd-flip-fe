export const runtime = "nodejs";
export const maxDuration = 60;

function allowedMediaUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const bucket = (process.env.AWS_S3_BUCKET || "").toLowerCase();
  const host = url.hostname.toLowerCase();
  let key = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
  const virtual = Boolean(bucket) && (host === `${bucket}.s3.amazonaws.com` || (host.startsWith(`${bucket}.s3.`) && host.endsWith(".amazonaws.com")));
  const pathStyle = Boolean(bucket) && host.endsWith(".amazonaws.com") && (host === "s3.amazonaws.com" || host.startsWith("s3.")) && key.toLowerCase().startsWith(`${bucket}/`);
  if (pathStyle) key = key.slice(bucket.length + 1);
  const publicBase = (process.env.AWS_S3_PUBLIC_BASE_URL || "").replace(/\/$/, "");
  let onPublicBase = false;
  if (publicBase) {
    try {
      const base = new URL(publicBase);
      const prefix = base.pathname.replace(/\/$/, "");
      if (host === base.hostname.toLowerCase() && url.pathname.startsWith(`${prefix}/`)) {
        onPublicBase = true;
        key = decodeURIComponent(url.pathname.slice(prefix.length).replace(/^\/+/, ""));
      }
    } catch {
      onPublicBase = false;
    }
  }
  if (!virtual && !pathStyle && !onPublicBase) return null;
  if (!key || key.includes("..") || key.includes("\\")) return null;
  if (!key.startsWith("photo-selection/") && !key.startsWith("studio-logo/")) return null;
  return url;
}

export async function GET(request) {
  const target = allowedMediaUrl(new URL(request.url).searchParams.get("url") || "");
  if (!target) {
    return Response.json({ status: "fail", message: "This photo cannot be downloaded." }, { status: 400 });
  }
  const image = await fetch(target, { cache: "no-store", redirect: "error" }).catch(() => null);
  const type = image?.headers.get("content-type") || "";
  if (!image?.ok || (!type.startsWith("image/") && type !== "application/octet-stream" && type !== "binary/octet-stream")) {
    return Response.json({ status: "fail", message: "Could not read this photo." }, { status: 502 });
  }
  return new Response(await image.arrayBuffer(), {
    headers: { "Content-Type": type.startsWith("image/") ? type : "image/jpeg", "Cache-Control": "private, max-age=60" },
  });
}
