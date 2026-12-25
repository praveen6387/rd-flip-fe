import Link from "next/link";
import BrandMark from "../../_builder/BrandMark";
import { sectionHref } from "./links";

export default function Logo({ pathname, light = false }) {
  return (
    <Link href={sectionHref(pathname, "#home")} className="flex shrink-0" aria-label="Nexpic">
      <BrandMark light={light} className="max-md:[&_img]:h-8" />
    </Link>
  );
}
