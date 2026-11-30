import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "coral" | "sage";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium tracking-tight transition-colors",
        variant === "default" &&
          "border border-[#ebe4dc] bg-[#f6f2ec] text-[#35313d]",
        variant === "coral" &&
          "border border-[#f9ccd3] bg-[#fdecef] text-[#b9293d]",
        variant === "sage" &&
          "border border-[#c7e4d5] bg-[#ebf5f0] text-[#24664a]",
        className
      )}
      {...props}
    />
  );
}
