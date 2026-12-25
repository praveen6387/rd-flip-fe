"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/lib/routes";

const MOVED_HASHES = new Set(["#about", "#features", "#how-it-works"]);

export default function LegacySectionRedirect() {
  const router = useRouter();

  useEffect(() => {
    if (MOVED_HASHES.has(window.location.hash)) {
      router.replace(ROUTES.serviceFlipbook);
    }
  }, [router]);

  return null;
}
