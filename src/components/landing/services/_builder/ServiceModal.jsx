"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { MotionReveal } from "@/components/landing/_builder/MotionCard";
import SectionDivider from "@/components/landing/_builder/SectionDivider";
import FlipbookDetails from "./FlipbookDetails";
import PhotoSelectionDetails from "./PhotoSelectionDetails";

export default function ServiceModal({
  service,
  services,
  isDark = false,
  onClose,
  onSelect,
}) {
  const bodyRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!service) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [service, onClose]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [service?.id]);

  if (!service || typeof document === "undefined") return null;

  const Icon = service.icon;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end justify-center p-0 sm:items-center sm:p-5">
      <button
        type="button"
        aria-label="Close details"
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-md"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-details-title"
        className={cn(
          "relative z-10 flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl shadow-[0_30px_80px_-24px_rgba(15,23,42,0.55)] sm:h-auto sm:max-h-[90vh] sm:rounded-3xl",
          isDark
            ? "border border-white/10 bg-[#0d111c] text-white"
            : "border border-white/80 bg-[#faf1fb] text-slate-900"
        )}
      >
        <div
          className={cn(
            "flex shrink-0 flex-col gap-4 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7",
            isDark ? "border-white/10 bg-[#0d111c]" : "border-slate-200/80 bg-[#faf1fb]"
          )}
        >
          <div className="flex min-w-0 items-center gap-3 pr-10 sm:pr-0">
            <span
              className={`inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br ${service.tone} text-white shadow-sm`}
            >
              <Icon className="size-5" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-xs font-medium uppercase tracking-[0.2em]",
                  isDark ? "text-violet-300/80" : "text-indigo-600"
                )}
              >
                Service details
              </p>
              <h2
                id="service-details-title"
                className="truncate font-heading text-2xl leading-tight sm:text-3xl"
              >
                {service.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={cn(
                "inline-flex rounded-full border p-1",
                isDark ? "border-white/12 bg-white/8" : "border-white/80 bg-white/80"
              )}
            >
              {services.map((item) => {
                const selected = item.id === service.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelect(item.id)}
                    className={cn(
                      "rounded-full px-3.5 py-2 text-sm font-semibold sm:px-4",
                      selected
                        ? "theme-cta text-white"
                        : isDark
                          ? "text-slate-300 hover:text-white"
                          : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    {item.title}
                  </button>
                );
              })}
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className={cn(
                "absolute top-4 right-4 grid size-9 shrink-0 place-items-center rounded-full sm:static",
                isDark ? "bg-white/10 text-white hover:bg-white/16" : "bg-white text-slate-700 shadow-sm hover:bg-slate-50"
              )}
            >
              <X className="size-4" />
              <span className="sr-only">Close</span>
            </button>
          </div>
        </div>

        <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-7 sm:py-8">
          <div
            className={cn(
              "rounded-3xl border p-5 sm:p-7",
              isDark
                ? "border-white/12 bg-white/8"
                : "border-white/80 bg-white/80 shadow-[0_12px_32px_-16px_rgba(79,70,229,0.18)]"
            )}
          >
            <h3
              className={cn(
                "font-heading text-3xl leading-tight sm:text-4xl",
                isDark ? "text-white" : "text-slate-900"
              )}
            >
              {service.heading}
            </h3>
            <p
              className={cn(
                "mt-4 max-w-3xl text-base leading-7 sm:text-lg sm:leading-8",
                isDark ? "text-slate-300" : "text-slate-600"
              )}
            >
              {service.detail}
            </p>
          </div>

          <div className="my-8">
            <SectionDivider inset />
          </div>

          <MotionReveal enabled={false}>
            {service.id === "flipbook" ? <FlipbookDetails /> : <PhotoSelectionDetails />}
          </MotionReveal>
        </div>
      </div>
    </div>,
    document.body
  );
}
