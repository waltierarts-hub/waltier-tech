import React, {
  createContext,
  useContext,
  useCallback,
  useState,
  useMemo,
  ReactNode,
  useEffect,
} from 'react';
import { X, CheckCircle2, AlertCircle, Info, Loader2 } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'loading';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  action?: ReactNode;
  duration?: number; // ms, 0 = persistent
}

interface ToastContextType {
  toasts: Toast[];
  toast: (title: string, opts?: { description?: string; type?: ToastType; duration?: number; action?: ReactNode }) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

let toastId = 0;

const TYPE_CONFIG: Record<ToastType, { icon: React.FC<any>; bg: string; border: string; titleColor: string }> = {
  success: {
    icon: CheckCircle2,
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
    titleColor: 'text-emerald-400',
  },
  error: {
    icon: AlertCircle,
    bg: 'bg-[#FF1838]/10',
    border: 'border-[#FF1838]/20',
    titleColor: 'text-[#FF5368]',
  },
  info: {
    icon: Info,
    bg: 'bg-[#3B82F6]/10',
    border: 'border-[#3B82F6]/20',
    titleColor: 'text-[#60A5FA]',
  },
  loading: {
    icon: Loader2,
    bg: 'bg-[#A5A1A5]/10',
    border: 'border-[#A5A1A5]/20',
    titleColor: 'text-[#A5A1A5]',
  },
};

interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (title: string, opts: { description?: string; type?: ToastType; duration?: number; action?: ReactNode } = {}) => {
      const id = `toast_${++toastId}`;
      const newToast: Toast = {
        id,
        type: opts.type ?? 'info',
        title,
        description: opts.description,
        action: opts.action,
        duration: opts.duration ?? 4000,
      };
      setToasts((prev) => [...prev, newToast]);
      if (newToast.duration && newToast.duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, newToast.duration);
      }
      return id;
    },
    [],
  );

  const success = useCallback((title: string, description?: string) => {
    addToast(title, { type: 'success', description });
  }, [addToast]);

  const error = useCallback((title: string, description?: string) => {
    addToast(title, { type: 'error', description });
  }, [addToast]);

  const info = useCallback((title: string, description?: string) => {
    addToast(title, { type: 'info', description });
  }, [addToast]);

  const value = useMemo(
    () => ({ toasts, toast: addToast, success, error, info, dismiss }),
    [toasts, addToast, success, error, info, dismiss],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

export function ToastContainer() {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const Cfg = TYPE_CONFIG[t.type];
        const Icon = Cfg.icon;
        const isLoading = t.type === 'loading';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 w-full max-w-xs p-4 rounded-2xl border ${Cfg.bg} ${Cfg.border} shadow-[0_20px_50px_rgba(0,0,0,0.6)] animate-in slide-in-from-right duration-200`}
          >
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5 ${Cfg.bg.replace('/10', '/20')} ${Cfg.border.replace('/20', '')}`}>
              <Icon className={`w-5 h-5 ${Cfg.titleColor}`} {...(isLoading ? { className: `${Cfg.titleColor} w-5 h-5 animate-spin` } : {})} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-xs sm:text-base text-[#F5F3F3] leading-tight">{t.title}</p>
              {t.description && (
                <p className="text-[10px] sm:text-xs text-[#A5A1A5] mt-0.5 leading-relaxed">{t.description}</p>
              )}
            </div>
            {t.action && <div className="flex-shrink-0 mt-0.5">{t.action}</div>}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="ml-2 flex-shrink-0 p-1 hover:text-[#FF1838] transition text-[#A5A1A5]"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
