import { useState } from 'react';
import { useNativeDialog } from '../hooks/useNativeDialog.js';
import './ConfirmDialog.css';

/**
 * A native <dialog> asking the user to confirm a destructive action.
 * Shows a pending label while the action runs, and the error if it fails.
 *
 * @param {{
 *   open: boolean,
 *   title: string,
 *   message: string,
 *   confirmLabel: string,
 *   onConfirm: () => Promise<void>,
 *   onCancel: () => void,
 * }} props
 * @returns {JSX.Element}
 */
export default function ConfirmDialog({ open, title, message, confirmLabel, onConfirm, onCancel }) {
  const dialogRef = useNativeDialog(open);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState('');

  function handleClose() {
    setError('');
    onCancel();
  }

  async function handleConfirm() {
    if (isPending) {
      return;
    }
    setIsPending(true);
    setError('');
    try {
      await onConfirm();
    } catch (confirmError) {
      setError(confirmError.message);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      onClose={handleClose}
    >
      <h2 id="confirm-dialog-title" className="confirm-dialog__title">
        {title}
      </h2>
      <p id="confirm-dialog-message" className="confirm-dialog__message">
        {message}
      </p>
      {error && (
        <p className="confirm-dialog__error" role="alert">
          {error}
        </p>
      )}
      <div className="confirm-dialog__actions">
        <button type="button" className="button button--secondary" onClick={handleClose} data-autofocus>
          Cancel
        </button>
        <button type="button" className="button button--danger" onClick={handleConfirm} disabled={isPending}>
          {isPending ? 'Deleting…' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
