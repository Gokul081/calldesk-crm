import { Icon } from './Icon'

function getInitials(fullName) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export function CustomerTable({ customers, onView, onEdit }) {
  return (
    <div className="customer-table-scroll">
      <table className="customer-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Phone number</th>
            <th>Email address</th>
            <th>Associated pipelines</th>
            <th><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id}>
              <td>
                <button className="customer-name-button" type="button" onClick={() => onView(customer)}>
                  <span className="customer-avatar">{getInitials(customer.full_name)}</span>
                  <span className="customer-name-copy"><strong>{customer.full_name}</strong><small>Customer #{customer.id}</small></span>
                </button>
              </td>
              <td className="customer-contact">{customer.phone_number}</td>
              <td className="customer-email">{customer.email || <span className="muted-value">No email</span>}</td>
              <td>
                {customer.pipelines.length ? (
                  <div className="customer-pipeline-list">
                    {customer.pipelines.slice(0, 2).map((pipeline) => (
                      <span className={`customer-pipeline-tag ${pipeline.is_active ? '' : 'is-inactive'}`} key={pipeline.id}>
                        {pipeline.name}
                      </span>
                    ))}
                    {customer.pipelines.length > 2 && <span className="pipeline-more">+{customer.pipelines.length - 2}</span>}
                  </div>
                ) : <span className="muted-value">No pipelines</span>}
              </td>
              <td>
                <div className="customer-row-actions">
                  <button type="button" onClick={() => onView(customer)} aria-label={`View ${customer.full_name}`} title="View details">
                    <Icon name="eye" size={15} />
                  </button>
                  <button type="button" onClick={() => onEdit(customer)} aria-label={`Edit ${customer.full_name}`} title="Edit customer">
                    <Icon name="edit" size={14} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
