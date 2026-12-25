"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Calendar, Camera, CheckCircle2, Heart, IndianRupee, KeyRound, Loader2, Lock, MessageSquare, Sparkles, User, Users, X } from "lucide-react";
import { confirmPublicSelection, getPublicAlbum, getPublicSelectionPreview, requestSelectionReopen, syncPublicSelection, togglePublicPhoto, updatePublicPhoto } from "@/lib/photo-selection/store";
import { grantedSelection, grantSelection } from "@/lib/photo-selection/grant";
import { clientSelectBlock, selectionQuote, selectionRuleText } from "@/lib/photo-selection/rules";
import GalleryPhotoCard from "../Gallery/PhotoCard";
import GalleryFilterBar from "../Gallery/FilterBar";
import GalleryFloatingBar from "../Gallery/FloatingBar";
import GalleryLightbox from "../Gallery/Lightbox";
import NexpicCanvas from "../_builder/NexpicCanvas";
import GoogleTranslate from "@/components/GoogleTranslate";
import ViewerSocialLinks from "@/components/flipbook-view/_builder/ViewerSocialLinks";

function projectFrom(album) {
  const rules = album?.rules || {};
  return {
    title: album?.folderName,
    clientName: album?.clientName,
    selectionMode: rules.selectionMode || "UNLIMITED",
    requiredPhotos: rules.requiredPhotos,
    includedPhotos: rules.includedPhotos,
    photosPerSheet: rules.photosPerSheet || 4,
    includedSheets: rules.includedSheets,
    extraSheetPrice: rules.extraSheetPrice || 0,
    allowExtraPhotos: rules.allowExtraPhotos !== false,
    isLocked: album?.status === "selected",
  };
}

function photoFrom(photo) {
  return { ...photo, originalFilename: photo.name, thumbnailUrl: photo.imageUrl, isSelected: Boolean(photo.selected) };
}

