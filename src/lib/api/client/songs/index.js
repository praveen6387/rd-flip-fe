import { authenticatedFetch } from "@/lib/api/client/auth";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { formatFailResult } from "@/lib/api/error";

const MAX_SONG_BYTES = 20 * 1024 * 1024;

function mapSong(song) {
  return { ...song, id: String(song.id) };
}

export async function createSong(file) {
  if (!file?.size) {
    throw new Error("Choose an MP3 file.");
  }
  if (!/\.mp3$/i.test(file.name || "")) {
    throw new Error("Upload an MP3 file.");
  }
  if (file.size > MAX_SONG_BYTES) {
    throw new Error("Song must be 20 MB or smaller.");
  }

  const form = new FormData();
  form.append("file", file);
  const uploadResponse = await fetch("/songs/upload", {
    method: "POST",
    body: form,
  });
  const uploaded = await uploadResponse.json().catch(() => null);
  if (
    !uploadResponse.ok ||
    uploaded?.status === "fail" ||
    !uploaded?.data?.audio_url
  ) {
    throw new Error(formatFailResult(uploaded, "Failed to upload song"));
  }

  const response = await authenticatedFetch(ENDPOINTS.songsCreate, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: uploaded.data.name,
      audio_url: uploaded.data.audio_url,
    }),
  });
  const result = await response.json().catch(() => null);

  if (!response.ok || result?.status === "fail") {
    throw new Error(formatFailResult(result, "Failed to add song"));
  }

  const song = result.data?.song;
  if (!song) {
    throw new Error("Failed to add song");
  }

  return mapSong(song);
}
