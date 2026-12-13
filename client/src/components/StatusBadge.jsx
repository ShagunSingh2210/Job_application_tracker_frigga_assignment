import './StatusBadge.css';

/**
 * Shows a status as a coloured dot plus its name. The text label means the status
 * never depends on colour alone.
 *
 * @param {{ status: string }} props
 * @returns {JSX.Element}
 */
export default function StatusBadge({ status }) {
  return (
    <span className="status-badge">
      <span className={`status-dot status-dot--${status.toLowerCase()}`} aria-hidden="true" />
      {status}
    </span>
  );
}
