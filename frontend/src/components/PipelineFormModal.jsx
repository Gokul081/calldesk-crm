import { useState } from 'react'
import { createPipeline, updatePipeline } from '../services/pipelineApi'
import { Icon } from './Icon'
import { ModalShell } from './ModalShell'

export function PipelineFormModal({ pipeline, onClose, onSaved }) {
  const isEditing = Boolean(pipeline)
  const [name, setName] = useState(pipeline?.name ?? '')
  const [description, setDescription] = useState(pipeline?.description ?? '')
  const [isActive, setIsActive] = useState(pipeline?.is_active ?? true)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setFieldErrors({})
    setSubmitError('')
    const payload = { name: name.trim(), description: description.trim(), is_active: isActive }

    try {
      if (isEditing) await updatePipeline(pipeline.id, payload)
      else await createPipeline(payload)
      await onSaved()
    } catch (error) {
      setFieldErrors(error.fieldErrors ?? {})
      const hasVisibleFieldError = Boolean(error.fieldErrors?.name || error.fieldErrors?.description)
      setSubmitError(hasVisibleFieldError ? '' : error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title={isEditing ? 'Edit pipeline' : 'Create pipeline'} eyebrow={isEditing ? 'PIPELINE SETTINGS' : 'NEW PIPELINE'} onClose={onClose}>
      <form className="pipeline-form" onSubmit={handleSubmit}>
        {submitError && <div className="form-error-banner" role="alert">{submitError}</div>}
        <label className="form-field">
          <span>Pipeline name <b>*</b></span>
          <input
            autoFocus
            required
            maxLength={150}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Customer onboarding"
          />
          {fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
        </label>
        <label className="form-field pipeline-description-field">
          <span>Description <small>Optional</small></span>
          <textarea
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe how this pipeline is used by your team"
          />
          {fieldErrors.description && <small className="field-error">{fieldErrors.description}</small>}
        </label>
        <label className="pipeline-active-setting">
          <span className={`pipeline-status-pill ${isActive ? 'active' : 'inactive'}`}><span />{isActive ? 'Active' : 'Inactive'}</span>
          <span className="pipeline-active-copy"><strong>{isActive ? 'Pipeline is active' : 'Pipeline is inactive'}</strong><small>{isActive ? 'Customers can be assigned to this pipeline.' : 'New customers cannot be assigned to this pipeline.'}</small></span>
          <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
          <span className="pipeline-switch" aria-hidden="true"><span /></span>
        </label>
        <footer className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? <span className="small-spinner light-spinner" /> : <Icon name="check" size={15} />}
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create pipeline'}
          </button>
        </footer>
      </form>
    </ModalShell>
  )
}
