import { useEffect, useState } from 'react'
import { PipelineDeleteModal } from '../components/PipelineDeleteModal'
import { PipelineFormModal } from '../components/PipelineFormModal'
import { PipelineTable } from '../components/PipelineTable'
import { Icon } from '../components/Icon'
import { getPipelines, updatePipeline } from '../services/pipelineApi'

export function Pipelines() {
  const [pipelines, setPipelines] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [updatingId, setUpdatingId] = useState(null)
  const [dialog, setDialog] = useState(null)

  useEffect(() => {
    let active = true
    getPipelines()
      .then((items) => { if (active) setPipelines(items) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [reloadKey])

  function refreshPipelines() {
    setLoading(true)
    setError('')
    setActionError('')
    setReloadKey((current) => current + 1)
  }

  async function handleToggle(pipeline) {
    setUpdatingId(pipeline.id)
    setActionError('')
    try {
      const updatedPipeline = await updatePipeline(pipeline.id, { is_active: !pipeline.is_active })
      setPipelines((current) => current.map((item) => item.id === pipeline.id ? updatedPipeline : item))
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setUpdatingId(null)
    }
  }

  function handleSaved() {
    setDialog(null)
    refreshPipelines()
  }

  function handleDeleted() {
    setDialog(null)
    refreshPipelines()
  }

  const activeCount = pipelines.filter((pipeline) => pipeline.is_active).length
  const inactiveCount = pipelines.length - activeCount

  return (
    <div className="pipelines-page">
      <section className="pipelines-heading">
        <div>
          <span className="eyebrow">WORKFLOW MANAGEMENT</span>
          <h2>Pipeline management</h2>
          <p>Organize customer journeys and manage which pipelines are available to your team.</p>
        </div>
        <button className="primary-button" type="button" onClick={() => setDialog({ type: 'create' })}>
          <Icon name="plus" size={15} /> Create pipeline
        </button>
      </section>

      <section className="pipeline-summary-grid" aria-label="Pipeline summary">
        <article className="pipeline-summary-card">
          <span className="pipeline-summary-icon all"><Icon name="pipeline" size={17} /></span>
          <div><strong>{loading ? '—' : pipelines.length}</strong><span>Total pipelines</span></div>
        </article>
        <article className="pipeline-summary-card">
          <span className="pipeline-summary-icon active"><span /></span>
          <div><strong>{loading ? '—' : activeCount}</strong><span>Active</span></div>
        </article>
        <article className="pipeline-summary-card">
          <span className="pipeline-summary-icon inactive"><span /></span>
          <div><strong>{loading ? '—' : inactiveCount}</strong><span>Inactive</span></div>
        </article>
      </section>

      <section className="pipeline-directory panel" aria-label="Pipelines">
        <header className="pipeline-directory-heading">
          <div><h3>All pipelines</h3><p>Manage pipeline details and availability.</p></div>
          {!loading && !error && <span className="pipeline-total-tag">{pipelines.length} total</span>}
        </header>

        {actionError && <div className="pipeline-action-error" role="alert"><Icon name="alert" size={15} />{actionError}</div>}

        {loading ? (
          <div className="directory-state" role="status"><span className="small-spinner" /> Loading pipelines…</div>
        ) : error ? (
          <div className="directory-state directory-error" role="alert">
            <span className="state-icon"><Icon name="alert" size={18} /></span>
            <strong>Pipelines could not be loaded</strong>
            <p>{error}</p>
            <button className="secondary-button" type="button" onClick={refreshPipelines}>Try again</button>
          </div>
        ) : pipelines.length === 0 ? (
          <div className="directory-state directory-empty">
            <span className="state-icon"><Icon name="pipeline" size={20} /></span>
            <strong>No pipelines yet</strong>
            <p>Create a pipeline to begin organizing customer journeys.</p>
            <button className="text-button" type="button" onClick={() => setDialog({ type: 'create' })}>Create a pipeline</button>
          </div>
        ) : (
          <PipelineTable
            pipelines={pipelines}
            updatingId={updatingId}
            onEdit={(pipeline) => setDialog({ type: 'edit', pipeline })}
            onToggle={handleToggle}
            onDelete={(pipeline) => setDialog({ type: 'delete', pipeline })}
          />
        )}

        {!loading && !error && pipelines.length > 0 && (
          <footer className="directory-footer">Showing <strong>{pipelines.length}</strong> pipeline{pipelines.length === 1 ? '' : 's'} · {activeCount} active</footer>
        )}
      </section>

      {(dialog?.type === 'create' || dialog?.type === 'edit') && (
        <PipelineFormModal
          pipeline={dialog.type === 'edit' ? dialog.pipeline : null}
          onClose={() => setDialog(null)}
          onSaved={handleSaved}
        />
      )}
      {dialog?.type === 'delete' && (
        <PipelineDeleteModal
          pipeline={dialog.pipeline}
          onClose={() => setDialog(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  )
}
