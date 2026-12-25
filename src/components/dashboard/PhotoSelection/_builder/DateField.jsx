"use client";

import { useState } from "react";
import { CalendarDays, X } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/cn";

function parseDate(value) {
  if (!value) return undefined;
  const [year, month, day] = String(value).split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function toInputDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatDate(value) {
  const date = parseDate(value);
  if (!date) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function DateField({ value = "", onChange, min = "", placeholder = "Select date", disabled = false, className = "", compact = false, triggerClassName = "", iconClassName = "" }) {
  const [open, setOpen] = useState(false);
  const selected = parseDate(value);
  const minDate = parseDate(min);
  const today = new Date();
  const startMonth = minDate
    ? new Date(minDate.getFullYear(), minDate.getMonth(), 1)
    : new Date(Math.min(selected?.getFullYear() || today.getFullYear(), today.getFullYear()) - 40, 0, 1);
  const endMonth = new Date(Math.max(selected?.getFullYear() || today.getFullYear(), today.getFullYear()) + 15, 11, 1);

  function clearDate(event) {
    event.preventDefault();
    event.stopPropagation();
    onChange("");
    setOpen(false);
  }

  return (
    <div className={`relative ${className}`}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" disabled={disabled} className={cn("flex w-full items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 pr-9 text-left text-sm outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50", compact ? "px-3 py-1.5" : "px-3.5 py-2.5", triggerClassName)}>
            <CalendarDays className={cn("size-4 shrink-0 text-amber-600", iconClassName)} />
            <span className={cn("min-w-0 flex-1 truncate", value ? "font-medium" : "text-stone-400")}>{value ? formatDate(value) : placeholder}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto gap-0 p-2">
          <Calendar
            mode="single"
            captionLayout="dropdown"
            reverseYears
            startMonth={startMonth}
            endMonth={endMonth}
            selected={selected}
            defaultMonth={selected || minDate}
            disabled={minDate ? { before: minDate } : undefined}
            onSelect={(date) => {
              if (!date) return;
              onChange(toInputDate(date));
              setOpen(false);
            }}
          />
          {value ? (
            <button type="button" onClick={clearDate} className="mt-1 w-full rounded-lg px-2 py-1.5 text-sm font-semibold text-stone-600 hover:bg-stone-100">Clear date</button>
          ) : null}
        </PopoverContent>
      </Popover>
      {value ? (
        <button type="button" disabled={disabled} onClick={clearDate} className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-stone-400 hover:bg-stone-200 hover:text-stone-700 disabled:opacity-40" aria-label="Clear date">
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
