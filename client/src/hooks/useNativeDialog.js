import { useEffect, useRef } from 'react';

/**
 * Keeps a native <dialog> element in step with an `open` prop.
 * showModal() throws if the dialog is already open, so both calls are guarded, which also
 * makes the effect safe when React StrictMode runs it twice in development.
 * After opening, focus moves to the element marked with data-autofocus, if any.
 *
 * @param {boolean} open - Whether the dialog should be showing.
 * @returns {import('react').RefObject<HTMLDialogElement>} Attach to the <dialog> element.
 */
export function useNativeDialog(open) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
      const autofocusTarget = dialog.querySelector('[data-autofocus]');
      if (autofocusTarget) {
        autofocusTarget.focus();
      }
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return dialogRef;
}