function studioNotice(album) {
  const rules = album?.rules || {};
  const studioName = album?.studio?.studioName || "Studio";
  const digits = String(album?.studio?.phone || "").replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const selectedCount = album?.selectedCount || 0;
  const photosPerSheet = Number(rules.photosPerSheet) > 0 ? Number(rules.photosPerSheet) : 4;
  const totalSheets = Number(rules.estimatedSheets) || Math.ceil(selectedCount / photosPerSheet);
  const extraSheets = Number(rules.extraSheets) || 0;
  const extraCharge = Number(rules.extraSheetCharge || rules.totalExtraCharge) || 0;
  const clientName = album?.clientName || "Client";
  const confirmedBy = rules.confirmedByName || clientName;
  let message = `Hello ${studioName},\n\nI have successfully completed my photo selection. Please find the details below:\n\n`;
  message += `✅ *Confirmed By:* ${confirmedBy}\n`;
  message += `📸 *Photos Selected:* ${selectedCount}\n`;
  message += `📖 *Album Sheets:* ${totalSheets} (${photosPerSheet} Photos per Sheet)\n\n`;
  message += `🔒 *Selection Status:* Final & Locked\n\n`;
  message += `My photo selection is complete and confirmed. Please proceed with the album designing process.\n\nThank you!`;
  const url = phone
    ? `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`
    : `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
  return { url, phone: phone || "Studio", studioName, clientName, confirmedBy, selectedCount, totalSheets, photosPerSheet, extraSheets, extraCharge, mode: rules.selectionMode };
}

function lockedAt(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function ConfirmLock({ album, name, notes, error, busy, onName, onNotes, onClose, onSubmit }) {
  const rules = album?.rules || {};
  const mode = rules.rulesConfigured === false ? "UNLIMITED" : (rules.selectionMode || "UNLIMITED");
  const selectedCount = album?.selectedCount || 0;
  const total = album?.photoCount || 0;
  const quote = selectionQuote(rules, selectedCount, total);
  const photosPerSheet = Math.max(1, Number(rules.photosPerSheet || 4));
  const required = total > 0 && rules.requiredPhotos ? Math.min(Number(rules.requiredPhotos), total) : Number(rules.requiredPhotos || 0);
  const included = Number(rules.includedPhotos || 0);
  const extraPhotos = quote.extraPhotos || 0;
  const extraSheets = quote.extraSheets || 0;
  const photoPrice = Number(rules.extraPhotoPrice || 0);
  const sheetPrice = Number(rules.extraSheetPrice || 0);
  const photoCharge = mode === "MIN_EXTRA" && rules.enableExtraPhotoPricing ? extraPhotos * photoPrice : 0;
  const sheetCharge = mode === "MIN_EXTRA" && rules.enableExtraSheetPricing ? extraSheets * sheetPrice : 0;
  const tags = [...new Set([album?.clientName, "Groom", "Bride", "Father", "Family Member"].map((tag) => String(tag || "").trim()).filter(Boolean))];
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-stone-950/70 p-4">
      <form onSubmit={onSubmit} className="relative max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-6 text-stone-900">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute top-4 right-4 grid size-8 place-items-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700"><X className="size-4" /></button>
        <h2 className="pr-8 font-sans text-xl font-bold">Confirm final photo selection</h2>
        <p className="mt-1 text-xs text-stone-500">Finalize your choices for album printing and design.</p>
        <div className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
          <Lock className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <p><strong>Your selections will be permanently locked.</strong> Once confirmed, the final choices are sent to the studio.</p>
        </div>
        <div className="mt-4 space-y-1.5 rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs">
          <h3 className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-stone-500 uppercase"><Sparkles className="size-3.5 text-amber-500" />Your final selection summary</h3>
          <div className="flex justify-between border-b border-stone-200 py-1"><span className="text-stone-500">Selected photos</span><span className="font-bold text-rose-600">{selectedCount}</span></div>
          {mode === "FIXED" ? <div className="flex justify-between border-b border-stone-200 py-1"><span className="text-stone-500">Required selection</span><span className="font-bold">{required}</span></div> : null}
          {mode === "MIN_EXTRA" ? <div className="flex justify-between border-b border-stone-200 py-1"><span className="text-stone-500">Included in package</span><span className="font-bold">{included}</span></div> : null}
          {mode === "MIN_EXTRA" ? <div className="flex justify-between border-b border-stone-200 py-1"><span className="text-stone-500">Extra photos</span><span className={`font-bold ${extraPhotos ? "text-amber-600" : "text-stone-500"}`}>{extraPhotos ? `+${extraPhotos}` : "0"}</span></div> : null}
          <div className="flex justify-between border-b border-stone-200 py-1"><span className="flex items-center gap-1 text-stone-500"><BookOpen className="size-3 text-amber-500" />Estimated album sheets</span><span className="font-bold">{quote.estimatedSheets} sheets ({photosPerSheet} photos/sheet)</span></div>
          {mode === "FIXED" ? <div className="flex justify-between border-b border-stone-200 py-1"><span className="text-stone-500">Target album sheets</span><span className="font-bold">{quote.includedSheets} sheets</span></div> : null}
          {mode === "MIN_EXTRA" ? <div className="flex justify-between border-b border-stone-200 py-1"><span className="text-stone-500">Included album sheets</span><span className="font-bold">{quote.includedSheets || 0} sheets</span></div> : null}
          {mode === "MIN_EXTRA" && extraSheets > 0 ? <div className="flex justify-between border-b border-stone-200 py-1"><span className="text-stone-500">Estimated extra sheets</span><span className="font-bold text-amber-600">+{extraSheets} sheets</span></div> : null}
          {photoCharge + sheetCharge > 0 ? (
            <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-2.5">
              {photoCharge > 0 ? <div className="flex justify-between"><span>Extra photos ({extraPhotos} × ₹{photoPrice})</span><span>₹{photoCharge}</span></div> : null}
              {sheetCharge > 0 ? <div className="flex justify-between"><span>Extra sheets ({extraSheets} × ₹{sheetPrice})</span><span>₹{sheetCharge}</span></div> : null}
              <div className="flex justify-between border-t border-amber-200 pt-1 font-bold"><span className="flex items-center gap-1"><IndianRupee className="size-3" />Estimated extra charge</span><span>₹{photoCharge + sheetCharge}</span></div>
            </div>
          ) : null}
        </div>
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <label className="flex items-center gap-1.5 text-xs font-bold" htmlFor="confirm-name"><User className="size-3.5 text-amber-600" />Confirmed by / your name <span className="text-rose-600">*</span></label>
          <input id="confirm-name" value={name} onChange={(event) => onName(event.target.value)} placeholder="For example, groom, bride, or a family member" className="mt-2 w-full rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500" />
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-stone-500">Quick select: {tags.map((tag) => <button key={tag} type="button" onClick={() => onName(tag)} className="rounded-md border border-stone-200 bg-white px-2 py-0.5 font-semibold text-stone-700">+ {tag}</button>)}</div>
          <p className="mt-1 text-[10px] text-stone-500">This name is saved with the studio as the person who confirmed the album.</p>
        </div>
        <label className="mt-4 block text-xs font-semibold tracking-wider text-stone-600 uppercase" htmlFor="confirm-notes">Special album notes (optional)</label>
        <div className="relative mt-1.5"><MessageSquare className="absolute top-3 left-3 size-4 text-stone-400" /><textarea id="confirm-notes" rows={2} value={notes} onChange={(event) => onNotes(event.target.value)} placeholder="For example, use a photo as the album cover." className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 py-2 pr-3 pl-9 text-sm outline-none focus:ring-2 focus:ring-amber-500" /></div>
        {error ? <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p> : null}
        <div className="mt-4 flex flex-col-reverse gap-2 border-t border-stone-100 pt-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2.5 text-xs font-semibold">Back to selection</button>
          <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50">{busy ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}{busy ? "Locking selections…" : "Confirm final selection"}</button>
        </div>
      </form>
    </div>
  );
}

function WhatsAppIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 6.045L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function SelectionConfirmed({ album, onClose }) {
  const notice = studioNotice(album);
  const when = lockedAt(album?.submittedAt);
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-stone-950/70 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center text-stone-900">
        <div className="relative mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-600 text-2xl text-white">🎉<Lock className="absolute -right-1 -bottom-1 size-5 rounded-full bg-emerald-500 p-0.5" /></div>
        <h2 className="mt-3 font-sans text-2xl font-bold">Selection Confirmed!</h2>
        <p className="mt-1 flex items-center justify-center gap-1 text-xs font-semibold text-emerald-600"><Lock className="size-3.5" />Final album selection locked</p>
        <p className="mt-2 text-xs text-stone-600">Thank you, <strong className="text-stone-900">{notice.clientName}</strong>. Your final selection has been sent to the studio.</p>
        <div className="mt-4 space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-left text-xs">
          <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-stone-500"><Heart className="size-3.5 fill-rose-500 text-rose-500" />Total photos selected</span><span className="font-bold text-rose-600">{notice.selectedCount} Photos</span></div>
          <div className="flex items-center justify-between border-t border-stone-200 pt-2"><span className="flex items-center gap-1.5 text-stone-500"><BookOpen className="size-3.5 text-amber-600" />Total album sheets</span><span className="font-bold">{notice.totalSheets} Sheets ({notice.photosPerSheet}/sheet)</span></div>
          {notice.mode === "MIN_EXTRA" && notice.extraSheets > 0 ? <div className="flex items-center justify-between rounded-lg bg-amber-50 px-2 py-1.5 font-semibold text-amber-900"><span className="flex items-center gap-1"><IndianRupee className="size-3.5" />Extra sheets (+{notice.extraSheets})</span><span>₹{notice.extraCharge}</span></div> : null}
          <div className="flex items-center justify-between border-t border-stone-200 pt-2"><span className="flex items-center gap-1.5 font-semibold text-stone-500"><User className="size-3.5 text-amber-600" />Confirmed by</span><span className="font-bold">{notice.confirmedBy}</span></div>
          {when ? <div className="flex items-center justify-between border-t border-stone-200 pt-2 text-[11px] text-stone-400"><span className="flex items-center gap-1"><Calendar className="size-3" />Submitted</span><span>{when}</span></div> : null}
        </div>
        <a href={notice.url} target="_blank" rel="noreferrer" className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white"><WhatsAppIcon className="size-4" />Notify the studio on WhatsApp ({notice.phone})</a>
        <button type="button" onClick={onClose} className="mt-2 w-full rounded-xl bg-stone-100 px-4 py-2 text-xs font-semibold text-stone-700">Continue browsing selection</button>
      </div>
    </div>
  );
}

function deadlineLabel(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function DeadlineClosed({ album, access, token, onUpdated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const deadline = deadlineLabel(album.selectionDeadline);

  async function requestReopen() {
    setBusy(true);
    setError("");
    try {
      onUpdated(await requestSelectionReopen(token, access));
    } catch (requestError) {
      setError(requestError.message || "Could not send the request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <NexpicCanvas className="grid min-h-screen place-items-center px-4 text-stone-900">
      <div className="w-full max-w-md rounded-[1.75rem] border border-[#ead8c8] bg-white/90 p-8 text-center shadow-[0_24px_60px_-28px_rgba(120,72,48,0.45)]">
        {/* Native img keeps the public logo path simple on this client page. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo/nex-pic-logo.jpeg" alt="Nexpic" className="mx-auto h-9 w-auto object-contain mix-blend-multiply" />
        <p className="mt-5 text-[11px] font-semibold tracking-[0.28em] text-[#b4336a] uppercase">Couple</p>
        <h1 className="mt-1 font-heading text-3xl font-semibold text-[#3c2922]">{album.folderName}</h1>
        {album.studio?.studioName ? <p className="mt-2 text-sm text-stone-500">{album.studio.studioName}</p> : null}
        <div className="mx-auto mt-5 grid size-14 place-items-center rounded-2xl bg-rose-50 text-rose-600"><Calendar className="size-7" /></div>
        <h2 className="mt-3 font-heading text-2xl font-semibold">Selection deadline has passed</h2>
        <p className="mt-2 text-sm leading-6 text-stone-600">The deadline{deadline ? ` of ${deadline}` : ""} is over, so photos cannot be selected. Ask the studio to reopen this selection.</p>
        {album.reopenRequested ? <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-3 text-sm font-medium text-emerald-800">Your request has been sent. The studio can extend the deadline, then you can open the photos again.</p> : <button type="button" disabled={busy} onClick={requestReopen} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? <Loader2 className="size-4 animate-spin" /> : null}Request to reopen</button>}
        {error ? <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p> : null}
      </div>
    </NexpicCanvas>
  );
}

export default function ClientSelection({ token }) {
  const [phase, setPhase] = useState("check");
  const [album, setAlbum] = useState(null);
  const [studioName, setStudioName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [code, setCode] = useState("");
  const [access, setAccess] = useState(null);
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [extraAllowed, setExtraAllowed] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [extraOpen, setExtraOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [confirmNotes, setConfirmNotes] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [openPhoto, setOpenPhoto] = useState(null);
  const pending = useRef(new Set());
  const saves = useRef(new Map());
  const toggleGeneration = useRef(new Map());
  const updateGeneration = useRef(new Map());
  const chosen = useRef(new Map());
  const savedAt = useRef(new Map());
  const selectedCount = useRef(0);
  const sawLock = useRef(false);
  const zoomTrail = useRef([]);
  const zoomAt = useRef(-1);

  function showAlbum(next, nextAccess) {
    sawLock.current = next?.status === "selected";
    chosen.current = new Map((next?.photos || []).map((photo) => [photo.id, Boolean(photo.selected)]));
    selectedCount.current = next?.selectedCount || 0;
    setAlbum(next);
    setConfirmName(next.clientName || "");
    setAccess(nextAccess);
    setPhase("photos");
  }

  useEffect(() => {
    let active = true;
    (async () => {
      const linked = new URLSearchParams(window.location.search).get("code")?.replace(/\D/g, "").slice(0, 6) || "";
      if (linked.length === 6) {
        try {
          const response = await fetch("/api/photo-selection/access/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: linked }) });
          const result = await response.json().catch(() => null);
          if (!response.ok || result?.data?.shareToken !== token) throw new Error("This code does not match this selection.");
          grantSelection(token, linked);
          window.history.replaceState(null, "", window.location.pathname);
          const next = await getPublicAlbum(token, { code: linked });
          if (active) showAlbum(next, { code: linked });
          return;
        } catch {
          window.history.replaceState(null, "", window.location.pathname);
        }
      }
      const grant = grantedSelection();
      if (grant?.token === token && grant.code) {
        try {
          const next = await getPublicAlbum(token, { code: grant.code });
          if (active) showAlbum(next, { code: grant.code });
          return;
        } catch { /* ask for the code again */ }
      }
      try {
        const preview = await getPublicSelectionPreview(token);
        if (active) setStudioName(String(preview?.studioName || "").trim());
      } catch { /* keep the unlock form even if the studio name cannot load */ }
      if (active) setPhase("code");
    })();
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (phase !== "photos" || !access || (album?.deadlinePassed && album.status !== "selected")) return undefined;
    let active = true;
    let pulling = null;
    function pull() {
      if (!active || document.visibilityState === "hidden" || pulling) return pulling;
      const started = Date.now();
      pulling = syncPublicSelection(token, access).then((sync) => {
        if (!active) return;
        if (sync.isLocked) {
          if (sawLock.current) return;
          sawLock.current = true;
          setConfirmOpen(false);
          setReviewOpen(false);
          setExtraOpen(false);
          return getPublicAlbum(token, access).then((next) => {
            if (!active) return;
            chosen.current = new Map((next?.photos || []).map((photo) => [photo.id, Boolean(photo.selected)]));
            selectedCount.current = next?.selectedCount || 0;
            setAlbum(next);
          });
        }
        setAlbum((current) => {
          if (!current) return current;
          const ids = new Set(sync.selectedPhotoIds || []);
          const photos = current.photos.map((photo) => {
            if (pending.current.has(photo.id) || (savedAt.current.get(photo.id) || 0) > started) return photo;
            const meta = sync.selectionsMeta?.[photo.id];
            const selected = ids.has(photo.id);
            chosen.current.set(photo.id, selected);
            return { ...photo, selected, rating: selected ? (meta?.rating || 0) : photo.rating, coverType: selected ? (meta?.coverType || null) : photo.coverType, notes: selected ? (meta?.notes || "") : photo.notes };
          });
          const count = photos.filter((photo) => photo.selected).length;
          selectedCount.current = count;
          return { ...current, selectedCount: count, photos };
        });
      }).catch(() => {}).finally(() => { pulling = null; });
      return pulling;
    }
    function onVisible() {
      if (document.visibilityState === "visible") pull();
    }
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [phase, access, token, album?.deadlinePassed, album?.status]);

  async function unlock(event) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/photo-selection/access/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.data?.shareToken) throw new Error(response.status === 429 ? "Too many attempts. Please wait a minute and try again." : result?.message || "Could not open photo selection.");
      if (result.data.shareToken !== token) throw new Error("This code does not match this folder.");
      grantSelection(token, code);
      showAlbum(await getPublicAlbum(token, { code }), { code });
    } catch (unlockError) { setError(unlockError.message); } finally { setBusy(false); }
  }

  function paintPhoto(photoId, patch, coverType) {
    setAlbum((current) => {
      if (!current) return current;
      const photos = current.photos.map((photo) => {
        if (coverType === "FRONT" && photo.coverType === "FRONT" && photo.id !== photoId) return { ...photo, coverType: null };
        if (coverType === "BACK" && photo.coverType === "BACK" && photo.id !== photoId) return { ...photo, coverType: null };
        if (photo.id !== photoId) return photo;
        return { ...photo, ...patch };
      });
      const count = photos.filter((photo) => photo.selected).length;
      selectedCount.current = count;
      if (Object.prototype.hasOwnProperty.call(patch, "selected")) chosen.current.set(photoId, Boolean(patch.selected));
      return { ...current, selectedCount: count, photos };
    });
  }

  function enqueue(photoId, job) {
    pending.current.add(photoId);
    setSaving(true);
    const run = (saves.current.get(photoId) || Promise.resolve()).catch(() => {}).then(job);
    saves.current.set(photoId, run);
    run.finally(() => {
      if (saves.current.get(photoId) !== run) return;
      saves.current.delete(photoId);
      pending.current.delete(photoId);
      if (pending.current.size === 0) setSaving(false);
    });
  }

  function persist(photo, selected) {
    const previous = chosen.current.has(photo.id) ? chosen.current.get(photo.id) : Boolean(photo.isSelected);
    if (previous === selected) return;
    const generation = (toggleGeneration.current.get(photo.id) || 0) + 1;
    toggleGeneration.current.set(photo.id, generation);
    chosen.current.set(photo.id, selected);
    selectedCount.current += selected ? 1 : -1;
    pending.current.add(photo.id);
    setError("");
    paintPhoto(photo.id, { selected });
    enqueue(photo.id, async () => {
      if (toggleGeneration.current.get(photo.id) !== generation) return;
      try {
        const result = await togglePublicPhoto(token, photo.id, selected, access);
        if (toggleGeneration.current.get(photo.id) !== generation) return;
        chosen.current.set(photo.id, Boolean(result.selected));
        savedAt.current.set(photo.id, Date.now());
        paintPhoto(photo.id, { selected: result.selected, rating: result.rating || 0, coverType: result.coverType || null, notes: result.notes || "" });
      } catch (toggleError) {
        if (toggleGeneration.current.get(photo.id) !== generation) return;
        chosen.current.set(photo.id, previous);
        selectedCount.current += previous ? 1 : -1;
        paintPhoto(photo.id, { selected: previous });
        setError(toggleError.message);
      }
    });
  }

  function rememberZoom(photo) {
    if (!photo) return;
    const trail = zoomTrail.current.slice(0, zoomAt.current + 1);
    if (trail[trail.length - 1]?.id !== photo.id) {
      trail.push(photo);
      zoomTrail.current = trail;
      zoomAt.current = trail.length - 1;
    }
    setOpenPhoto(photo);
    if (!window.history.state?.selectionZoom) window.history.pushState({ selectionZoom: true }, "", window.location.href);
  }

  function closeZoom() {
    if (window.history.state?.selectionZoom) {
      window.history.back();
      return;
    }
    zoomTrail.current = [];
    zoomAt.current = -1;
    setOpenPhoto(null);
  }

  function dismissZoom() {
    zoomTrail.current = [];
    zoomAt.current = -1;
    setOpenPhoto(null);
    if (window.history.state?.selectionZoom) window.history.back();
  }

  useEffect(() => {
    function onPop() {
      if (window.history.state?.selectionZoom) return;
      zoomTrail.current = [];
      zoomAt.current = -1;
      setOpenPhoto(null);
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function choose(photo, nextSelected) {
    if (album.status === "selected") { setError("This selection has been confirmed and locked. Selections cannot be changed unless reopened by your photographer."); return; }
    if (nextSelected) {
      const block = clientSelectBlock({ rules: album.rules, selectedCount: selectedCount.current, extraAllowed });
      if (block?.type === "extra") { setPendingPhoto(photo); setExtraOpen(true); return; }
      if (block?.type === "limit") { setError(block.message); return; }
    }
    persist(photo, nextSelected);
  }

  function update(photo, details) {
    if (!photo || album.status === "selected") { setError("This selection has been confirmed and locked. Selections cannot be changed unless reopened by your photographer."); return; }
    const generation = (updateGeneration.current.get(photo.id) || 0) + 1;
    updateGeneration.current.set(photo.id, generation);
    const wasSelected = chosen.current.has(photo.id) ? chosen.current.get(photo.id) : Boolean(photo.isSelected);
    if (!wasSelected) {
      chosen.current.set(photo.id, true);
      selectedCount.current += 1;
    }
    pending.current.add(photo.id);
    setError("");
    paintPhoto(photo.id, { selected: true, ...details }, details.coverType);
    enqueue(photo.id, async () => {
      if (updateGeneration.current.get(photo.id) !== generation) return;
      try {
        const result = await updatePublicPhoto(token, photo.id, details, access);
        if (updateGeneration.current.get(photo.id) !== generation) return;
        chosen.current.set(photo.id, Boolean(result.selected));
        savedAt.current.set(photo.id, Date.now());
        paintPhoto(photo.id, { selected: result.selected, rating: result.rating || 0, coverType: result.coverType || null, notes: result.notes || "" }, details.coverType);
      } catch (detailError) {
        if (updateGeneration.current.get(photo.id) !== generation) return;
        if (!wasSelected) {
          chosen.current.set(photo.id, false);
          selectedCount.current = Math.max(0, selectedCount.current - 1);
        }
        paintPhoto(photo.id, { selected: wasSelected, rating: photo.rating || 0, coverType: photo.coverType || null, notes: photo.notes || "" });
        setError(detailError.message);
      }
    });
  }

  async function confirmSelection(event) {
    event.preventDefault();
    const name = confirmName.trim();
    if (name.length < 2) {
      setConfirmError("Enter your name with at least 2 characters, then lock the selection.");
      return;
    }
    setBusy(true);
    setConfirmError("");
    setError("");
    try {
      setAlbum(await confirmPublicSelection(token, { confirmedByName: name, notes: confirmNotes }, access));
      setConfirmOpen(false);
      setSummaryOpen(true);
    } catch (failure) {
      setConfirmError(failure.message || "Could not lock the selection.");
    } finally {
      setBusy(false);
    }
  }

  const project = projectFrom(album);
  const photos = useMemo(() => (album?.photos || []).map(photoFrom), [album]);
  const categories = useMemo(() => [...new Set(photos.map((photo) => photo.category).filter(Boolean))], [photos]);
  const visible = photos.filter((photo) => {
    const matchesFolder = category === "All" || photo.category === category;
    const matchesQuery = photo.originalFilename.toLowerCase().includes(query.trim().toLowerCase());
    const matchesStatus = status === "selected" ? photo.isSelected : status === "unselected" ? !photo.isSelected : status === "starred" ? photo.rating > 0 : status === "covers" ? Boolean(photo.coverType) : true;
    return matchesFolder && matchesQuery && matchesStatus;
  });
  const selectedPhotos = photos.filter((photo) => photo.isSelected);
  const [shownCount, setShownCount] = useState(60);
  useEffect(() => { setShownCount(60); }, [category, query, status]);

  if (phase === "check") return <NexpicCanvas className="grid min-h-screen place-items-center font-sans text-stone-500">Opening selection…</NexpicCanvas>;
  if (phase === "code") {
    return (
      <main className="relative grid min-h-screen place-items-center bg-stone-950/90 p-4">
        <div className="absolute top-4 right-4 z-10">
          <GoogleTranslate appearance="dark" />
        </div>
        <form onSubmit={unlock} className="w-full max-w-md rounded-[1.75rem] border border-white/15 bg-[#fffaf6] p-8 text-center shadow-[0_30px_80px_-28px_rgba(0,0,0,0.55)]">
          {/* Native img keeps the public logo path simple on this client page. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo/nex-pic-logo.jpeg" alt="Nexpic" className="mx-auto h-10 w-auto object-contain mix-blend-multiply" />
          <div className="mx-auto mt-5 mb-4 grid size-14 place-items-center rounded-2xl border border-[#ead8c8] bg-[#fff4ea] text-[#8f6834]"><KeyRound className="size-7" /></div>
          {studioName ? <p className="mb-1 text-sm font-semibold tracking-wide text-[#8f6834]">{studioName}</p> : null}
          <h1 className="font-heading text-3xl font-semibold text-[#3c2922]">Private photo selection</h1>
          <p className="mt-1 mb-6 text-sm text-stone-500">Enter the six-digit code from your studio.</p>
          <input id="selection-code" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" minLength={6} maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))} placeholder="Enter access code" className="w-full rounded-2xl border border-[#ead8c8] bg-white px-4 py-3 text-center font-mono text-lg tracking-[0.4em] text-stone-900 outline-none focus:ring-2 focus:ring-[#c5a059]" />
          {error ? <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p> : null}
          <button type="submit" disabled={busy || code.length !== 6} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-700 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}Unlock selection</button>
        </form>
      </main>
    );
  }

  if (album?.deadlinePassed && album.status !== "selected") {
    return <DeadlineClosed album={album} access={access} token={token} onUpdated={setAlbum} />;
  }

  const locked = album.status === "selected";
  return (
    <NexpicCanvas className="min-h-screen pb-44 text-stone-900 sm:pb-28">
      <header className="relative overflow-hidden border-b border-[#ead8c8]/80">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_0%,rgba(251,207,232,0.55),transparent_42%),radial-gradient(circle_at_92%_8%,rgba(253,230,138,0.38),transparent_40%)]" />
        <div className="relative mx-auto flex max-w-[1800px] items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* Native img keeps the public logo path simple on this client page. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo/nex-pic-logo.jpeg" alt="Nexpic" className="h-8 w-auto object-contain mix-blend-multiply sm:h-9" />
            <span className="hidden h-6 w-px bg-[#ead8c8] sm:block" />
            <span className="hidden text-[11px] font-semibold tracking-[0.22em] text-[#9a7040] uppercase sm:inline">Client selection</span>
          </div>
          <div className="flex items-center gap-2">
            <GoogleTranslate />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 shadow-sm"><span className="size-2 animate-ping rounded-full bg-emerald-400" /><Users className="size-3.5" /><span className="hidden sm:inline">Live family sync</span><span className="sm:hidden">Live</span></span>
          </div>
        </div>
        <div className="relative mx-auto grid max-w-[1800px] gap-5 px-4 pt-2 pb-7 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.28em] text-[#b4336a] uppercase">Couple</p>
            <h1 className="mt-1 font-heading text-4xl leading-tight font-semibold text-[#3c2922] sm:text-5xl">{album.folderName}</h1>
            {album.welcomeMessage ? <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-600">{album.welcomeMessage}</p> : null}
            <p className="mt-3 inline-flex max-w-2xl rounded-2xl border border-[#ead8c8] bg-white/75 px-3.5 py-2 text-sm leading-6 text-stone-700 shadow-sm">{locked ? `Confirmed${album.rules?.confirmedByName ? ` by ${album.rules.confirmedByName}` : ""}. Ask the studio to reopen the selection if something must change.` : selectionRuleText(album.rules)}</p>
          </div>
          {album.studio?.studioName || album.studio?.phone || album.studio?.instagramUrl || album.studio?.facebookUrl ? (
            <div className="flex w-full shrink-0 flex-col gap-2 lg:items-end lg:text-right">
              {album.studio?.studioName ? (
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.2em] text-[#b08968] uppercase">Studio</p>
                  <p className="mt-0.5 font-heading text-xl font-semibold text-[#3c2922]">{album.studio.studioName}</p>
                </div>
              ) : null}
              <ViewerSocialLinks
                inline
                tone="light"
                flipbook={{
                  whatsapp_number: album.studio?.phone,
                  instagram_url: album.studio?.instagramUrl || album.studio?.instagram_url,
                  facebook_url: album.studio?.facebookUrl || album.studio?.facebook_url,
                }}
              />
            </div>
          ) : null}
        </div>
      </header>
      {error ? <p role="alert" className="mx-auto mt-4 max-w-[1800px] px-4 text-sm text-rose-600 sm:px-8">{error}</p> : null}
      <GalleryFilterBar categories={categories} category={category} onCategory={setCategory} status={status} onStatus={setStatus} selectedCount={album.selectedCount} totalCount={photos.length} starredCount={photos.filter((photo) => photo.rating > 0).length} coverCount={photos.filter((photo) => photo.coverType).length} query={query} onQuery={setQuery} />
      <main className="mx-auto max-w-[1800px] px-3 py-5 sm:px-6">
        {visible.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">{visible.slice(0, shownCount).map((photo) => <GalleryPhotoCard key={photo.id} photo={photo} locked={locked} watermark={album.watermark} onToggle={choose} onOpen={rememberZoom} />)}</div> : <div className="py-20 text-center"><Camera className="mx-auto mb-3 size-12 text-stone-300" /><h2 className="font-sans text-xl font-bold text-stone-700">No photographs found</h2><p className="mt-1 text-xs text-stone-400">Try another filter or clear the search.</p></div>}
        {visible.length > shownCount ? <button type="button" onClick={() => setShownCount((count) => count + 60)} className="mx-auto mt-5 block rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700">Show more photos ({visible.length - shownCount} left)</button> : null}
      </main>
      {photos.length && !openPhoto ? <GalleryFloatingBar project={project} rules={album.rules} selectedCount={album.selectedCount} totalCount={photos.length} saving={saving} locked={locked} onReview={() => setReviewOpen(true)} onConfirm={() => { if (!saving) setConfirmOpen(true); }} onSummary={() => setSummaryOpen(true)} /> : null}
      {openPhoto ? <GalleryLightbox photo={photos.find((item) => item.id === openPhoto.id) || openPhoto} photos={visible.length ? visible : photos} locked={locked} watermark={album.watermark} canDownload={album.clientDownloadEnabled !== false} onClose={closeZoom} onNavigate={rememberZoom} onToggle={choose} onUpdate={update} summary={<GalleryFloatingBar inline project={project} rules={album.rules} selectedCount={album.selectedCount} totalCount={photos.length} saving={saving} locked={locked} onReview={() => { dismissZoom(); setReviewOpen(true); }} onConfirm={() => { if (saving) return; dismissZoom(); setConfirmOpen(true); }} onSummary={() => { dismissZoom(); setSummaryOpen(true); }} />} /> : null}
      {extraOpen ? <div className="fixed inset-0 z-40 grid place-items-center bg-stone-950/70 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 text-stone-900"><h2 className="font-sans text-xl font-bold">Extra photo selection notice</h2><p className="mt-2 text-sm text-stone-600">Your package includes {album.rules?.includedPhotos} photos. Photos after that are extra{album.rules?.extraSheetPrice ? ` at ₹${album.rules.extraSheetPrice} per sheet` : ""}.</p><div className="mt-5 grid grid-cols-2 gap-2"><button type="button" onClick={() => { setExtraOpen(false); setPendingPhoto(null); }} className="rounded-xl border px-3 py-2.5 text-sm font-bold"><X className="mr-1 inline size-4 text-rose-500" />Cancel</button><button type="button" onClick={() => { setExtraAllowed(true); setExtraOpen(false); if (pendingPhoto) persist(pendingPhoto, true); setPendingPhoto(null); }} className="rounded-xl bg-amber-700 px-3 py-2.5 text-sm font-bold text-white">Continue</button></div></div></div> : null}
      {reviewOpen ? <div className="fixed inset-0 z-40 grid place-items-center bg-stone-950/70 p-4"><div className="max-h-[80vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-6"><div className="flex items-center justify-between"><h2 className="font-sans text-xl font-bold">Review selected photos</h2><button type="button" onClick={() => setReviewOpen(false)} aria-label="Close"><X /></button></div><p className="mt-1 text-xs text-stone-500">You have chosen {selectedPhotos.length} photograph{selectedPhotos.length === 1 ? "" : "s"} for your album.</p><ul className="mt-4 space-y-2 text-sm">{selectedPhotos.map((photo) => <li key={photo.id} className="flex items-center justify-between gap-3 border-b border-stone-100 py-2"><span className="truncate">{photo.originalFilename}</span><span className="shrink-0 text-xs text-stone-500">{photo.rating ? `${photo.rating}★ ` : ""}{photo.coverType || ""}</span></li>)}</ul><div className="mt-4 flex justify-end gap-2 border-t border-stone-100 pt-3"><button type="button" onClick={() => setReviewOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">Back to gallery</button>{!locked && selectedPhotos.length ? <button type="button" disabled={saving} onClick={() => { if (saving) return; setReviewOpen(false); setConfirmOpen(true); }} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"><CheckCircle2 className="size-4" />{saving ? "Saving…" : "Proceed to final confirmation"}</button> : null}</div></div></div> : null}
      {confirmOpen && !summaryOpen ? <ConfirmLock album={album} name={confirmName} notes={confirmNotes} error={confirmError} busy={busy} onName={(value) => { setConfirmName(value); setConfirmError(""); }} onNotes={setConfirmNotes} onClose={() => { setConfirmOpen(false); setConfirmError(""); }} onSubmit={confirmSelection} /> : null}
      {summaryOpen ? <SelectionConfirmed album={album} onClose={() => setSummaryOpen(false)} /> : null}
    </NexpicCanvas>
  );
}
