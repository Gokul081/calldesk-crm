import { apiUrl } from './apiUrl'

class CustomerApiError extends Error {
  constructor(message, { fieldErrors = {}, status = 0 } = {}) {
    super(message)
    this.name = 'CustomerApiError'
    this.fieldErrors = fieldErrors
    this.status = status
  }
}

function flattenError(value) {
  if (Array.isArray(value)) return value.flatMap(flattenError)
  if (value && typeof value === 'object') return Object.values(value).flatMap(flattenError)
  return [String(value)]
}

function getValidationErrors(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {}

  return Object.fromEntries(
    Object.entries(payload)
      .filter(([field]) => field !== 'detail')
      .map(([field, value]) => [
      field,
      flattenError(value).join(' '),
      ]),
  )
}

async function requestJson(url, options = {}) {
  let response
  try {
    response = await fetch(url, options)
  } catch {
    throw new CustomerApiError(
      'Cannot connect to CallDesk. Check that the Django server is running.',
    )
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    // A successful empty response is allowed; API errors get a useful fallback below.
  }

  if (!response.ok) {
    const fieldErrors = getValidationErrors(payload)
    const message = typeof payload?.detail === 'string'
      ? payload.detail
      : Object.values(fieldErrors)[0]
        || `The request failed with status ${response.status}.`
    throw new CustomerApiError(message, { fieldErrors, status: response.status })
  }

  return payload
}

export function getCustomers(search = '', { signal } = {}) {
  const params = new URLSearchParams()
  const query = search.trim()
  if (query) params.set('search', query)
  const suffix = params.size ? `?${params.toString()}` : ''
  return requestJson(apiUrl(`/api/customers/${suffix}`), { signal })
}

export function getCustomer(customerId) {
  return requestJson(apiUrl(`/api/customers/${customerId}/`))
}

export async function getActivePipelines() {
  const pipelines = await requestJson(apiUrl('/api/pipelines/'))
  return pipelines.filter((pipeline) => pipeline.is_active)
}

export function createCustomer(customerData) {
  return requestJson(apiUrl('/api/customers/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(customerData),
  })
}

export function updateCustomer(customerId, customerData) {
  return requestJson(apiUrl(`/api/customers/${customerId}/`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(customerData),
  })
}
