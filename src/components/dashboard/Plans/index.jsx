"use client";

import { useState } from "react";
import { toast } from "sonner";
import PagePanel from "@/components/dashboard/_builder/PagePanel";
import PlanCard from "@/components/plans/_builder/PlanCard";
import { useDashboardTheme } from "@/lib/dashboard/ThemeProvider";
import { useAuth } from "@/components/auth";
import { createOrder } from "@/lib/api/client/orders";
import { verifyPayment } from "@/lib/api/client/payments";
import { openRazorpayCheckout } from "@/lib/payments/razorpay";
import { cn } from "@/lib/cn";

const PRODUCT_SECTIONS = [
  {
    id: "flipbook",
    title: "Flipbook",
    description: "Credits for creating flipbooks.",
  },
  {
    id: "photo_selection",
    title: "Photo Selection",
    description: "Credits for photo selection.",
  },
  {
    id: "all",
    title: "All",
    description: "One balance for flipbooks and photo selection.",
  },
];

function plansByProduct(plans) {
  return PRODUCT_SECTIONS.map((section) => ({
    ...section,
    plans: plans.filter((plan) => (plan.product || "flipbook") === section.id),
  })).filter((section) => section.plans.length > 0);
}

export default function Plans({ plans = [], error }) {
  const { isDark } = useDashboardTheme();
  const { user, refreshUser } = useAuth();
  const [buyingPlanId, setBuyingPlanId] = useState(null);
  const [product, setProduct] = useState("flipbook");
  const activePlans = plans.filter((plan) => plan.is_active !== false);
  const sections = plansByProduct(activePlans);
  const active = sections.find((section) => section.id === product) || sections[0];

  async function handleBuyNow(plan) {
    if (!plan?.id || buyingPlanId != null) return;

    setBuyingPlanId(plan.id);
    try {
      const { order, razorpay } = await createOrder(plan.id);

      openRazorpayCheckout({
        razorpay,
        order,
        prefill: {
          name: [user?.first_name, user?.last_name].filter(Boolean).join(" "),
          email: user?.email || "",
          contact: String(user?.phone || "").replace(/\D/g, ""),
        },
        onSuccess: async (response) => {
          try {
            await verifyPayment(response);
            await refreshUser();
            toast.success("Payment verified successfully.");
          } catch (err) {
            toast.error(err?.message || "Payment verification failed");
          }
        },
        onDismiss() {
          toast.message("Payment cancelled");
        },
      });
    } catch (err) {
      toast.error(err?.message || "Could not start payment");
    } finally {
      setBuyingPlanId(null);
    }
  }

  return (
    <PagePanel
      simple
      wide
      eyebrow="Billing"
      title="Plans & Credits"
      description={
        error
          ? "We couldn’t load plans right now."
          : "Flipbook and Photo Selection stay separate. All can be used for either."
      }
    >
      {error ? (
        <div
          className={cn(
            "rounded-2xl border px-5 py-8 text-center text-sm",
            isDark
              ? "border-rose-400/30 bg-rose-500/10 text-rose-100"
              : "border-rose-200/80 bg-rose-50/80 text-rose-700"
          )}
        >
          {error}
        </div>
      ) : activePlans.length === 0 ? (
        <div
          className={cn(
            "rounded-2xl border border-dashed px-5 py-10 text-center",
            isDark
              ? "border-white/20 bg-white/8"
              : "border-stone-300 bg-white/50"
          )}
        >
          <p
            className={cn(
              "text-sm font-semibold",
              isDark ? "text-white" : "text-slate-900"
            )}
          >
            No plans available
          </p>
          <p
            className={cn(
              "mt-2 text-sm",
              isDark ? "text-slate-300" : "text-slate-600"
            )}
          >
            Check back soon — new credit packs will show up here.
          </p>
        </div>
      ) : (
        <div>
          <div className="flex justify-center">
            <div className={cn("inline-flex items-center gap-1 rounded-full border p-1", isDark ? "border-white/15 bg-white/10" : "border-[#e6d3a4] bg-[#fffaf2] shadow-sm")}>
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
          <p className={cn("mt-3 text-center text-sm", isDark ? "text-slate-400" : "text-slate-500")}>{active.description}</p>
          <div className="mt-4 grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {active.plans.map((plan) => (
            <PlanCard
              key={plan.id ?? plan.name}
              plan={plan}
              isDark={isDark}
              featured={/plus/i.test(plan.name || "")}
              actionBusy={buyingPlanId === plan.id}
              actionDisabled={buyingPlanId != null}
              onAction={() => handleBuyNow(plan)}
            />
          ))}
          </div>
        </div>
      )}
    </PagePanel>
  );
}
