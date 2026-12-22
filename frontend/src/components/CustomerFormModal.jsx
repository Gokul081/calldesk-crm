import { useEffect, useMemo, useState } from 'react'
import { createCustomer, getActivePipelines, updateCustomer } from '../services/customerApi'
import { Icon } from './Icon'
import { ModalShell } from './ModalShell'

function getInitiallySelectedPipelines(customer) {
  return (customer?.pipelines ?? [])
    .filter((pipeline) => pipeline.is_active)
    .map((pipeline) => pipeline.id)
    .sort((a, b) => a - b)
}

function sameIds(first, second) {
  return first.length === second.length && first.every((id, index) => id === second[index])
}

export function CustomerFormModal({ customer, initialPhoneNumber = '', onClose, onSaved }) {
  const isEditing = Boolean(customer)
  const initialPipelineIds = useMemo(() => getInitiallySelectedPipelines(customer), [customer])
  const [fullName, setFullName] = useState(customer?.full_name ?? '')
  const [phoneNumber, setPhoneNumber] = useState(customer?.phone_number ?? initialPhoneNumber)
  const [email, setEmail] = useState(customer?.email ?? '')
  const [selectedPipelineIds, setSelectedPipelineIds] = useState(initialPipelineIds)
  const [pipelines, setPipelines] = useState([])
  const [pipelinesLoading, setPipelinesLoading] = useState(true)
  const [pipelinesError, setPipelinesError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    getActivePipelines()
      .then((items) => { if (active) setPipelines(items) })
      .catch((error) => { if (active) setPipelinesError(error.message) })
      .finally(() => { if (active) setPipelinesLoading(false) })
    return () => { active = false }
  }, [])

  function togglePipeline(pipelineId) {
    setSelectedPipelineIds((current) => current.includes(pipelineId)
      ? current.filter((id) => id !== pipelineId)
      : [...current, pipelineId].sort((a, b) => a - b))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setFieldErrors({})
    setSubmitError('')

    const customerData = {
      full_name: fullName.trim(),
      phone_number: phoneNumber.trim(),
      email: email.trim(),
    }
    if (!isEditing || !sameIds(selectedPipelineIds, initialPipelineIds)) {
      customerData.pipeline_ids = selectedPipelineIds
    }

    try {
      if (isEditing) {
        await updateCustomer(customer.id, customerData)
      } else {
        await createCustomer(customerData)
      }
      await onSaved()
    } catch (error) {
      setFieldErrors(error.fieldErrors ?? {})
      const hasVisibleFieldErrors = ['full_name', 'phone_number', 'email', 'pipeline_ids']
        .some((field) => Boolean(error.fieldErrors?.[field]))
      setSubmitError(hasVisibleFieldErrors ? '' : error.message)
    } finally {
      setSaving(false)
    }
  }

  const inactiveAssociations = (customer?.pipelines ?? []).filter((pipeline) => !pipeline.is_active)

  return (
    <ModalShell
      title={isEditing ? 'Edit customer' : 'Add customer'}
      eyebrow={isEditing ? 'CUSTOMER PROFILE' : 'NEW CUSTOMER'}
      onClose={onClose}
      size="wide"
    >
      <form className="customer-form" onSubmit={handleSubmit}>
        {submitError && <div className="form-error-banner" role="alert">{submitError}</div>}

        <div className="form-fields-grid">
          <label className="form-field">
            <span>Full name <b>*</b></span>
            <input
              autoFocus
              required
              maxLength={255}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Enter customer name"
            />
            {fieldErrors.full_name && <small className="field-error">{fieldErrors.full_name}</small>}
          </label>

          <label className="form-field">
            <span>Phone number <b>*</b></span>
            <input
              required
              type="tel"
              inputMode="tel"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              placeholder="e.g. 9876543210"
            />
            {fieldErrors.phone_number && <small className="field-error">{fieldErrors.phone_number}</small>}
          </label>

          <label className="form-field form-field-full">
            <span>Email address <small>Optional</small></span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
            />
            {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
          </label>
        </div>

        <fieldset className="pipeline-fieldset">
          <legend>Associated pipelines <small>Optional · select one or more</small></legend>
          {pipelinesLoading ? (
            <div className="pipeline-loading"><span className="small-spinner" /> Loading active pipelines…</div>
          ) : pipelinesError ? (
            <div className="pipeline-load-error" role="alert">Couldn’t load pipelines: {pipelinesError}</div>
          ) : pipelines.length === 0 ? (
            <p className="pipeline-empty">There are no active pipelines available.</p>
          ) : (
            <div className="pipeline-options">
              {pipelines.map((pipeline) => (
                <label className={`pipeline-option ${selectedPipelineIds.includes(pipeline.id) ? 'is-selected' : ''}`} key={pipeline.id}>
                  <input
                    type="checkbox"
                    checked={selectedPipelineIds.includes(pipeline.id)}
                    onChange={() => togglePipeline(pipeline.id)}
                  />
                  <span className="pipeline-checkbox"><Icon name="check" size={12} /></span>
                  <span className="pipeline-option-copy"><strong>{pipeline.name}</strong><small>{pipeline.description || 'No description'}</small></span>
                </label>
              ))}
            </div>
          )}
          {fieldErrors.pipeline_ids && <small className="field-error">{fieldErrors.pipeline_ids}</small>}
          {inactiveAssociations.length > 0 && sameIds(selectedPipelineIds, initialPipelineIds) && (
            <p className="inactive-pipeline-note">
              Existing inactive pipelines will be kept unless you change the pipeline selection.
            </p>
          )}
        </fieldset>

        <footer className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? <span className="small-spinner light-spinner" /> : <Icon name="check" size={15} />}
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create customer'}
          </button>
        </footer>
      </form>
    </ModalShell>
  )
}
