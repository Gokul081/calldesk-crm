import { useEffect, useState } from 'react'
import { getCallDetails } from '../services/callHistoryApi'
import { Icon } from './Icon'
import { ModalShell } from './ModalShell'

function formatReceivedAt(value) {
  const timestamp = new Date(value)
  if (Number.isNaN(timestamp.getTime())) return 'Unknown date'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(timestamp)
}

export function CallDetailsModal({ call, onClose }) {
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  useEffect(() => {
    let active = true
    getCallDetails(call.id)
      .then((item) => { if (active) setDetails(item) })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [call.id, retryKey])

  function retry() {
    setLoading(true)
    setError('')
    setRetryKey((current) => current + 1)
  }

  return (
    <ModalShell title="Call details" eyebrow={`CALL-${call.id}`} onClose={onClose}>
      {loading ? (
        <div className="details-state" role="status"><span className="small-spinner" /> Loading call details…</div>
      ) : error ? (
        <div className="details-state details-error" role="alert">
          <p>{error}</p>
          <button className="text-button" type="button" onClick={retry}>Try again</button>
        </div>
      ) : details ? (
        <div className="call-details-content">
          <div className="call-detail-hero">
            <span className="call-detail-icon"><Icon name="phone" size={19} /></span>
            <div><span>Caller phone number</span><strong>{details.phone_number}</strong></div>
            <span className={`call-status-pill ${details.status === 'existing_customer' ? 'existing' : 'new'}`}><span />{details.status === 'existing_customer' ? 'Existing customer' : 'New customer'}</span>
          </div>
          <section className="call-detail-section">
            <h3>Call information</h3>
            <div className="detail-row"><span>Call ID</span><strong>CALL-{details.id}</strong></div>
            <div className="detail-row"><span>Received</span><strong>{formatReceivedAt(details.received_at)}</strong></div>
          </section>
          <section className="call-detail-section">
            <h3>Customer</h3>
            {details.customer ? (
              <>
                <div className="detail-row"><span>Full name</span><strong>{details.customer.full_name}</strong></div>
                <div className="detail-row"><span>Phone number</span><strong>{details.customer.phone_number}</strong></div>
                <div className="detail-row"><span>Email</span><strong>{details.customer.email || 'Not provided'}</strong></div>
              </>
            ) : <p className="call-detail-new-customer">No existing customer record was linked to this call.</p>}
          </section>
        </div>
      ) : null}
    </ModalShell>
  )
}
