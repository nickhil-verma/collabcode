import * as React from "react";
import { cn } from "@/lib/utils";

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  initials: string;
  borderColor?: string; // Hex or tailwind color code
  size?: "sm" | "md" | "lg";
}

export function Avatar({
  initials,
  borderColor = "border-zinc-800",
  size = "md",
  className,
  ...props
}: AvatarProps) {
  // Generate a distinct theme-color background based on initials to distinguish participants
  const getBackgroundColor = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = [
      "bg-orange-500/20 text-orange-400 border-orange-500/40",
      "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
      "bg-blue-500/20 text-blue-400 border-blue-500/40",
      "bg-purple-500/20 text-purple-400 border-purple-500/40",
      "bg-rose-500/20 text-rose-400 border-rose-500/40",
      "bg-cyan-500/20 text-cyan-400 border-cyan-500/40",
    ];
    return colors[Math.abs(hash) % colors.length];
  };

  const bgStyleClass = getBackgroundColor(initials);

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full border bg-zinc-950 font-bold select-none text-zinc-100 transition-all duration-200",
        bgStyleClass,
        {
          "h-8 w-8 text-xs": size === "sm",
          "h-10 w-10 text-sm": size === "md",
          "h-14 w-14 text-lg": size === "lg",
        },
        className
      )}
      style={{
        borderWidth: borderColor ? "2px" : "1px",
      }}
      {...props}
    >
      <span>{initials.slice(0, 2).toUpperCase()}</span>
    </div>
  );
}
