import { ClipboardList, Map, Waves } from 'lucide-react'

const pages = [
  { id: 'home', label: 'Location Search', Icon: Map },
  { id: 'assessment', label: 'Assessment', Icon: Waves },
  { id: 'history', label: 'History', Icon: ClipboardList },
]

export function Header({ page, onNavigate }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#home" onClick={() => onNavigate('home')}>
          <span className="brand-mark brand-image">
            <img src="/flood-detection-logo.png" alt="" />
          </span>
          <span>
            <span className="brand-name">Malawi Flood Risk Information System</span>
            <span className="brand-subtitle">Likoma District</span>
          </span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          {pages.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className="nav-button"
              aria-current={page === id ? 'page' : undefined}
              onClick={() => onNavigate(id)}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}