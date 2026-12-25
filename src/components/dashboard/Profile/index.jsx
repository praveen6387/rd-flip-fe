"use client";

import { CalendarDays, Mail, Phone } from "lucide-react";
import PagePanel from "@/components/dashboard/_builder/PagePanel";
import SocialLinks from "./_builder/SocialLinks";
import WatermarkSettings from "./_builder/WatermarkSettings";
import { useDashboardTheme } from "@/lib/dashboard/ThemeProvider";
import { PROFILE_IMAGES } from "@/lib/dashboard/images";
import { cn } from "@/lib/cn";
import { useAuth } from "@/components/auth";

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getInitials(user) {
  const first = user?.first_name?.[0] ?? "";
  const last = user?.last_name?.[0] ?? "";
  return `${first}${last}`.toUpperCase() || "U";
}

function ContactCard({ label, value, icon: Icon, iconClass, isDark }) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3 rounded-2xl border px-4 py-3.5 backdrop-blur-xl",
        isDark ? "border-white/10 bg-white/8" : "border-white/45 bg-white/25"
      )}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          iconClass
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p
          className={cn(
            "text-xs",
            isDark ? "text-slate-400" : "text-slate-500"
          )}
        >
          {label}
        </p>
        <p
          className={cn(
            "truncate text-sm font-semibold",
            isDark ? "text-white" : "text-slate-900"
          )}
        >
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

export default function Profile() {
  const { isDark } = useDashboardTheme();
  const { user } = useAuth();

  if (!user) {
    return (
      <PagePanel>
        <div
          className={cn(
            "rounded-2xl border px-5 py-8 text-center text-[15px]",
            isDark
              ? "border-rose-400/30 bg-rose-500/10 text-rose-100"
              : "border-rose-200/80 bg-rose-50/80 text-rose-700"
          )}
        >
          Profile unavailable
        </div>
      </PagePanel>
    );
  }

  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(" ") || "—";
  const initials = getInitials(user);

  return (
    <PagePanel>
      <div className="dash-stagger space-y-4">
        <section
          className={cn(
            "relative overflow-hidden rounded-[1.75rem] border px-4 py-4 backdrop-blur-xl sm:px-5 sm:py-6",
            isDark
              ? "border-white/10 bg-white/8"
              : "border-white/50 bg-white/20"
          )}
        >
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat",
              isDark ? "opacity-25" : "opacity-70"
            )}
            style={{ backgroundImage: `url(${PROFILE_IMAGES.hero})` }}
          />
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-0",
              isDark ? "bg-[#0c1220]/55" : "bg-white/10"
            )}
          />
          <div className="relative">
            <div className="flex items-center gap-4">
              <span className="grid size-20 shrink-0 place-items-center rounded-full bg-linear-to-br from-sky-400 via-indigo-500 to-fuchsia-500 text-3xl font-semibold text-white shadow-lg shadow-indigo-500/30">
                {initials}
              </span>
              <div className="min-w-0">
                <h2
                  className={cn(
                    "truncate text-2xl font-semibold tracking-tight",
                    isDark ? "text-white" : "text-slate-900"
                  )}
                >
                  {fullName}
                </h2>
                <p
                  className={cn(
                    "mt-0 text-sm font-medium",
                    isDark ? "text-slate-300" : "text-slate-700"
                  )}
                >
                  {user.studio_name || "Studio"}
                </p>
                <p
                  className={cn(
                    "mt-1 text-sm",
                    isDark ? "text-slate-300" : "text-slate-500"
                  )}
                >
                  Your studio profile, social links, and watermark.
                </p>
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <ContactCard
                label="Email"
                value={user.email}
                icon={Mail}
                iconClass="bg-sky-100 text-sky-600"
                isDark={isDark}
              />
              <ContactCard
                label="Phone"
                value={user.phone}
                icon={Phone}
                iconClass="bg-emerald-100 text-emerald-600"
                isDark={isDark}
              />
              <ContactCard
                label="Date of birth"
                value={formatDate(user.dob)}
                icon={CalendarDays}
                iconClass="bg-violet-100 text-violet-600"
                isDark={isDark}
              />
            </div>
          </div>
        </section>

        <SocialLinks user={user} isDark={isDark} />
        <WatermarkSettings user={user} isDark={isDark} />
      </div>
    </PagePanel>
  );
}
