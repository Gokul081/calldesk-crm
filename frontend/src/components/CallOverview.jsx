const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  timeZone: 'Asia/Kolkata',
})
const numberFormatter = new Intl.NumberFormat('en-IN')

function getComparison(current, previous) {
  if (previous === 0) {
    return current === 0
      ? { value: '0%', label: 'vs last 7 days', positive: true }
      : { value: 'New', label: 'no calls in previous period', positive: true }
  }

  const change = ((current - previous) / previous) * 100
  return {
    value: `${change > 0 ? '+' : ''}${change.toFixed(1)}%`,
    label: 'vs previous 7 days',
    positive: change >= 0,
  }
}

export function CallOverview({ activity }) {
  const comparison = getComparison(activity.total, activity.previous_period_total)
  const peak = Math.max(1, ...activity.by_day.map((item) => item.count))
  const chartDays = activity.by_day.map((item) => ({
    ...item,
    label: dateFormatter.format(new Date(`${item.date}T12:00:00+05:30`)),
  }))

  return (
    <section className="panel overview-panel" aria-labelledby="overview-title">
      <div className="panel-heading">
        <div><h2 id="overview-title">Call overview</h2><p>Activity over the last 7 calendar days</p></div>
        <span className="period-button">Last 7 days</span>
      </div>
      <div className="overview-body">
        <div className="overview-intro">
          <strong>{numberFormatter.format(activity.total)}</strong>
          <span className={comparison.positive ? 'comparison-positive' : 'comparison-negative'}>
            <b>{comparison.value}</b> {comparison.label}
          </span>
        </div>
        <div className="bar-chart" role="img" aria-label="Call volume by day over the last seven India calendar days">
          {chartDays.map((item) => (
            <div className="bar-column" key={item.date} title={`${item.label}: ${item.count} calls`}>
              <small className="bar-count">{item.count}</small>
              <div className={`bar ${item.count === 0 ? 'bar-zero' : ''}`} style={{ height: `${(item.count / peak) * 75}%` }} />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
        <div className="legend-row"><span className="legend-dot" /> Incoming calls</div>
        <div className="overview-note">Daily totals use the Asia/Kolkata calendar timezone. Zero-call days are included.</div>
      </div>
    </section>
  )
}
