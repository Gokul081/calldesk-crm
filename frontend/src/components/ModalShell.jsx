import { Icon } from './Icon'

export function ModalShell({ title, eyebrow, onClose, children, size = 'standard' }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className={`customer-modal ${size === 'wide' ? 'customer-modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            {eyebrow && <span className="modal-eyebrow">{eyebrow}</span>}
            <h2 id="customer-modal-title">{title}</h2>
          </div>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Close dialog">
            <Icon name="close" size={17} />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}
