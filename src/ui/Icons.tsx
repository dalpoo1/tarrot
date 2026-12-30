import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const base = (props: IconProps) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
  ...props,
})

export function IconShuffle(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 7h3.2c2 0 3.2.9 4.3 2.5l2.8 4.2c1 1.5 2.2 2.3 4.2 2.3H21" />
      <path d="M3 17h3.2c1.4 0 2.4-.5 3.3-1.4" />
      <path d="M14.3 7.8c.9-.5 1.7-.8 2.7-.8H21" />
      <path d="m18 4 3 3-3 3" />
      <path d="m18 13 3 3-3 3" />
    </svg>
  )
}

export function IconSun(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.8v2.1M12 19.1v2.1M2.8 12h2.1M19.1 12h2.1M5.5 5.5l1.5 1.5M17 17l1.5 1.5M18.5 5.5 17 7M7 17l-1.5 1.5" />
    </svg>
  )
}

export function IconMoon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8.2 8.2 0 1 0 9.7 9.7Z" />
    </svg>
  )
}

export function IconSoundOn(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4Z" />
      <path d="M15.5 9a4.3 4.3 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11" />
    </svg>
  )
}

export function IconSoundOff(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4Z" />
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    </svg>
  )
}

export function IconHistory(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.2 12a7.8 7.8 0 1 0 2.3-5.5L4 9" />
      <path d="M4 4.5V9h4.5" />
      <path d="M12 7.8V12l2.9 1.8" />
    </svg>
  )
}

export function IconArrowLeft(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  )
}

export function IconClose(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  )
}

export function IconDownload(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14" />
    </svg>
  )
}

export function IconShare(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 15.2V4.2M7.8 8 12 3.8 16.2 8" />
      <path d="M5.6 12.6v4.9a2 2 0 0 0 2 2h8.8a2 2 0 0 0 2-2v-4.9" />
    </svg>
  )
}

export function IconLink(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M10.2 13.8a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.1 1.1" />
      <path d="M13.8 10.2a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.1-1.1" />
    </svg>
  )
}

export function IconTarget(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="6.5" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3" />
    </svg>
  )
}

export function IconSettings(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.56-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.08a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.04Z" />
    </svg>
  )
}

export function IconSparkle(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M12 2.8c.7 4.4 2.2 6.7 9.2 9.2-7 2.5-8.5 4.8-9.2 9.2-.7-4.4-2.2-6.7-9.2-9.2 7-2.5 8.5-4.8 9.2-9.2Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  )
}

export function IconDice(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="15" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="15" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** Tanda Meja Ramal: bulan sabit & bintang. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false">
      <path d="M21 4.6A15.6 15.6 0 1 0 35.4 21 12.2 12.2 0 1 1 21 4.6Z" fill="currentColor" />
      <path d="M29.5 6.2c.5 3 1.5 4 4.5 4.5-3 .5-4 1.5-4.5 4.5-.5-3-1.5-4-4.5-4.5 3-.5 4-1.5 4.5-4.5Z" fill="currentColor" />
      <circle cx="21.5" cy="27.5" r="1.6" fill="currentColor" />
    </svg>
  )
}

/** Diagram kecil spread: 1, 3, atau 5 kartu. */
export function SpreadGlyph({ count, className }: { count: number; className?: string }) {
  const cards: Array<{ x: number; rot: number }> =
    count === 1
      ? [{ x: 0, rot: 0 }]
      : count === 3
        ? [
            { x: -11, rot: -9 },
            { x: 0, rot: 0 },
            { x: 11, rot: 9 },
          ]
        : [
            { x: -20, rot: -18 },
            { x: -10, rot: -9 },
            { x: 0, rot: 0 },
            { x: 10, rot: 9 },
            { x: 20, rot: 18 },
          ]
  return (
    <svg className={className} viewBox="0 0 64 46" fill="none" aria-hidden="true" focusable="false">
      {cards.map((c, i) => (
        <g key={i} transform={`translate(${32 + c.x} 37) rotate(${c.rot})`}>
          <rect
            x="-7.4"
            y="-23"
            width="14.8"
            height="23"
            rx="2.6"
            stroke="currentColor"
            strokeWidth="1.5"
            fill={i === Math.floor(cards.length / 2) ? 'currentColor' : 'none'}
            fillOpacity={i === Math.floor(cards.length / 2) ? 0.22 : 0}
          />
          <path d="M0 -17.2v2.2M0 -6.6v2.2M-2.6 -12h5.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
        </g>
      ))}
    </svg>
  )
}
