import { apiUrl } from './apiUrl'

class DashboardApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'DashboardApiError'
    this.status = status
  }
}

export async function getDashboardStats({ signal } = {}) {
  let response
  try {
    response = await fetch(apiUrl('/api/dashboard/stats/'), { signal })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new DashboardApiError(
      'Cannot connect to CallDesk. Check that the Django server is running.',
    )
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new DashboardApiError(
      'The CallDesk API returned an unreadable response.',
      response.status,
    )
  }

  if (!response.ok) {
    const detail = typeof payload?.detail === 'string' ? payload.detail : null
    throw new DashboardApiError(
      detail || `Dashboard statistics could not be loaded (status ${response.status}).`,
      response.status,
    )
  }

  return payload
}
