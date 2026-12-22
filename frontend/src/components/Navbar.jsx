import { Icon } from './Icon'

export function Navbar({ title }) {
  return (
    <header className="topbar">
      <h1 className="topbar-title">{title}</h1>
      <div className="topbar-actions">
        <label className="search-box">
          <Icon name="search" size={16} />
          <input type="search" placeholder="Search anything..." aria-label="Search" />
          <kbd>⌘ K</kbd>
        </label>
        <span className="topbar-divider" />
        <button className="icon-button notification-button" type="button" aria-label="Notifications">
          <Icon name="bell" size={18} />
          <span className="notification-dot" />
        </button>
        <button className="profile-button" type="button" aria-label="User profile">
          <span className="avatar">JD</span>
          <span className="profile-copy"><strong>Jordan Davis</strong><span>Administrator</span></span>
          <Icon name="chevron" size={14} className="profile-chevron" />
        </button>
      </div>
    </header>
  )
}
