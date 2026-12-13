import { Plus } from 'lucide-react';
import './EmptyState.css';

/**
 * Builds the "no matches" sentence from the active search and status filter.
 *
 * @param {string} query - The search text that produced no results.
 * @param {string} statusFilter - The status filter, or '' for all.
 * @returns {string}
 */
function describeNoMatches(query, statusFilter) {
  if (query && statusFilter) {
    return `No ${statusFilter} applications match “${query}”.`;
  }
  if (query) {
    return `No applications match “${query}”.`;
  }
  return `No applications with the status ${statusFilter}.`;
}

/**
 * What to show when the list is empty: either nothing has been added yet,
 * or the current search and filter match nothing.
 *
 * @param {{
 *   hasFilters: boolean,
 *   query: string,
 *   statusFilter: string,
 *   onAdd: (trigger: HTMLElement) => void,
 *   onClearFilters: () => void,
 * }} props
 * @returns {JSX.Element}
 */
export default function EmptyState({ hasFilters, query, statusFilter, onAdd, onClearFilters }) {
  if (hasFilters) {
    return (
      <div className="empty-state">
        <p className="empty-state__text">{describeNoMatches(query, statusFilter)}</p>
        <button type="button" className="button button--secondary" onClick={onClearFilters}>
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <p className="empty-state__text">No applications yet. Add the first role you have applied for, or plan to.</p>
      <button type="button" className="button button--primary" onClick={(event) => onAdd(event.currentTarget)}>
        <Plus />
        Add application
      </button>
    </div>
  );
}
