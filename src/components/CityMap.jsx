// City Office Map — CommodEx
//
// Base layer: CartoDB Dark Matter raster tiles (free, dark-themed, no API key).
// Projection: Web Mercator matching tile coordinate system.
// Interaction: scroll/pinch to zoom (cursor-centred), drag to pan.
//
// Performance: pan/zoom transform is applied imperatively via DOM setAttribute
// (zero React re-renders during interaction). Tile loading and marker rescaling
// are deferred ~180 ms after the user stops scrolling/dragging via a debounced
// setTileView call. This gives smooth 60 fps zoom/pan on any device.
//
// Attribution: © OpenStreetMap contributors © CARTO

import React, { useState, useMemo, useRef, useEffect, useCallback, memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { CITY_ORDER } from '../data/cities.js'
import { OFFICES, officesInCity } from '../data/offices.js'
import { OFFICE_COORDS } from '../data/officeCoords.js'
import { FIRMS, canApplyToFirm } from '../data/firms.js'
import { playerPrestige } from '../engine/ranks.js'

// ─── Viewport ─────────────────────────────────────────────────────────────────

const W = 900, H = 500
const TILE_SIZE = 256
const MIN_K = 1, MAX_K = 10

// ─── City tile configurations ─────────────────────────────────────────────────

const CITY_TILE = {
  LONDON:    { lat: 51.506, lon: -0.112,  zoom: 13 },
  GENEVA:    { lat: 46.213, lon:  6.148,  zoom: 13 },
  SINGAPORE: { lat:  1.287, lon: 103.853, zoom: 14 },
  DUBAI:     { lat: 25.076, lon: 55.155,  zoom: 14 },
  HOUSTON:   { lat: 29.755, lon: -95.418, zoom: 12 },
  CHICAGO:   { lat: 41.882, lon: -87.629, zoom: 12 },
  NEW_YORK:  { lat: 40.707, lon: -74.011, zoom: 13 },
  SHANGHAI:  { lat: 31.240, lon: 121.490, zoom: 13 },
  SAO_PAULO: { lat: -23.561, lon: -46.656, zoom: 13 },
  LAGOS:     { lat:  6.430, lon:  3.415,  zoom: 13 },
}

// ─── Mercator projection ──────────────────────────────────────────────────────

function latLonToPx(lat, lon, zoom) {
  const n   = Math.pow(2, zoom)
  const tX  = (lon + 180) / 360 * n
  const sin = Math.sin(lat * Math.PI / 180)
  const tY  = (1 - Math.log((1 + sin) / (1 - sin)) / (2 * Math.PI)) / 2 * n
  return { px: tX * TILE_SIZE, py: tY * TILE_SIZE }
}

// Lat/lon → SVG coordinates (at view k=1 / no pan)
function project(cityId, lat, lon) {
  const cfg = CITY_TILE[cityId]
  if (!cfg) return [W / 2, H / 2]
  const ctr = latLonToPx(cfg.lat, cfg.lon, cfg.zoom)
  const pt  = latLonToPx(lat, lon, cfg.zoom)
  return [
    +(pt.px - ctr.px + W / 2).toFixed(1),
    +(pt.py - ctr.py + H / 2).toFixed(1),
  ]
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const STAR_COLOURS = { 5: '#C8A84B', 4: '#63B3ED', 3: '#9AE6B4', 2: '#A0AEC0', 1: '#4A5568' }
const CONF_STROKE  = { exact: 2.2, approximate: 1.2, hub: 0 }
const CONF_DASH    = { exact: 'none', approximate: '3 2', hub: 'none' }

const CITY_META = {
  LONDON:    { tint: '#2B4C7E', label: '🇬🇧 London'    },
  GENEVA:    { tint: '#3D566E', label: '🇨🇭 Geneva'    },
  SINGAPORE: { tint: '#744210', label: '🇸🇬 Singapore' },
  DUBAI:     { tint: '#7B341E', label: '🇦🇪 Dubai'     },
  HOUSTON:   { tint: '#652B19', label: '🇺🇸 Houston'   },
  CHICAGO:   { tint: '#7B5E3A', label: '🇺🇸 Chicago'   },
  NEW_YORK:  { tint: '#2A3F5C', label: '🇺🇸 New York'  },
  SHANGHAI:  { tint: '#8C2D2D', label: '🇨🇳 Shanghai'  },
  SAO_PAULO: { tint: '#5C7A2E', label: '🇧🇷 São Paulo' },
  LAGOS:     { tint: '#558B3E', label: '🇳🇬 Lagos'     },
}

// ─── Dynamic tile layer ───────────────────────────────────────────────────────
// Memoised: only re-renders when tileView changes (debounced, not every frame).

const MapTileLayer = memo(function MapTileLayer({ cityId, viewX, viewY, viewK }) {
  const cfg = CITY_TILE[cityId]
  const ctr = latLonToPx(cfg.lat, cfg.lon, cfg.zoom)

  // Visible area in untransformed SVG coordinates
  const visL = (-viewX) / viewK
  const visR = (W - viewX) / viewK
  const visT = (-viewY) / viewK
  const visB = (H - viewY) / viewK

  // Convert SVG extents to global pixel position and find tile indices
  const gL = ctr.px - W / 2 + visL - TILE_SIZE      // 1-tile buffer
  const gR = ctr.px - W / 2 + visR + TILE_SIZE
  const gT = ctr.py - H / 2 + visT - TILE_SIZE
  const gB = ctr.py - H / 2 + visB + TILE_SIZE

  const txMin = Math.floor(gL / TILE_SIZE)
  const txMax = Math.ceil(gR  / TILE_SIZE)
  const tyMin = Math.floor(gT / TILE_SIZE)
  const tyMax = Math.ceil(gB  / TILE_SIZE)

  // Safety cap: never load more than 16×12 tiles at once
  const cTxMin = Math.max(txMin, Math.round(ctr.px / TILE_SIZE) - 8)
  const cTxMax = Math.min(txMax, Math.round(ctr.px / TILE_SIZE) + 8)
  const cTyMin = Math.max(tyMin, Math.round(ctr.py / TILE_SIZE) - 6)
  const cTyMax = Math.min(tyMax, Math.round(ctr.py / TILE_SIZE) + 6)

  const maxTile = Math.pow(2, cfg.zoom)
  const tiles   = []

  for (let ty = cTyMin; ty < cTyMax; ty++) {
    if (ty < 0 || ty >= maxTile) continue
    for (let tx = cTxMin; tx < cTxMax; tx++) {
      const wrappedX = ((tx % maxTile) + maxTile) % maxTile
      const svgX = +(tx * TILE_SIZE - ctr.px + W / 2).toFixed(1)
      const svgY = +(ty * TILE_SIZE - ctr.py + H / 2).toFixed(1)
      const sub  = ['a', 'b', 'c'][(tx + ty) % 3]
      const url  = `https://${sub}.basemaps.cartocdn.com/dark_all/${cfg.zoom}/${wrappedX}/${ty}.png`

      tiles.push(
        <image key={`${cityId}_${tx}_${ty}`}
          href={url} x={svgX} y={svgY}
          width={TILE_SIZE} height={TILE_SIZE}
          preserveAspectRatio="none"
        />
      )
    }
  }

  return <g>{tiles}</g>
})

// ─── Office marker ────────────────────────────────────────────────────────────
// viewK comes from tileView (debounced), so markers snap to correct inverse-
// scaled size ~180 ms after interaction ends rather than on every frame.

const OfficeMarker = memo(function OfficeMarker({ cityId, office, isSelected, onClick, isEligible, isCurrent, viewK }) {
  const coord = OFFICE_COORDS[office.id]
  if (!coord) return null

  const [cx, cy] = project(cityId, coord.lat, coord.lon)
  const col      = STAR_COLOURS[office.stars] || '#A0AEC0'
  const strokeW  = CONF_STROKE[office.confidence] || 1.2
  const dash     = CONF_DASH[office.confidence]   || 'none'
  const highlight = isSelected || isCurrent

  const scale  = 1 / Math.sqrt(viewK)
  const r      = (5 + office.stars * 1.5) * scale
  const fSize  = (office.stars >= 4 ? 8 : 7) * scale

  return (
    <g className="cursor-pointer" onClick={onClick}
      style={{ filter: highlight ? `drop-shadow(0 0 ${6*scale}px ${col})` : `drop-shadow(0 0 ${2*scale}px rgba(0,0,0,0.9))` }}>
      {isEligible && !isCurrent && (
        <circle cx={cx} cy={cy} r={r + 6 * scale} fill="none" stroke="#48BB78"
          strokeWidth={1.2 * scale} strokeOpacity="0.55" strokeDasharray={`${3*scale} ${2*scale}`}>
          <animate attributeName="stroke-opacity" values="0.2;0.7;0.2" dur="2.2s" repeatCount="indefinite"/>
        </circle>
      )}
      <circle cx={cx} cy={cy} r={r + scale} fill="rgba(10,14,26,0.7)" />
      <circle cx={cx} cy={cy} r={r}
        fill={highlight ? col : `${col}2E`}
        stroke={col} strokeWidth={strokeW * scale} strokeDasharray={dash}/>
      <text x={cx} y={cy + fSize * 0.45} textAnchor="middle"
        fontSize={fSize} fontFamily="JetBrains Mono, monospace"
        fill={highlight ? '#0A0E1A' : col} fontWeight="bold">
        {'★'.repeat(Math.min(office.stars, 3))}{office.stars > 3 ? '+' : ''}
      </text>
      {isCurrent && (
        <circle cx={cx + r - scale} cy={cy - r + scale} r={3.5 * scale}
          fill="#C8A84B" stroke="#0A0E1A" strokeWidth={scale}/>
      )}
    </g>
  )
})

// ─── Main component ───────────────────────────────────────────────────────────

export default function CityMap() {
  const { state, dispatch } = useStore()
  const rankId        = state?.rank || 'intern'
  const prestige      = playerPrestige(state)
  const currentFirmId = state?.firmId

  const [cityId,       setCityId]      = useState(state?.cityId || 'LONDON')
  const [minStars,     setMinStars]    = useState(0)
  const [eligibleOnly, setEligibleOnly] = useState(false)
  const [exactOnly,    setExactOnly]   = useState(false)
  const [selectedId,   setSelectedId] = useState(null)
  const [confirming,   setConfirming] = useState(null)
  const [applied,      setApplied]    = useState(null)

  // ─ Pan/zoom: imperative DOM path ──────────────────────────────────────────
  // viewRef  — live view during interaction (never triggers React renders)
  // tileView — debounced React state used only for tile loading + marker scale
  const viewRef          = useRef({ x: 0, y: 0, k: 1 })
  const [tileView, setTileView] = useState({ x: 0, y: 0, k: 1 })

  const svgRef           = useRef(null)
  const transformGroupRef = useRef(null)
  const zoomLabelRef     = useRef(null)
  const hintTextRef      = useRef(null)
  const tileTimer        = useRef(null)
  const dragRef          = useRef(null)
  const touchRef         = useRef(null)

  // Apply SVG transform directly to DOM — zero React re-renders
  const applyView = useCallback((v) => {
    if (transformGroupRef.current) {
      transformGroupRef.current.setAttribute(
        'transform',
        `translate(${v.x.toFixed(1)},${v.y.toFixed(1)}) scale(${v.k})`
      )
    }
    if (zoomLabelRef.current) {
      zoomLabelRef.current.textContent = `${v.k.toFixed(1)}×`
    }
    if (hintTextRef.current) {
      hintTextRef.current.setAttribute('opacity', v.k <= 1 ? '0.45' : '0')
    }
  }, []) // stable — only touches refs

  // Debounce tile/marker React update — fires after user stops scrolling
  const scheduleReact = useCallback((v, delay = 180) => {
    clearTimeout(tileTimer.current)
    tileTimer.current = setTimeout(() => setTileView({ ...v }), delay)
  }, [])

  // Reset on city switch
  useEffect(() => {
    const v = { x: 0, y: 0, k: 1 }
    viewRef.current = v
    clearTimeout(tileTimer.current)
    applyView(v)
    setTileView(v)
  }, [cityId, applyView])

  const getSVGPoint = useCallback((clientX, clientY) => {
    if (!svgRef.current) return { x: W / 2, y: H / 2 }
    const r = svgRef.current.getBoundingClientRect()
    return { x: (clientX - r.left) / r.width * W, y: (clientY - r.top) / r.height * H }
  }, [])

  // Cursor-centred zoom
  const zoomAt = useCallback((cx, cy, factor) => {
    const v    = viewRef.current
    const newK = Math.max(MIN_K, Math.min(MAX_K, v.k * factor))
    if (newK === v.k) return
    const ratio = newK / v.k
    const newV  = { k: newK, x: cx - ratio * (cx - v.x), y: cy - ratio * (cy - v.y) }
    viewRef.current = newV
    applyView(newV)
    scheduleReact(newV)
  }, [applyView, scheduleReact])

  // Mouse wheel — non-passive so preventDefault works
  const onWheel = useCallback((e) => {
    e.preventDefault()
    const pt = getSVGPoint(e.clientX, e.clientY)
    zoomAt(pt.x, pt.y, e.deltaY < 0 ? 1.3 : 1 / 1.3)
  }, [getSVGPoint, zoomAt])

  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [onWheel])

  // Mouse drag pan
  const onMouseDown = useCallback((e) => {
    if (e.button !== 0) return
    e.preventDefault()
    const v = viewRef.current
    dragRef.current = { clientX: e.clientX, clientY: e.clientY, startX: v.x, startY: v.y }
    if (svgRef.current) svgRef.current.style.cursor = 'grabbing'
  }, [])

  const onMouseMove = useCallback((e) => {
    if (!dragRef.current || !svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const s    = W / rect.width
    const newV = {
      ...viewRef.current,
      x: dragRef.current.startX + (e.clientX - dragRef.current.clientX) * s,
      y: dragRef.current.startY + (e.clientY - dragRef.current.clientY) * s,
    }
    viewRef.current = newV
    applyView(newV)
    scheduleReact(newV, 80)
  }, [applyView, scheduleReact])

  const onMouseUp = useCallback(() => {
    if (dragRef.current) {
      scheduleReact(viewRef.current, 0) // immediate tile refresh on drag end
      if (svgRef.current) svgRef.current.style.cursor = 'grab'
    }
    dragRef.current = null
  }, [scheduleReact])

  // Double-click to zoom in
  const onDblClick = useCallback((e) => {
    const pt = getSVGPoint(e.clientX, e.clientY)
    zoomAt(pt.x, pt.y, 2)
  }, [getSVGPoint, zoomAt])

  // Touch pan + pinch — non-passive touchmove
  const onTouchStart = useCallback((e) => {
    const v = viewRef.current
    if (e.touches.length === 1) {
      touchRef.current = {
        type: 'pan',
        clientX: e.touches[0].clientX, clientY: e.touches[0].clientY,
        x: v.x, y: v.y,
      }
    } else if (e.touches.length === 2) {
      const dx   = e.touches[0].clientX - e.touches[1].clientX
      const dy   = e.touches[0].clientY - e.touches[1].clientY
      const dist = Math.sqrt(dx * dx + dy * dy)
      const cx   = (e.touches[0].clientX + e.touches[1].clientX) / 2
      const cy   = (e.touches[0].clientY + e.touches[1].clientY) / 2
      const pt   = getSVGPoint(cx, cy)
      touchRef.current = { type: 'pinch', startDist: dist, startK: v.k, pt, x: v.x, y: v.y }
    }
  }, [getSVGPoint])

  const onTouchMove = useCallback((e) => {
    e.preventDefault()
    if (!touchRef.current || !svgRef.current) return
    const t = touchRef.current
    if (t.type === 'pan' && e.touches.length === 1) {
      const rect = svgRef.current.getBoundingClientRect()
      const s    = W / rect.width
      const newV = {
        ...viewRef.current,
        x: t.x + (e.touches[0].clientX - t.clientX) * s,
        y: t.y + (e.touches[0].clientY - t.clientY) * s,
      }
      viewRef.current = newV
      applyView(newV)
      scheduleReact(newV, 80)
    } else if (t.type === 'pinch' && e.touches.length === 2) {
      const dx    = e.touches[0].clientX - e.touches[1].clientX
      const dy    = e.touches[0].clientY - e.touches[1].clientY
      const dist  = Math.sqrt(dx * dx + dy * dy)
      const ratio = dist / t.startDist
      const newK  = Math.max(MIN_K, Math.min(MAX_K, t.startK * ratio))
      const kRatio = newK / t.startK
      const newV  = { k: newK, x: t.pt.x - kRatio * (t.pt.x - t.x), y: t.pt.y - kRatio * (t.pt.y - t.y) }
      viewRef.current = newV
      applyView(newV)
      scheduleReact(newV)
    }
  }, [applyView, scheduleReact])

  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => el.removeEventListener('touchmove', onTouchMove)
  }, [onTouchMove])

  const onTouchEnd = useCallback(() => {
    if (touchRef.current) scheduleReact(viewRef.current, 0)
    touchRef.current = null
  }, [scheduleReact])

  const resetView = useCallback(() => {
    const v = { x: 0, y: 0, k: 1 }
    viewRef.current = v
    applyView(v)
    scheduleReact(v, 0)
  }, [applyView, scheduleReact])

  const zoomIn  = useCallback(() => zoomAt(W / 2, H / 2, 1.6), [zoomAt])
  const zoomOut = useCallback(() => zoomAt(W / 2, H / 2, 1 / 1.6), [zoomAt])

  // ─ Filtering ──────────────────────────────────────────────────────────────
  const tint       = CITY_META[cityId]?.tint || '#2B4C7E'
  const allOffices = useMemo(() => officesInCity(cityId), [cityId])

  const filtered   = useMemo(() => allOffices.filter(o => {
    if (!OFFICE_COORDS[o.id]) return false
    if (minStars > 0 && o.stars < minStars) return false
    if (exactOnly && o.confidence !== 'exact') return false
    if (eligibleOnly) {
      const firm = o.firmId ? FIRMS[o.firmId] : null
      if (!firm || !canApplyToFirm(firm, rankId)) return false
    }
    return true
  }), [allOffices, minStars, exactOnly, eligibleOnly, rankId])

  const selected   = filtered.find(o => o.id === selectedId) || null

  const handleApply = (firmId) => {
    dispatch({ type: 'CHANGE_FIRM', firmId })
    setApplied(firmId)
    setConfirming(null)
  }

  // ─ Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full min-h-0 pb-20">
      {/* City tabs */}
      <div className="bg-bg-secondary border-b border-border px-4 py-2 flex items-center gap-2 flex-wrap">
        <div className="text-text-secondary text-micro uppercase tracking-wider mr-2">City</div>
        {CITY_ORDER.map(id => (
          <button key={id} onClick={() => { setCityId(id); setSelectedId(null) }}
            className={`px-3 py-1.5 rounded-md text-data transition-colors
              ${cityId === id
                ? 'text-bg-primary font-semibold'
                : 'text-text-secondary hover:text-text-primary bg-bg-secondary'}`}
            style={cityId === id ? { background: CITY_META[id].tint } : {}}>
            {CITY_META[id].label}
            {id === state?.cityId && <span className="ml-1 text-micro opacity-70">●</span>}
          </button>
        ))}
        <div className="flex-1"/>
        <div className="text-micro text-text-secondary">
          Prestige <span className="text-gold mono">{prestige}</span>
        </div>
      </div>

      {/* Filter row */}
      <div className="px-4 py-2 border-b border-border bg-bg-primary flex flex-wrap items-center gap-3">
        <div className="flex gap-1 items-center">
          <span className="text-micro text-text-secondary mr-1">Stars</span>
          {[0, 5, 4, 3, 2, 1].map(s => (
            <button key={s} onClick={() => setMinStars(s)}
              className={`px-2 py-0.5 rounded text-micro mono transition-colors
                ${minStars === s
                  ? 'text-bg-primary'
                  : 'text-text-secondary hover:text-text-primary bg-bg-secondary'}`}
              style={minStars === s ? { background: s > 0 ? STAR_COLOURS[s] : '#C8A84B' } : {}}>
              {s === 0 ? 'All' : `${'★'.repeat(s)}${s < 5 ? '+' : ''}`}
            </button>
          ))}
        </div>
        <div className="w-px h-4 bg-border"/>
        <label className="flex items-center gap-1.5 text-micro text-text-secondary cursor-pointer">
          <input type="checkbox" checked={eligibleOnly}
            onChange={e => setEligibleOnly(e.target.checked)} className="accent-gold"/>
          Eligible only
        </label>
        <label className="flex items-center gap-1.5 text-micro text-text-secondary cursor-pointer">
          <input type="checkbox" checked={exactOnly}
            onChange={e => setExactOnly(e.target.checked)} className="accent-gold"/>
          Exact addresses
        </label>
        <div className="flex-1"/>
        <div className="text-micro text-text-secondary mono">{filtered.length} offices</div>
      </div>

      {/* Map + sidebar */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-0 min-h-0 overflow-hidden">
        {/* Map viewport */}
        <div className="relative overflow-hidden bg-[#0A0E1A]">
          <svg ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-full select-none touch-none"
            style={{ maxHeight: '72vh', cursor: 'grab' }}
            preserveAspectRatio="xMidYMid meet"
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            onDoubleClick={onDblClick}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}>

            <defs>
              <clipPath id="mapClip">
                <rect x="0" y="0" width={W} height={H}/>
              </clipPath>
            </defs>

            {/* Clipped layer: tiles + markers share the pan/zoom transform.
                The <g> transform is written imperatively — no React re-render on scroll. */}
            <g clipPath="url(#mapClip)">
              <g ref={transformGroupRef}>
                <MapTileLayer
                  cityId={cityId}
                  viewX={tileView.x} viewY={tileView.y} viewK={tileView.k}
                  key={cityId}
                />
                {filtered.map(office => {
                  const firm       = office.firmId ? FIRMS[office.firmId] : null
                  const isEligible = firm ? canApplyToFirm(firm, rankId) : false
                  const isCurrent  = office.firmId === currentFirmId
                  return (
                    <OfficeMarker key={office.id}
                      cityId={cityId} office={office}
                      isSelected={selectedId === office.id}
                      onClick={(e) => { e.stopPropagation(); setSelectedId(selectedId === office.id ? null : office.id) }}
                      isEligible={isEligible} isCurrent={isCurrent}
                      viewK={tileView.k}/>
                  )
                })}
              </g>
            </g>

            {/* Zoom controls — fixed SVG space, not part of the transform group */}
            <g transform={`translate(${W - 52}, 10)`}>
              {[
                { label: '+', action: zoomIn,    y: 0  },
                { label: '−', action: zoomOut,   y: 30 },
                { label: '⌂', action: resetView, y: 68 },
              ].map(({ label, action, y }) => (
                <g key={label} transform={`translate(0,${y})`}
                  className="cursor-pointer"
                  onClick={(e) => { e.stopPropagation(); action() }}
                  onMouseDown={e => e.stopPropagation()}>
                  <rect width="36" height="26" rx="4"
                    fill="rgba(10,14,26,0.82)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8"/>
                  <text x="18" y="17" textAnchor="middle" fontSize="14"
                    fontFamily="JetBrains Mono, monospace" fill="#A0AEC0">{label}</text>
                </g>
              ))}
              {/* Zoom level — updated imperatively via ref */}
              <text ref={zoomLabelRef}
                x="18" y="112" textAnchor="middle" fontSize="8"
                fontFamily="JetBrains Mono, monospace" fill="rgba(160,174,192,0.6)">
                1.0×
              </text>
            </g>

            {/* Hint — fades imperatively when zoomed */}
            <text ref={hintTextRef}
              x={W / 2} y={H - 18} textAnchor="middle" fontSize="9"
              fontFamily="JetBrains Mono, monospace" fill="rgba(160,174,192,0.45)"
              opacity="0.45">
              scroll or pinch to zoom · drag to pan
            </text>

            {/* Attribution */}
            <text x={W - 4} y={H - 4} textAnchor="end" fontSize="6.5"
              fontFamily="sans-serif" fill="rgba(255,255,255,0.3)">
              © OpenStreetMap contributors © CARTO
            </text>
          </svg>
        </div>

        {/* Sidebar */}
        <div className="border-l border-border flex flex-col min-h-0 overflow-hidden">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div key={selected.id}
                initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                className="flex-shrink-0 p-4 border-b border-border">
                <OfficeDetailCard
                  office={selected} rankId={rankId} currentFirmId={currentFirmId}
                  confirming={confirming} setConfirming={setConfirming}
                  applied={applied} onApply={handleApply} onClose={() => setSelectedId(null)}/>
              </motion.div>
            ) : (
              <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="flex-shrink-0 p-4 border-b border-border">
                <div className="text-text-secondary text-micro uppercase tracking-wider">Office Map</div>
                <div className="text-data text-text-secondary mt-1">
                  Scroll or pinch to zoom · drag to pan · click a marker for details.
                  Green rings = eligible to apply.
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex-1 overflow-y-auto">
            <div className="px-4 py-2 border-b border-border sticky top-0 bg-bg-secondary z-10">
              <div className="text-text-secondary text-micro uppercase tracking-wider">Office Directory</div>
            </div>
            <div className="divide-y divide-border">
              {filtered.map(office => {
                const firm       = office.firmId ? FIRMS[office.firmId] : null
                const isEligible = firm ? canApplyToFirm(firm, rankId) : false
                const isCurrent  = office.firmId === currentFirmId
                const col        = STAR_COLOURS[office.stars] || '#A0AEC0'
                return (
                  <button key={office.id}
                    onClick={() => { setSelectedId(office.id); resetView() }}
                    className={`w-full text-left px-4 py-2.5 hover:bg-bg-secondary transition-colors
                      ${selectedId === office.id ? 'bg-bg-secondary' : ''}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-data font-medium text-text-primary truncate">{office.name}</span>
                          {isCurrent  && <span className="chip text-micro border-gold text-gold">Current</span>}
                          {isEligible && !isCurrent && <span className="chip text-micro border-profit text-profit">Apply</span>}
                        </div>
                        <div className="text-micro text-text-secondary mono mt-0.5">
                          {(office.district || '').replace(/_/g, ' ')} · {office.confidence}
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        <div className="text-micro mono" style={{ color: col }}>{'★'.repeat(office.stars)}</div>
                      </div>
                    </div>
                  </button>
                )
              })}
              {filtered.length === 0 && (
                <div className="px-4 py-6 text-data text-text-secondary">No offices match your filters.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Office detail card ───────────────────────────────────────────────────────

function OfficeDetailCard({ office, rankId, currentFirmId, confirming, setConfirming, applied, onApply, onClose }) {
  const firm       = office.firmId ? FIRMS[office.firmId] : null
  const isEligible = firm ? canApplyToFirm(firm, rankId) : false
  const isCurrent  = office.firmId === currentFirmId
  const isApplied  = firm && firm.id === applied
  const col        = STAR_COLOURS[office.stars] || '#A0AEC0'
  const FOCUS_COLS = { CRUDE: '#FC8181', NATGAS: '#63B3ED', GOLD: '#C8A84B', COPPER: '#F6AD55', WHEAT: '#9AE6B4' }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-h font-semibold">{office.name}</div>
          <div className="text-micro text-text-secondary mt-0.5">
            {(office.district || '').replace(/_/g, ' ')}
            {office.address && <> · <span className="mono">{office.address}</span></>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-micro mono" style={{ color: col }}>{'★'.repeat(office.stars)}</div>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary text-micro">✕</button>
        </div>
      </div>

      {(office.focus || []).length > 0 && (
        <div className="flex flex-wrap gap-1">
          {office.focus.map(f => (
            <span key={f} className="text-micro mono px-1.5 py-0.5 rounded"
              style={{ background: `${FOCUS_COLS[f] || '#A0AEC0'}22`, color: FOCUS_COLS[f] || '#A0AEC0' }}>
              {f}
            </span>
          ))}
          <span className={`text-micro mono px-1.5 py-0.5 rounded border ${
            office.confidence === 'exact' ? 'text-profit border-profit/30' : 'text-text-secondary border-border'}`}>
            {office.confidence === 'exact' ? '📍 exact' : '◎ approx'}
          </span>
        </div>
      )}

      {office.description && (
        <div className="text-data text-text-secondary leading-relaxed italic">{office.description}</div>
      )}

      {firm && (
        <div className="grid grid-cols-2 gap-2 text-micro">
          {[
            { label: 'Salary mult', value: `×${firm.salaryMult?.toFixed(2)}` },
            { label: 'Book mult',   value: `×${firm.bookMult?.toFixed(1)}` },
            { label: 'Entry rank',  value: firm.entryMinRank || 'intern', cls: 'capitalize' },
            { label: 'Difficulty',  value: firm.difficulty || 'medium',
              cls: firm.difficulty === 'hard' ? 'text-loss' : firm.difficulty === 'easy' ? 'text-profit' : 'text-gold' },
          ].map(({ label, value, cls }) => (
            <div key={label} className="bg-bg-secondary rounded p-2 border border-border">
              <div className="text-text-secondary">{label}</div>
              <div className={`mono ${cls || ''}`}>{value}</div>
            </div>
          ))}
        </div>
      )}

      {isCurrent ? (
        <div className="chip border-gold text-gold w-full text-center py-1 text-micro">Your current office</div>
      ) : isApplied ? (
        <div className="chip border-profit text-profit w-full text-center py-1 text-micro">✓ Joined {firm?.shortName}</div>
      ) : firm && isEligible ? (
        confirming === firm.id ? (
          <div className="flex gap-2">
            <button onClick={() => setConfirming(null)} className="btn flex-1 text-micro">Cancel</button>
            <button onClick={() => onApply(firm.id)} className="btn-primary flex-1 text-micro animate-pulseGold">
              Confirm — join {firm.shortName}
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirming(firm.id)} className="btn-primary w-full text-data">
            Apply to {firm.shortName} →
          </button>
        )
      ) : firm && !isEligible ? (
        <div className="text-center text-micro text-text-secondary">
          Requires <span className="text-gold">{firm.entryMinRank}</span> rank to apply
        </div>
      ) : (
        <div className="text-micro text-text-secondary text-center">
          No current openings available through your network.
        </div>
      )}
    </div>
  )
}
