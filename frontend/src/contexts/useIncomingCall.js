import { useContext } from 'react'
import { IncomingCallContext } from './incomingCallContext'

export function useIncomingCall() {
  const context = useContext(IncomingCallContext)
  if (!context) {
    throw new Error('useIncomingCall must be used inside IncomingCallProvider.')
  }
  return context
}
