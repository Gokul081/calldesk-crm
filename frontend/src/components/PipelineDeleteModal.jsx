import { useState } from 'react'
import { deletePipeline } from '../services/pipelineApi'
import { Icon } from './Icon'
import { ModalShell } from './ModalShell'

export function PipelineDeleteModal({ pipeline, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setDeleting(true)
    setError('')
    try {
      await deletePipeline(pipeline.id)
      await onDeleted()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <ModalShell title="Delete pipeline?" eyebrow="CONFIRM DELETION" onClose={onClose}>
      <div className="pipeline-delete-dialog">
        <span className="delete-warning-icon"><Icon name="trash" size={19} /></span>
        <p>You’re about to delete <strong>{pipeline.name}</strong>.</p>
        <p className="delete-explanation">Pipelines with customer associations cannot be deleted. If this pipeline is in use, deactivate it instead; customer associations will be preserved.</p>
        {error && <div className="form-error-banner delete-error" role="alert">{error}</div>}
        <footer className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose} disabled={deleting}>Cancel</button>
          <button className="danger-button" type="button" onClick={handleDelete} disabled={deleting}>
            {deleting ? <span className="small-spinner light-spinner" /> : <Icon name="trash" size={14} />}
            {deleting ? 'Deleting…' : 'Delete pipeline'}
          </button>
        </footer>
      </div>
    </ModalShell>
  )
}
