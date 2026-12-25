import { cn } from "@/lib/cn";
import NexpicLogo from "./NexpicLogo";

export default function BrandMark({ className, light = false, compact = false }) {
  return (
    <span className="flex items-center">
      <NexpicLogo
        compact={compact}
        className={cn(
          compact ? "h-9 w-9" : "h-9 w-auto md:h-11",
          light ? "text-white" : "text-[#121212]",
          className
        )}
      />
    </span>
  );
}
