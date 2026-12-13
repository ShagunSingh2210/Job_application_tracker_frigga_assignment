import { useCallback, useRef, useState } from 'react';
import { useApplications } from './hooks/useApplications.js';
import Header from './components/Header.jsx';
import StatsBar from './components/StatsBar.jsx';
import Toolbar from './components/Toolbar.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';
import EmptyState from './components/EmptyState.jsx';
import ApplicationTable from './components/ApplicationTable.jsx';
import Pagination from './components/Pagination.jsx';
import ApplicationDrawer from './components/ApplicationDrawer.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import Toast from './components/Toast.jsx';
import './App.css';

/**
 * Moves keyboard focus back to the element that opened a drawer or dialog,
 * if it is still on the page.
 *
 * @param {HTMLElement | null} element
 * @returns {void}
 */
function restoreFocus(element) {
  if (element && element.isConnected) {
    element.focus();
  }
}

/**
 * The page. The only component that talks to the data hook: it passes data down
 * to the components as props and receives user actions back through callbacks.
 *
 * @returns {JSX.Element}
 */
export default function App() {
  const {
    items,
    pagination,
    stats,
    status,
    error,
    hasLoaded,
    query,
    activeQuery,
    statusFilter,
    setQuery,
    setStatusFilter,
    setPage,
    clearFilters,
    reload,
    createApplication,
    updateApplication,
    deleteApplication,
  } = useApplications();

  const [drawer, setDrawer] = useState({ open: false, application: null });
  const [pendingDelete, setPendingDelete] = useState(null);
  const [toast, setToast] = useState(null);
  // The button or row that opened the drawer or dialog, so focus can go back to it.
  const returnFocusRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast({ id: Date.now(), message });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const openAddDrawer = useCallback((trigger) => {
    returnFocusRef.current = trigger;
    setDrawer({ open: true, application: null });
  }, []);

  const openEditDrawer = useCallback((application, trigger) => {
    returnFocusRef.current = trigger;
    setDrawer({ open: true, application });
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawer((current) => ({ ...current, open: false }));
    restoreFocus(returnFocusRef.current);
  }, []);

  const handleSave = useCallback(
    async (payload) => {
      if (drawer.application) {
        await updateApplication(drawer.application._id, payload);
        showToast(`Saved changes to ${payload.company}`);
      } else {
        await createApplication(payload);
        showToast(`Added ${payload.company}`);
      }
      closeDrawer();
    },
    [drawer.application, updateApplication, createApplication, showToast, closeDrawer],
  );

  const requestDelete = useCallback((application, trigger) => {
    returnFocusRef.current = trigger;
    setPendingDelete(application);
  }, []);

  const cancelDelete = useCallback(() => {
    setPendingDelete(null);
    restoreFocus(returnFocusRef.current);
  }, []);

  const confirmDelete = useCallback(async () => {
    await deleteApplication(pendingDelete._id);
    showToast(`Deleted ${pendingDelete.company}`);
    setPendingDelete(null);
  }, [pendingDelete, deleteApplication, showToast]);

  const isFirstLoad = !hasLoaded && status !== 'error';
  const hasFilters = Boolean(activeQuery || statusFilter);
  // Once something has loaded, an empty list stays visible while a new search is in flight.
  const showEmptyState = hasLoaded && status !== 'error' && items.length === 0;
  const showTable = !showEmptyState && (isFirstLoad || items.length > 0);

  return (
    <>
      <Header onAdd={openAddDrawer} />

      <main className="page">
        <StatsBar stats={stats} />

        <section className="page__applications" aria-label="Applications">
          <Toolbar
            query={query}
            onQueryChange={setQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            stats={stats}
          />

          {status === 'error' && <ErrorBanner message={error} onRetry={reload} />}

          {showEmptyState && (
            <EmptyState
              hasFilters={hasFilters}
              query={activeQuery}
              statusFilter={statusFilter}
              onAdd={openAddDrawer}
              onClearFilters={clearFilters}
            />
          )}

          {showTable && (
            <ApplicationTable
              items={items}
              isLoading={isFirstLoad}
              isBusy={hasLoaded && status === 'loading'}
              onEdit={openEditDrawer}
              onDelete={requestDelete}
            />
          )}

          {items.length > 0 && (
            <Pagination
              page={pagination.page}
              limit={pagination.limit}
              total={pagination.total}
              totalPages={pagination.totalPages}
              itemCount={items.length}
              onPageChange={setPage}
            />
          )}
        </section>
      </main>

      <ApplicationDrawer
        open={drawer.open}
        application={drawer.application}
        onSubmit={handleSave}
        onClose={closeDrawer}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this application?"
        message={pendingDelete ? `${pendingDelete.company}, ${pendingDelete.role} will be removed permanently.` : ''}
        confirmLabel="Delete application"
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  );
}
