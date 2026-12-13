import ApplicationRow from './ApplicationRow.jsx';
import Skeleton from './Skeleton.jsx';
import './ApplicationTable.css';

const SKELETON_ROW_COUNT = 5;

/**
 * The applications table. On the first load it shows skeleton rows in the same columns,
 * so the layout does not jump when the data arrives. Below 720px the rows become cards.
 *
 * @param {{
 *   items: object[],
 *   isLoading: boolean,
 *   isBusy: boolean,
 *   onEdit: (application: object, trigger: HTMLElement) => void,
 *   onDelete: (application: object, trigger: HTMLElement) => void,
 * }} props - isLoading: nothing loaded yet; isBusy: refreshing data already on screen.
 * @returns {JSX.Element}
 */
export default function ApplicationTable({ items, isLoading, isBusy, onEdit, onDelete }) {
  return (
    <div className="table-panel">
      <table className="app-table" aria-busy={isLoading || isBusy}>
        <caption className="visually-hidden">Job applications, most recently updated first</caption>
        <colgroup>
          <col />
          <col className="app-table__col-status" />
          <col className="app-table__col-date" />
          <col className="app-table__col-updated" />
          <col className="app-table__col-actions" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Company and role</th>
            <th scope="col">Status</th>
            <th scope="col">Applied</th>
            <th scope="col">Last updated</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <Skeleton rows={SKELETON_ROW_COUNT} />
          ) : (
            items.map((application) => (
              <ApplicationRow key={application._id} application={application} onEdit={onEdit} onDelete={onDelete} />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
