"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Heart, Loader2, Star, X } from "lucide-react";
import Watermark from "./Watermark";
import { rotationClass } from "./rotation";

export default function GalleryLightbox({ photo, photos, locked, watermark, canDownload = true, onClose, onToggle, onUpdate, onNavigate, summary }) {
  const index = Math.max(0, photos.findIndex((item) => item.id === photo.id));
  const current = photos[index] || photo;
  const [note, setNote] = useState(current.notes || "");
  const [savingNote, setSavingNote] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const lastTouch = useRef(0);
  const drag = useRef(null);
  const wheelAt = useRef(0);
  const frameRef = useRef(null);
  const imageRef = useRef(null);
  const [imageBox, setImageBox] = useState(null);
  useEffect(() => { setNote(current.notes || ""); setSaveError(""); }, [current.id, current.notes]);
  useEffect(() => {
    const frame = frameRef.current;
    const image = imageRef.current;
    if (!frame || !image) return undefined;
    function measure() {
      const frameRect = frame.getBoundingClientRect();
      const imageRect = image.getBoundingClientRect();
      if (!imageRect.width || !imageRect.height) return;
      setImageBox({
        left: imageRect.left - frameRect.left,
        top: imageRect.top - frameRect.top,
        width: imageRect.width,
        height: imageRect.height,
      });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(image);
    image.addEventListener("load", measure);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      image.removeEventListener("load", measure);
      window.removeEventListener("resize", measure);
    };
  }, [current.id, current.thumbnailUrl, current.rotation]);
  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && index < photos.length - 1) onNavigate(photos[index + 1]);
      if (event.key === "ArrowLeft" && index > 0) onNavigate(photos[index - 1]);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, photos, onClose, onNavigate]);

  function select() {
    if (locked) return;
    const next = !current.isSelected;
    setFeedback(next ? "selected" : "unselected");
    setTimeout(() => setFeedback(null), 750);
    onToggle(current, next);
  }

  async function savePhoto() {
    if (savingPhoto || !current.thumbnailUrl) return;
    setSavingPhoto(true);
    setSaveError("");
    try {
      const { downloadViewedPhoto } = await import("@/lib/photo-selection/stampWatermark");
      await downloadViewedPhoto({ url: current.thumbnailUrl, name: current.originalFilename || "photo.jpg", watermark, rotation: current.rotation });
    } catch (error) {
      setSaveError(error.message || "Could not download this photo.");
    } finally {
      setSavingPhoto(false);
    }
  }

  function go(step) {
    const next = index + step;
    if (next < 0 || next >= photos.length) return;
    onNavigate(photos[next]);
  }

  function pointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function wheel(event) {
    if (Math.abs(event.deltaX) < 40 || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    const now = Date.now();
    if (now - wheelAt.current < 450) return;
    wheelAt.current = now;
    go(event.deltaX > 0 ? 1 : -1);
  }

  function pointerUp(event) {
    const start = drag.current;
    drag.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy)) {
      lastTouch.current = 0;
      go(dx < 0 ? 1 : -1);
      return;
    }
    if (event.pointerType === "mouse") return;
    const now = Date.now();
    if (now - lastTouch.current < 320) {
      lastTouch.current = 0;
      select();
      return;
    }
    lastTouch.current = now;
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-stone-950/95 text-white" onContextMenu={(event) => event.preventDefault()}>
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate font-mono text-sm">{current.originalFilename} · {index + 1} / {photos.length}</p>
          {saveError ? <p className="truncate text-xs text-rose-300">{saveError}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {canDownload ? <button type="button" disabled={savingPhoto} onClick={savePhoto} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-3 text-sm font-semibold disabled:opacity-60" aria-label="Download photo">{savingPhoto ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}{savingPhoto ? "Saving…" : "Download"}</button> : null}
          <button type="button" onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10" aria-label="Close"><X /></button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-14">
        <button type="button" disabled={index === 0} onClick={() => go(-1)} className="absolute left-3 z-20 grid size-11 place-items-center rounded-full bg-white/10 disabled:opacity-30" aria-label="Previous"><ChevronLeft /></button>
        <div ref={frameRef} className="relative flex h-full max-w-full touch-pan-y items-center justify-center" onDoubleClick={select} onPointerDown={pointerDown} onPointerUp={pointerUp} onPointerCancel={() => { drag.current = null; }} onWheel={wheel}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={imageRef} src={current.thumbnailUrl} alt={current.originalFilename} draggable="false" className={`max-h-full max-w-full object-contain ${rotationClass(current.rotation)}`} />
          {imageBox ? <div className="pointer-events-none absolute overflow-hidden" style={{ left: imageBox.left, top: imageBox.top, width: imageBox.width, height: imageBox.height }}><Watermark watermark={watermark} fit="image" size={imageBox.width >= 900 ? "lg" : imageBox.width >= 480 ? "md" : "sm"} /></div> : null}
          {feedback ? <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center">{feedback === "selected" ? <div className="selection-heart-pop grid size-20 place-items-center rounded-full bg-rose-600/95 text-white"><Heart className="size-11 fill-white" /></div> : <div className="selection-heart-pop grid size-20 place-items-center rounded-full bg-stone-900/95 text-2xl font-black text-rose-400">✕</div>}</div> : null}
        </div>
        <button type="button" disabled={index >= photos.length - 1} onClick={() => go(1)} className="absolute right-3 z-20 grid size-11 place-items-center rounded-full bg-white/10 disabled:opacity-30" aria-label="Next"><ChevronRight /></button>
      </div>
      <div className="flex w-full shrink-0 flex-col gap-2 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-3">
        <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-stone-900 px-3 py-2 sm:w-fit sm:shrink-0 sm:justify-start">
          <button type="button" disabled={locked} onClick={select} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${current.isSelected ? "bg-rose-500" : "bg-white/10"}`}><Heart className={`size-4 ${current.isSelected ? "fill-white" : ""}`} />{current.isSelected ? "Selected" : "Select"}</button>
          {[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" disabled={locked} onClick={() => onUpdate(current, { rating: current.rating === star ? 0 : star })} className={`rounded-full px-1 py-1 text-sm ${current.rating >= star ? "text-amber-300" : "text-white/50"}`} aria-label={`${star} star`}><Star className={`size-4 ${current.rating >= star ? "fill-amber-300" : ""}`} /></button>)}
        </div>
        {summary ? <div className="flex w-full min-w-0 justify-center sm:flex-1">{summary}</div> : <div className="hidden sm:block sm:flex-1" />}
        <form className="flex w-full min-w-0 items-center gap-2 rounded-2xl border border-white/10 bg-stone-900 px-3 py-2 sm:w-fit sm:shrink-0" onSubmit={async (event) => { event.preventDefault(); if (savingNote) return; setSavingNote(true); try { await onUpdate(current, { notes: note }); } finally { setSavingNote(false); } }}>
          <input value={note} maxLength={2000} disabled={locked || savingNote} onChange={(event) => setNote(event.target.value)} placeholder="Retouching note" className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2 text-sm outline-none sm:w-44 sm:flex-none" />
          <button type="submit" disabled={locked || savingNote} className="inline-flex h-9 w-16 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-stone-900 disabled:opacity-70">{savingNote ? <Loader2 className="size-4 animate-spin" /> : "Save"}</button>
        </form>
      </div>
    </div>
  );
}
