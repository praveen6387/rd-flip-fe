"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Folder, FolderTree, Image as ImageIcon, Loader2, Pencil, Plus, Trash2, UploadCloud, X } from "lucide-react";
import { selectionUploadPath, sourceRelativePath, visibleSubfolder } from "@/lib/photo-selection/folder";
import { collectDirectoryFiles } from "@/lib/photo-selection/originals";
import SelectionProgress from "../_builder/SelectionProgress";

export const OCCASIONS = ["Pre-Wedding", "Engagement", "Tilak", "Haldi", "Mehndi", "Sangeet", "Wedding", "Reception", "Post-Wedding", "Anniversary", "Birthday", "Family & Guests", "Other Events"];

export function occasionRelativePath(file) {
  return sourceRelativePath(file);
}

async function scanEntry(entry, path = "") {
  if (entry.isFile) {
    return new Promise((resolve) => {
      entry.file((file) => {
        file.relativePath = path ? `${path}/${file.name}` : file.name;
        resolve([file]);
      }, () => resolve([]));
    });
  }
  if (!entry.isDirectory) return [];
  const reader = entry.createReader();
  const current = path ? `${path}/${entry.name}` : entry.name;
  const entries = await new Promise((resolve) => {
    const all = [];
    const read = () => {
      reader.readEntries((batch) => {
        if (!batch.length) resolve(all);
        else { all.push(...batch); read(); }
      }, () => resolve(all));
    };
    read();
  });
  const nested = await Promise.all(entries.map((child) => scanEntry(child, current)));
  return nested.flat();
}

