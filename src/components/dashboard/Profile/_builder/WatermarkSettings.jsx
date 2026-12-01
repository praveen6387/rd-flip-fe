"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth";
import { updateSocialLinks, uploadStudioLogo } from "@/lib/api/client/auth";
import { cn } from "@/lib/cn";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const POSITIONS = [
  { id: "bottom-right", label: "Bottom right" },
  { id: "bottom-left", label: "Bottom left" },
  { id: "top-right", label: "Top right" },
  { id: "top-left", label: "Top left" },
  { id: "center", label: "Center" },
  { id: "diagonal", label: "Diagonal" },
];
const OPACITIES = [0.2, 0.35, 0.45, 0.7, 0.9];

export default function WatermarkSettings({ user, isDark }) {
  const { applyUser } = useAuth();
  const [enabled, setEnabled] = useState(user?.watermark_enabled !== false);
  const [text, setText] = useState(user?.watermark_text || "");
  const [position, setPosition] = useState(user?.watermark_position || "bottom-right");
  const [opacity, setOpacity] = useState(Number(user?.watermark_opacity) || 0.45);
  const [includeLogo, setIncludeLogo] = useState(Boolean(user?.watermark_logo_url) && user?.watermark_include_logo !== false);
  const [logoUrl, setLogoUrl] = useState(user?.watermark_logo_url || "");
  const [logoPreview, setLogoPreview] = useState(user?.watermark_logo_preview || "");
  const [logoFile, setLogoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const preview = text.trim() || (user?.studio_name ? `© ${user.studio_name}` : "© Studio");

  function showLocalPreview(file) {
    setLogoPreview((current) => {
      if (current?.startsWith("blob:")) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      let nextUrl = logoUrl;
      if (logoFile) {
        const savedLogo = await uploadStudioLogo(logoFile);
        nextUrl = savedLogo.imageUrl || "";
        setLogoUrl(nextUrl);
        setLogoFile(null);
      }
      const result = await updateSocialLinks({
        watermark_enabled: enabled,
        watermark_text: text.trim(),
        watermark_position: position,
        watermark_opacity: opacity,
        watermark_include_logo: Boolean(enabled && includeLogo && nextUrl),
        watermark_logo_url: nextUrl,
      });
      if (result.data?.user) {
        applyUser(result.data.user);
        const savedPreview = result.data.user.watermark_logo_preview;
        const savedUrl = result.data.user.watermark_logo_url;
        if (typeof savedUrl === "string") setLogoUrl(savedUrl);
        if (typeof savedPreview === "string" && savedPreview) {
          setLogoPreview((current) => {
            if (current?.startsWith("blob:") && current !== savedPreview) URL.revokeObjectURL(current);
            return savedPreview;
          });
        }
      }
      toast.success("Watermark saved");
    } catch (error) {
      toast.error(error.message || "Could not save the watermark.");
    } finally {
      setSaving(false);
    }
  }

  function chooseLogo(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || saving) return;
    setLogoFile(file);
    showLocalPreview(file);
    setIncludeLogo(true);
  }

  function removeLogo() {
    if (saving) return;
    setLogoFile(null);
    setIncludeLogo(false);
    setLogoUrl("");
    setLogoPreview((current) => {
      if (current?.startsWith("blob:")) URL.revokeObjectURL(current);
      return "";
    });
  }

  return (
    <div className={cn("space-y-4 rounded-[1.6rem] border p-4 backdrop-blur-xl sm:p-5", isDark ? "border-white/10 bg-white/8" : "border-white/50 bg-white/25 shadow-[0_8px_32px_-24px_rgba(80,90,140,0.4)]")}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className={cn("font-serif text-lg font-bold", isDark ? "text-white" : "text-stone-900")}>Photo watermark</h3>
          <p className={cn("text-xs", isDark ? "text-stone-400" : "text-stone-500")}>Fill the text and logo, then save. Logos are reduced to 100 KB.</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
          {enabled ? "Active" : "Off"}
        </label>
      </div>
      <div className="grid items-stretch gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
          Watermark text
          <input value={text} disabled={!enabled} onChange={(event) => setText(event.target.value)} maxLength={120} placeholder={user?.studio_name ? `© ${user.studio_name}` : "© Studio name"} className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-normal normal-case tracking-normal text-stone-900 outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50" />
        </label>
        <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          <label htmlFor="watermark-logo-file">
            Water logo <span className="font-normal normal-case tracking-normal">(PNG, JPG, or WebP, reduced to 100 KB)</span>
          </label>
          <span className="mt-1.5 flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 normal-case tracking-normal">
            {logoPreview ? <img src={logoPreview} alt="" className="size-7 shrink-0 object-contain" /> : null}
            <input id="watermark-logo-file" type="file" accept="image/png,image/jpeg,image/webp" disabled={!enabled || saving} onChange={chooseLogo} className="min-w-0 flex-1 text-sm font-normal text-stone-900 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-700 file:px-3 file:py-1 file:text-[11px] file:font-bold file:text-white disabled:opacity-50" />
            {logoPreview || logoUrl ? (
              <>
                <span className="flex shrink-0 overflow-hidden rounded-lg border border-stone-200">
                  <button type="button" disabled={!enabled || saving} onClick={() => setIncludeLogo(true)} className={`px-2 py-1 text-[11px] font-bold disabled:opacity-50 ${includeLogo ? "bg-amber-700 text-white" : "bg-white text-stone-500"}`}>View</button>
                  <button type="button" disabled={!enabled || saving} onClick={() => setIncludeLogo(false)} className={`px-2 py-1 text-[11px] font-bold disabled:opacity-50 ${includeLogo ? "bg-white text-stone-500" : "bg-stone-800 text-white"}`}>Hide</button>
                </span>
                <button type="button" disabled={saving} onClick={removeLogo} className="shrink-0 text-[11px] font-semibold text-rose-700 disabled:opacity-50">Remove</button>
              </>
            ) : null}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FieldSelect label="Position" value={position} disabled={!enabled} onValueChange={setPosition} options={POSITIONS.map((item) => ({ value: item.id, label: item.label }))} />
        <FieldSelect label="Opacity" value={String(opacity)} disabled={!enabled} onValueChange={(value) => setOpacity(Number(value))} options={OPACITIES.map((value) => ({ value: String(value), label: `${Math.round(value * 100)}%` }))} />
      </div>
      <div className="relative grid h-40 w-full place-items-center overflow-hidden rounded-2xl bg-gradient-to-tr from-amber-950 via-stone-900 to-rose-950 text-center text-white sm:mr-auto sm:h-48 sm:w-1/2">
        <div><p className="font-serif text-sm font-bold sm:text-base">Wedding couple portrait</p><p className="font-mono text-[10px] tracking-widest text-amber-200/70">DSC_0411.JPG</p></div>
        {enabled ? <Preview text={preview} logo={includeLogo ? logoPreview : ""} position={position} opacity={opacity} /> : null}
      </div>
      <div className="flex justify-end">
        <button type="button" disabled={saving} onClick={save} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{saving ? <Loader2 className="size-3.5 animate-spin" /> : null}{saving ? "Saving…" : "Save watermark"}</button>
      </div>
    </div>
  );
}

function FieldSelect({ label, value, onValueChange, disabled, options }) {
  return (
    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
      {label}
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger className="mt-1.5 h-auto w-full rounded-xl border-stone-200 bg-white px-3.5 py-2.5 text-sm font-normal normal-case tracking-normal text-stone-900 shadow-none focus-visible:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500/30 disabled:opacity-50">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" align="start" className="rounded-xl border border-stone-200 bg-white p-1 text-stone-900 shadow-lg ring-stone-200">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} className="cursor-pointer rounded-lg py-2 pr-8 pl-2.5 text-sm focus:bg-amber-50 focus:text-amber-950">
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

function Preview({ text, logo, position, opacity }) {
  const mark = (key) => <span key={key} className="flex flex-col items-center gap-1">{logo ? <img src={logo} alt="" className="h-10 max-w-24 object-contain drop-shadow" /> : null}<span className="font-serif text-sm font-bold tracking-widest text-white drop-shadow">{text}</span></span>;
  if (position === "diagonal") {
    return <div className="pointer-events-none absolute inset-0 flex rotate-[-25deg] scale-125 flex-col justify-around" style={{ opacity }}>{[0, 1, 2].map((row) => <div key={row} className="flex justify-around">{mark(`${row}-a`)}{mark(`${row}-b`)}</div>)}</div>;
  }
  const place = { "bottom-right": "bottom-3 right-3", "bottom-left": "bottom-3 left-3", "top-right": "top-3 right-3", "top-left": "top-3 left-3", center: "inset-0 grid place-items-center" }[position] || "bottom-3 right-3";
  return <div className={`pointer-events-none absolute ${place}`} style={{ opacity }}>{mark("corner")}</div>;
}
