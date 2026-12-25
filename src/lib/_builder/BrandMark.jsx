import { cn } from "@/lib/cn";

export default function BrandMark({ className, light = false, compact = false }) {
  return (
    <span className={cn("flex items-center", className)}>
      {/* Native img keeps the logo path simple in shared brand marks. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo/nex-pic-logo.png"
        alt="Nexpic"
        className={cn(
          "object-contain",
          compact ? "h-9 w-9 object-cover object-right" : "h-9 w-auto md:h-11",
          light && "rounded-md bg-white px-1.5 py-0.5"
        )}
      />
    </span>
  );
}
