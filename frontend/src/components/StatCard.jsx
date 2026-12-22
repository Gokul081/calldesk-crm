import { Icon } from './Icon'

const numberFormatter = new Intl.NumberFormat('en-IN')

export function StatCard({ stat }) {
  return (
    <article className="stat-card">
      <div className="stat-topline">
        <span className="stat-label">{stat.label}</span>
        <span className={`stat-icon ${stat.tone}`}><Icon name={stat.icon} size={17} /></span>
      </div>
      <p className="stat-value">{numberFormatter.format(stat.value)}</p>
      <div className="stat-foot"><span>{stat.note}</span></div>
    </article>
  )
}
