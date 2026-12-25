import Link from "next/link";
import BrandMark from "@/lib/_builder/BrandMark";
import { sectionHref } from "../../TopHeader/_builder/links";

export default function Brand({ pathname }) {
  return (
    <Link
      href={sectionHref(pathname, "#home")}
      className="inline-flex items-center"
      aria-label="Nexpic"
    >
      <BrandMark light className="h-10 md:h-10" />
    </Link>
  );
}
