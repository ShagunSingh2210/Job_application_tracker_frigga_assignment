import { AlertCircle, RotateCw } from 'lucide-react';
import './ErrorBanner.css';

/**
 * A banner for a failed load, with a retry button. It sits above the table,
 * so any data already on screen stays visible.
 *
 * @param {{ message: string, onRetry: () => void }} props
 * @returns {JSX.Element}
 */
export default function ErrorBanner({ message, onRetry }) {
  return (
    <div className="error-banner" role="alert">
      <AlertCircle />
      <p className="error-banner__message">{message}</p>
      <button type="button" className="button button--secondary" onClick={onRetry}>
        <RotateCw />
        Retry
      </button>
    </div>
  );
}
