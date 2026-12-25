"use client";

import { CalendarDays, Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

export function formatPrice(value) {
  const amount = Number(value);
  if (Number.isNaN(amount)) return String(value ?? "—");
  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function compareOffer(plan) {
  const price = Number(plan.price);
  const compare = Number(plan.compare_at_price);
  if (!Number.isFinite(price) || !Number.isFinite(compare) || compare <= price) {
    return null;
  }
  return { compare, save: compare - price };
}

function durationLabel(days) {
  if (days === 30) return "Monthly Plan";
  if (days === 90) return "Quarterly Plan";
  if (days === 180) return "Half Yearly Plan";
  if (days === 365) return "Yearly Plan";
  return "Plan";
}

function validityLabel(days) {
  if (days === 30) return "Valid for 30 Days (1 Month)";
  if (days === 90) return "Valid for 90 Days (3 Months)";
  if (days === 180) return "Valid for 180 Days (6 Months)";
  if (days === 365) return "Valid for 365 Days (1 Year)";
  return `Valid for ${days} ${days === 1 ? "Day" : "Days"}`;
}

function perCreditLabel(price, credits) {
  if (!credits) return null;
  const amount = Number(price) / credits;
  if (!Number.isFinite(amount)) return null;
  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function PlanCard({
  plan,
  isDark = false,
  featured = false,
  actionLabel = "Buy Plan",
  actionBusy = false,
  actionDisabled = false,
  onAction,
}) {
  const credits = Number(plan.credit) || 0;
  const days = Number(plan.validity_days) || 0;
  const offer = compareOffer(plan);
  const perCredit = perCreditLabel(plan.price, credits);
  const features = (Array.isArray(plan.features) ? plan.features : []).filter(
    (feature) => !/valid for|credits valid/i.test(String(feature))
  );
  const points = [
    `${credits} ${credits === 1 ? "Credit" : "Credits"} Included${
      perCredit ? ` (₹${perCredit}/credit)` : ""
    }`,
    validityLabel(days),
    ...features,
  ];

  return (
    <article
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-[1.6rem] border px-5 pb-5 pt-6 sm:px-6",
        isDark
          ? "border-white/12 bg-[#161c26]/88 text-white shadow-[0_18px_40px_-24px_rgba(0,0,0,0.7)]"
          : "border-[#e6d3a4] bg-[#fffaf2] text-[#12182c] shadow-[0_18px_40px_-24px_rgba(120,80,40,0.35)]",
        featured &&
          (isDark
            ? "border-amber-300/40 ring-1 ring-amber-200/20"
            : "border-[#d7b56a] ring-1 ring-[#f0d9a0]")
      )}
    >
      <div className="flex items-center justify-center gap-2">
        <Sparkles
          className={cn("size-4", isDark ? "text-amber-300" : "text-[#e0b84a]")}
          aria-hidden
        />
        <h3
          className={cn(
            "text-center font-heading text-2xl tracking-tight sm:text-[1.7rem]",
            isDark ? "text-white" : "text-[#12182c]"
          )}
        >
          {plan.name || "Plan"}
        </h3>
        <Sparkles
          className={cn("size-4", isDark ? "text-amber-300" : "text-[#e0b84a]")}
          aria-hidden
        />
      </div>

      <p
        className={cn(
          "mt-3 text-center font-heading text-5xl leading-none tracking-tight",
          isDark ? "text-rose-300" : "text-[#9d2f62]"
        )}
      >
        ₹{formatPrice(plan.price)}
      </p>

      {offer ? (
        <div className="mt-3 flex items-center justify-center gap-2">
          <span
            className={cn(
              "text-base font-medium line-through",
              isDark ? "text-slate-400" : "text-slate-500"
            )}
          >
            ₹{formatPrice(offer.compare)}
          </span>
          <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
            Save ₹{formatPrice(offer.save)}
          </span>
        </div>
      ) : null}

      <p
        className={cn(
          "mt-3 flex items-center justify-center gap-1.5 text-sm font-medium",
          isDark ? "text-slate-300" : "text-[#3f4454]"
        )}
      >
        <CalendarDays
          className={cn("size-4", isDark ? "text-rose-300" : "text-[#9d2f62]")}
        />
        {durationLabel(days)} • {days} {days === 1 ? "Day" : "Days"}
      </p>

      <div
        className={cn(
          "mt-4 border-t",
          isDark ? "border-white/10" : "border-[#ead9b4]"
        )}
      />

      <ul className="mt-4 flex flex-1 flex-col gap-2.5">
        {points.map((point, index) => (
          <li
            key={`${plan.id}-point-${index}`}
            className={cn(
              "flex items-start gap-2.5 text-sm leading-6",
              isDark ? "text-slate-200" : "text-[#2c3140]"
            )}
          >
            <Check
              className={cn(
                "mt-1 size-4 shrink-0",
                isDark ? "text-sky-300" : "text-[#3b6fd8]"
              )}
              strokeWidth={2.6}
            />
            {point}
          </li>
        ))}
      </ul>

      {onAction ? (
        <button
          type="button"
          onClick={onAction}
          disabled={actionDisabled}
          className={cn(
            "mt-6 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgba(157,47,98,0.8)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70",
            "bg-linear-to-r from-[#7a2158] via-[#b4336a] to-[#e24b6a]"
          )}
        >
          {actionBusy ? "Starting…" : `${actionLabel} →`}
        </button>
      ) : null}
    </article>
  );
}
