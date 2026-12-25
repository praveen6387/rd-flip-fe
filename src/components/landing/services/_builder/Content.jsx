"use client";

import Link from "next/link";
import { BookImage, Heart, Images, QrCode, Shield, UploadCloud } from "lucide-react";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import MotionCard from "@/components/landing/_builder/MotionCard";

const SERVICES = [
  {
    id: "flipbook",
    href: ROUTES.serviceFlipbook,
    title: "Flipbook",
    icon: BookImage,
    tone: "from-indigo-500 to-sky-500",
    summary:
      "Turn event photos into a digital flipbook with page-turn viewing, optional music, and QR sharing.",
    points: [
      { icon: Images, text: "Upload front cover, DM pages, back cover, and inner sheet photos." },
      { icon: QrCode, text: "Share a QR code. The book opens in the browser with no app." },
      { icon: BookImage, text: "Keep every book in the library and preview it anytime." },
    ],
  },
  {
    id: "photo_selection",
    href: ROUTES.servicePhotoSelection,
    title: "Photo Selection",
    icon: Heart,
    tone: "from-rose-500 to-pink-500",
    summary:
      "Upload event photos, set selection rules, and let the client pick photos with a private access code.",
    points: [
      { icon: UploadCloud, text: "Upload folders and files, then keep photos grouped for the client." },
      { icon: Shield, text: "Share a private link and access code with a selection deadline." },
      { icon: Heart, text: "The client hearts photos, then confirms the final selection." },
    ],
  },
];

export default function Content({ isDark = false }) {
  return (
    <div>
      <div>
        <p
          className={cn(
            "text-sm font-medium uppercase tracking-[0.22em] sm:text-base",
            isDark ? "text-violet-300/80" : "text-indigo-600"
          )}
        >
          Services
        </p>
        <h2
          className={cn(
            "mt-4 whitespace-nowrap font-heading text-[1.65rem] leading-tight sm:text-4xl lg:text-5xl",
            isDark ? "text-white" : "text-slate-900"
          )}
        >
          Flipbook & Photo Selection
        </h2>
        <p
          className={cn(
            "mt-5 max-w-xl text-lg leading-8 sm:text-xl sm:leading-9",
            isDark ? "text-slate-300" : "text-slate-500"
          )}
        >
          Two studio tools: digital flipbooks to share, and private photo
          selection for clients.
        </p>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        {SERVICES.map((service, index) => (
          <MotionCard
            key={service.id}
            as="article"
            index={index}
            className={cn(
              "flex h-full flex-col rounded-3xl border p-6 backdrop-blur-sm sm:p-7",
              isDark
                ? "border-white/12 bg-white/8 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.45)]"
                : "border-white/70 bg-white/75 shadow-[0_12px_32px_-16px_rgba(79,70,229,0.22)]"
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br ${service.tone} text-white shadow-sm`}
              >
                <service.icon className="size-5" strokeWidth={2.25} />
              </span>
              <h2
                className={cn(
                  "font-heading text-2xl sm:text-3xl",
                  isDark ? "text-white" : "text-slate-900"
                )}
              >
                {service.title}
              </h2>
            </div>
            <p
              className={cn(
                "mt-4 text-base leading-7 sm:text-lg sm:leading-8",
                isDark ? "text-slate-300" : "text-slate-600"
              )}
            >
              {service.summary}
            </p>
            <ul className="mt-5 space-y-3">
              {service.points.map((point) => (
                <li key={point.text} className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl",
                      isDark ? "bg-white/10 text-violet-200" : "bg-indigo-50 text-indigo-600"
                    )}
                  >
                    <point.icon className="size-4" strokeWidth={2.25} />
                  </span>
                  <span
                    className={cn(
                      "text-sm leading-6 sm:text-[15px]",
                      isDark ? "text-slate-300" : "text-slate-600"
                    )}
                  >
                    {point.text}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href={service.href}
              className="theme-cta mt-6 inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-semibold text-white"
            >
              See more info
            </Link>
          </MotionCard>
        ))}
      </div>
    </div>
  );
}
