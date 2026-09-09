// useFillScale.js — scales a fixed 1672×941 design canvas to the viewport.
//
// The pixel-exact screens (menu, career hub, create trader, studio, career
// shell) are absolute compositions on a reference-sized canvas; this hook
// returns the uniform CONTAIN scale — the canvas always fits both the
// container's width and the viewport's height, so no fixed screen ever
// scrolls, at any window aspect (wide monitors letterbox horizontally,
// phones simply shrink the whole scene).
//
// Listens to BOTH a ResizeObserver and window resize: RO alone proved
// unreliable under emulated/DevTools viewport changes, and the listener
// costs nothing.

import { useEffect, useRef, useState } from 'react'

export const CANVAS_W = 1672
export const CANVAS_H = 941

export default function useFillScale() {
  const ref = useRef(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setScale(Math.min(
      (el.clientWidth || CANVAS_W) / CANVAS_W,
      (window.innerHeight || CANVAS_H) / CANVAS_H,
    ))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  return [ref, scale]
}
