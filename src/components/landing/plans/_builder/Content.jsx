"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { useAuth } from "@/components/auth";
import MotionCard from "@/components/landing/_builder/MotionCard";
import PlanCard from "@/components/plans/_builder/PlanCard";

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

export default function Content({ plans = [], isDark = false }) {
  const router = useRouter();
  const { user, setAuthMode } = useAuth();
  const activePlans = plans.filter((plan) => plan.is_active !== false);
  const sections = plansByProduct(activePlans);
  const [product, setProduct] = useState("flipbook");
  const active = sections.find((section) => section.id === product) || sections[0];

  function handleBuyPlan() {
    if (user) {
      router.push("/dashboard/plans");
      return;
    }
    setAuthMode("login");
  }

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
            <div className={cn("inline-flex items-center gap-1 rounded-full border p-1 shadow-sm", isDark ? "border-white/15 bg-white/10" : "border-[#e6d3a4] bg-[#fffaf2]")}>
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
                        ? "bg-linear-to-r from-[#7a2158] via-[#b4336a] to-[#e24b6a] text-white shadow-sm"
                        : isDark
                          ? "text-slate-200 hover:bg-white/10"
                          : "text-[#3f4454] hover:bg-[#f6efe3]"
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
            {active.plans.map((plan, index) => (
              <MotionCard
                key={plan.id ?? plan.name}
                index={index}
                className="h-full"
              >
                <PlanCard
                  plan={plan}
                  isDark={isDark}
                  featured={/plus/i.test(plan.name || "")}
                  onAction={handleBuyPlan}
                />
              </MotionCard>
            ))}
          </div>
          </>
        )}
      </div>
    </div>
  );
}
