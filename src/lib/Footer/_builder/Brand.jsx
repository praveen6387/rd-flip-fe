import Link from "next/link";
import { sectionHref } from "../../TopHeader/_builder/links";

export default function Brand({ pathname }) {
  return (
    <Link
      href={sectionHref(pathname, "#home")}
      className="inline-flex items-center"
      aria-label="Nexpic"
    >
      {/* Native img keeps the logo path simple in the footer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/nex-pic-logo.png"
        alt="Nexpic"
        className="h-10 w-auto rounded-md bg-white px-1.5 py-0.5 object-contain"
      />
    </Link>
  );
}
