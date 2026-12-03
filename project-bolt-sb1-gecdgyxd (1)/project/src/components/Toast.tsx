import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export interface Toast {
  id: number;
  message: string;
  kind: 'success' | 'error' | 'info';
}

let listeners: ((t: Toast) => void)[] = [];
let nextId = 1;

export function notify(message: string, kind: Toast['kind'] = 'success') {
  const toast: Toast = { id: nextId++, message, kind };
  listeners.forEach((l) => l(toast));
}

export function ToastViewport({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium shadow-card-hover animate-[toast-in_0.25s_ease-out] ${
            t.kind === 'success'
              ? 'bg-teal-700 text-white'
              : t.kind === 'error'
                ? 'bg-red-600 text-white'
                : 'bg-navy-800 text-white'
          }`}
        >
          <span className="flex-1">{t.message}</span>
          <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="opacity-80 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ToastManager() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const cb = (t: Toast) => {
      setToasts((prev) => [...prev, t]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((x) => x.id !== t.id));
      }, 4200);
    };
    listeners.push(cb);
    return () => {
      listeners = listeners.filter((l) => l !== cb);
    };
  }, []);

  return (
    <ToastViewport
      toasts={toasts}
      dismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
    />
  );
}
