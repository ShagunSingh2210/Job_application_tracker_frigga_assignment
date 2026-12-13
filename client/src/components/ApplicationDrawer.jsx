import { X } from 'lucide-react';
import ApplicationForm from './ApplicationForm.jsx';
import { useNativeDialog } from '../hooks/useNativeDialog.js';
import './ApplicationDrawer.css';

/**
 * A right-hand panel holding the add or edit form. Built on the native <dialog> element,
 * which traps keyboard focus inside and closes on Escape for free.
 * The form is only rendered while open, and is keyed by the application id,
 * so it always starts fresh when switching between adding and editing.
 *
 * @param {{
 *   open: boolean,
 *   application: object | null,
 *   onSubmit: (payload: object) => Promise<void>,
 *   onClose: () => void,
 * }} props - application is null when adding.
 * @returns {JSX.Element}
 */
export default function ApplicationDrawer({ open, application, onSubmit, onClose }) {
  const dialogRef = useNativeDialog(open);
  const isEditing = Boolean(application);

  // A click whose target is the <dialog> itself landed on the backdrop, outside the panel.
  function handleClick(event) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="drawer"
      aria-labelledby="drawer-title"
      onClose={onClose}
      onClick={handleClick}
    >
      {open && (
        <div className="drawer__panel">
          <div className="drawer__header">
            <h2 id="drawer-title" className="drawer__title">
              {isEditing ? 'Edit application' : 'Add application'}
            </h2>
            <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
              <X />
            </button>
          </div>
          <ApplicationForm
            key={application?._id ?? 'new'}
            initialApplication={application}
            submitLabel={isEditing ? 'Save changes' : 'Add application'}
            onSubmit={onSubmit}
            onCancel={onClose}
          />
        </div>
      )}
    </dialog>
  );
}
