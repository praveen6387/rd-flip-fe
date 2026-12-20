"use client";

import { Calendar, Download, KeyRound, Loader2 } from "lucide-react";
import DateField from "../_builder/DateField";

function todayInputDate() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function GalleryAccess({ form, accessCode, updating, saving, onCode, onDeadline, onWelcome, onDownload, onUpdate }) {
  const today = todayInputDate();
  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/80 p-4">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-sm font-bold text-stone-800"><KeyRound className="size-3.5 text-amber-600" />Access code and selection deadline</span>
        </div>
        <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-stretch">
          <label className="rounded-xl border border-stone-200 bg-white px-2.5 py-2 lg:w-[13.5rem] lg:shrink-0">
            <span className="mb-1 block text-sm font-bold tracking-wider text-stone-500 uppercase">Access code</span>
            <span className="flex items-center gap-2">
              <input inputMode="numeric" maxLength={6} value={accessCode} onChange={(event) => onCode(event.target.value.replace(/\D/g, "").slice(0, 6))} className="w-[6.5rem] shrink-0 font-mono text-lg tracking-[0.2em] outline-none" />
              <button type="button" disabled={updating || saving} onClick={onUpdate} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-700 px-2.5 py-1.5 text-sm font-bold text-white shadow-sm disabled:opacity-50">{updating ? <Loader2 className="size-3.5 animate-spin" /> : null}{updating ? "Saving…" : "Update"}</button>
            </span>
          </label>
          <label className="rounded-xl border border-stone-200 bg-white px-2.5 py-2 lg:w-[15.5rem] lg:shrink-0">
            <span className="mb-1 flex items-center gap-1 text-sm font-bold tracking-wider text-stone-500 uppercase"><Calendar className="size-3" />Selection deadline</span>
            <DateField compact value={form.selectionDeadline || ""} onChange={onDeadline} min={today} placeholder="Select deadline" />
          </label>
          <div className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-2.5 py-2 lg:min-w-[18rem]">
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-sm font-bold tracking-wider text-stone-500 uppercase"><Download className="size-3" />Client download</span>
              <span className="mt-0.5 block text-sm font-normal text-stone-500">Show or hide the download button when the client opens a photo.</span>
            </span>
            <span className="inline-flex shrink-0 rounded-full border border-stone-200 bg-stone-50 p-0.5">
              {[{ label: "Show", value: true }, { label: "Hide", value: false }].map((option) => {
                const selected = (form.clientDownloadEnabled !== false) === option.value;
                return (
                  <button key={option.label} type="button" onClick={() => onDownload(option.value)} className={`rounded-full px-3 py-1 text-sm font-bold ${selected ? "bg-amber-700 text-white" : "text-stone-600"}`}>{option.label}</button>
                );
              })}
            </span>
          </div>
        </div>
      </div>
      <label className="block text-sm font-bold text-stone-700">Welcome message
        <span className="mt-0.5 block text-sm font-normal text-stone-500">Shown under the selection title after the client opens the selection, and added at the end of the WhatsApp message.</span>
        <textarea rows={2} maxLength={4000} value={form.welcomeMessage || ""} onChange={(event) => onWelcome(event.target.value)} className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-normal outline-none focus:ring-2 focus:ring-amber-500" />
      </label>
    </div>
  );
}
