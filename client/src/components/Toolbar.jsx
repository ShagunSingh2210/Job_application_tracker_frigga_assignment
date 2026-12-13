import { Search } from 'lucide-react';
import { TEXT_MAX_LENGTH } from '../utils/validators.js';
import StatusFilter from './StatusFilter.jsx';
import './Toolbar.css';

/**
 * The row above the table: a search box and the status filter.
 *
 * @param {{
 *   query: string,
 *   onQueryChange: (value: string) => void,
 *   statusFilter: string,
 *   onStatusFilterChange: (status: string) => void,
 *   stats: object | null,
 * }} props
 * @returns {JSX.Element}
 */
export default function Toolbar({ query, onQueryChange, statusFilter, onStatusFilterChange, stats }) {
  return (
    <div className="toolbar">
      <div className="toolbar__search">
        <label className="toolbar__label" htmlFor="search-applications">
          Search
        </label>
        <div className="toolbar__search-field">
          <Search />
          <input
            id="search-applications"
            className="input toolbar__search-input"
            type="search"
            placeholder="Company or role"
            maxLength={TEXT_MAX_LENGTH}
            autoComplete="off"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </div>
      </div>
      <StatusFilter value={statusFilter} onChange={onStatusFilterChange} stats={stats} />
    </div>
  );
}
