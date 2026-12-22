import { Link } from 'react-router-dom'
import { Icon } from './Icon'

const tones = ['blue', 'green', 'violet', 'rose']
const numberFormatter = new Intl.NumberFormat('en-IN')
const receivedAtFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})

function getInitials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
}

export function RecentCalls({ calls, totalCalls }) {
  return (
    <section className="panel recent-panel" aria-labelledby="recent-calls-title">
      <div className="panel-heading">
        <div>
          <h2 id="recent-calls-title">Recent calls</h2>
          <p>Your latest incoming call activity</p>
        </div>
        <Link className="text-link" to="/call-history">
          View call history <Icon name="arrow" size={13} />
        </Link>
      </div>
      <div className="table-wrap">
        <table className="calls-table">
          <thead>
            <tr><th>Caller</th><th>Status</th><th>Pipeline</th><th>Time</th></tr>
          </thead>
          <tbody>
            {calls.length === 0 ? (
              <tr><td className="dashboard-empty-row" colSpan="4">No calls have been recorded yet.</td></tr>
            ) : calls.map((call, index) => {
              const name = call.customer?.full_name || 'New Customer'
              const isNew = call.status === 'new_customer'
              const pipelines = call.customer?.pipelines ?? []
              return (
                <tr key={call.id}>
                  <td>
                    <div className="caller-cell">
                      <span className={`caller-avatar ${isNew ? 'unknown' : ''} ${tones[index % tones.length]}`}>
                        {getInitials(name)}
                      </span>
                      <span>
                        <span className="caller-name">{name}</span>
                        <span className="caller-phone">{call.phone_number}</span>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge ${isNew ? 'new' : ''}`}>
                      {isNew ? 'New customer' : 'Existing customer'}
                    </span>
                  </td>
                  <td className="source-cell">{pipelines.length ? pipelines.join(', ') : '—'}</td>
                  <td><time dateTime={call.received_at}>{receivedAtFormatter.format(new Date(call.received_at))}</time></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        <span>Showing <strong>{calls.length}</strong> of <strong>{numberFormatter.format(totalCalls)}</strong> calls</span>
        <span>Times shown in IST</span>
      </div>
    </section>
  )
}
