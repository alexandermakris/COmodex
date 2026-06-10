import React from 'react'

// Minimal stroke line-icons for navigation — replaces emoji. 24×24,
// inherits currentColor, 1.6px rounded strokes for a modern, quiet look.
const PATHS = {
  day: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <path d="M3.5 9h17M8 4v3M16 4v3" />
    </>
  ),
  markets: <path d="M4 15.5l4.5-5 3.5 3 4-6 4 4.5M4 19.5h16" />,
  intel: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M15.5 15.5L20 20" />
    </>
  ),
  career: (
    <>
      <circle cx="12" cy="8.5" r="3.4" />
      <path d="M5.5 19.5a6.5 6.5 0 0113 0" />
    </>
  ),
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
}

export default function NavIcon({ name, size = 22, className = '' }) {
  const body = PATHS[name] || PATHS.more
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {body}
    </svg>
  )
}
