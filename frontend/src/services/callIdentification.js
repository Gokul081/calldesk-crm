import { apiUrl } from './apiUrl'

export async function identifyCustomerByPhone(phoneNumber) {
  let response
  try {
    response = await fetch(apiUrl('/api/calls/identify/'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone_number: phoneNumber }),
    })
  } catch {
    throw new Error('Cannot connect to the CallDesk API. Check that the Django server is running.')
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('The CallDesk API returned an unreadable response.')
  }

  if (!response.ok) {
    const detail = typeof payload?.detail === 'string'
      ? payload.detail
      : Object.values(payload ?? {}).flatMap((value) => Array.isArray(value) ? value : [value])
        .find((message) => typeof message === 'string')
    throw new Error(detail || 'The caller could not be identified. Check the number and try again.')
  }

  return payload
}
