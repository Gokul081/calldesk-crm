import { apiUrl } from './apiUrl'

class PipelineApiError extends Error {
  constructor(message, { fieldErrors = {}, status = 0 } = {}) {
    super(message)
    this.name = 'PipelineApiError'
    this.fieldErrors = fieldErrors
    this.status = status
  }
}

function flattenError(value) {
  if (Array.isArray(value)) return value.flatMap(flattenError)
  if (value && typeof value === 'object') return Object.values(value).flatMap(flattenError)
  return [String(value)]
}

async function requestJson(url, options = {}) {
  let response
  try {
    response = await fetch(url, options)
  } catch {
    throw new PipelineApiError(
      'Cannot connect to CallDesk. Check that the Django server is running.',
    )
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    // DELETE may return 204 No Content.
  }

  if (!response.ok) {
    const fieldErrors = payload && typeof payload === 'object'
      ? Object.fromEntries(
        Object.entries(payload)
          .filter(([field]) => field !== 'detail')
          .map(([field, value]) => [field, flattenError(value).join(' ')]),
      )
      : {}
    const message = typeof payload?.detail === 'string'
      ? payload.detail
      : Object.values(fieldErrors)[0] || `The request failed with status ${response.status}.`
    throw new PipelineApiError(message, { fieldErrors, status: response.status })
  }

  return payload
}

export function getPipelines() {
  return requestJson(apiUrl('/api/pipelines/'))
}

export function createPipeline(pipelineData) {
  return requestJson(apiUrl('/api/pipelines/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pipelineData),
  })
}

export function updatePipeline(pipelineId, pipelineData) {
  return requestJson(apiUrl(`/api/pipelines/${pipelineId}/`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pipelineData),
  })
}

export function deletePipeline(pipelineId) {
  return requestJson(apiUrl(`/api/pipelines/${pipelineId}/`), { method: 'DELETE' })
}
