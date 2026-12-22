import { Icon } from '../components/Icon'

export function PlaceholderPage({ icon, title, description }) {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <span className="placeholder-icon"><Icon name={icon} size={23} /></span>
        <span className="placeholder-label">Workspace</span>
        <h2>{title}</h2>
        <p>{description}</p>
        <span className="placeholder-status">Coming soon</span>
      </div>
    </section>
  )
}
