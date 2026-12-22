import { useCallback, useRef, useState } from 'react'
import { identifyCustomerByPhone } from '../services/callIdentification'
import { IncomingCallContext } from './incomingCallContext'

export function IncomingCallProvider({ children }) {
  const [notification, setNotification] = useState(null)
  const requestSequence = useRef(0)

  const identifyIncomingCall = useCallback(async (phoneNumber, source) => {
    const requestId = requestSequence.current + 1
    requestSequence.current = requestId
    setNotification({ state: 'loading', phoneNumber, source })

    try {
      const result = await identifyCustomerByPhone(phoneNumber)
      if (requestSequence.current === requestId) {
        setNotification({ state: 'success', phoneNumber: result.phone_number, source, result })
      }
      return result
    } catch (error) {
      if (requestSequence.current === requestId) {
        setNotification({ state: 'error', phoneNumber, source, error: error.message })
      }
      return null
    }
  }, [])

  const dismissNotification = useCallback(() => {
    requestSequence.current += 1
    setNotification(null)
  }, [])

  return (
    <IncomingCallContext.Provider value={{ notification, identifyIncomingCall, dismissNotification }}>
      {children}
    </IncomingCallContext.Provider>
  )
}
