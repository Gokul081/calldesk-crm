import { useEffect, useState } from 'react'
import { CallDetailsModal } from '../components/CallDetailsModal'
import { CallHistoryTable } from '../components/CallHistoryTable'
import { Icon } from '../components/Icon'
import { getCallHistory } from '../services/callHistoryApi'

const emptyFilters = { status: '', start_date: '', end_date: '' }

export function CallHistory() {
  const [calls, setCalls] = useState([])
  const [filters, setFilters] = useState(emptyFilters)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedCall, setSelectedCall] = useState(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const controller = new AbortController()
    getCallHistory({ ...filters, search: debouncedSearch }, { signal: controller.signal })
      .then((items) => setCalls(items))
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [filters, debouncedSearch, reloadKey])

  function updateFilter(name, value) {
    setLoading(true)
    setError('')
    setFilters((current) => ({ ...current, [name]: value }))
  }

  function updateSearch(value) {
    setLoading(true)
    setError('')
    setSearch(value)
  }

  function clearFilters() {
    setLoading(true)
    setError('')
    setFilters(emptyFilters)
    setSearch('')
    setDebouncedSearch('')
  }

  function retry() {
    setLoading(true)
    setError('')
    setReloadKey((current) => current + 1)
  }

  const hasFilters = Boolean(filters.status || filters.start_date || filters.end_date || search)

  return (
    <div className="call-history-page">
      <section className="call-history-heading">
        <div>
          <span className="eyebrow">CUSTOMER SERVICE WORKSPACE</span>
          <h2>Call history</h2>
          <p>Review incoming calls and the customer identification results.</p>
        </div>
        <div className="call-history-count"><span className="count-icon"><Icon name="history" size={17} /></span><div><strong>{loading ? '—' : calls.length}</strong><span>{hasFilters ? 'matching calls' : 'total calls'}</span></div></div>
      </section>

      <section className="call-history-filters panel" aria-label="Call history filters">
        <div className="filter-heading"><span><Icon name="filter" size={15} /> Filters</span><button className="clear-filters-button" type="button" onClick={clearFilters} disabled={!hasFilters}>Clear filters</button></div>
        <div className="call-filter-controls">
          <label className="call-filter-field status-filter-field">
            <span>Status</span>
            <select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
              <option value="">All statuses</option>
              <option value="existing_customer">Existing customer</option>
              <option value="new_customer">New customer</option>
            </select>
          </label>
          <label className="call-filter-field phone-filter-field">
            <span>Phone number</span>
            <div className="call-filter-search"><Icon name="search" size={15} /><input type="search" value={search} onChange={(event) => updateSearch(event.target.value)} placeholder="Search caller number" /></div>
          </label>
          <label className="call-filter-field date-filter-field">
            <span>Start date</span>
            <div className="date-input-wrap"><Icon name="calendar" size={15} /><input type="date" value={filters.start_date} onChange={(event) => updateFilter('start_date', event.target.value)} /></div>
          </label>
          <label className="call-filter-field date-filter-field">
            <span>End date</span>
            <div className="date-input-wrap"><Icon name="calendar" size={15} /><input type="date" value={filters.end_date} onChange={(event) => updateFilter('end_date', event.target.value)} /></div>
          </label>
        </div>
      </section>

      <section className="call-history-directory panel" aria-label="Call history results">
        <header className="call-history-table-heading">
          <div><h3>All calls</h3><p>Most recent calls appear first.</p></div>
          {!loading && !error && <span className="pipeline-total-tag">{calls.length} calls</span>}
        </header>
        {loading ? (
          <div className="directory-state" role="status"><span className="small-spinner" /> Loading call history…</div>
        ) : error ? (
          <div className="directory-state directory-error" role="alert">
            <span className="state-icon"><Icon name="alert" size={18} /></span>
            <strong>Call history could not be loaded</strong>
            <p>{error}</p>
            <button className="secondary-button" type="button" onClick={retry}>Try again</button>
          </div>
        ) : calls.length === 0 ? (
          <div className="directory-state directory-empty">
            <span className="state-icon"><Icon name="history" size={20} /></span>
            <strong>{hasFilters ? 'No calls match these filters' : 'No calls yet'}</strong>
            <p>{hasFilters ? 'Try adjusting or clearing your filters.' : 'Incoming calls will appear here after they are identified.'}</p>
            {hasFilters && <button className="text-button" type="button" onClick={clearFilters}>Clear filters</button>}
          </div>
        ) : (
          <CallHistoryTable calls={calls} onOpen={setSelectedCall} />
        )}
        {!loading && !error && calls.length > 0 && <footer className="directory-footer">Showing <strong>{calls.length}</strong> call{calls.length === 1 ? '' : 's'}{hasFilters ? ' matching selected filters' : ''}</footer>}
      </section>

      {selectedCall && <CallDetailsModal call={selectedCall} onClose={() => setSelectedCall(null)} />}
    </div>
  )
}
