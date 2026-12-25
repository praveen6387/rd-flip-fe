"use client";

import { useState } from "react";
import { CalendarDays, Check, Coins } from "lucide-react";
import { cn } from "@/lib/cn";
import MotionCard from "@/components/landing/_builder/MotionCard";

const PRODUCT_SECTIONS = [
  { id: "flipbook", title: "Flipbook", description: "Credits for creating flipbooks." },
  { id: "photo_selection", title: "Photo Selection", description: "Credits for photo selection." },
  { id: "all", title: "All", description: "One balance for flipbooks and photo selection." },
];

function plansByProduct(plans) {
  return PRODUCT_SECTIONS.map((section) => ({
    ...section,
    plans: plans.filter((plan) => (plan.product || "flipbook") === section.id),
  })).filter((section) => section.plans.length > 0);
}

function formatPrice(value) {
  const amount = Number(value);
  if (Number.isNaN(amount)) return String(value ?? "—");
  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function compareOffer(plan) {
  const price = Number(plan.price);
  const compare = Number(plan.compare_at_price);
  if (!Number.isFinite(price) || !Number.isFinite(compare) || compare <= price) {
    return null;
  }
  return { compare, save: compare - price };
}

const CARD_ACCENTS = [
  {
    bar: "from-sky-400 via-cyan-400 to-sky-500",
    tile: "bg-sky-50 text-sky-950",
    tileDark: "bg-sky-400/10 text-sky-50",
    mark: "text-sky-600",
    markDark: "text-sky-300",
  },
  {
    bar: "from-violet-500 via-fuchsia-500 to-rose-400",
    tile: "bg-violet-50 text-violet-950",
    tileDark: "bg-violet-400/10 text-violet-50",
    mark: "text-violet-600",
    markDark: "text-violet-300",
  },
  {
    bar: "from-rose-400 via-orange-400 to-amber-300",
    tile: "bg-rose-50 text-rose-950",
    tileDark: "bg-rose-400/10 text-rose-50",
    mark: "text-rose-600",
    markDark: "text-rose-300",
  },
];

function planTag(type) {
  const key = String(type || "").toLowerCase();
  if (key === "studio") return "Your studio";
  if (key === "lab") return "You + other studios";
  return key ? key.charAt(0).toUpperCase() + key.slice(1) : "Plan";
}

export default function Content({ plans = [], isDark = false }) {
  const activePlans = plans.filter((plan) => plan.is_active !== false);
  const sections = plansByProduct(activePlans);
  const [product, setProduct] = useState("flipbook");
  const active = sections.find((section) => section.id === product) || sections[0];

  return (
    <div>
      <div className="max-w-xl">
        <p
          className={cn(
            "text-sm font-medium uppercase tracking-[0.22em] sm:text-base",
            isDark ? "text-violet-300/80" : "text-indigo-600"
          )}
        >
          Plans
        </p>
        <h2
          className={cn(
            "mt-4 font-heading text-4xl leading-tight sm:text-5xl",
            isDark ? "text-white" : "text-slate-900"
          )}
        >
          Flipbook & Photo Selection
        </h2>
        <p
          className={cn(
            "mt-5 text-lg leading-8 sm:text-xl sm:leading-9",
            isDark ? "text-slate-300" : "text-slate-500"
          )}
        >
          Credits for flipbooks and client photo selection. Choose the plan that fits your studio.
        </p>
      </div>

      <div className="relative mt-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-[radial-gradient(ellipse_at_20%_40%,rgba(129,140,248,0.35),transparent_55%),radial-gradient(ellipse_at_80%_60%,rgba(244,114,182,0.28),transparent_50%),radial-gradient(ellipse_at_50%_100%,rgba(56,189,248,0.22),transparent_55%)] blur-2xl"
        />
        {activePlans.length === 0 ? (
          <div
            className={cn(
              "rounded-3xl border border-dashed px-6 py-12 text-center shadow-[0_12px_40px_-20px_rgba(79,70,229,0.35)] ring-1 backdrop-blur-2xl sm:px-8",
              isDark
                ? "border-white/20 bg-white/8 ring-white/10"
                : "border-white/70 bg-white/30 ring-white/40"
            )}
          >
            <p
              className={cn(
                "font-heading text-2xl",
                isDark ? "text-white" : "text-slate-900"
              )}
            >
              No active plans found
            </p>
            <p
              className={cn(
                "mt-2 text-sm sm:text-base",
                isDark ? "text-slate-300" : "text-slate-500"
              )}
            >
              New credit packs will show up here soon. Please check back later.
            </p>
          </div>
        ) : (
          <>
          <div className="mb-8 flex justify-center">
            <div className={cn("inline-flex items-center gap-1 rounded-full border p-1 shadow-sm", isDark ? "border-white/15 bg-white/10" : "border-white/80 bg-white/80")}>
              {sections.map((section) => {
                const selected = section.id === active.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setProduct(section.id)}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-semibold transition",
                      selected
                        ? "bg-linear-to-r from-sky-500 to-rose-500 text-white shadow-sm"
                        : isDark
                          ? "text-slate-200 hover:bg-white/10"
                          : "text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    {section.title}
                  </button>
                );
              })}
            </div>
          </div>
          <p className={cn("mb-6 text-center text-sm", isDark ? "text-slate-300" : "text-slate-500")}>{active.description}</p>
          <div
            className={cn(
              "grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3",
              active.plans.length === 1 && "mx-auto w-full max-w-md grid-cols-1 sm:grid-cols-1 lg:grid-cols-1"
            )}
          >
            {active.plans.map((plan, index) => {
              const credits = Number(plan.credit) || 0;
              const days = Number(plan.validity_days) || 0;
              const features = Array.isArray(plan.features) ? plan.features : [];
              const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
              const offer = compareOffer(plan);

              return (
                <MotionCard
                  key={plan.id ?? plan.name}
                  as="article"
                  index={index}
                  className={cn(
                    "relative flex flex-col overflow-hidden rounded-[1.75rem] border shadow-[0_18px_50px_-28px_rgba(79,70,229,0.55)] ring-1 backdrop-blur-2xl",
                    isDark
                      ? "border-white/15 bg-white/10 ring-white/10"
                      : "border-white/80 bg-white/40 ring-white/70"
                  )}
                >
                  <span aria-hidden className={cn("pointer-events-none absolute inset-0", isDark ? "bg-linear-to-b from-white/10 to-transparent" : "bg-linear-to-b from-white/80 via-white/20 to-transparent")} />
                  <span className={cn("relative z-10 h-1.5 bg-linear-to-r", accent.bar)} />
                  <div className="relative z-10 flex flex-1 flex-col p-5 sm:p-6">
                    <span
                      className={cn(
                        "w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[0.14em] uppercase",
                        isDark ? accent.tileDark : accent.tile
                      )}
                    >
                      {planTag(plan.plan_type)}
                    </span>
                    <h3
                      className={cn(
                        "mt-3 font-heading text-3xl leading-tight tracking-tight",
                        isDark ? "text-white" : "text-slate-900"
                      )}
                    >
                      {plan.name || "Plan"}
                    </h3>

                    <div className="mt-3">
                      <div className="flex items-end gap-1">
                        <span
                          className={cn(
                            "mb-1 text-lg font-medium",
                            isDark ? "text-slate-400" : "text-slate-400"
                          )}
                        >
                          ₹
                        </span>
                        <span
                          className={cn(
                            "font-heading text-5xl leading-none tracking-tight",
                            isDark ? "text-white" : "text-slate-950"
                          )}
                        >
                          {formatPrice(plan.price)}
                        </span>
                      </div>
                      {offer ? (
                        <div className="mt-2 flex items-center gap-2">
                          <span
                            className={cn(
                              "text-sm font-medium line-through",
                              isDark ? "text-slate-400" : "text-slate-500"
                            )}
                          >
                            ₹{formatPrice(offer.compare)}
                          </span>
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">
                            Save ₹{formatPrice(offer.save)}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div
                        className={cn(
                          "rounded-2xl px-3 py-3",
                          isDark ? "border border-white/10 bg-white/8" : "border border-white/70 bg-white/45 backdrop-blur-md"
                        )}
                      >
                        <Coins className={cn("size-4", isDark ? accent.markDark : accent.mark)} />
                        <p className={cn("mt-2 font-heading text-2xl leading-none", isDark ? "text-white" : "text-slate-900")}>
                          {credits}
                        </p>
                        <p className={cn("mt-1 text-xs", isDark ? "text-slate-400" : "text-slate-500")}>
                          {credits === 1 ? "credit" : "credits"}
                        </p>
                      </div>
                      <div
                        className={cn(
                          "rounded-2xl px-3 py-3",
                          isDark ? "border border-white/10 bg-white/8" : "border border-white/70 bg-white/45 backdrop-blur-md"
                        )}
                      >
                        <CalendarDays className={cn("size-4", isDark ? accent.markDark : accent.mark)} />
                        <p className={cn("mt-2 font-heading text-2xl leading-none", isDark ? "text-white" : "text-slate-900")}>
                          {days}
                        </p>
                        <p className={cn("mt-1 text-xs", isDark ? "text-slate-400" : "text-slate-500")}>
                          {days === 1 ? "day" : "days"}
                        </p>
                      </div>
                    </div>

                    <ul className={cn("mt-4 flex flex-1 flex-col gap-2.5 border-t pt-4", isDark ? "border-white/10" : "border-white/70")}>
                      {features.map((point, featureIndex) => (
                        <li
                          key={`${plan.id}-feature-${featureIndex}`}
                          className={cn(
                            "flex items-start gap-2.5 text-sm leading-6",
                            isDark ? "text-slate-300" : "text-slate-600"
                          )}
                        >
                          <Check className={cn("mt-1 size-4 shrink-0", isDark ? accent.markDark : accent.mark)} strokeWidth={2.5} />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </MotionCard>
              );
            })}
          </div>
          </>
        )}
      </div>
    </div>
  );
}
