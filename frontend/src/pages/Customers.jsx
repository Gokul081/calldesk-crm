import { useEffect, useState } from 'react'
import { CustomerDetailsModal } from '../components/CustomerDetailsModal'
import { CustomerFormModal } from '../components/CustomerFormModal'
import { CustomerTable } from '../components/CustomerTable'
import { Icon } from '../components/Icon'
import { getCustomer, getCustomers } from '../services/customerApi'
import { useLocation, useNavigate } from 'react-router-dom'

export function Customers() {
  const location = useLocation()
  const navigate = useNavigate()
  const [customers, setCustomers] = useState([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [dialog, setDialog] = useState(() => (
    location.state?.openCreateCustomer ? { type: 'create' } : null
  ))
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [selectedCustomerId, setSelectedCustomerId] = useState(null)
  const [detailState, setDetailState] = useState({ loading: false, error: '' })
  const [detailRetry, setDetailRetry] = useState(0)

  useEffect(() => {
    if (location.state?.openCreateCustomer) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const controller = new AbortController()
    getCustomers(debouncedSearch, { signal: controller.signal })
      .then((items) => setCustomers(items))
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [debouncedSearch, reloadKey])

  useEffect(() => {
    if (dialog?.type !== 'details' || !selectedCustomerId) return undefined
    let active = true
    getCustomer(selectedCustomerId)
      .then((customer) => {
        if (active) setSelectedCustomer(customer)
      })
      .catch((requestError) => {
        if (active) setDetailState({ loading: false, error: requestError.message })
      })
      .finally(() => {
        if (active) setDetailState((current) => ({ ...current, loading: false }))
      })
    return () => { active = false }
  }, [dialog?.type, selectedCustomerId, detailRetry])

  function handleSearchChange(value) {
    setSearch(value)
    setLoading(true)
    setError('')
  }

  function refreshCustomers() {
    setLoading(true)
    setError('')
    setReloadKey((current) => current + 1)
  }

  function openDetails(customer) {
    setSelectedCustomer(customer)
    setSelectedCustomerId(customer.id)
    setDetailState({ loading: true, error: '' })
    setDialog({ type: 'details' })
  }

  function openEdit(customer) {
    setSelectedCustomer(customer)
    setSelectedCustomerId(customer.id)
    setDialog({ type: 'edit' })
  }

  async function handleSaved() {
    setDialog(null)
    setSelectedCustomer(null)
    setSelectedCustomerId(null)
    refreshCustomers()
  }

  return (
    <div className="customers-page">
      <section className="customers-heading">
        <div>
          <span className="eyebrow">CUSTOMER RELATIONSHIPS</span>
          <h2>Customer directory</h2>
          <p>Manage customer profiles and their associated pipelines.</p>
        </div>
        <button className="primary-button add-customer-button" type="button" onClick={() => setDialog({ type: 'create' })}>
          <Icon name="plus" size={15} /> Add customer
        </button>
      </section>

      <section className="customer-directory panel" aria-label="Customer directory">
        <header className="directory-toolbar">
          <div className="directory-count">
            <span className="count-icon"><Icon name="users" size={17} /></span>
            <div><strong>{loading ? '—' : customers.length}</strong><span>{debouncedSearch ? 'matching customers' : 'total customers'}</span></div>
          </div>
          <label className="directory-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search by name or phone..."
              aria-label="Search customers by name or phone number"
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
            />
            {search && <button type="button" onClick={() => handleSearchChange('')} aria-label="Clear search"><Icon name="close" size={14} /></button>}
          </label>
        </header>

        {loading ? (
          <div className="directory-state" role="status"><span className="small-spinner" /> Loading customers…</div>
        ) : error ? (
          <div className="directory-state directory-error" role="alert">
            <span className="state-icon"><Icon name="alert" size={18} /></span>
            <strong>Customers could not be loaded</strong>
            <p>{error}</p>
            <button className="secondary-button" type="button" onClick={refreshCustomers}>Try again</button>
          </div>
        ) : customers.length === 0 ? (
          <div className="directory-state directory-empty">
            <span className="state-icon"><Icon name="users" size={20} /></span>
            <strong>{debouncedSearch ? 'No customers found' : 'No customers yet'}</strong>
            <p>{debouncedSearch ? 'Try another name or phone number.' : 'Add your first customer to start building the directory.'}</p>
            {!debouncedSearch && <button className="text-button" type="button" onClick={() => setDialog({ type: 'create' })}>Add a customer</button>}
          </div>
        ) : (
          <CustomerTable customers={customers} onView={openDetails} onEdit={openEdit} />
        )}

        {!loading && !error && customers.length > 0 && (
          <footer className="directory-footer">Showing <strong>{customers.length}</strong> customer{customers.length === 1 ? '' : 's'}{debouncedSearch ? ` for “${debouncedSearch}”` : ''}</footer>
        )}
      </section>

      {dialog?.type === 'details' && (
        <CustomerDetailsModal
          customer={selectedCustomer}
          loading={detailState.loading}
          error={detailState.error}
          onClose={() => setDialog(null)}
          onEdit={openEdit}
          onRetry={() => {
            setDetailState({ loading: true, error: '' })
            setDetailRetry((current) => current + 1)
          }}
        />
      )}
      {(dialog?.type === 'create' || dialog?.type === 'edit') && (
        <CustomerFormModal
          customer={dialog.type === 'edit' ? selectedCustomer : null}
          onClose={() => setDialog(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
