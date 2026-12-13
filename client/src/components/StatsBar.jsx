import './StatusBadge.css';
import './StatsBar.css';

const PLACEHOLDER = '—';

/**
 * Formats a 0–1 ratio as a whole percentage, for example 0.4 → "40%".
 *
 * @param {number} ratio
 * @returns {string}
 */
function formatPercent(ratio) {
  return `${Math.round(ratio * 100)}%`;
}

/**
 * Builds the five cells of the strip from the stats response (or placeholders while loading).
 *
 * @param {{ total: number, byStatus: Record<string, number>, interviewRate: number } | null} stats
 * @returns {{ key: string, label: string, value: string, status?: string, hint?: string }[]}
 */
function buildCells(stats) {
  const count = (status) => (stats ? String(stats.byStatus[status]) : PLACEHOLDER);
  return [
    { key: 'total', label: 'Total', value: stats ? String(stats.total) : PLACEHOLDER },
    { key: 'applied', label: 'Applied', value: count('Applied'), status: 'applied' },
    { key: 'interview', label: 'Interview', value: count('Interview'), status: 'interview' },
    { key: 'offer', label: 'Offer', value: count('Offer'), status: 'offer' },
    {
      key: 'rate',
      label: 'Interview rate',
      value: stats ? formatPercent(stats.interviewRate) : PLACEHOLDER,
      hint: 'Interviews and offers out of submitted applications',
    },
  ];
}

/**
 * One bordered strip of summary numbers. Colour appears only on the status dots.
 *
 * @param {{ stats: { total: number, byStatus: Record<string, number>, interviewRate: number } | null }} props
 * @returns {JSX.Element}
 */
export default function StatsBar({ stats }) {
  return (
    <section aria-label="Summary">
      <dl className="stats">
        {buildCells(stats).map((cell) => (
          <div key={cell.key} className="stats__cell">
            <dt className="stats__label">
              {cell.status && <span className={`status-dot status-dot--${cell.status}`} aria-hidden="true" />}
              {cell.label}
            </dt>
            <dd className="stats__value tabular-nums">{cell.value}</dd>
            {cell.hint && <dd className="stats__hint">{cell.hint}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}
