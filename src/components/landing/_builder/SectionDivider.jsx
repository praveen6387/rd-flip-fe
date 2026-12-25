"use client";

import { cn } from "@/lib/cn";
import { useLandingTheme } from "@/lib/landing/ThemeProvider";

export default function SectionDivider({ inset = false }) {
  const { isDark } = useLandingTheme();

  return (
    <div className="relative z-10" aria-hidden>
      <div
        className={cn(
          "mx-auto flex w-full items-center gap-3",
          inset ? "" : "max-w-7xl px-6"
        )}
      >
        <span
          className={cn(
            "h-px flex-1 bg-linear-to-r from-transparent",
            isDark ? "to-white/40" : "to-[#8f5678]/50"
          )}
        />
        <span
          className={cn(
            "size-1.5 rotate-45 rounded-[1px] shadow-sm",
            isDark ? "bg-violet-200/85" : "bg-[#b4336a]"
          )}
        />
        <span
          className={cn(
            "h-px flex-1 bg-linear-to-l from-transparent",
            isDark ? "to-white/40" : "to-[#8f5678]/50"
          )}
        />
      </div>
    </div>
  );
}
