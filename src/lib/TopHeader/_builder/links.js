export const LINKS = [
  { href: "#home", label: "Home" },
  { href: "#services", label: "Services" },
  { href: "#plans", label: "Plans" },
  { href: "#gallery", label: "Gallery" },
  { href: "#contact", label: "Contact" },
];

export function sectionHref(pathname, hash) {
  if (hash.startsWith("/")) return hash;
  return pathname === "/" ? hash : `/${hash}`;
}

export function isNavLinkActive(pathname, active, href) {
  if (href.startsWith("/")) return pathname === href;
  if (href === "#services" && pathname.startsWith("/services")) return true;
  return pathname === "/" && active === href;
}
