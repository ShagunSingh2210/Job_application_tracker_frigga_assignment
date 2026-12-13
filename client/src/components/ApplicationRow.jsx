import { useEffect, useRef, useState } from 'react';
import { ExternalLink, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import { formatDate, formatDateTime, toDateInputValue } from '../utils/formatDate.js';
import { relativeTime } from '../utils/relativeTime.js';
import './ApplicationRow.css';

/**
 * A dash for an empty optional value, announced as "Not set" by screen readers.
 *
 * @returns {JSX.Element}
 */
function EmptyValue() {
  return (
    <>
      <span className="app-row__empty" aria-hidden="true">
        —
      </span>
      <span className="visually-hidden">Not set</span>
    </>
  );
}

/**
 * The "more actions" button and its small menu (edit, open posting, delete).
 * Closes on Escape, on a click outside, or when focus leaves it.
 *
 * @param {{
 *   application: object,
 *   onEdit: (application: object, trigger: HTMLElement) => void,
 *   onDelete: (application: object, trigger: HTMLElement) => void,
 * }} props
 * @returns {JSX.Element}
 */
function RowActions({ application, onEdit, onDelete }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const toggleRef = useRef(null);
  const menuId = `row-actions-${application._id}`;

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    function handlePointerDown(event) {
      if (!containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  function runAction(action) {
    setIsOpen(false);
    // The toggle button stays on screen, so focus can return to it later.
    action(application, toggleRef.current);
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && isOpen) {
      setIsOpen(false);
      toggleRef.current.focus();
    }
  }

  // Close when keyboard focus moves to something outside the menu. relatedTarget is null
  // for mouse clicks in some browsers (Safari), and those are handled by the pointerdown listener.
  function handleBlur(event) {
    if (event.relatedTarget && !containerRef.current.contains(event.relatedTarget)) {
      setIsOpen(false);
    }
  }

  return (
    <div className="row-actions" ref={containerRef} onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <button
        ref={toggleRef}
        type="button"
        className="icon-button"
        aria-label={`Actions for ${application.company}`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen((open) => !open)}
      >
        <MoreHorizontal />
      </button>
      {isOpen && (
        <div id={menuId} className="row-actions__menu">
          <button type="button" className="row-actions__item" onClick={() => runAction(onEdit)}>
            <Pencil />
            Edit
          </button>
          {application.jobUrl && (
            <a
              className="row-actions__item"
              href={application.jobUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
            >
              <ExternalLink />
              Open job posting
            </a>
          )}
          <button type="button" className="row-actions__item row-actions__item--danger" onClick={() => runAction(onDelete)}>
            <Trash2 />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * One application in the table: company and role, status, applied date,
 * last update and an actions menu. Clicking the company opens it for editing.
 *
 * @param {{
 *   application: object,
 *   onEdit: (application: object, trigger: HTMLElement) => void,
 *   onDelete: (application: object, trigger: HTMLElement) => void,
 * }} props
 * @returns {JSX.Element}
 */
export default function ApplicationRow({ application, onEdit, onDelete }) {
  const { company, role, status, appliedDate, updatedAt } = application;

  return (
    <tr className="app-row">
      <td className="app-row__main">
        <button
          type="button"
          className="app-row__title"
          aria-label={`Edit ${company}, ${role}`}
          onClick={(event) => onEdit(application, event.currentTarget)}
        >
          <span className="app-row__company">{company}</span>
          <span className="app-row__role">{role}</span>
        </button>
      </td>
      <td className="app-row__cell" data-label="Status">
        <StatusBadge status={status} />
      </td>
      <td className="app-row__cell tabular-nums" data-label="Applied">
        {appliedDate ? <time dateTime={toDateInputValue(appliedDate)}>{formatDate(appliedDate)}</time> : <EmptyValue />}
      </td>
      <td className="app-row__cell app-row__muted tabular-nums" data-label="Updated">
        {updatedAt ? (
          <time dateTime={updatedAt} title={formatDateTime(updatedAt)}>
            {relativeTime(updatedAt)}
          </time>
        ) : (
          <EmptyValue />
        )}
      </td>
      <td className="app-row__actions">
        <RowActions application={application} onEdit={onEdit} onDelete={onDelete} />
      </td>
    </tr>
  );
}
