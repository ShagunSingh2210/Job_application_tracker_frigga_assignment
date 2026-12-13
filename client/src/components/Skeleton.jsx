import './Skeleton.css';

/**
 * Placeholder table rows shown while the first page loads. They sit in the real table,
 * so every column already has its final width. Hidden from screen readers, which hear
 * the table's aria-busy state instead.
 *
 * @param {{ rows: number }} props - How many placeholder rows to draw.
 * @returns {JSX.Element[]}
 */
export default function Skeleton({ rows }) {
  return Array.from({ length: rows }, (_, index) => (
    <tr key={index} className="skeleton-row" aria-hidden="true">
      <td>
        <span className="skeleton skeleton--title" />
        <span className="skeleton skeleton--subtitle" />
      </td>
      <td>
        <span className="skeleton skeleton--short" />
      </td>
      <td>
        <span className="skeleton skeleton--short" />
      </td>
      <td>
        <span className="skeleton skeleton--short" />
      </td>
      <td />
    </tr>
  ));
}
