export function createSimulatedIncomingCall(phoneNumber) {
  return {
    type: 'incoming_call',
    source: 'development_simulator',
    phone_number: phoneNumber,
    received_at: new Date().toISOString(),
  }
}
