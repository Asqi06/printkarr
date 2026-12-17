import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Minus, Plus, Camera } from 'lucide-react';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  children: ReactNode;
}

export function Chip({ selected = false, className = '', children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`pk-chip ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface StepperProps {
  value: number;
  min?: number;
  max?: number;
  label: string;
  onChange: (next: number) => void;
}

export function Stepper({ value, min = 1, max = 200, label, onChange }: StepperProps) {
  return (
    <div className="pk-stepper" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus size={16} strokeWidth={2.2} aria-hidden="true" />
      </button>
      <span className="pk-num" aria-live="polite" style={{ minWidth: 28, textAlign: 'center', fontSize: 14 }}>
        {value}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </div>
  );
}

export function PhotoSlot({
  slotId,
  caption,
  aspectRatio = '4 / 3',
}: {
  slotId: string;
  caption: string;
  aspectRatio?: string;
}) {
  return (
    <figure style={{ margin: 0 }}>
      <div className="pk-photo-slot" style={{ aspectRatio }}>
        <Camera size={22} strokeWidth={1.75} aria-hidden="true" />
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--pk-ink)' }}>{caption}</span>
        <span className="pk-num" style={{ fontSize: 11, color: 'var(--pk-grey)' }}>
          Photo slot: {slotId} (see docs/PHOTOS.md)
        </span>
      </div>
    </figure>
  );
}
