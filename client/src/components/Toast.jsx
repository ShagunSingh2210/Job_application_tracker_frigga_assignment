import { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import './Toast.css';

const TOAST_DURATION_MS = 4000;

/**
 * A short success message at the bottom of the screen that disappears by itself.
 * The live region is always in the page, so screen readers announce new messages.
 *
 * @param {{ toast: { id: number, message: string } | null, onDismiss: () => void }} props
 *   toast.id changes for every new message, restarting the timer. onDismiss must be stable.
 * @returns {JSX.Element}
 */
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    const timer = setTimeout(onDismiss, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="toast">
          <CheckCircle2 />
          <p className="toast__message">{toast.message}</p>
          <button type="button" className="toast__close" aria-label="Dismiss notification" onClick={onDismiss}>
            <X />
          </button>
        </div>
      )}
    </div>
  );
}
