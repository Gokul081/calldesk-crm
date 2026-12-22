import { Icon } from './Icon'
import { NavLink } from 'react-router-dom'

const navigation = [
  { label: 'Dashboard', icon: 'dashboard', to: '/dashboard' },
  { label: 'Incoming Calls', icon: 'phone', to: '/incoming-calls' },
  { label: 'Customers', icon: 'users', to: '/customers' },
  { label: 'Pipelines', icon: 'pipeline', to: '/pipelines' },
  { label: 'Call History', icon: 'history', to: '/call-history' },
]

export function Sidebar() {
  return (
    <aside className="sidebar">
      <NavLink className="brand" to="/dashboard" aria-label="CallDesk CRM home">
        <span className="brand-mark"><Icon name="calls" size={19} strokeWidth={2} /></span>
        <span className="brand-name">CallDesk<span className="brand-light">CRM</span></span>
      </NavLink>

      <p className="sidebar-label">Workspace</p>
      <nav className="nav-list" aria-label="Main navigation">
        {navigation.map((item) => (
          <NavLink
            key={item.label}
            className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
            to={item.to}
          >
            <span className="nav-icon"><Icon name={item.icon} size={18} /></span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-card">
          <div className="help-icon"><Icon name="spark" size={17} /></div>
          <strong>Need a hand?</strong>
          <p>Visit our help center for tips and product guides.</p>
          <a href="#help">Explore help <Icon name="arrow" size={13} /></a>
        </div>
        <div className="sidebar-footer">
          <div className="workspace-avatar">C</div>
          <div><p>CallDesk workspace</p><span>Professional plan</span></div>
          <Icon name="chevron" size={15} className="workspace-chevron" />
        </div>
      </div>
    </aside>
  )
}
