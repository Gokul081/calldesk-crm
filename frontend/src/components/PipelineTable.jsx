import { Icon } from './Icon'

export function PipelineTable({ pipelines, updatingId, onEdit, onToggle, onDelete }) {
  return (
    <div className="pipeline-table-scroll">
      <table className="pipeline-table">
        <thead>
          <tr><th>Pipeline</th><th>Description</th><th>Status</th><th><span className="visually-hidden">Actions</span></th></tr>
        </thead>
        <tbody>
          {pipelines.map((pipeline) => (
            <tr key={pipeline.id}>
              <td>
                <div className="pipeline-name-cell">
                  <span className="pipeline-table-icon"><Icon name="pipeline" size={16} /></span>
                  <span><strong>{pipeline.name}</strong><small>Pipeline #{pipeline.id}</small></span>
                </div>
              </td>
              <td className="pipeline-description-cell">{pipeline.description || <span className="muted-value">No description</span>}</td>
              <td><span className={`pipeline-status-pill ${pipeline.is_active ? 'active' : 'inactive'}`}><span />{pipeline.is_active ? 'Active' : 'Inactive'}</span></td>
              <td>
                <div className="pipeline-row-actions">
                  <button type="button" onClick={() => onEdit(pipeline)} aria-label={`Edit ${pipeline.name}`} title="Edit pipeline">
                    <Icon name="edit" size={14} />
                  </button>
                  <button
                    className="pipeline-toggle-action"
                    type="button"
                    onClick={() => onToggle(pipeline)}
                    disabled={updatingId === pipeline.id}
                    aria-label={`${pipeline.is_active ? 'Deactivate' : 'Activate'} ${pipeline.name}`}
                    title={pipeline.is_active ? 'Deactivate pipeline' : 'Activate pipeline'}
                  >
                    {updatingId === pipeline.id ? <span className="small-spinner" /> : <span className={`status-toggle-dot ${pipeline.is_active ? 'active' : ''}`} />}
                    <span>{pipeline.is_active ? 'Deactivate' : 'Activate'}</span>
                  </button>
                  <button className="pipeline-delete-action" type="button" onClick={() => onDelete(pipeline)} aria-label={`Delete ${pipeline.name}`} title="Delete pipeline">
                    <Icon name="trash" size={14} />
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
