"use client";

import {
  Calendar,
  Download,
  FolderOpen,
  Heart,
  KeyRound,
  LayoutGrid,
  Lock,
  MessageSquare,
  Share2,
  Shield,
  Star,
  UploadCloud,
  Users,
} from "lucide-react";
import MotionCard from "@/components/landing/_builder/MotionCard";
import SectionDivider from "@/components/landing/_builder/SectionDivider";
import { useLandingTheme } from "@/lib/landing/ThemeProvider";

const STUDIO_STEPS = [
  {
    n: "01",
    title: "Client details",
    body: "Add the couple name, client name, mobile, WhatsApp, event date, and selection deadline. Email is optional.",
  },
  {
    n: "02",
    title: "Upload photos",
    body: "Upload photos or whole ceremony folders. Photos stay grouped by folder, such as Haldi, Wedding, or Reception.",
  },
  {
    n: "03",
    title: "Selection rules",
    body: "Choose unlimited selection, a fixed photo target, or a package with extra sheets. Then set the watermark.",
  },
  {
    n: "04",
    title: "Selection access",
    body: "Set the 6-digit access code, deadline, welcome message, and whether the client can download photos.",
  },
  {
    n: "05",
    title: "Review and publish",
    body: "Check the album, then publish. After that you can copy the link or send it on WhatsApp with the code.",
  },
];

const CLIENT_STEPS = [
  {
    n: "01",
    title: "Open with the code",
    body: "The client opens the private page, sees the studio name, and enters the 6-digit access code.",
  },
  {
    n: "02",
    title: "Heart the photos",
    body: "Each heart saves at once. The client can close the page, come back later, and continue from the same list.",
  },
  {
    n: "03",
    title: "Confirm the selection",
    body: "The client reviews the chosen photos, adds a name and notes, then confirms. The list locks and goes to the studio.",
  },
];

const RULES = [
  {
    title: "Unlimited selection",
    body: "The client can select any number of photos. Album sheets are counted from the photos-per-sheet setting.",
  },
  {
    title: "Fixed sheets / target",
    body: "The client must select the exact photo target set by the studio before they can confirm.",
  },
  {
    title: "Fixed + extra sheets",
    body: "A base package is included. Extra photos can add extra sheets, and the client confirms before those extras are added.",
  },
];

const DASHBOARD_POINTS = [
  {
    icon: LayoutGrid,
    title: "Selection list",
    body: "Every selection sits in Photo Selection. Search by client, event, or phone. Filter Draft, Uploaded, In Progress, Locked, and Unlocked. Switch between grid and table.",
  },
  {
    icon: FolderOpen,
    title: "Folders stay grouped",
    body: "Upload into event folders and add your own folder name. The client later browses the same folders. Until publish, a whole folder can be deleted from a draft.",
  },
  {
    icon: Shield,
    title: "Watermark",
    body: "Choose the profile text, logo, or both. The mark is shown on the client photos. It is not burned into the original files.",
  },
  {
    icon: KeyRound,
    title: "Private access",
    body: "Each selection has its own link and 6-digit code. The client cannot open the photos without that code.",
  },
  {
    icon: Share2,
    title: "Share with the client",
    body: "After publish, copy the selection link or send a WhatsApp message with the link, code, deadline, and welcome note.",
  },
  {
    icon: Calendar,
    title: "Track and reopen",
    body: "See how many photos are selected. If the deadline has passed, extend it. After the client confirms, reopen the selection if something must change.",
  },
];

