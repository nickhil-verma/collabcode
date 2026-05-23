import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-hidden">
      {/* Translucent overlay backdrop with click-to-close behaviour */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300"
        onClick={() => onOpenChange(false)}
      />
      {/* Dialog Frame Panel */}
      <div className="relative z-10 w-full max-w-md scale-100 opacity-100 transition-all duration-300 transform">
        {children}
      </div>
    </div>
  );
}

interface DialogContentProps {
  children: React.ReactNode;
  className?: string;
  onClose: () => void;
}

export function DialogContent({ children, className, onClose }: DialogContentProps) {
  return (
    <div
      className={cn(
        "relative rounded-xl border border-zinc-800/80 bg-zinc-950/90 p-6 shadow-2xl backdrop-blur-xl text-zinc-100 glass-panel",
        className
      )}
    >
      {children}
      {/* Close button inside modal */}
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-md p-1 opacity-70 transition-all duration-150 hover:opacity-100 hover:bg-zinc-900 border border-transparent hover:border-zinc-800 focus:outline-none focus:ring-1 focus:ring-brand-orange cursor-pointer"
      >
        <X className="h-4 w-4 text-zinc-400 hover:text-white" />
        <span className="sr-only">Close</span>
      </button>
    </div>
  );
}

export function DialogHeader({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col space-y-1 text-left border-b border-zinc-900 pb-3 mb-4", className)}>
      {children}
    </div>
  );
}

export function DialogTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h2 className={cn("text-lg font-bold tracking-tight text-white", className)}>
      {children}
    </h2>
  );
}

export function DialogDescription({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("text-xs text-zinc-400 font-medium", className)}>
      {children}
    </p>
  );
}
