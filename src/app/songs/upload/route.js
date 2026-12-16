import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "@/lib/api/cookie-names";
import { uploadSongToS3 } from "@/lib/s3/upload";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request) {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) {
    return Response.json(
      { status: "fail", message: "Please sign in again." },
      { status: 401 }
    );
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return Response.json(
      { status: "fail", message: "Invalid upload request." },
      { status: 400 }
    );
  }

  const file = form.get("file");
  if (!(file instanceof File) || !file.size) {
    return Response.json(
      { status: "fail", message: "Choose an MP3 file." },
      { status: 400 }
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadSongToS3({ buffer, filename: file.name });
    return Response.json({
      status: "success",
      data: { name: uploaded.name, audio_url: uploaded.publicUrl },
    });
  } catch (error) {
    return Response.json(
      {
        status: "fail",
        message: error.message || "Could not upload the song.",
      },
      { status: 400 }
    );
  }
}
