"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import { useLandingTheme } from "@/lib/landing/ThemeProvider";
import LandingBand from "@/components/landing/_builder/LandingBand";

export default function ServicePage({ eyebrow, title, description, children }) {
  const { isDark } = useLandingTheme();

  return (
    <LandingBand>
      <main className="flex-1">
        <div className="mx-auto w-full max-w-7xl px-6 py-14 sm:py-16">
          <Link
            href={ROUTES.services}
            className={cn(
              "inline-flex items-center gap-1.5 text-sm font-semibold",
              isDark ? "text-violet-200 hover:text-white" : "text-indigo-600 hover:text-indigo-800"
            )}
          >
            <ArrowLeft className="size-4" />
            Back to Services
          </Link>
          <p
            className={cn(
              "mt-6 text-sm font-medium uppercase tracking-[0.22em] sm:text-base",
              isDark ? "text-violet-300/80" : "text-indigo-600"
            )}
          >
            {eyebrow}
          </p>
          <h1
            className={cn(
              "mt-4 font-heading text-4xl leading-tight sm:text-5xl",
              isDark ? "text-white" : "text-slate-900"
            )}
          >
            {title}
          </h1>
          {description ? (
            <p
              className={cn(
                "mt-5 max-w-3xl text-lg leading-8 sm:text-xl sm:leading-9",
                isDark ? "text-slate-300" : "text-slate-600"
              )}
            >
              {description}
            </p>
          ) : null}
          <div className="mt-12">{children}</div>
        </div>
      </main>
    </LandingBand>
  );
}
