"use client";

import { useId } from "react";

export function FacebookLogo({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#1877F2" />
      <path
        fill="#fff"
        d="M13.62 20.5v-7.02h2.36l.35-2.74h-2.71V8.99c0-.79.22-1.33 1.36-1.33h1.45V5.22c-.25-.03-1.11-.11-2.11-.11-2.09 0-3.52 1.28-3.52 3.62v2.01H8.5v2.74h2.3v7.02h2.82Z"
      />
    </svg>
  );
}

export function InstagramLogo({ className }) {
  const gradientId = `ig-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <radialGradient id={gradientId} cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6.2" fill={`url(#${gradientId})`} />
      <rect x="5.15" y="5.15" width="13.7" height="13.7" rx="4.1" fill="none" stroke="#fff" strokeWidth="1.55" />
      <circle cx="12" cy="12" r="3.35" fill="none" stroke="#fff" strokeWidth="1.55" />
      <circle cx="16.35" cy="7.7" r="1.05" fill="#fff" />
    </svg>
  );
}

export function WhatsAppLogo({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#25D366" />
      <path
        fill="#fff"
        d="M12.04 4.15c-4.3 0-7.8 3.48-7.8 7.77 0 1.37.36 2.7 1.05 3.88L4.2 19.7l4.05-1.06a7.8 7.8 0 0 0 3.79.97h.01c4.29 0 7.78-3.48 7.78-7.77 0-4.29-3.49-7.69-7.79-7.69Zm4.53 11.02c-.19.53-1.1.98-1.53 1.04-.39.06-.89.08-1.43-.09-.33-.1-.76-.24-1.3-.48-2.28-.98-3.77-3.28-3.88-3.43-.11-.16-.91-1.21-.91-2.31 0-1.1.58-1.64.78-1.86.21-.22.45-.28.6-.28h.43c.14 0 .32-.05.5.38.19.45.64 1.56.69 1.67.06.11.1.24.02.39-.08.16-.11.25-.22.38-.11.13-.23.29-.33.39-.11.11-.22.23-.1.44.13.22.55.9 1.18 1.46.81.72 1.49.94 1.71 1.05.21.11.34.09.46-.06.13-.15.54-.62.68-.83.14-.21.28-.18.47-.11.19.08 1.2.57 1.41.67.2.1.34.16.39.24.05.09.05.5-.14 1.04Z"
      />
    </svg>
  );
}
