import { STATUSES } from '../utils/statuses.js';
import './StatusBadge.css';
import './StatusFilter.css';

/**
 * Segmented control for filtering by status, with a count on each segment.
 * Each segment is a toggle button; aria-pressed tells screen readers which one is active.
 *
 * @param {{
 *   value: string,
 *   onChange: (status: string) => void,
 *   stats: { total: number, byStatus: Record<string, number> } | null,
 * }} props - value is '' for "All".
 * @returns {JSX.Element}
 */
export default function StatusFilter({ value, onChange, stats }) {
  const options = [
    { value: '', label: 'All', count: stats?.total },
    ...STATUSES.map((status) => ({ value: status, label: status, count: stats?.byStatus[status] })),
  ];

  return (
    <div className="status-filter">
      <span className="status-filter__label" id="status-filter-label">
        Status
      </span>
      <div className="status-filter__segments" role="group" aria-labelledby="status-filter-label">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            className="status-filter__segment"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.value && (
              <span className={`status-dot status-dot--${option.value.toLowerCase()}`} aria-hidden="true" />
            )}
            {option.label}
            {option.count !== undefined && <span className="status-filter__count tabular-nums">{option.count}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