function CategoryCountCard({ name, count, confirming, disabled, onAsk, onCancel, onDelete }) {
  return (
    <div className={`rounded-2xl border px-3.5 py-3 ${confirming ? "border-rose-200 bg-rose-50/70" : "border-[#ead8c8] bg-[#fffaf6]"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-stone-800" title={name}>{name}</p>
          <p className="mt-1 font-mono text-xl font-bold text-stone-900">{count} <span className="font-sans text-sm font-medium text-stone-500">{count === 1 ? "photo" : "photos"}</span></p>
        </div>
        {confirming ? null : (
          <button type="button" disabled={disabled} onClick={onAsk} className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40" aria-label={`Delete ${name}`}>
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
      {confirming ? (
        <div className="mt-2 space-y-2">
          <p className="text-sm leading-5 text-stone-600">Delete all {count} {count === 1 ? "photo" : "photos"} in {name}? They will be removed from this selection and from storage.</p>
          <div className="flex gap-1.5">
            <button type="button" disabled={disabled} onClick={onCancel} className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-sm font-semibold text-stone-700 disabled:opacity-50">Cancel</button>
            <button type="button" disabled={disabled} onClick={onDelete} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-sm font-bold text-white disabled:opacity-60">{disabled ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}{disabled ? "Deleting…" : "Delete"}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function OccasionUpload({ photoCount = 0, categoryCounts = {}, disabled = false, onUpload, onDeleteCategory, onRememberFolder, onError, error = "", work = null }) {
  const folderRef = useRef(null);
  const fileRef = useRef(null);
  const errorRef = useRef(null);
  const activeChipRef = useRef(null);
  const chipRowRef = useRef(null);
  const [chipScroll, setChipScroll] = useState({ left: false, right: false });
  const [active, setActive] = useState("Pre-Wedding");
  const [custom, setCustom] = useState([]);
  const [hidden, setHidden] = useState([]);
  const [adding, setAdding] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [editing, setEditing] = useState("");
  const [editName, setEditName] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [queue, setQueue] = useState([]);
  const [openQueue, setOpenQueue] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");
  const saved = Object.keys(categoryCounts).filter((name) => categoryCounts[name] > 0);
  const categories = [...OCCASIONS.filter((name) => !hidden.includes(name)), ...custom, ...saved.filter((name) => !OCCASIONS.includes(name) && !custom.includes(name))];
  const countOf = (name) => categoryCounts[name] || 0;
  const uploadedCategories = categories.filter((name) => countOf(name) > 0);
  const categorized = uploadedCategories.reduce((total, name) => total + countOf(name), 0);
  const uncategorized = Math.max(0, photoCount - categorized);
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);
  function updateChipScroll() {
    const row = chipRowRef.current;
    if (!row) return;
    const next = {
      left: row.scrollLeft > 4,
      right: row.scrollLeft + row.clientWidth < row.scrollWidth - 4,
    };
    setChipScroll((current) =>
      current.left === next.left && current.right === next.right ? current : next
    );
  }
  useEffect(() => {
    activeChipRef.current?.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
    updateChipScroll();
  }, [active, categories.length]);
  useEffect(() => {
    const row = chipRowRef.current;
    if (!row) return undefined;
    updateChipScroll();
    const observer = new ResizeObserver(updateChipScroll);
    observer.observe(row);
    return () => observer.disconnect();
  }, [categories.length, adding, editing]);
  function scrollChips(direction) {
    chipRowRef.current?.scrollBy({ left: direction * 220, behavior: "smooth" });
  }
  const queueStructure = queue.reduce((structure, file) => {
    const main = file.selectionCategory || active;
    const sub = visibleSubfolder(file.selectionRelativePath || file.name) || "Photos";
    structure[main] = structure[main] || {};
    structure[main][sub] = structure[main][sub] || [];
    structure[main][sub].push(file);
    return structure;
  }, {});

  function dropQueued(match) {
    setQueue((current) => current.filter((file) => !match(file)));
  }

  function addCategory() {
    const name = draftName.trim();
    if (!name || categories.some((item) => item.toLowerCase() === name.toLowerCase())) {
      setAdding(false);
      setDraftName("");
      return;
    }
    setCustom((current) => [...current, name]);
    setActive(name);
    setAdding(false);
    setDraftName("");
  }

  function removeCategory(name) {
    if (countOf(name) > 0 || categories.length <= 1) return;
    setHidden((current) => [...current, name]);
    setCustom((current) => current.filter((item) => item !== name));
    if (active === name) setActive(categories.find((item) => item !== name) || "Wedding");
  }

  function renameCategory(name) {
    const next = editName.trim();
    if (!next || next === name || countOf(name) > 0) {
      setEditing("");
      return;
    }
    if (categories.some((item) => item !== name && item.toLowerCase() === next.toLowerCase())) return;
    setHidden((current) => [...current, name]);
    setCustom((current) => [...current.filter((item) => item !== name), next]);
    if (active === name) setActive(next);
    setEditing("");
  }

  function enqueue(fileList) {
    if (disabled) return;
    const incoming = [...(fileList || [])];
    const files = incoming.filter((file) => file.type?.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(file.name));
    const skipped = incoming.length - files.length;
    if (!files.length) {
      onError?.(incoming.length ? "Choose JPG, PNG, or WebP photos." : "No photos were found in that selection.");
      return;
    }
    const seen = new Set(queue.map((file) => file.selectionRelativePath || selectionUploadPath(file)));
    const next = [];
    for (const file of files) {
      const path = selectionUploadPath(file);
      if (seen.has(path)) continue;
      file.selectionRelativePath = path;
      file.selectionCategory = active;
      seen.add(path);
      next.push(file);
    }
    if (!next.length) {
      onError?.("Those photos are already in the queue.");
      return;
    }
    setQueue((current) => [...current, ...next]);
    if (skipped) onError?.(`${skipped} ${skipped === 1 ? "file was" : "files were"} skipped. Choose JPG, PNG, or WebP photos.`);
  }

  async function startUpload() {
    if (!queue.length || disabled) return;
    const batch = queue;
    setQueue([]);
    try {
      const started = await onUpload(batch, active);
      if (started !== true) setQueue(batch);
    } catch (uploadError) {
      setQueue(batch);
      onError?.(uploadError.message || "Photo upload failed.");
    }
  }

  function send(fileList) {
    enqueue(fileList);
  }

  async function removeUploadedCategory(name, category) {
    if (disabled || !onDeleteCategory) return;
    const removed = await onDeleteCategory(category);
    if (removed) setConfirmDelete("");
  }

  async function browseFolders() {
    if (window.showDirectoryPicker) {
      try {
        const directory = await window.showDirectoryPicker({ mode: "read", id: "rd-flip-selection-upload" });
        const files = await collectDirectoryFiles(directory);
        await onRememberFolder?.(directory);
        send(files);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
        onError?.(error.message || "Could not read that folder.");
        return;
      }
    }
    folderRef.current?.click();
  }

  async function dropFiles(event) {
    event.preventDefault();
    setDragOver(false);
    try {
      const items = [...(event.dataTransfer?.items || [])];
      const entries = items.map((item) => item.webkitGetAsEntry?.()).filter(Boolean);
      if (entries.length) {
        const scanned = (await Promise.all(entries.map((entry) => scanEntry(entry)))).flat();
        if (scanned.length) {
          send(scanned);
          return;
        }
      }
      send(event.dataTransfer?.files || []);
    } catch (error) {
      onError?.(error.message || "Could not read the dropped photos.");
    }
  }

  return (
    <div>
      <div className="mb-3 space-y-2 rounded-xl border border-stone-200/80 bg-stone-50 p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="flex items-center gap-1.5 text-sm font-bold text-stone-800"><Folder className="size-3.5 text-amber-500" />Select Function:</span>
          <span className="text-sm text-stone-500">Active: <strong className={countOf(active) ? "text-emerald-600" : "text-amber-600"}>{active}</strong></span>
        </div>
        <p className={`text-xs text-stone-500 ${chipScroll.left || chipScroll.right ? "" : "invisible"}`}>Scroll sideways to see more folders</p>
        <div className="flex items-center gap-1.5">
          <button type="button" disabled={!chipScroll.left} onClick={() => scrollChips(-1)} className="grid size-8 shrink-0 place-items-center rounded-full border border-stone-200 bg-white text-stone-600 shadow-sm disabled:opacity-30" aria-label="Show previous folders"><ChevronLeft className="size-4" /></button>
          <div className="relative min-w-0 flex-1">
            {chipScroll.left ? <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-stone-50 to-transparent" /> : null}
            <div ref={chipRowRef} onScroll={updateChipScroll} className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-2 [scrollbar-color:#d6d3d1_transparent] [scrollbar-width:thin]">
            {categories.map((name) => {
              const count = countOf(name);
              const selected = active === name;
              if (editing === name) {
                return (
                  <div key={name} ref={selected ? activeChipRef : null} className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-amber-500 bg-white p-1">
                    <input autoFocus value={editName} onChange={(event) => setEditName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") renameCategory(name); if (event.key === "Escape") setEditing(""); }} className="w-28 bg-transparent px-2 py-0.5 text-sm font-semibold outline-none" />
                    <button type="button" onClick={() => renameCategory(name)} className="rounded-lg bg-emerald-600 p-1 text-white"><Check className="size-3" /></button>
                    <button type="button" onClick={() => setEditing("")} className="rounded-lg bg-stone-200 p-1 text-stone-600"><X className="size-3" /></button>
                  </div>
                );
              }
              return (
                <div key={name} ref={selected ? activeChipRef : null} className={`inline-flex shrink-0 items-center rounded-xl text-sm font-semibold ${selected ? (count ? "bg-emerald-600 text-white shadow-md" : "bg-amber-500 text-white shadow-md") : count ? "border-2 border-emerald-400 bg-emerald-50 text-emerald-800" : "border border-stone-200 bg-white text-stone-700"}`}>
                  <button type="button" disabled={disabled} onClick={() => setActive(name)} className="inline-flex items-center gap-1.5 px-2.5 py-1">
                    {count ? <Check className="size-3" /> : selected ? <Folder className="size-3 fill-amber-200/40" /> : null}
                    {name}
                    {count ? <span className={`rounded-full px-1.5 font-mono text-xs font-bold ${selected ? "bg-emerald-700/80 text-white" : "bg-emerald-200 text-emerald-900"}`}>{count}</span> : null}
                  </button>
                  {!count ? <button type="button" onClick={() => { setEditing(name); setEditName(name); }} className="p-1 opacity-50 hover:opacity-100" aria-label={`Rename ${name}`}><Pencil className="size-2.5" /></button> : null}
                  {!count && categories.length > 1 ? <button type="button" onClick={() => removeCategory(name)} className="mr-1 p-1 opacity-40 hover:text-rose-600 hover:opacity-100" aria-label={`Remove ${name}`}><X className="size-2.5" /></button> : null}
                </div>
              );
            })}
            </div>
            {chipScroll.right ? <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-stone-50 to-transparent" /> : null}
          </div>
          <button type="button" disabled={!chipScroll.right} onClick={() => scrollChips(1)} className="grid size-8 shrink-0 place-items-center rounded-full border border-stone-200 bg-white text-stone-600 shadow-sm disabled:opacity-30" aria-label="Show more folders"><ChevronRight className="size-4" /></button>
          {adding ? (
            <div className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-amber-500 bg-white p-1">
              <input autoFocus value={draftName} placeholder="Folder name..." onChange={(event) => setDraftName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addCategory(); if (event.key === "Escape") setAdding(false); }} className="w-28 bg-transparent px-2 py-0.5 text-sm outline-none" />
              <button type="button" onClick={addCategory} className="rounded-lg bg-emerald-600 p-1 text-white"><Check className="size-3.5" /></button>
              <button type="button" onClick={() => setAdding(false)} className="rounded-lg bg-stone-200 p-1 text-stone-600"><X className="size-3.5" /></button>
            </div>
          ) : (
            <button type="button" disabled={disabled} onClick={() => { setAdding(true); setDraftName(""); }} className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50/50 px-2.5 py-1 text-sm font-bold text-amber-700"><Plus className="size-3" />Add Folder</button>
          )}
        </div>
      </div>
      <div
        onDragEnter={(event) => { event.preventDefault(); setDragOver(true); }}
        onDragOver={(event) => { event.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={dropFiles}
        className={`rounded-xl border-2 border-dashed p-5 text-center ${dragOver ? "border-amber-500 bg-amber-50" : "border-stone-200"}`}
      >
        <div className="mx-auto mb-1.5 grid size-8 place-items-center rounded-xl bg-amber-50 text-amber-600"><UploadCloud className="size-4" /></div>
        <p className="text-sm font-semibold text-stone-800">Drag & drop photos or entire ceremony folders here</p>
        <p className="mb-2.5 text-sm text-stone-500">Photos are filed under {active}. Each folder you add stays separate.</p>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button type="button" disabled={disabled} onClick={browseFolders} className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white shadow-sm"><FolderTree className="size-4" />Browse Ceremony Folders</button>
          <button type="button" disabled={disabled} onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-800"><ImageIcon className="size-3.5 text-amber-600" />Select Photos</button>
        </div>
        <input ref={folderRef} className="hidden" type="file" multiple webkitdirectory="" directory="" disabled={disabled} onChange={(event) => { send(event.target.files); event.target.value = ""; }} />
        <input ref={fileRef} className="hidden" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={(event) => { send(event.target.files); event.target.value = ""; }} />
      </div>
      {error ? <p ref={errorRef} role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {queue.length ? (
        <div className="mt-5 space-y-3 border-t border-stone-100 pt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 font-semibold text-stone-800"><Folder className="size-4 text-amber-600" />Queue: <strong>{queue.length}</strong> {queue.length === 1 ? "photo" : "photos"} ready for upload</span>
            <button type="button" disabled={disabled} onClick={() => setQueue([])} className="text-stone-400 hover:text-stone-600 disabled:opacity-40">Clear all</button>
          </div>
          <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3">
            <span className="mb-2 block text-xs font-semibold tracking-wider text-stone-500 uppercase">Detected folder & subfolder structure:</span>
            <div className="space-y-2">
              {Object.entries(queueStructure).map(([folder, subs]) => (
                <div key={folder} className="text-sm">
                  <p className="flex items-center gap-1.5 font-semibold text-stone-800">
                    <Folder className="size-3.5 text-amber-600" />
                    {folder}
                    <button type="button" disabled={disabled} onClick={() => dropQueued((file) => (file.selectionCategory || active) === folder)} className="grid size-4 place-items-center rounded-full text-stone-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40" aria-label={`Remove ${folder}`}><X className="size-3" /></button>
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1 pl-5">
                    {Object.entries(subs).map(([sub, files]) => {
                      const groupKey = `${folder}/${sub}`;
                      const open = openQueue === groupKey;
                      return (
                        <div key={sub} className="max-w-full">
                          <span className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 font-mono text-xs text-stone-700">
                            <button type="button" disabled={disabled} onClick={() => setOpenQueue(open ? "" : groupKey)} className="inline-flex items-center gap-1"><span className="text-stone-400">↳</span><strong>{sub}</strong>: {files.length} {files.length === 1 ? "photo" : "photos"}</button>
                            <button type="button" disabled={disabled} onClick={() => dropQueued((file) => files.includes(file))} className="grid size-4 place-items-center rounded-full text-stone-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40" aria-label={`Remove ${sub}`}><X className="size-3" /></button>
                          </span>
                          {open ? (
                            <span className="mt-1 flex flex-wrap gap-1">
                              {files.map((file) => (
                                <span key={file.selectionRelativePath || file.name} className="inline-flex max-w-full items-center gap-1 rounded-md border border-stone-200 bg-white px-1.5 py-0.5 text-xs text-stone-600">
                                  <span className="truncate">{file.name}</span>
                                  <button type="button" disabled={disabled} onClick={() => dropQueued((item) => item === file)} className="grid size-4 shrink-0 place-items-center rounded-full text-stone-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40" aria-label={`Remove ${file.name}`}><X className="size-3" /></button>
                                </span>
                              ))}
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-end justify-between gap-3 pt-1 sm:flex-row sm:items-center">
            <p className="text-sm text-stone-500">Once upload finishes, continue to Selection Rules so you can share the link with the client.</p>
            <button type="button" disabled={disabled} onClick={startUpload} className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-amber-700/30 hover:bg-amber-600 disabled:opacity-50">{work ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}{work ? "Uploading…" : `Start Upload (${queue.length} ${queue.length === 1 ? "Photo" : "Photos"})`}</button>
          </div>
        </div>
      ) : null}
      {work ? <div className="mt-4"><SelectionProgress state={work} /></div> : null}
      <div className="mt-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-sans text-lg font-bold text-stone-900">Uploaded folders</h3>
            <p className="text-sm text-stone-500">Photo counts by folder</p>
          </div>
          <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-800">{photoCount} {photoCount === 1 ? "photo" : "photos"}</span>
        </div>
        {photoCount ? (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {uploadedCategories.map((name) => (
              <CategoryCountCard key={name} name={name} count={countOf(name)} confirming={confirmDelete === name} disabled={disabled} onAsk={() => setConfirmDelete(name)} onCancel={() => setConfirmDelete("")} onDelete={() => removeUploadedCategory(name, name)} />
            ))}
            {uncategorized ? (
              <CategoryCountCard name="Other" count={uncategorized} confirming={confirmDelete === "Other"} disabled={disabled} onAsk={() => setConfirmDelete("Other")} onCancel={() => setConfirmDelete("")} onDelete={() => removeUploadedCategory("Other", "")} />
            ) : null}
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-stone-200 bg-white px-6 py-10 text-center">
            <ImageIcon className="mx-auto mb-2 size-10 text-stone-300" />
            <p className="text-sm font-semibold text-stone-700">No photos uploaded yet</p>
            <p className="mt-0.5 text-sm text-stone-500">Upload photos above and the folder counts will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
