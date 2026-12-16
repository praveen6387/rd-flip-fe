"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Check, Loader2, Phone, Sparkles, Type } from "lucide-react";
import { toast } from "sonner";
import PagePanel from "@/components/dashboard/_builder/PagePanel";
import ViewportCenterOverlay from "@/components/dashboard/_builder/ViewportCenterOverlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useDashboardTheme } from "@/lib/dashboard/ThemeProvider";
import { createFlipbook } from "@/lib/api/client/flipbook";
import { uploadCoverImages } from "@/lib/api/client/s3";
import { ROUTES } from "@/lib/routes";
import { useAuth } from "@/components/auth";
import ImageCovers from "./_builder/ImageCovers";
import SongPicker from "./_builder/SongPicker";
import { cn } from "@/lib/cn";
import {
  formatCreditExpireDate,
  getFlipbookBalances,
  getFlipbookCredit,
  getFlipbookPlanType,
  hasUsableCredit,
  isCreditExpired,
} from "@/lib/credits";

function FacebookIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v9h4v-9h3.2L17 11h-4V9c0-.6.4-1 1-1Z" />
    </svg>
  );
}

function InstagramIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
      aria-hidden
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function isLabPlan(plan) {
  return String(plan || "").toLowerCase().includes("lab");
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function NoCreditsState({ isDark, expireLabel, reason }) {
  const expired = reason === "expired";

  return (
    <PagePanel
      simple
      eyebrow="Create"
      title="New flipbook"
      description="Credits are required before you can start a new album."
    >
      <div
        className={cn(
          "mx-auto max-w-md rounded-[1.6rem] border border-dashed px-6 py-8 text-center sm:px-8",
          isDark
            ? "border-white/12 bg-[#121820]/68 backdrop-blur-2xl"
            : "border-white/70 bg-white/62 backdrop-blur-2xl"
        )}
      >
        <span
          className={cn(
            "mx-auto grid size-12 place-items-center rounded-2xl",
            isDark
              ? "bg-rose-400/15 text-rose-300"
              : "bg-rose-100 text-rose-700"
          )}
        >
          <Sparkles className="size-5" />
        </span>
        <h3
          className={cn(
            "mt-4 text-lg font-semibold tracking-tight",
            isDark ? "text-white" : "text-slate-900"
          )}
        >
          {expired ? "Credits expired" : "No credits available"}
        </h3>
        <p
          className={cn(
            "mt-2 text-sm leading-6",
            isDark ? "text-slate-300" : "text-slate-600"
          )}
        >
          {expired
            ? "Your credits have expired. You need an active credit to create a new flipbook."
            : "You need 1 credit to create a new flipbook."}
        </p>
        {expireLabel ? (
          <p
            className={cn(
              "mt-1 text-xs",
              isDark ? "text-slate-400" : "text-slate-500"
            )}
          >
            {expired ? `Expired on ${expireLabel}` : `Expires: ${expireLabel}`}
          </p>
        ) : null}
        <Link
          href={ROUTES.dashboardPlans}
          prefetch={false}
          className="mt-6 inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-linear-to-r from-sky-500 to-rose-500 px-5 text-sm font-semibold text-white transition hover:brightness-110 active:scale-[0.98]"
        >
          View Plans
        </Link>
      </div>
    </PagePanel>
  );
}

function FieldShell({ label, hint, htmlFor, required, isDark, children }) {
  return (
    <div className="min-w-0 space-y-2.5">
      <div className="flex h-6 items-center justify-between gap-2">
        <Label
          htmlFor={htmlFor}
          className={cn(
            "text-[15px] font-semibold",
            isDark ? "text-white" : "text-slate-900"
          )}
        >
          {label}
          {required ? (
            <span className="ml-1 text-rose-500 normal-case tracking-normal">
              *
            </span>
          ) : (
            <span
              className={cn(
                "ml-2 text-[13px] font-medium",
                isDark ? "text-slate-400" : "text-slate-500"
              )}
            >
              optional
            </span>
          )}
        </Label>
        {hint ? (
          <span
            className={cn(
              "shrink-0 text-[13px] font-medium",
              isDark ? "text-slate-300" : "text-slate-600"
            )}
          >
            {hint}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

const CREATE_STEPS = [
  {
    id: "upload",
    title: "Upload your photos",
    activeText: "Sending each photo safely",
  },
  {
    id: "save",
    title: "Save your flipbook",
    activeText: "Putting the pages together",
  },
];

function createStepStatus(phase, id) {
  if (phase === "done") return "done";
  const order = CREATE_STEPS.map((step) => step.id);
  const current = order.indexOf(phase);
  const index = order.indexOf(id);
  if (current > index) return "done";
  if (current === index) return "active";
  return "wait";
}

function CreateProgress({ state, isDark }) {
  const finished = state.phase === "done";
  const uploadPercent = Math.round(
    (state.current / Math.max(state.total, 1)) * 100
  );
  const [savePercent, setSavePercent] = useState(0);

  useEffect(() => {
    if (state.phase === "done") {
      setSavePercent(100);
      return;
    }
    if (state.phase !== "save") {
      setSavePercent(0);
      return;
    }

    const started = Date.now();
    setSavePercent(6);
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - started;
      const next = Math.min(92, Math.round(6 + 86 * (1 - Math.exp(-elapsed / 3500))));
      setSavePercent(next);
    }, 200);

    return () => window.clearInterval(timer);
  }, [state.phase]);

  return (
    <div
      className={cn(
        "w-full max-w-md rounded-2xl border px-5 py-5 shadow-2xl sm:px-6",
        isDark
          ? "border-white/15 bg-slate-900/95 text-white"
          : "border-white/70 bg-white/95 text-slate-900"
      )}
    >
      <p className="text-[11px] font-medium tracking-[0.18em] text-sky-600 uppercase">
        {finished ? "All set" : "Creating your flipbook"}
      </p>
      <ol className="mt-5">
        {CREATE_STEPS.map((step, index) => {
          const status = createStepStatus(state.phase, step.id);
          const last = index === CREATE_STEPS.length - 1;
          return (
            <li key={step.id} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full",
                    status === "done" && "bg-emerald-500 text-white",
                    status === "active" &&
                      (isDark
                        ? "bg-sky-400/15 text-sky-300"
                        : "bg-sky-50 text-sky-600"),
                    status === "wait" &&
                      (isDark
                        ? "border border-white/15 text-slate-500"
                        : "border border-slate-200 text-slate-300")
                  )}
                >
                  {status === "done" ? (
                    <Check className="size-3.5" strokeWidth={2.5} />
                  ) : status === "active" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <span className="size-1.5 rounded-full bg-current" />
                  )}
                </span>
                {last ? null : (
                  <span
                    className={cn(
                      "my-1 w-px flex-1",
                      status === "done"
                        ? "bg-emerald-400/70"
                        : isDark
                          ? "bg-white/10"
                          : "bg-slate-200"
                    )}
                  />
                )}
              </div>
              <div className={cn("min-w-0 flex-1", last ? "pb-0" : "pb-5")}>
                <p
                  className={cn(
                    "text-[15px] font-semibold leading-7",
                    status === "wait" &&
                      (isDark ? "text-slate-500" : "text-slate-400")
                  )}
                >
                  {step.title}
                </p>
                {status === "active" ? (
                  <div className="mt-1">
                    <div className="flex items-center justify-between gap-3">
                      <p
                        className={cn(
                          "text-sm",
                          isDark ? "text-slate-300" : "text-slate-500"
                        )}
                      >
                        {step.id === "upload"
                          ? `${state.current} of ${state.total} photos`
                          : step.activeText}
                      </p>
                      <p className="text-sm font-semibold tabular-nums text-sky-600">
                        {step.id === "upload" ? `${uploadPercent}%` : `${savePercent}%`}
                      </p>
                    </div>
                    <Progress
                      value={step.id === "upload" ? uploadPercent : savePercent}
                      className="mt-2.5 h-1.5"
                    />
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      {finished ? (
        <div
          className={cn(
            "mt-5 border-t pt-4",
            isDark ? "border-white/10" : "border-slate-200"
          )}
        >
          <p className="text-lg font-semibold tracking-tight">
            Your flipbook is ready
          </p>
          <p
            className={cn(
              "mt-1 text-sm",
              isDark ? "text-slate-300" : "text-slate-500"
            )}
          >
            Opening your albums
          </p>
        </div>
      ) : null}
    </div>
  );
}

function glassInput(isDark) {
  return cn(
    "h-11 rounded-xl border px-3.5 text-[15px] shadow-none",
    isDark
      ? "border-white/12 bg-[#1a222d] text-white placeholder:text-slate-500 focus-visible:border-sky-400/50 focus-visible:bg-[#1f2936] focus-visible:ring-sky-400/20"
      : "border-[#e0d5c4]/90 bg-[#fffcf8]/95 text-slate-900 placeholder:text-slate-400 focus-visible:border-sky-400/60 focus-visible:bg-white focus-visible:ring-sky-300/30"
  );
}

export default function CreateFlipbook({ error, songs = [] }) {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const { isDark } = useDashboardTheme();
  const lab = isLabPlan(getFlipbookPlanType(user));

  const [form, setForm] = useState({
    title: "",
    description: "",
    date: todayISO(),
    studio_name: user?.studio_name || "",
    whatsapp_number: user?.whatsapp_number || "",
    instagram_url: user?.instagram_url || "",
    facebook_url: user?.facebook_url || "",
    song_id: "",
    song_start: null,
    song_end: null,
  });
  const [covers, setCovers] = useState({
    front: [],
    back: [],
    middle: [],
  });
  const [submitState, setSubmitState] = useState(null);
  const [formError, setFormError] = useState("");

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function fail(message) {
    setFormError(message);
    toast.error(message);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitState) return;
    setFormError("");

    if (!form.title.trim()) {
      fail("Please add a flipbook title.");
      return;
    }

    if (!form.date) {
      fail("Please choose a date.");
      return;
    }

    const photoCount =
      covers.front.length + covers.back.length + covers.middle.length;

    if (!photoCount) {
      fail("Add at least one photo.");
      return;
    }

    try {
      setSubmitState({
        phase: "upload",
        current: 0,
        total: photoCount,
      });
      const images = await uploadCoverImages(covers, (progress) => {
        setSubmitState({ phase: "upload", ...progress });
      });

      setSubmitState({
        phase: "save",
        current: photoCount,
        total: photoCount,
      });

      const payload = {
        title: form.title.trim(),
        date: form.date,
        description: form.description.trim(),
        images,
      };

      if (form.song_id) {
        payload.song_id = form.song_id;
        if (form.song_start != null && form.song_end != null) {
          payload.song_start = form.song_start;
          payload.song_end = form.song_end;
        }
      }

      if (lab) {
        payload.studio_name = form.studio_name.trim();
        payload.whatsapp_number = form.whatsapp_number.trim();
        payload.instagram_url = form.instagram_url.trim();
        payload.facebook_url = form.facebook_url.trim();
      }

      await createFlipbook(payload);
      try {
        await refreshUser();
      } catch {
        // Flipbook is already saved; keep navigating with current session data.
      }
      setSubmitState({
        phase: "done",
        current: photoCount,
        total: photoCount,
      });
      await new Promise((resolve) => setTimeout(resolve, 1100));
      router.push(ROUTES.dashboardFlipbook);
    } catch (submitError) {
      fail(submitError.message || "Could not create flipbook.");
      setSubmitState(null);
    }
  }

  if (error || !user) {
    return (
      <PagePanel
        simple
        eyebrow="Create"
        title="New flipbook"
        description="We couldn't load your studio plan right now."
      >
        <div
          className={cn(
            "rounded-2xl border px-5 py-8 text-center text-sm",
            isDark
              ? "border-rose-400/30 bg-rose-500/10 text-rose-100"
              : "border-rose-200/80 bg-rose-50/80 text-rose-700"
          )}
        >
          {error || "Profile unavailable"}
        </div>
      </PagePanel>
    );
  }

  const covering = getFlipbookBalances(user);
  const leftCredit = getFlipbookCredit(user);
  const expired =
    covering.length > 0 &&
    covering.every((balance) => isCreditExpired(balance.expiry_date));
  const expireLabel = formatCreditExpireDate(covering[0]?.expiry_date);

  if (!hasUsableCredit(user)) {
    return (
      <NoCreditsState
        isDark={isDark}
        expireLabel={expireLabel}
        reason={expired ? "expired" : "empty"}
      />
    );
  }

  return (
    <PagePanel
      simple
      eyebrow="Create"
      title="New flipbook"
      description={
        lab
          ? "Add the story details, then the studio ads that appear on this lab flipbook."
          : "Give this flipbook a title and date. Description can wait."
      }
      actions={
        <div
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium",
            isDark
              ? "border-sky-400/25 bg-sky-400/10 text-sky-200"
              : "border-sky-300/70 bg-sky-50/90 text-sky-900"
          )}
        >
          <Sparkles className="size-3.5 opacity-80" />
          {leftCredit} {leftCredit === 1 ? "credit" : "credits"} available
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="dash-stagger relative space-y-7">
        {formError ? (
          <div
            role="alert"
            className={cn(
              "rounded-2xl border px-4 py-3.5 text-[15px]",
              isDark
                ? "border-rose-400/35 bg-rose-500/15 text-rose-100"
                : "border-rose-200 bg-rose-50 text-rose-800"
            )}
          >
            {formError}
          </div>
        ) : null}
        <section
          className={cn(
            "relative z-20 space-y-5 rounded-[1.6rem] border p-5 sm:p-7",
            isDark
              ? "border-white/12 bg-[#121820]/68 backdrop-blur-2xl"
              : "border-white/70 bg-white/62 shadow-[0_18px_40px_-24px_rgba(80,90,140,0.32)] backdrop-blur-2xl"
          )}
        >
          <div>
            <h3
              className={cn(
                "text-lg font-semibold tracking-tight",
                isDark ? "text-white" : "text-slate-900"
              )}
            >
              Flipbook
            </h3>
            <p
              className={cn(
                "mt-1.5 text-[15px] leading-6",
                isDark ? "text-slate-300" : "text-slate-600"
              )}
            >
              The basics clients will see first.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10.5rem] sm:items-end">
            <FieldShell
              label="Title"
              htmlFor="flipbook-title"
              required
              isDark={isDark}
            >
              <div className="relative">
                <Type
                  className={cn(
                    "pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2",
                    isDark ? "text-slate-500" : "text-slate-400"
                  )}
                />
                <Input
                  id="flipbook-title"
                  name="title"
                  required
                  maxLength={80}
                  placeholder="Riya and Aman"
                  value={form.title}
                  onChange={(event) => update("title", event.target.value)}
                  className={cn(glassInput(isDark), "pl-9")}
                />
              </div>
            </FieldShell>

            <FieldShell
              label="Date"
              htmlFor="flipbook-date"
              required
              isDark={isDark}
            >
              <div className="relative">
                <CalendarDays
                  className={cn(
                    "pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2",
                    isDark ? "text-slate-500" : "text-slate-400"
                  )}
                />
                <Input
                  id="flipbook-date"
                  name="date"
                  type="date"
                  required
                  value={form.date}
                  onChange={(event) => update("date", event.target.value)}
                  className={cn(glassInput(isDark), "w-full pl-9")}
                />
              </div>
            </FieldShell>
          </div>

          <div className="grid grid-cols-2 items-start gap-4">
            <FieldShell
              label="Description"
              htmlFor="flipbook-description"
              isDark={isDark}
              hint={`${form.description.length}/80`}
            >
              <Input
                id="flipbook-description"
                name="description"
                maxLength={80}
                placeholder="Short note about this album"
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                className={glassInput(isDark)}
              />
            </FieldShell>

            <FieldShell
              label="Song"
              htmlFor="flipbook-song"
              isDark={isDark}
            >
              <SongPicker
                isDark={isDark}
                value={form.song_id}
                onChange={(songId) =>
                  setForm((current) => ({
                    ...current,
                    song_id: songId,
                    song_start: songId ? current.song_start : null,
                    song_end: songId ? current.song_end : null,
                  }))
                }
                onTrimChange={(start, end) =>
                  setForm((current) => ({
                    ...current,
                    song_start: start,
                    song_end: end,
                  }))
                }
                initialSongs={songs}
              />
            </FieldShell>
          </div>
        </section>

        {lab ? (
          <section
            className={cn(
              "space-y-5 rounded-[1.6rem] border p-5 sm:p-7",
              isDark
                ? "border-white/12 bg-[#121820]/68 backdrop-blur-2xl"
                : "border-white/70 bg-white/62 shadow-[0_18px_40px_-24px_rgba(80,90,140,0.32)] backdrop-blur-2xl"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3
                  className={cn(
                    "text-lg font-semibold tracking-tight",
                    isDark ? "text-white" : "text-slate-900"
                  )}
                >
                  Studio advertise
                </h3>
                <p
                  className={cn(
                    "mt-1.5 text-[15px]",
                    isDark ? "text-slate-400" : "text-slate-600"
                  )}
                >
                  Prefills from profile — edit if needed.
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold tracking-wide",
                  isDark
                    ? "border-sky-400/30 bg-sky-400/15 text-sky-200"
                    : "border-sky-300/70 bg-sky-100/80 text-sky-800"
                )}
              >
                Lab plan
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldShell
                label="Studio name"
                htmlFor="studio_name"
                isDark={isDark}
              >
                <Input
                  id="studio_name"
                  name="studio_name"
                  placeholder="Praveen Studio"
                  value={form.studio_name}
                  onChange={(event) => update("studio_name", event.target.value)}
                  className={glassInput(isDark)}
                />
              </FieldShell>

              <FieldShell
                label="WhatsApp number"
                htmlFor="whatsapp_number"
                isDark={isDark}
              >
                <div className="relative">
                  <Phone
                    className={cn(
                      "pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2",
                      isDark ? "text-slate-500" : "text-slate-400"
                    )}
                  />
                  <Input
                    id="whatsapp_number"
                    name="whatsapp_number"
                    type="tel"
                    placeholder="+919876543210"
                    value={form.whatsapp_number}
                    onChange={(event) =>
                      update("whatsapp_number", event.target.value)
                    }
                    className={cn(glassInput(isDark), "pl-9")}
                  />
                </div>
              </FieldShell>

              <FieldShell
                label="Instagram URL"
                htmlFor="instagram_url"
                isDark={isDark}
              >
                <div className="relative">
                  <InstagramIcon
                    className={cn(
                      "pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2",
                      isDark ? "text-slate-500" : "text-slate-400"
                    )}
                  />
                  <Input
                    id="instagram_url"
                    name="instagram_url"
                    type="url"
                    placeholder="https://instagram.com/studio"
                    value={form.instagram_url}
                    onChange={(event) =>
                      update("instagram_url", event.target.value)
                    }
                    className={cn(glassInput(isDark), "pl-9")}
                  />
                </div>
              </FieldShell>

              <FieldShell
                label="Facebook URL"
                htmlFor="facebook_url"
                isDark={isDark}
              >
                <div className="relative">
                  <FacebookIcon
                    className={cn(
                      "pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2",
                      isDark ? "text-slate-500" : "text-slate-400"
                    )}
                  />
                  <Input
                    id="facebook_url"
                    name="facebook_url"
                    type="url"
                    placeholder="https://facebook.com/studio"
                    value={form.facebook_url}
                    onChange={(event) =>
                      update("facebook_url", event.target.value)
                    }
                    className={cn(glassInput(isDark), "pl-9")}
                  />
                </div>
              </FieldShell>
            </div>
          </section>
        ) : null}

        <ImageCovers
          covers={covers}
          onChange={setCovers}
          isDark={isDark}
        />

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="submit"
            disabled={Boolean(submitState)}
            className={cn(
              "h-10 !cursor-pointer rounded-full px-6 text-sm",
              isDark
                ? "bg-white/12 text-white hover:bg-white/18"
                : "bg-slate-900 text-white hover:bg-slate-800"
            )}
          >
            {submitState ? "Working…" : "Create flipbook"}
          </Button>
        </div>

        {submitState ? (
          <ViewportCenterOverlay isDark={isDark}>
            <CreateProgress state={submitState} isDark={isDark} />
          </ViewportCenterOverlay>
        ) : null}
      </form>
    </PagePanel>
  );
}
