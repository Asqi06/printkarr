import type { HTMLAttributes, ReactNode } from 'react';

export interface PaperSheetProps extends HTMLAttributes<HTMLDivElement> {
  folded?: boolean;
  children: ReactNode;
}

export function PaperSheet({ folded = false, className = '', children, ...rest }: PaperSheetProps) {
  return (
    <div
      className={`pk-paper-sheet ${folded ? 'pk-paper-sheet--folded' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}

export function RegistrationMark({ label }: { label?: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '12px',
        fontWeight: 600,
        color: 'var(--pk-grey)',
      }}
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="4.5" stroke="#2440E6" strokeWidth="1.25" />
        <line x1="8" y1="1" x2="8" y2="15" stroke="#2440E6" strokeWidth="1.25" />
        <line x1="1" y1="8" x2="15" y2="8" stroke="#2440E6" strokeWidth="1.25" />
      </svg>
      {label ? <span>{label}</span> : null}
    </span>
  );
}
