import { createContext, useContext, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

const ToastContext = createContext(null);
let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = (id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  const pushToast = ({ title, description, variant = 'success' }) => {
    const id = ++toastId;
    const toast = { id, title, description, variant };
    setToasts((current) => [...current, toast]);
    window.setTimeout(() => removeToast(id), 3500);
  };

  const value = useMemo(() => ({ pushToast }), []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed right-4 top-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3 md:right-6 md:top-6 md:w-full">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={() => removeToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onDismiss }) {
  const isError = toast.variant === 'error';

  return (
    <div className="rounded-2xl border border-slate-700/80 bg-slate-950/95 p-4 shadow-2xl shadow-black/40 transition duration-200 backdrop-blur">
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 rounded-full p-2 ${isError ? 'bg-rose-500/10 text-rose-300' : 'bg-emerald-500/10 text-emerald-300'}`}>
          {isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">{toast.title}</p>
          {toast.description ? <p className="mt-1 text-sm text-slate-400">{toast.description}</p> : null}
        </div>
        <button type="button" onClick={onDismiss} className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-800 hover:text-white">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}
