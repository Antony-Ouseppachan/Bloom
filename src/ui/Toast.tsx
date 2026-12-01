import { useEffect } from 'react';
import { useJourneyStore } from '@/store/useJourneyStore';

export function Toast() {
  const message = useJourneyStore((s) => s.toastMessage);
  const clearToast = useJourneyStore((s) => s.clearToast);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(clearToast, 3000);
    return () => clearTimeout(t);
  }, [message, clearToast]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[82px] md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[var(--ink)] text-[var(--bg)] px-4 py-3 rounded-[14px] font-bold text-sm shadow-lg max-w-[calc(100vw-32px)] text-center"
    >
      {message}
    </div>
  );
}
