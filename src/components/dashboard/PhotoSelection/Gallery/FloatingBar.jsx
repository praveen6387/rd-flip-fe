"use client";
import { CheckCircle2, Eye, Heart, Loader2, Lock, Sparkles } from "lucide-react";
import { selectionQuote } from "@/lib/photo-selection/rules";

export function selectionProgress(rules, selectedCount, totalCount) {
  const quote = selectionQuote(rules, selectedCount, totalCount);
  const sheets = `${quote.estimatedSheets} sheet${quote.estimatedSheets === 1 ? "" : "s"}`;
  const charge = quote.totalExtraCharge > 0 ? ` · Extra ₹${quote.totalExtraCharge}` : "";
  if (quote.mode === "FIXED") {
    const ready = quote.remaining === 0;
    const remaining = quote.remaining;
    return { canConfirm: ready, badge: `${selectedCount} selected · ${sheets}`, message: ready ? `Target reached.${charge}` : remaining > 0 ? `${remaining} remaining · ${sheets}` : `Deselect ${-remaining} · ${sheets}` };
  }
  if (quote.mode === "MIN_EXTRA") {
    const ready = quote.remaining === 0;
    return { canConfirm: ready, badge: `${selectedCount} selected · ${sheets}`, message: ready ? (quote.extraPhotos ? `+${quote.extraPhotos} extra · ${quote.extraSheets} extra sheets${charge}` : `Included package reached${charge}`) : `${quote.remaining} remaining · ${sheets}` };
  }
  return { canConfirm: selectedCount > 0, badge: `${selectedCount} selected · ${sheets}`, message: selectedCount ? `Ready to confirm · ${sheets}` : "Select at least 1 photo" };
}

function SelectionSummary({ progress, selectedCount, saving, locked, onReview, onConfirm, onSummary }) {
  const badge = `w-fit max-w-full rounded-full border px-2 py-0.5 text-[11px] leading-4 font-semibold ${progress.canConfirm ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-300" : "border-amber-500/30 bg-amber-500/20 text-amber-300"}`;
  const reviewButton = "inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-semibold disabled:opacity-40 sm:flex-none";
  const summaryButton = "inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-emerald-700 bg-emerald-950 px-3 py-2 text-xs font-semibold text-emerald-300 sm:flex-none";
  const canConfirm = progress.canConfirm && !saving;
  const confirmButton = `inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-70 sm:flex-none ${canConfirm ? "bg-emerald-600 text-white" : "cursor-not-allowed bg-stone-800 text-stone-400"}`;
  return (
    <>
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-rose-500/30 bg-rose-500/20 text-rose-400"><Heart className="size-5 fill-rose-500" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
            <span className="text-sm font-bold">{selectedCount} selected</span>
            <span className={badge}>{progress.badge}</span>
          </div>
          {locked ? <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-emerald-400 sm:mt-0"><Lock className="mt-0.5 size-3 shrink-0" />Selections locked and confirmed</p> : saving ? <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-amber-300 sm:mt-0"><Loader2 className="mt-0.5 size-3 shrink-0 animate-spin" />Saving…</p> : <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-stone-300 sm:mt-0"><CheckCircle2 className="mt-0.5 size-3 shrink-0 text-emerald-400" /><span className="min-w-0">Auto-saved · {progress.message}</span></p>}
        </div>
      </div>
      <div className="flex w-full shrink-0 gap-2 sm:w-auto">
        <button type="button" disabled={!selectedCount} onClick={onReview} className={reviewButton}><Eye className="size-3.5" />Review</button>
        {locked ? <button type="button" onClick={onSummary} className={summaryButton}><Sparkles className="size-3.5" />Summary</button> : <button type="button" disabled={!canConfirm} onClick={onConfirm} className={confirmButton}><CheckCircle2 className="size-4" />Confirm</button>}
      </div>
    </>
  );
}

export default function GalleryFloatingBar({ project, rules, selectedCount, totalCount, saving, locked, inline, onReview, onConfirm, onSummary }) {
  const progress = selectionProgress(rules || project, selectedCount, totalCount);
  const bar = (
    <div className="pointer-events-auto flex w-full max-w-2xl flex-col gap-3 rounded-2xl border border-stone-700/60 bg-stone-900/95 px-3 py-3 text-white shadow-2xl backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-4">
      <SelectionSummary progress={progress} selectedCount={selectedCount} saving={saving} locked={locked} onReview={onReview} onConfirm={onConfirm} onSummary={onSummary} />
    </div>
  );
  if (inline) return bar;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 sm:bottom-6">
      {bar}
    </div>
  );
}
