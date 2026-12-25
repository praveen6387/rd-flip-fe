"use client";

import { FacebookLogo, InstagramLogo, WhatsAppLogo } from "@/components/_builder/SocialBrandLogos";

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

export default function ViewerSocialLinks({ flipbook, inline = false, tone = "dark" }) {
  const items = LINKS.map((item) => {
    const href = normalizeHref(item.platform, flipbook?.[item.key]);
    return href ? { ...item, href } : null;
  }).filter(Boolean);

  if (!items.length) return null;

  return (
    <div
      className={
        inline
          ? "flex shrink-0 items-center gap-1.5"
          : "mt-1.5 flex flex-wrap items-center gap-1.5"
      }
    >
      {items.map(({ key, href, label, Logo }) => (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={tone === "light"
            ? "grid size-8 place-items-center rounded-[8px] transition hover:scale-105"
            : "grid size-7 place-items-center rounded-[7px] transition hover:scale-105 sm:size-8"}
        >
          <Logo className={tone === "light" ? "size-8" : "size-7 sm:size-8"} />
        </a>
      ))}
    </div>
  );
}
