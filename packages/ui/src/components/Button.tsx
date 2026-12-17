import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'highlighter' | 'secondary' | 'ink';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`pk-btn pk-btn--${variant} ${fullWidth ? 'w-full' : ''} ${className}`.trim()}
      style={fullWidth ? { width: '100%', ...rest.style } : rest.style}
      {...rest}
    >
      {children}
    </button>
  );
}
