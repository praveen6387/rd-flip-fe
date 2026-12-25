"use client";

import { FacebookLogo, InstagramLogo, WhatsAppLogo } from "@/components/_builder/SocialBrandLogos";
import { cn } from "@/lib/cn";

function normalizeHref(platform, value) {
  const raw = String(value || "").trim();
  if (!raw) return null;

  if (platform === "whatsapp") {
    const digits = raw.replace(/\D/g, "");
    return digits ? `https://wa.me/${digits}` : null;
  }

  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

const LINKS = [
  {
    key: "whatsapp_number",
    platform: "whatsapp",
    label: "WhatsApp",
    Logo: WhatsAppLogo,
  },
  {
    key: "instagram_url",
    platform: "instagram",
    label: "Instagram",
    Logo: InstagramLogo,
  },
  {
    key: "facebook_url",
    platform: "facebook",
    label: "Facebook",
    Logo: FacebookLogo,
  },
];

export default function FlipbookSocialLinks({ flipbook, isDark }) {
  const items = LINKS.map((item) => {
    const href = normalizeHref(item.platform, flipbook?.[item.key]);
    return href ? { ...item, href } : null;
  }).filter(Boolean);

  if (!items.length) {
    return <span className={isDark ? "text-slate-500" : "text-slate-400"}>—</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map(({ key, href, label, Logo }) => (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={cn(
            "grid size-7 cursor-pointer place-items-center rounded-[7px] transition hover:scale-105",
            isDark ? "drop-shadow-[0_0_0_1px_rgba(255,255,255,0.12)]" : ""
          )}
        >
          <Logo className="size-7" />
        </a>
      ))}
    </div>
  );
}
