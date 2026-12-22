import { Icon } from './Icon'

function formatReceivedAt(value) {
  const timestamp = new Date(value)
  if (Number.isNaN(timestamp.getTime())) return 'Unknown date'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(timestamp)
}

export function CallHistoryTable({ calls, onOpen }) {
  return (
    <div className="call-history-table-scroll">
      <table className="call-history-table">
        <thead>
          <tr><th>Call ID</th><th>Caller phone number</th><th>Customer</th><th>Status</th><th>Received</th><th><span className="visually-hidden">Details</span></th></tr>
        </thead>
        <tbody>
          {calls.map((call) => (
            <tr key={call.id}>
              <td><button className="call-id-button" type="button" onClick={() => onOpen(call)}>CALL-{call.id}</button></td>
              <td className="call-phone-cell"><Icon name="phone" size={14} />{call.phone_number}</td>
              <td>
                {call.customer ? (
                  <span className="call-customer-cell"><span className="call-customer-avatar">{call.customer.full_name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>{call.customer.full_name}</span>
                ) : <span className="new-caller-name">New Customer</span>}
              </td>
              <td><span className={`call-status-pill ${call.status === 'existing_customer' ? 'existing' : 'new'}`}><span />{call.status === 'existing_customer' ? 'Existing customer' : 'New customer'}</span></td>
              <td className="call-received-cell">{formatReceivedAt(call.received_at)}</td>
              <td><button className="call-open-button" type="button" aria-label={`View call ${call.id}`} onClick={() => onOpen(call)}><Icon name="arrow" size={14} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
