import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        className={cn(
          "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange disabled:pointer-events-none disabled:opacity-50 active:scale-95 cursor-pointer",
          // Variants
          {
            "bg-brand-orange text-white hover:bg-orange-600 shadow-[0_0_15px_rgba(255,87,34,0.3)] hover:shadow-[0_0_20px_rgba(255,87,34,0.55)] border border-transparent":
              variant === "primary",
            "bg-zinc-900/60 text-zinc-100 hover:bg-zinc-800/80 border border-zinc-800/60 backdrop-blur-sm":
              variant === "secondary",
            "bg-transparent text-zinc-100 border border-zinc-800 hover:border-brand-orange/60 hover:bg-brand-orange/5":
              variant === "outline",
            "bg-transparent text-zinc-400 hover:text-white hover:bg-zinc-900/60":
              variant === "ghost",
            "bg-red-600 text-white hover:bg-red-700 shadow-[0_0_15px_rgba(239,68,68,0.2)]":
              variant === "danger",
          },
          // Sizes
          {
            "h-8 px-3 text-xs": size === "sm",
            "h-10 px-5 text-sm": size === "md",
            "h-12 px-6 text-base": size === "lg",
            "h-10 w-10 p-0": size === "icon",
          },
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
