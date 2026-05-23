"use client";

import * as React from "react";
import { X, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastType = "success" | "error" | "info";

export interface Toast {
  id: string;
  message: string;
  type?: ToastType;
  duration?: number;
}

interface ToastContextProps {
  toast: (message: string, type?: ToastType, duration?: number) => void;
}

const ToastContext = React.createContext<ToastContextProps | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const toast = React.useCallback(
    (message: string, type: ToastType = "info", duration = 3000) => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, message, type, duration }]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    []
  );

  const removeToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast Portal Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "flex items-center justify-between p-4 rounded-xl border shadow-2xl backdrop-blur-md transition-all duration-300 pointer-events-auto animate-in slide-in-from-bottom-5 fade-in duration-200",
              {
                "bg-zinc-950/90 border-brand-orange/60 shadow-[0_4px_20px_rgba(255,87,34,0.15)]":
                  t.type === "success",
                "bg-zinc-950/90 border-red-500/60 shadow-[0_4px_20px_rgba(239,68,68,0.15)]":
                  t.type === "error",
                "bg-zinc-950/90 border-zinc-800 shadow-[0_4px_20px_rgba(0,0,0,0.4)]":
                  t.type === "info",
              }
            )}
          >
            <div className="flex items-center gap-3">
              {t.type === "success" && (
                <CheckCircle2 className="h-5 w-5 text-brand-orange animate-pulse" />
              )}
              {t.type === "error" && (
                <AlertCircle className="h-5 w-5 text-red-500" />
              )}
              {t.type === "info" && <Info className="h-5 w-5 text-zinc-400" />}
              <span className="text-sm font-semibold text-zinc-100">{t.message}</span>
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className="ml-4 p-1 hover:bg-zinc-900 rounded-md transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5 text-zinc-400 hover:text-white" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
