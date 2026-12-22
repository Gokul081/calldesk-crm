import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import './App.css'
import { Dashboard } from './components/Dashboard'
import { Navbar } from './components/Navbar'
import { Sidebar } from './components/Sidebar'
import { CallHistory } from './pages/CallHistory'
import { Customers } from './pages/Customers'
import { IncomingCalls } from './pages/IncomingCalls'
import { Pipelines } from './pages/Pipelines'
import { IncomingCallPopup } from './components/IncomingCallPopup'
import { IncomingCallProvider } from './contexts/IncomingCallProvider'

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/incoming-calls': 'Incoming Calls',
  '/customers': 'Customers',
  '/pipelines': 'Pipelines',
  '/call-history': 'Call History',
}

function AppLayout() {
  const { pathname } = useLocation()
  const title = pageTitles[pathname] ?? 'Dashboard'

  return (
    <IncomingCallProvider>
      <div className="app-shell">
        <Sidebar />
        <main className="main-panel">
          <Navbar title={title} />
          <Outlet />
        </main>
      </div>
      <IncomingCallPopup />
    </IncomingCallProvider>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="incoming-calls" element={<IncomingCalls />} />
        <Route path="customers" element={<Customers />} />
        <Route path="pipelines" element={<Pipelines />} />
        <Route path="call-history" element={<CallHistory />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default App
