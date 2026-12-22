import { useState } from 'react'
import { CustomerFormModal } from './CustomerFormModal'
import { Icon } from './Icon'
import { useIncomingCall } from '../contexts/useIncomingCall'

export function IncomingCallPopup() {
  const { notification, dismissNotification } = useIncomingCall()
  const [registrationOpen, setRegistrationOpen] = useState(false)

  if (!notification) return null

  const isSimulator = notification.source === 'development_simulator'
  const sourceLabel = isSimulator
    ? 'Development simulator'
    : notification.source === 'manual'
      ? 'Manual identification'
      : 'Incoming-call event'
  const customer = notification.result?.customer
  const isNewCustomer = notification.result?.status === 'new_customer'

  async function handleCustomerRegistered() {
    setRegistrationOpen(false)
    dismissNotification()
  }

  return (
    <>
      {!registrationOpen && (
        <aside className={`global-call-popup ${notification.state === 'error' ? 'has-error' : ''}`} role="status" aria-live="polite">
          <header className="global-call-popup-header">
            <div className={`global-call-popup-icon ${notification.state === 'error' ? 'error' : ''}`}>
              {notification.state === 'loading' ? <span className="small-spinner" /> : <Icon name="phone" size={17} />}
            </div>
            <div className="global-call-popup-heading">
              <strong>
                {notification.state === 'loading'
                  ? 'Identifying caller…'
                  : notification.state === 'error'
                    ? 'Caller identification failed'
                    : isNewCustomer
                      ? 'New customer call'
                      : 'Customer identified'}
              </strong>
              <span>{sourceLabel}{isSimulator ? ' · simulated' : ''}</span>
            </div>
            <button className="global-call-dismiss" type="button" onClick={dismissNotification} aria-label="Dismiss call notification">
              <Icon name="close" size={15} />
            </button>
          </header>

          <div className="global-call-popup-body">
            {notification.state === 'loading' && (
              <div className="global-call-loading">
                <span className="small-spinner" />
                <span>Checking customer records for <strong>{notification.phoneNumber || 'the entered number'}</strong></span>
              </div>
            )}

            {notification.state === 'error' && (
              <div className="global-call-error" role="alert">
                <span className="global-call-error-mark">!</span>
                <div><strong>We couldn’t identify this caller.</strong><p>{notification.error}</p></div>
              </div>
            )}

            {notification.state === 'success' && isNewCustomer && (
              <>
                <div className="global-call-status new"><span />New Customer</div>
                <div className="global-call-phone">{notification.result.phone_number}</div>
                <p className="global-call-message">No customer record was found for this number.</p>
                <button className="global-register-button" type="button" onClick={() => setRegistrationOpen(true)}>
                  <Icon name="plus" size={14} /> Register Customer
                </button>
              </>
            )}

            {notification.state === 'success' && !isNewCustomer && customer && (
              <>
                <div className="global-call-status existing"><span />Existing Customer</div>
                <h2 className="global-customer-name">{customer.full_name}</h2>
                <div className="global-customer-contact">{customer.phone_number}</div>
                {customer.email && <div className="global-customer-contact">{customer.email}</div>}
                <div className="global-customer-pipelines">
                  <span>Associated pipelines</span>
                  {customer.pipelines?.length ? (
                    <div>{customer.pipelines.map((pipeline) => <span className="global-pipeline-chip" key={pipeline}>{pipeline}</span>)}</div>
                  ) : <p>No associated pipelines</p>}
                </div>
              </>
            )}
          </div>
        </aside>
      )}

      {registrationOpen && isNewCustomer && (
        <CustomerFormModal
          initialPhoneNumber={notification.result.phone_number}
          onClose={() => setRegistrationOpen(false)}
          onSaved={handleCustomerRegistered}
        />
      )}
    </>
  )
}
