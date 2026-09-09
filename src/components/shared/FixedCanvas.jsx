// FixedCanvas.jsx — makes the pixel-exact flow screens survive a viewport
// that is not exactly 1448px wide.
//
// The briefing, ticket, reaction, result and annual review are absolute
// 1448px canvases measured from the design references. That is deliberate —
// the geometry is the spec — but it meant anything narrower than 1448 clipped
// the right-hand column, and the app dodged the problem by routing sub-lg
// viewports to the Desk instead. Every laptop between 1024 and 1448 got a
// broken screen or a different one.
//
// Reflowing six measured canvases would discard the measurements. Scaling
// preserves them exactly: the design is identical at every width, just
// smaller. Below the floor the type would be too small to read, so those
// viewports still go to the Desk — this is a desktop-first game and pretending
// otherwise would be worse than admitting it.

import React, { useEffect, useRef, useState } from 'react'

export const CANVAS_W = 1448
// 1024 / 1448 ≈ 0.707. Below this the 13px body type drops under ~9px.
export const MIN_SCALE = 1024 / CANVAS_W

export default function FixedCanvas({ height, children }) {
  const ref = useRef(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth || CANVAS_W
      setScale(Math.min(1, Math.max(MIN_SCALE, w / CANVAS_W)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={ref} className="w-full overflow-hidden">
      {/* The outer box takes the scaled height so the page below it flows
          correctly — a transform alone leaves the original height behind. */}
      <div style={{ height: height != null ? height * scale : undefined }}>
        <div style={{
          width: CANVAS_W,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}>
          {children}
        </div>
      </div>
    </div>
  )
}
