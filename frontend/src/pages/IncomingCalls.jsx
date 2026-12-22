import { useState } from 'react'
import { createSimulatedIncomingCall } from '../services/incomingCallSimulator'
import { Icon } from '../components/Icon'
import { useIncomingCall } from '../contexts/useIncomingCall'

const simulatorPhoneNumber = '9876543210'

export function IncomingCalls() {
  const { identifyIncomingCall, notification } = useIncomingCall()
  const [phoneNumber, setPhoneNumber] = useState('')
  const [incomingEvent, setIncomingEvent] = useState(null)
  const loading = notification?.state === 'loading'
  const processingSource = loading ? notification.source : null

  function handleManualSubmit(event) {
    event.preventDefault()
    setIncomingEvent(null)
    identifyIncomingCall(phoneNumber.trim(), 'manual')
  }

  function handleSimulatedIncomingCall() {
    const callEvent = createSimulatedIncomingCall(simulatorPhoneNumber)
    setIncomingEvent(callEvent)
    identifyIncomingCall(callEvent.phone_number, callEvent.source)
  }

  return (
    <div className="incoming-page">
      <section className="incoming-intro">
        <div>
          <span className="eyebrow">CUSTOMER SERVICE WORKSPACE</span>
          <h2>Identify an incoming caller</h2>
          <p>Look up a customer by phone number or simulate an incoming-call event.</p>
        </div>
        <span className="service-ready"><span /> Identification service ready</span>
      </section>

      <div className="identification-grid">
        <section className="panel identification-panel">
          <div className="identification-heading">
            <span className="workflow-icon manual-icon"><Icon name="search" size={19} /></span>
            <div><h3>Manual phone number entry</h3><p>Enter a caller’s number to find their customer record.</p></div>
          </div>
          <form className="identify-form" onSubmit={handleManualSubmit}>
            <label htmlFor="caller-phone">Phone number</label>
            <div className="phone-input-wrap">
              <Icon name="phone" size={17} />
              <input
                id="caller-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="e.g. 9876543210 or +91 98765 43210"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                disabled={loading}
              />
            </div>
            <p className="input-hint">Indian local and international numbers are supported.</p>
            <button className="identify-button" type="submit" disabled={loading}>
              {loading && processingSource === 'manual' ? <span className="button-spinner" /> : <Icon name="search" size={16} />}
              {loading && processingSource === 'manual' ? 'Identifying caller…' : 'Identify customer'}
            </button>
          </form>
        </section>

        <section className="panel simulator-panel">
          <div className="simulator-banner"><span className="simulator-dot" /> DEVELOPMENT SIMULATOR</div>
          <div className="identification-heading">
            <span className="workflow-icon simulator-icon"><Icon name="calls" size={20} /></span>
            <div><h3>Automatic incoming call</h3><p>Generate a test event to run the same caller identification flow.</p></div>
          </div>
          <div className="simulator-phone"><span>Test caller number</span><strong>{simulatorPhoneNumber}</strong></div>
          <button
            className="simulate-button"
            type="button"
            onClick={handleSimulatedIncomingCall}
            disabled={loading}
          >
            {loading && processingSource === 'development_simulator' ? <span className="button-spinner" /> : <Icon name="phone" size={16} />}
            {loading && processingSource === 'development_simulator' ? 'Processing incoming call…' : 'Simulate incoming call'}
          </button>
          <p className="simulator-disclaimer">Development-only event. This is not connected to a telephone network or provider.</p>
        </section>
      </div>

      {incomingEvent && (
        <div className="incoming-notice" role="status">
          <span className="notice-pulse"><Icon name="phone" size={16} /></span>
          <span><strong>Incoming call event received</strong><small>Development simulator · {incomingEvent.phone_number}</small></span>
          <span className="notice-label">SIMULATED</span>
        </div>
      )}
    </div>
  )
}
