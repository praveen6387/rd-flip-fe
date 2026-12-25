"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Copy, Download, Eye, EyeOff, Loader2, Mail, MoreVertical, Send, Sparkles, Target, Trash2, UploadCloud } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ROUTES } from "@/lib/routes";
import { clientShareMessage, formatSelectionDate, selectionStage, selectionStatus } from "./panel";
import { deleteAlbum, extendSelectionDeadline, getAlbum } from "@/lib/photo-selection/store";
import { downloadLocalOriginals } from "@/lib/photo-selection/originals";
import { useAuth } from "@/components/auth";
import DateField from "./DateField";

function setupHref(album, step) {
  const next = step || (Number(album.wizardStep) > 1 ? album.wizardStep : 2);
  return `${ROUTES.dashboardPhotoSelectionNew}?album=${album.id}&step=${next}`;
}

function phoneLabel(album) {
  const digits = String(album.whatsapp || album.phone || "").replace(/\D/g, "");
  const local = digits.length > 10 ? digits.slice(-10) : digits;
  if (local.length !== 10) return "";
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

function eventLabel(value) {
  if (!value) return "Date not set";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function modeLabel(album) {
  const rulesConfigured = Boolean(album.rules?.rulesConfigured);
  const mode = album.rules?.selectionMode;
  if (!rulesConfigured) return "Not set";
  if (mode === "FIXED") return `Fixed ${album.rules.requiredPhotos}`;
  if (mode === "MIN_EXTRA") return `Included ${album.rules.includedPhotos}+`;
  return "Unlimited";
}

export default function SelectionTable({ albums, onChanged }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#ead8c8] bg-[#fffaf6] shadow-[0_16px_40px_-24px_rgba(120,72,48,0.45)]">
      <table className="min-w-[1080px] w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="bg-gradient-to-r from-[#fff8f3] via-[#fdeee4] to-[#f6e4cf] text-left">
            {["Couple", "Client", "Status", "Mode", "Created", "Event", "Deadline", "Selected", "Code", "Actions"].map((label) => (
              <th key={label} className={`px-3 py-2.5 text-xs font-bold tracking-[0.08em] whitespace-nowrap text-[#8f6834] uppercase ${label === "Actions" ? "sticky right-0 z-20 border-l border-[#ead8c8] bg-[#f6e4cf] text-right" : ""}`}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {albums.map((album) => <SelectionRow key={album.id} album={album} onChanged={onChanged} />)}
        </tbody>
      </table>
    </div>
  );
}

function SelectionRow({ album, onChanged }) {
  const { user } = useAuth();
  const [showCode, setShowCode] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deadlineValue, setDeadlineValue] = useState(album.selectionDeadline || "");
  const [deadlinePassed, setDeadlinePassed] = useState(Boolean(album.deadlinePassed));
  const [reopenRequested, setReopenRequested] = useState(Boolean(album.reopenRequested));
  const [nextDeadline, setNextDeadline] = useState("");
  const [extending, setExtending] = useState(false);
  const locked = album.status === "selected";
  const canShare = album.status !== "draft";
  const rulesConfigured = Boolean(album.rules?.rulesConfigured);
  const totalPhotos = album.photoCount || 0;
  const status = selectionStatus(album);
  const stage = selectionStage(album);
  const galleryUrl = typeof window === "undefined" ? "" : `${window.location.origin}/photo-selection/${album.shareToken}`;
  const phone = phoneLabel(album);
  const statusDot = stage === "Locked" ? "bg-emerald-500" : stage === "Unlocked" ? "bg-rose-500" : stage === "InProgress" ? "bg-amber-500" : stage === "Uploaded" ? "bg-blue-500" : "bg-stone-400";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(galleryUrl);
      setCopied(true);
      toast.success("Selection link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy the link.");
    }
  }

  async function removeGallery() {
    setDeleting(true);
    try {
      await deleteAlbum(album.id);
      toast.success("Selection deleted");
      onChanged?.();
    } catch (error) {
      toast.error(error.message || "Could not delete the selection.");
      setDeleting(false);
    }
  }

  async function downloadSelected() {
    setDownloading(true);
    try {
      const source = album.photos?.length ? album : await getAlbum(album.id);
      await downloadLocalOriginals(source);
      toast.success(source.watermark?.enabled ? "Selected photos downloaded with the watermark." : "Original photos downloaded.");
    } catch (error) {
      toast.error(error.message || "Could not download the selected photos.");
    } finally {
      setDownloading(false);
    }
  }

  function openWhatsApp() {
    const digits = String(album.whatsapp || album.phone || "").replace(/\D/g, "");
    const text = encodeURIComponent(clientShareMessage({ clientName: album.clientName, studioName: user?.studio_name, expiry: album.selectionDeadline, link: galleryUrl, pin: album.accessCode, welcome: album.welcomeMessage }));
    window.open(digits ? `https://api.whatsapp.com/send?phone=${digits}&text=${text}` : `https://api.whatsapp.com/send?text=${text}`, "_blank");
  }

  return (
    <>
      <tr className="group bg-[#fffaf6] align-middle hover:bg-[#fff6ee]">
        <td className="border-t border-[#f0e2d6] px-3 py-2.5">
          <Link href={ROUTES.dashboardPhotoSelectionView(album.id)} prefetch={false} className="font-sans text-sm font-bold text-[#3c2922] hover:text-[#8f6834]">{album.folderName}</Link>
        </td>
        <td className="border-t border-[#f0e2d6] px-3 py-2.5">
          <p className="font-medium text-stone-800">{album.clientName || "Not set"}</p>
          {phone ? (
            <span className="mt-0.5 inline-flex items-center gap-1 whitespace-nowrap">
              <span className={`text-xs whitespace-nowrap text-stone-500 ${showPhone ? "" : "tracking-[0.12em]"}`}>{showPhone ? phone : "+91 ••••• •••••"}</span>
              <button type="button" onClick={() => setShowPhone((current) => !current)} aria-label={showPhone ? "Hide mobile number" : "Show mobile number"} className="grid size-5 place-items-center rounded text-stone-400 hover:bg-stone-100 hover:text-stone-700">{showPhone ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</button>
            </span>
          ) : null}
        </td>
        <td className="border-t border-[#f0e2d6] px-3 py-2.5">
          <span className="inline-flex items-center gap-1.5 font-medium text-stone-800"><span className={`size-1.5 rounded-full ${statusDot}`} />{status.label}</span>
        </td>
        <td className="border-t border-[#f0e2d6] px-3 py-2.5 font-medium text-stone-800">{modeLabel(album)}</td>
        <td className="border-t border-[#f0e2d6] px-3 py-2.5 whitespace-nowrap text-stone-700">{formatSelectionDate(album.createdAt)}</td>
        <td className="border-t border-[#f0e2d6] px-3 py-2.5 whitespace-nowrap text-stone-700">{eventLabel(album.eventDate)}</td>
        <td className={`border-t border-[#f0e2d6] px-3 py-2.5 whitespace-nowrap ${deadlinePassed ? "font-medium text-rose-700" : "text-stone-700"}`}>{deadlineValue ? `${eventLabel(deadlineValue)}${deadlinePassed ? " · Passed" : ""}` : "Not set"}</td>
        <td className="border-t border-[#f0e2d6] px-3 py-2.5 whitespace-nowrap font-medium text-stone-800">{album.selectedCount || 0} of {totalPhotos}</td>
        <td className="border-t border-[#f0e2d6] px-3 py-2.5">
          <span className="inline-flex items-center gap-1">
            <span className={`font-mono font-medium text-stone-800 ${album.accessCode && !showCode ? "tracking-[0.18em]" : ""}`}>{album.accessCode ? (showCode ? album.accessCode : "••••••") : "Not set"}</span>
            {album.accessCode ? <button type="button" onClick={() => setShowCode((current) => !current)} aria-label={showCode ? "Hide access code" : "Show access code"} className="grid size-5 place-items-center rounded text-stone-400 hover:bg-stone-100 hover:text-stone-700">{showCode ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</button> : null}
          </span>
        </td>
        <td className="sticky right-0 z-10 border-t border-l border-t-[#f0e2d6] border-l-[#ead8c8] bg-[#fffaf6] px-3 py-2.5 text-right group-hover:bg-[#fff6ee]">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="inline-grid size-8 place-items-center rounded-lg text-stone-500 hover:bg-[#f8efe6] hover:text-stone-800" aria-label={`Actions for ${album.folderName}`}>
                <MoreVertical className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 min-w-52">
              <DropdownMenuItem asChild>
                <Link href={ROUTES.dashboardPhotoSelectionView(album.id)}>Open</Link>
              </DropdownMenuItem>
              {album.status === "draft" ? (
                <DropdownMenuItem asChild>
                  <Link href={setupHref(album)}><Sparkles className="size-3.5" />Resume</Link>
                </DropdownMenuItem>
              ) : null}
              {album.status === "draft" && totalPhotos === 0 ? (
                <DropdownMenuItem asChild>
                  <Link href={setupHref(album, 2)}><UploadCloud className="size-3.5" />Upload Photos</Link>
                </DropdownMenuItem>
              ) : null}
              {album.status === "draft" && totalPhotos > 0 && !rulesConfigured ? (
                <DropdownMenuItem asChild>
                  <Link href={setupHref(album, 3)}><Target className="size-3.5" />Configure Rules</Link>
                </DropdownMenuItem>
              ) : null}
              {album.status === "draft" && rulesConfigured ? (
                <DropdownMenuItem asChild>
                  <Link href={setupHref(album, 5)}>Review & Publish</Link>
                </DropdownMenuItem>
              ) : null}
              {canShare ? (
                <>
                  <DropdownMenuItem onSelect={openWhatsApp}><Send className="size-3.5" />WhatsApp</DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={`mailto:${album.clientEmail || ""}?subject=${encodeURIComponent(`Photo selection - ${album.folderName}`)}&body=${encodeURIComponent(`${galleryUrl}\nCode: ${album.accessCode}`)}`}><Mail className="size-3.5" />Email</a>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={copyLink}>{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? "Copied" : "Copy link"}</DropdownMenuItem>
                </>
              ) : null}
              {locked ? (
                <DropdownMenuItem disabled={downloading || !(album.selectedCount > 0)} onSelect={downloadSelected}>{downloading ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}Download</DropdownMenuItem>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}><Trash2 className="size-3.5" />Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {confirmDelete && typeof document !== "undefined" ? createPortal(
            <div className="fixed inset-0 z-50 grid place-items-center bg-[#fdf7f4]/70 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby={`delete-table-${album.id}`}>
              <div className="w-full max-w-sm rounded-2xl border border-[#ead8c8] bg-white p-5 text-stone-900 shadow-xl">
                <h2 id={`delete-table-${album.id}`} className="text-base font-bold">Delete this selection?</h2>
                <p className="mt-1 text-sm text-stone-600">“{album.folderName}” and its photos will be removed. This cannot be undone.</p>
                <div className="mt-4 flex justify-end gap-2">
                  <button type="button" disabled={deleting} onClick={() => setConfirmDelete(false)} className="rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-700 disabled:opacity-50">Cancel</button>
                  <button type="button" disabled={deleting} onClick={removeGallery} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-60">{deleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}{deleting ? "Deleting…" : "Delete"}</button>
                </div>
              </div>
            </div>,
            document.body,
          ) : null}
        </td>
      </tr>
      {reopenRequested ? (
        <tr className="bg-rose-50">
          <td colSpan={10} className="border-t border-rose-100 px-3 py-2">
            <form className="flex flex-wrap items-center gap-2" onSubmit={async (event) => {
              event.preventDefault();
              if (extending || !nextDeadline || nextDeadline < localToday()) return;
              setExtending(true);
              try {
                const saved = await extendSelectionDeadline(album.id, nextDeadline);
                setDeadlineValue(saved.selectionDeadline || nextDeadline);
                setDeadlinePassed(Boolean(saved.deadlinePassed));
                setReopenRequested(Boolean(saved.reopenRequested));
                setNextDeadline("");
                toast.success("Deadline extended. The client can open the selection again.");
                onChanged?.();
              } catch (error) {
                toast.error(error.message || "Could not extend the deadline.");
              } finally {
                setExtending(false);
              }
            }}>
              <p className="text-sm font-bold text-rose-800">Client asked to reopen this selection</p>
              <DateField value={nextDeadline} onChange={setNextDeadline} min={localToday()} placeholder="Select new deadline" className="w-56" />
              <button type="submit" disabled={extending} className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1.5 text-sm font-bold text-white disabled:opacity-60">{extending ? <Loader2 className="size-3 animate-spin" /> : null}Extend</button>
            </form>
          </td>
        </tr>
      ) : null}
    </>
  );
}
