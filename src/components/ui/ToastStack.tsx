import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastNotice } from '../../types/domain';

interface ToastStackProps {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warn'
              ? AlertTriangle
              : toast.tone === 'danger'
                ? XCircle
                : Info;

        const iconColor =
          toast.tone === 'success'
            ? 'text-status-success'
            : toast.tone === 'warn'
              ? 'text-status-warn'
              : toast.tone === 'danger'
                ? 'text-status-danger'
                : 'text-status-info';

        return (
          <div
            key={toast.id}
            role="status"
            className="flex items-center gap-3 px-4 py-3 bg-card border border-border rounded-[14px] shadow-[var(--shadow-panel)] text-sm text-heading"
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
            <span className="flex-1 text-[13px] font-medium">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="h-8 w-8 rounded-[10px] flex items-center justify-center text-muted hover:text-heading hover:bg-hover-tint cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
