import type { ReactNode, SVGProps } from 'react'

export type IconName =
  | 'alert'
  | 'arrow-left'
  | 'check'
  | 'chevron-right'
  | 'clock'
  | 'external'
  | 'minus'
  | 'pencil'
  | 'plus'
  | 'pot'
  | 'search'
  | 'star'
  | 'trash'
  | 'x'

const paths: Record<IconName, ReactNode> = {
  alert: (
    <>
      <path d="M12 4 21 20H3L12 4Z" />
      <path d="M12 9.8v4.5" />
      <path d="M12 17.2h.01" />
    </>
  ),
  'arrow-left': (
    <>
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </>
  ),
  check: <path d="m5 12.5 4.4 4.4L19 6.8" />,
  'chevron-right': <path d="m9 5 7 7-7 7" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.4V12l3 1.8" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4 11 13" />
      <path d="M19 14.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4.5" />
    </>
  ),
  minus: <path d="M5 12h14" />,
  pencil: (
    <>
      <path d="m4 20 1.2-4.6L16.6 4a2.2 2.2 0 0 1 3.1 3.1L8.3 18.5 4 20Z" />
      <path d="m14.7 5.9 3 3" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  pot: (
    <>
      <path d="M5 9.5h14v6.2a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9.5Z" />
      <path d="M3.2 11H2.5a1.7 1.7 0 0 0 0 3.4h.7" />
      <path d="M20.8 11h.7a1.7 1.7 0 0 1 0 3.4h-.7" />
      <path d="M8.5 6.2c0-.9.8-1.3.8-2.2" />
      <path d="M12 6.2c0-.9.8-1.3.8-2.2" />
      <path d="M15.5 6.2c0-.9.8-1.3.8-2.2" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.4" />
      <path d="m16 16 4.3 4.3" />
    </>
  ),
  star: (
    <path d="m12 3.6 2.5 5.1 5.6.8-4 3.9.9 5.5-5-2.6-5 2.6.9-5.5-4-3.9 5.6-.8Z" />
  ),
  trash: (
    <>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V5h5v2" />
      <path d="m6.5 7 .9 12.1a1 1 0 0 0 1 .9h7.2a1 1 0 0 0 1-.9L17.5 7" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </>
  ),
  x: (
    <>
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
}

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  size?: number
  filled?: boolean
}

export function Icon({ name, size = 20, filled = false, className, ...rest }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === 'star' && filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...rest}
    >
      {paths[name]}
    </svg>
  )
}
