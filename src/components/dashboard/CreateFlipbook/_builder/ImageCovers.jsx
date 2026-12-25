"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, GripVertical, ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import ViewportCenterOverlay from "@/components/dashboard/_builder/ViewportCenterOverlay";
import { cn } from "@/lib/cn";
import { isAcceptedImage, optimizeImage } from "./optimizeImage";

const SLOTS = [
  { key: "frontCover", title: "Front cover", hint: "Closed front of the book", single: true },
  { key: "frontDm", title: "Front DM", hint: "One page after the front cover", single: true },
  { key: "backDm", title: "Back DM", hint: "One page before the back cover", single: true },
  { key: "backCover", title: "Back cover", hint: "Closed back of the book", single: true },
  { key: "middle", title: "Inner sheet", hint: "Pages inside the book", single: false },
];

// # test

function isSingleSlot(zone) {
  return SLOTS.find((slot) => slot.key === zone)?.single;
}

const OPTIMIZE_CONCURRENCY = 3;

function createItemId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function savedCovers(parts) {
  return {
    front: [...parts.frontCover, ...parts.frontDm],
    back: [...parts.backDm, ...parts.backCover],
    middle: parts.middle,
  };
}

function totalCount(parts) {
  return SLOTS.reduce((count, slot) => count + parts[slot.key].length, 0);
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ImageCovers({ covers, onChange, isDark }) {
  const [progress, setProgress] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const [parts, setParts] = useState(() => ({
    frontCover: covers.front || [],
    frontDm: [],
    backDm: [],
    backCover: covers.back || [],
    middle: covers.middle || [],
  }));
  const partsRef = useRef(parts);
  partsRef.current = parts;

  function publish(next) {
    setParts(next);
    onChange(savedCovers(next));
  }

  useEffect(() => {
    return () => {
      const current = partsRef.current;
      SLOTS.flatMap((slot) => current[slot.key]).forEach((item) => {
        URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  async function addFiles(zone, fileList) {
    const files = Array.from(fileList || []);
    if (!files.length || progress) return;

    const queued = [];
    for (const file of files) {
      if (!isAcceptedImage(file)) {
        toast.error(`${file.name} isn’t a JPG, PNG, or WebP.`);
        continue;
      }
      queued.push(file);
    }

    if (!queued.length) return;

    if (isSingleSlot(zone) && queued.length > 1) {
      toast.error("This section takes one photo.");
      queued.splice(1);
    }

    const created = new Array(queued.length);
    let finished = 0;
    let cursor = 0;

    setProgress({
      percent: 0,
      current: 0,
      total: queued.length,
      name: queued[0].name,
    });

    try {
      async function run() {
        while (cursor < queued.length) {
          const index = cursor;
          cursor += 1;
          const file = queued[index];
          setProgress((current) => ({
            percent: current?.percent ?? 0,
            current: current?.current ?? 0,
            total: queued.length,
            name: file.name,
          }));
          const optimized = await optimizeImage(file);
          created[index] = {
            id: createItemId(),
            name: file.name,
            previewUrl: URL.createObjectURL(optimized.blob),
            blob: optimized.blob,
            width: optimized.width,
            height: optimized.height,
          };
          finished += 1;
          setProgress({
            percent: Math.round((finished / queued.length) * 100),
            current: finished,
            total: queued.length,
            name: file.name,
          });
        }
      }

      const workers = Math.min(OPTIMIZE_CONCURRENCY, queued.length);
      await Promise.all(Array.from({ length: workers }, () => run()));

      parts[zone].forEach((item) => URL.revokeObjectURL(item.previewUrl));
      publish({
        ...parts,
        [zone]: created,
      });
    } catch (error) {
      created.filter(Boolean).forEach((item) => URL.revokeObjectURL(item.previewUrl));
      toast.error(error.message || "Could not optimize those photos.");
    } finally {
      setProgress(null);
    }
  }

  function removeItem(zone, id) {
    const item = parts[zone].find((entry) => entry.id === id);
    if (item) URL.revokeObjectURL(item.previewUrl);
    publish({
      ...parts,
      [zone]: parts[zone].filter((entry) => entry.id !== id),
    });
  }

  function moveItem(zone, index, direction) {
    const nextIndex = index + direction;
    const list = parts[zone];
    if (nextIndex < 0 || nextIndex >= list.length) return;
    const next = list.slice();
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    publish({ ...parts, [zone]: next });
  }

  function handleDrop(targetZone, targetIndex) {
    if (!dragging) return;

    const fromList = parts[dragging.zone].slice();
    const [item] = fromList.splice(dragging.index, 1);
    if (!item) return;

    if (dragging.zone === targetZone) {
      const next = fromList;
      const insertAt =
        dragging.index < targetIndex ? targetIndex - 1 : targetIndex;
      next.splice(Math.max(0, insertAt), 0, item);
      publish({ ...parts, [targetZone]: next });
    } else if (isSingleSlot(targetZone) && parts[targetZone].length) {
      const replaced = parts[targetZone][0];
      publish({
        ...parts,
        [dragging.zone]: [...fromList, replaced],
        [targetZone]: [item],
      });
    } else {
      const toList = parts[targetZone].slice();
      toList.splice(targetIndex, 0, item);
      publish({
        ...parts,
        [dragging.zone]: fromList,
        [targetZone]: toList,
      });
    }

    setDragging(null);
    setDropTarget(null);
  }

  const used = totalCount(parts);

  return (
    <section
      className={cn(
        "relative space-y-5 rounded-[1.6rem] border p-5 sm:p-7",
        isDark
          ? "border-white/12 bg-[#121820]/68 backdrop-blur-2xl"
          : "border-white/70 bg-white/62 shadow-[0_18px_40px_-24px_rgba(80,90,140,0.32)] backdrop-blur-2xl"
      )}
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <h3
            className={cn(
              "text-lg font-semibold tracking-tight",
              isDark ? "text-white" : "text-slate-900"
            )}
          >
            Photos
          </h3>
          <p
            className={cn(
              "shrink-0 text-[15px] font-semibold",
              isDark ? "text-slate-200" : "text-slate-700"
            )}
          >
            {used} {used === 1 ? "photo" : "photos"}
          </p>
        </div>
        <p
          className={cn(
            "text-sm leading-5 md:whitespace-nowrap",
            isDark ? "text-slate-300" : "text-slate-600"
          )}
        >
          Front cover, front DM, back DM, back cover, then inner sheet. A new upload replaces that section.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {SLOTS.map((zone) => (
          <div key={zone.key} className={zone.key === "middle" ? "sm:col-span-2" : ""}>
            <CoverZone
              zone={zone}
              images={parts[zone.key]}
              isDark={isDark}
              dense={zone.key === "middle"}
            single={zone.single}
              disabled={Boolean(progress)}
              canAdd
              dragging={dragging}
              dropTarget={dropTarget}
              onFiles={(files) => addFiles(zone.key, files)}
              onRemove={(id) => removeItem(zone.key, id)}
              onMove={(index, direction) => moveItem(zone.key, index, direction)}
              onDragStart={(index) => setDragging({ zone: zone.key, index })}
              onDragOverIndex={(index) =>
                setDropTarget({ zone: zone.key, index })
              }
              onDropAt={(index) => handleDrop(zone.key, index)}
              onDragEnd={() => {
                setDragging(null);
                setDropTarget(null);
              }}
            />
          </div>
        ))}
      </div>

      {progress ? (
        <ViewportCenterOverlay isDark={isDark}>
          <div
            className={cn(
              "w-full max-w-sm rounded-2xl border px-5 py-5 shadow-2xl",
              isDark
                ? "border-white/15 bg-slate-900/95 text-white"
                : "border-white/70 bg-white/95 text-slate-900"
            )}
          >
            <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-sky-600">
              Optimizing photos
            </p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">
              {progress.current} of {progress.total}
            </p>
            <p
              className={cn(
                "mt-1 truncate text-sm",
                isDark ? "text-slate-300" : "text-slate-500"
              )}
            >
              Optimizing {progress.name}
            </p>
            <Progress value={progress.percent} className="mt-4 h-1.5" />
          </div>
        </ViewportCenterOverlay>
      ) : null}
    </section>
  );
}

function CoverZone({
  zone,
  images,
  isDark,
  dense,
  single,
  disabled,
  canAdd,
  dragging,
  dropTarget,
  onFiles,
  onRemove,
  onMove,
  onDragStart,
  onDragOverIndex,
  onDropAt,
  onDragEnd,
}) {
  const inputRef = useRef(null);

  return (
    <div
      className={cn(
        "rounded-[1.35rem] border p-4",
        isDark
          ? "border-white/15 bg-white/[0.04]"
          : "border-[#e0d5c4]/80 bg-[#f3eee6]/70"
      )}
      onDragOver={(event) => {
        event.preventDefault();
        if (images.length === 0) onDragOverIndex(0);
      }}
      onDrop={(event) => {
        event.preventDefault();
        if (event.dataTransfer.files?.length) {
          onFiles(event.dataTransfer.files);
          return;
        }
        onDropAt(images.length);
      }}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h4
            className={cn(
              "text-[15px] font-semibold",
              isDark ? "text-white" : "text-slate-900"
            )}
          >
            {zone.title}
          </h4>
          <p
            className={cn(
              "mt-0.5 text-[13px]",
              isDark ? "text-slate-300" : "text-slate-600"
            )}
          >
            {zone.hint}
            {images.length ? ` · ${images.length} added` : single ? " · One photo" : ""}
          </p>
        </div>
        <button
          type="button"
          disabled={disabled || !canAdd}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition disabled:cursor-not-allowed",
            isDark
              ? "bg-white/10 text-white hover:bg-white/16 disabled:opacity-40"
              : "bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40"
          )}
        >
          <ImagePlus className="size-3.5" />
          {images.length ? "Replace" : "Add"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={!single}
          className="sr-only"
          onChange={(event) => {
            onFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>

      {images.length === 0 ? (
        <button
          type="button"
          disabled={disabled || !canAdd}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex min-h-32 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 text-center text-[15px] transition disabled:cursor-not-allowed",
            isDark
              ? "border-white/20 text-slate-400 hover:border-white/35 hover:bg-white/5"
              : "border-stone-300 text-slate-500 hover:border-stone-400 hover:bg-white/50"
          )}
        >
          {single ? "Drop a photo here or click to upload" : "Drop photos here or click to upload"}
        </button>
      ) : (
        <ul
          className={cn(
            "grid gap-2.5",
            dense
              ? "grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6"
              : single
                ? "grid-cols-1"
                : "grid-cols-2 sm:grid-cols-3"
          )}
        >
          {images.map((image, index) => {
            const isDrop =
              dropTarget?.zone === zone.key && dropTarget.index === index;
            const isDrag =
              dragging?.zone === zone.key && dragging.index === index;
            const hasSize = Boolean(image.width && image.height);
            const portrait = hasSize && image.height > image.width;
            const landscapePreview = single && hasSize && !portrait;

            return (
              <li
                key={image.id}
                draggable={!disabled}
                onDragStart={() => onDragStart(index)}
                onDragOver={(event) => {
                  event.preventDefault();
                  onDragOverIndex(index);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onDropAt(index);
                }}
                onDragEnd={onDragEnd}
                className={cn(
                  "group relative overflow-hidden rounded-xl border bg-black/10",
                  landscapePreview ? "" : "aspect-[4/3]",
                  isDark ? "border-white/15" : "border-white/70",
                  isDrop && "ring-2 ring-sky-400",
                  isDrag && "opacity-50"
                )}
                style={landscapePreview ? { aspectRatio: `${image.width} / ${image.height}` } : undefined}
              >
                <img
                  src={image.previewUrl}
                  alt={image.name}
                  className={
                    single
                      ? landscapePreview
                        ? "block h-auto w-full object-contain"
                        : "size-full object-contain"
                      : "size-full object-cover"
                  }
                />
                <span className="absolute top-1.5 left-1.5 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {index + 1}
                </span>
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-linear-to-t from-black/70 to-transparent px-1 py-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                  {single ? null : (
                    <span className="hidden cursor-grab text-white/80 sm:inline">
                      <GripVertical className="size-3.5" />
                    </span>
                  )}
                  <div className="ml-auto flex items-center gap-0.5">
                    {single ? null : (
                      <>
                        <button
                          type="button"
                          aria-label="Move earlier"
                          disabled={index === 0}
                          onClick={() => onMove(index, -1)}
                          className="grid size-6 place-items-center rounded-md text-white hover:bg-white/15 disabled:opacity-30"
                        >
                          <ChevronLeft className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move later"
                          disabled={index === images.length - 1}
                          onClick={() => onMove(index, 1)}
                          className="grid size-6 place-items-center rounded-md text-white hover:bg-white/15 disabled:opacity-30"
                        >
                          <ChevronRight className="size-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => onRemove(image.id)}
                      className="grid size-6 place-items-center rounded-md text-white hover:bg-rose-500/80"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                </div>
                <p className="sr-only">{formatSize(image.blob.size)}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
