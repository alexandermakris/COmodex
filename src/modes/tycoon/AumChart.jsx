// AumChart — live area chart of the firm's AUM history.
// Renders an SVG area with a gold gradient and a glowing point at the latest
// sample. Works on whatever data is in state.aumHistory; auto-scales to fit.

import React, { useMemo } from 'react'

export default function AumChart({ history, currentAum, width = 480, height = 80 }) {
  const data = (history && history.length > 0) ? history : [{ t: Date.now(), aum: currentAum }]

  const { pathArea, pathLine, lastX, lastY, ymin, ymax } = useMemo(() => {
    // Always include the live current AUM as the rightmost point so the chart
    // tracks real-time motion between sampled commits.
    const series = [...data, { t: Date.now(), aum: currentAum }]
    const xs = series.map(s => s.t)
    const ys = series.map(s => s.aum)
    const tMin = Math.min(...xs)
    const tMax = Math.max(...xs)
    const yMin = Math.min(...ys)
    const yMax = Math.max(...ys)
    const tRange = Math.max(1, tMax - tMin)
    // Add 8% headroom so the line never touches the top edge
    const yRange = Math.max(1, (yMax - yMin) * 1.08)
    const x = (t) => ((t - tMin) / tRange) * width
    const y = (v) => height - ((v - yMin) / yRange) * (height - 4) - 2

    let line = ''
    series.forEach((p, i) => {
      const cx = x(p.t)
      const cy = y(p.aum)
      line += i === 0 ? `M ${cx.toFixed(2)} ${cy.toFixed(2)}` : ` L ${cx.toFixed(2)} ${cy.toFixed(2)}`
    })
    const area = `${line} L ${width} ${height} L 0 ${height} Z`
    const last = series[series.length - 1]
    return {
      pathArea: area,
      pathLine: line,
      lastX: x(last.t),
      lastY: y(last.aum),
      ymin: yMin,
      ymax: yMax,
    }
  }, [data, currentAum, width, height])

  return (
    <div className="relative w-full" style={{ height }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="aum-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#A07D18" stopOpacity="0.45" />
            <stop offset="60%"  stopColor="#A07D18" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#A07D18" stopOpacity="0" />
          </linearGradient>
          <filter id="aum-glow">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path d={pathArea} fill="url(#aum-area-fill)" />
        <path
          d={pathLine}
          fill="none"
          stroke="#A07D18"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#aum-glow)"
        />

        {/* Pulsing dot at the most recent point */}
        <circle
          cx={lastX}
          cy={lastY}
          r="3"
          fill="#A07D18"
          filter="url(#aum-glow)"
        >
          <animate attributeName="r" values="2.5;5;2.5" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0.55;1" dur="1.6s" repeatCount="indefinite" />
        </circle>
        {/* Trailing particles — small gold motes drifting up off the latest point */}
        {[0, 1, 2].map(i => (
          <circle key={i} cx={lastX} cy={lastY} r="1.2" fill="#A07D18" opacity="0.7" filter="url(#aum-glow)">
            <animate
              attributeName="cy"
              values={`${lastY};${Math.max(0, lastY - 30)}`}
              dur={`${2.2 + i * 0.4}s`}
              repeatCount="indefinite"
              begin={`${i * 0.7}s`}
            />
            <animate
              attributeName="opacity"
              values="0;0.8;0"
              dur={`${2.2 + i * 0.4}s`}
              repeatCount="indefinite"
              begin={`${i * 0.7}s`}
            />
            <animate
              attributeName="r"
              values="0.6;1.6;0.6"
              dur={`${2.2 + i * 0.4}s`}
              repeatCount="indefinite"
              begin={`${i * 0.7}s`}
            />
          </circle>
        ))}
      </svg>
    </div>
  )
}

// Tiny inline sparkline — used per-trader for a glimpse of recent activity.
// Doesn't need real data; takes a generated noise series so each card looks
// alive without the engine having to track per-trader history.
export function TraderSpark({ seed = 0, colour = '#1F7A43', width = 70, height = 22 }) {
  const points = useMemo(() => {
    const N = 24
    const arr = []
    for (let i = 0; i < N; i++) {
      const a = Math.sin(seed * 0.13 + i * 0.62) * 0.5
      const b = Math.sin(seed * 0.41 + i * 0.31) * 0.3
      const c = Math.cos(seed * 0.19 + i * 0.18) * 0.2
      arr.push(0.5 + a + b + c)        // 0..1-ish
    }
    // Normalise into the height with margin
    const min = Math.min(...arr), max = Math.max(...arr)
    const range = Math.max(0.001, max - min)
    return arr.map((v, i) => {
      const x = (i / (N - 1)) * width
      const y = height - ((v - min) / range) * (height - 4) - 2
      return `${x.toFixed(2)},${y.toFixed(2)}`
    }).join(' ')
  }, [seed, width, height])

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      width={width}
      height={height}
    >
      <polyline
        points={points}
        fill="none"
        stroke={colour}
        strokeWidth="1.2"
        strokeOpacity="0.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
