import { CheckCircle2, AlertCircle } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-2xl border-2 shadow-xl flex items-center gap-2.5 text-sm font-semibold whitespace-nowrap animate-in fade-in slide-in-from-bottom-2 ${
        toast.tone === 'error'
          ? 'bg-white border-[#E45B61] text-red-900'
          : 'bg-white border-emerald-500 text-slate-900'
      }`}
    >
      {toast.tone === 'error' ? (
        <AlertCircle className="w-5 h-5 text-[#E45B61] shrink-0" />
      ) : (
        <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
      )}
      <span>{toast.text}</span>
    </div>
  );
}
