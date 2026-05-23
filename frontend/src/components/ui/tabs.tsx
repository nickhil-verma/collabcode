import * as React from "react";
import { cn } from "@/lib/utils";

interface TabsContextProps {
  value: string;
  onValueChange: (val: string) => void;
}

const TabsContext = React.createContext<TabsContextProps>({
  value: "",
  onValueChange: () => {},
});

export function Tabs({
  value,
  onValueChange,
  defaultValue,
  children,
  className,
}: {
  value?: string;
  onValueChange?: (val: string) => void;
  defaultValue?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [localVal, setLocalVal] = React.useState(defaultValue || "");
  const activeVal = value !== undefined ? value : localVal;
  
  const handleValChange = React.useCallback(
    (val: string) => {
      if (onValueChange) {
        onValueChange(val);
      } else {
        setLocalVal(val);
      }
    },
    [onValueChange]
  );

  return (
    <TabsContext.Provider value={{ value: activeVal, onValueChange: handleValChange }}>
      <div className={cn("w-full", className)}>{children}</div>
    </TabsContext.Provider>
  );
}

export function TabsList({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex h-10 w-full items-center justify-center rounded-lg bg-zinc-950/60 p-1 text-zinc-400 border border-zinc-800/40 backdrop-blur-sm",
        className
      )}
    >
      {children}
    </div>
  );
}

export function TabsTrigger({
  value,
  children,
  className,
}: {
  value: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { value: activeVal, onValueChange } = React.useContext(TabsContext);
  const isActive = activeVal === value;

  return (
    <button
      type="button"
      onClick={() => onValueChange(value)}
      className={cn(
        "inline-flex w-full items-center justify-center whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
        isActive
          ? "bg-brand-orange text-white shadow-[0_2px_8px_rgba(255,87,34,0.3)] font-bold"
          : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50",
        className
      )}
    >
      {children}
    </button>
  );
}

export function TabsContent({
  value,
  children,
  className,
}: {
  value: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { value: activeVal } = React.useContext(TabsContext);
  const isActive = activeVal === value;

  if (!isActive) return null;

  return (
    <div className={cn("mt-4 focus-visible:outline-none animate-fadeIn", className)}>
      {children}
    </div>
  );
}
