import { Icon } from './Icon'
import { ModalShell } from './ModalShell'

export function CustomerDetailsModal({ customer, loading, error, onClose, onEdit, onRetry }) {
  return (
    <ModalShell title="Customer details" eyebrow="CUSTOMER PROFILE" onClose={onClose}>
      {loading ? (
        <div className="details-state"><span className="small-spinner" /> Loading customer details…</div>
      ) : error ? (
        <div className="details-state details-error" role="alert">
          <p>{error}</p>
          <button className="text-button" type="button" onClick={onRetry}>Try again</button>
        </div>
      ) : customer ? (
        <>
          <div className="details-identity">
            <span className="customer-avatar large-avatar">{customer.full_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
            <div><h3>{customer.full_name}</h3><span>Customer #{customer.id}</span></div>
            <button className="secondary-button details-edit" type="button" onClick={() => onEdit(customer)}>
              <Icon name="edit" size={14} /> Edit customer
            </button>
          </div>
          <div className="detail-sections">
            <section className="detail-section">
              <h4>Contact information</h4>
              <div className="detail-row"><span>Phone number</span><strong>{customer.phone_number}</strong></div>
              <div className="detail-row"><span>Email address</span><strong>{customer.email || 'Not provided'}</strong></div>
            </section>
            <section className="detail-section">
              <h4>Associated pipelines</h4>
              {customer.pipelines.length ? (
                <div className="detail-pipelines">
                  {customer.pipelines.map((pipeline) => (
                    <div className="detail-pipeline" key={pipeline.id}>
                      <span className="detail-pipeline-icon"><Icon name="pipeline" size={15} /></span>
                      <span><strong>{pipeline.name}</strong><small>{pipeline.description || 'No description'}</small></span>
                      <span className={`pipeline-state ${pipeline.is_active ? 'active' : 'inactive'}`}>
                        {pipeline.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : <p className="no-pipelines">No pipelines are associated with this customer.</p>}
            </section>
          </div>
        </>
      ) : null}
    </ModalShell>
  )
}
