import { Plus } from 'lucide-react';
import './Header.css';

/**
 * Slim top bar with the product name and the primary "Add application" action.
 *
 * @param {{ onAdd: (trigger: HTMLElement) => void }} props
 *   onAdd receives the button, so focus can return to it when the drawer closes.
 * @returns {JSX.Element}
 */
export default function Header({ onAdd }) {
  return (
    <header className="header">
      <div className="header__inner">
        <h1 className="header__title">Job application tracker</h1>
        <button type="button" className="button button--primary" onClick={(event) => onAdd(event.currentTarget)}>
          <Plus />
          Add application
        </button>
      </div>
    </header>
  );
}
