import React, { createContext, useCallback, useContext, useState } from "react";
import * as Toast from "@radix-ui/react-toast";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

interface ToastItem {
  id: number;
  title: string;
  variant: "success" | "error";
}

interface ToastContextValue {
  showToast: (title: string, variant?: "success" | "error") => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback(
    (title: string, variant: "success" | "error" = "success") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, title, variant }]);
    },
    []
  );

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      <Toast.Provider swipeDirection="right" duration={4000}>
        {children}
        {toasts.map((t) => (
          <Toast.Root
            key={t.id}
            data-testid="toast"
            role={t.variant === "error" ? "alert" : "status"}
            onOpenChange={(open) => {
              if (!open) removeToast(t.id);
            }}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg bg-white ${
              t.variant === "error"
                ? "border-rose-200 text-rose-900"
                : "border-emerald-200 text-slate-900"
            }`}
          >
            {t.variant === "error" ? (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            )}
            <Toast.Title className="text-sm font-medium flex-1">
              {t.title}
            </Toast.Title>
            <Toast.Close
              aria-label="Close"
              className="p-1 rounded text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </Toast.Close>
          </Toast.Root>
        ))}
        <Toast.Viewport className="fixed bottom-20 md:bottom-6 right-4 z-[100] flex flex-col gap-2 w-full max-w-sm outline-none" />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