const CLIENT_TOOLS = [
  {
    icon: Heart,
    title: "Select and continue later",
    body: "Heart a photo to select it. The choice is saved, so the client can stop and return another day.",
  },
  {
    icon: Users,
    title: "Family can select together",
    body: "More than one person can open the same selection. Hearts update for everyone, so the family sees the same list.",
  },
  {
    icon: Star,
    title: "Stars and notes",
    body: "Open a photo to give it 1 to 5 stars and add a retouching note for the studio.",
  },
  {
    icon: Download,
    title: "Download if allowed",
    body: "If the studio shows client download, the client can save a photo while viewing it. The studio can also hide download.",
  },
  {
    icon: Lock,
    title: "Confirm and lock",
    body: "Confirming locks the final photos. The client can then message the studio on WhatsApp. Changes need the studio to reopen.",
  },
  {
    icon: MessageSquare,
    title: "Deadline passed",
    body: "After the deadline, photos cannot be selected. The client can ask the studio to reopen, and the studio can set a new deadline.",
  },
];

function cardClass(isDark) {
  return `rounded-2xl border p-4 ${
    isDark ? "border-white/12 bg-white/8" : "border-white/70 bg-white/70"
  }`;
}

function SectionTitle({ children, isDark }) {
  return (
    <h2 className={`text-lg font-semibold sm:text-xl ${isDark ? "text-white" : "text-slate-900"}`}>
      {children}
    </h2>
  );
}

