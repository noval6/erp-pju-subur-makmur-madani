import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressProps {
  value: number;
  indicatorClassName?: string;
  className?: string;
}

export function Progress({
  value,
  indicatorClassName,
  className,
}: ProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1E2332]",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500 ease-out",
          indicatorClassName ?? "bg-blue-600 dark:bg-blue-500"
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
