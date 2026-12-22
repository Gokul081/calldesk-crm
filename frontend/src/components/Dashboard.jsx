import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getDashboardStats } from '../services/dashboardApi'
import { CallOverview } from './CallOverview'
import { Icon } from './Icon'
import { RecentCalls } from './RecentCalls'
import { StatCard } from './StatCard'

export function Dashboard() {
  const navigate = useNavigate()
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    getDashboardStats({ signal: controller.signal })
      .then((data) => setDashboard(data))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setDashboard(null)
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [retryCount])

  const retry = () => {
    setLoading(true)
    setError('')
    setDashboard(null)
    setRetryCount((count) => count + 1)
  }

  const stats = dashboard ? [
    { label: 'Total calls', value: dashboard.summary.total_calls, note: 'all time', icon: 'calls', tone: 'blue' },
    { label: 'Total customers', value: dashboard.summary.total_customers, note: 'all time', icon: 'customer', tone: 'green' },
    { label: 'Active pipelines', value: dashboard.summary.active_pipelines, note: 'currently active', icon: 'layers', tone: 'amber' },
    { label: 'New customers (7 days)', value: dashboard.summary.new_customers_in_period, note: 'including today', icon: 'spark', tone: 'violet' },
  ] : []

  return (
    <div className="dashboard-content">
      <section className="welcome-row">
        <div>
          <span className="eyebrow">
            {dashboard ? `Reporting timezone: ${dashboard.period.timezone}` : 'CRM overview'}
          </span>
          <h2>Good morning, Jordan <span className="wave">✦</span></h2>
          <p>Here’s what’s happening with your team today.</p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={() => navigate('/customers', { state: { openCreateCustomer: true } })}
        >
          <Icon name="plus" size={15} /> Add customer
        </button>
      </section>

      {loading && (
        <div className="dashboard-feedback" role="status" aria-live="polite">
          Loading dashboard statistics…
        </div>
      )}
      {error && (
        <div className="dashboard-feedback dashboard-feedback-error" role="alert">
          <div><strong>Dashboard data unavailable</strong><p>{error}</p></div>
          <button className="primary-button" type="button" onClick={retry}>Retry</button>
        </div>
      )}
      {dashboard && !loading && (
        <>
          <section className="stats-grid" aria-label="CRM overview statistics">
            {stats.map((stat) => <StatCard key={stat.label} stat={stat} />)}
          </section>

          <div className="content-grid">
            <RecentCalls calls={dashboard.recent_calls} totalCalls={dashboard.summary.total_calls} />
            <CallOverview activity={dashboard.call_activity} />
          </div>
        </>
      )}
    </div>
  )
}
