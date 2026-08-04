import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'plain' | 'accent' | 'danger' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
  children: ReactNode;
}

/** 아랫면이 있는 입체 버튼. 누르면 그 두께만큼 내려간다(global.css의 .btn3d). */
export function Button3D({
  variant = 'plain',
  size = 'md',
  block = false,
  className = '',
  children,
  ...rest
}: Props) {
  const classes = [
    'btn3d',
    variant !== 'plain' ? `btn3d--${variant}` : '',
    size !== 'md' ? `btn3d--${size}` : '',
    block ? 'btn3d--block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  );
}
