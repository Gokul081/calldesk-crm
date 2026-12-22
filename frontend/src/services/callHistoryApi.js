import { apiUrl } from './apiUrl'

class CallHistoryApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'CallHistoryApiError'
    this.status = status
  }
}

async function requestJson(url, options = {}) {
  let response
  try {
    response = await fetch(url, options)
  } catch {
    throw new CallHistoryApiError(
      'Cannot connect to CallDesk. Check that the Django server is running.',
    )
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new CallHistoryApiError('The CallDesk API returned an unreadable response.', response.status)
  }

  if (!response.ok) {
    const detail = typeof payload?.detail === 'string'
      ? payload.detail
      : Object.values(payload ?? {})
        .flatMap((value) => Array.isArray(value) ? value : [value])
        .find((message) => typeof message === 'string')
    throw new CallHistoryApiError(detail || `The request failed with status ${response.status}.`, response.status)
  }

  return payload
}

export function getCallHistory(filters = {}, { signal } = {}) {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  if (filters.start_date) params.set('start_date', filters.start_date)
  if (filters.end_date) params.set('end_date', filters.end_date)
  const query = params.toString()
  return requestJson(apiUrl(`/api/calls/${query ? `?${query}` : ''}`), { signal })
}

export function getCallDetails(callId) {
  return requestJson(apiUrl(`/api/calls/${callId}/`))
}
