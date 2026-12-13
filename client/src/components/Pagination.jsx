import { ChevronLeft, ChevronRight } from 'lucide-react';
import './Pagination.css';

/**
 * "Showing 11–20 of 34" plus previous and next buttons.
 *
 * @param {{
 *   page: number,
 *   limit: number,
 *   total: number,
 *   totalPages: number,
 *   itemCount: number,
 *   onPageChange: (page: number) => void,
 * }} props - itemCount is the number of rows on the current page.
 * @returns {JSX.Element}
 */
export default function Pagination({ page, limit, total, totalPages, itemCount, onPageChange }) {
  const first = (page - 1) * limit + 1;
  const last = first + itemCount - 1;

  return (
    <nav className="pagination" aria-label="Pagination">
      <p className="pagination__summary tabular-nums">
        Showing {first}–{last} of {total}
      </p>
      <div className="pagination__controls">
        <span className="pagination__page tabular-nums">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          className="button button--secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft />
          Previous
        </button>
        <button
          type="button"
          className="button button--secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight />
        </button>
      </div>
    </nav>
  );
}
