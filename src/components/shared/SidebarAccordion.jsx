import { useState } from 'react';

/**
 * SidebarAccordion — a collapsible panel for the sidebar.
 *
 * Props:
 *   title        — string header
 *   defaultOpen  — boolean (default true)
 *   children
 *   actions      — optional ReactNode rendered in the header row (e.g. delete button)
 */
export default function SidebarAccordion({ title, defaultOpen = true, children, actions }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={`accordion ${open ? 'accordion--open' : ''}`}>
      <div className="accordion__header" onClick={() => setOpen(o => !o)}>
        <span className="accordion__arrow">{open ? '▾' : '▸'}</span>
        <span className="accordion__title">{title}</span>
        {actions && (
          <span
            className="accordion__actions"
            onClick={(e) => e.stopPropagation()}
          >
            {actions}
          </span>
        )}
      </div>
      {open && <div className="accordion__body">{children}</div>}
    </div>
  );
}