export default function PhotoSelectionDetails() {
  const { isDark } = useLandingTheme();

  return (
    <div className="space-y-10">
      <div>
        <p
          className={`text-sm font-medium uppercase tracking-[0.22em] ${
            isDark ? "text-violet-300/80" : "text-indigo-600"
          }`}
        >
          How it works
        </p>
        <h2
          className={`mt-3 font-heading text-3xl leading-tight sm:text-4xl ${
            isDark ? "text-white" : "text-slate-900"
          }`}
        >
          How photo selection works
        </h2>
        <p
          className={`mt-4 max-w-3xl text-base leading-7 sm:text-lg sm:leading-8 ${
            isDark ? "text-slate-300" : "text-slate-600"
          }`}
        >
          The studio uploads the event photos, sets the rules, and shares a
          private code. The client selects photos, then confirms the final list.
          Creating a selection uses one photo-selection credit.
        </p>
      </div>

      <SectionDivider inset />

      <div>
        <SectionTitle isDark={isDark}>Studio steps</SectionTitle>
        <p className={`mt-2 max-w-3xl text-sm leading-6 sm:text-base ${isDark ? "text-slate-300" : "text-slate-500"}`}>
          From the dashboard, open Photo Selection and create a new selection.
          The setup has five steps. A draft can be resumed later.
        </p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STUDIO_STEPS.map((step, index) => (
            <MotionCard key={step.n} as="li" index={index} className={cardClass(isDark)}>
              <span className={`text-xs font-semibold tracking-widest ${isDark ? "text-violet-300" : "text-indigo-500"}`}>
                {step.n}
              </span>
              <h3 className={`mt-2 text-base font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
                {step.title}
              </h3>
              <p className={`mt-1.5 text-sm leading-6 ${isDark ? "text-slate-300" : "text-slate-500"}`}>
                {step.body}
              </p>
            </MotionCard>
          ))}
        </ol>
      </div>

      <SectionDivider inset />

      <div>
        <SectionTitle isDark={isDark}>What the studio does in the dashboard</SectionTitle>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DASHBOARD_POINTS.map((item, index) => (
            <MotionCard key={item.title} index={index} className={cardClass(isDark)}>
              <span
                className={`grid size-9 place-items-center rounded-xl ${
                  isDark ? "bg-white/10 text-violet-200" : "bg-indigo-50 text-indigo-600"
                }`}
              >
                <item.icon className="size-4" strokeWidth={2.25} />
              </span>
              <h3 className={`mt-3 text-base font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
                {item.title}
              </h3>
              <p className={`mt-1.5 text-sm leading-6 ${isDark ? "text-slate-300" : "text-slate-500"}`}>
                {item.body}
              </p>
            </MotionCard>
          ))}
        </div>
      </div>

      <SectionDivider inset />

      <div>
        <SectionTitle isDark={isDark}>Upload photos</SectionTitle>
        <div className={`mt-4 rounded-2xl border p-5 ${isDark ? "border-white/12 bg-white/8" : "border-white/70 bg-white/70"}`}>
          <div className="flex items-start gap-3">
            <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${isDark ? "bg-white/10 text-violet-200" : "bg-indigo-50 text-indigo-600"}`}>
              <UploadCloud className="size-4" strokeWidth={2.25} />
            </span>
            <div className={`space-y-3 text-sm leading-6 sm:text-base sm:leading-7 ${isDark ? "text-slate-300" : "text-slate-600"}`}>
              <p>
                Choose JPG, PNG, or WebP photos, or select a whole folder.
                Subfolders stay under the active event folder. The studio sees
                the photo count for each folder, not a long list of every image
                while creating.
              </p>
              <p>
                Ready-made folders include Pre-Wedding, Engagement, Haldi,
                Mehndi, Wedding, Reception, and other events. A custom folder
                can be added when needed.
              </p>
            </div>
          </div>
        </div>
      </div>

      <SectionDivider inset />

      <div>
        <SectionTitle isDark={isDark}>Selection rules</SectionTitle>
        <p className={`mt-2 max-w-3xl text-sm leading-6 sm:text-base ${isDark ? "text-slate-300" : "text-slate-500"}`}>
          The studio also sets how many photos go on one album sheet. That
          number is used to count sheets from the selected photos.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {RULES.map((rule, index) => (
            <MotionCard key={rule.title} index={index} className={cardClass(isDark)}>
              <h3 className={`text-base font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
                {rule.title}
              </h3>
              <p className={`mt-1.5 text-sm leading-6 ${isDark ? "text-slate-300" : "text-slate-500"}`}>
                {rule.body}
              </p>
            </MotionCard>
          ))}
        </div>
      </div>

      <SectionDivider inset />

      <div>
        <SectionTitle isDark={isDark}>After the client confirms</SectionTitle>
        <div className={`mt-4 space-y-3 text-sm leading-6 sm:text-base sm:leading-7 ${isDark ? "text-slate-300" : "text-slate-600"}`}>
          <p>
            The studio can open the selection, filter selected photos, and see
            stars and notes. After confirmation, the studio can download the
            selected filenames and a ZIP of the selected photos.
          </p>
          <p>
            If the client needs to change the list, the studio reopens the
            selection. The client can then select again and confirm a new final
            list.
          </p>
        </div>
      </div>

      <SectionDivider inset />

      <div>
        <SectionTitle isDark={isDark}>Client steps</SectionTitle>
        <ol className="mt-4 grid gap-3 sm:grid-cols-3">
          {CLIENT_STEPS.map((step, index) => (
            <MotionCard key={step.n} as="li" index={index} className={cardClass(isDark)}>
              <span className={`text-xs font-semibold tracking-widest ${isDark ? "text-violet-300" : "text-indigo-500"}`}>
                {step.n}
              </span>
              <h3 className={`mt-2 text-base font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
                {step.title}
              </h3>
              <p className={`mt-1.5 text-sm leading-6 ${isDark ? "text-slate-300" : "text-slate-500"}`}>
                {step.body}
              </p>
            </MotionCard>
          ))}
        </ol>
      </div>

      <SectionDivider inset />

      <div>
        <SectionTitle isDark={isDark}>What the client can do</SectionTitle>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CLIENT_TOOLS.map((item, index) => (
            <MotionCard key={item.title} index={index} className={cardClass(isDark)}>
              <span
                className={`grid size-9 place-items-center rounded-xl ${
                  isDark ? "bg-white/10 text-violet-200" : "bg-indigo-50 text-indigo-600"
                }`}
              >
                <item.icon className="size-4" strokeWidth={2.25} />
              </span>
              <h3 className={`mt-3 text-base font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
                {item.title}
              </h3>
              <p className={`mt-1.5 text-sm leading-6 ${isDark ? "text-slate-300" : "text-slate-500"}`}>
                {item.body}
              </p>
            </MotionCard>
          ))}
        </div>
      </div>
    </div>
  );
}
