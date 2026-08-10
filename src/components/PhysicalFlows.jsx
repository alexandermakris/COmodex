// PhysicalFlows.jsx — the shipping-flows screen, per design/references/
// 10_Physical_Flows_Market.png. Entirely live: the map plots the fleet's
// actual interpolated vessel positions and port network (world-atlas
// outline, same pattern as WorldMap), and every panel reads the real
// fleet — counts by hull type, disruption reasons, per-port congestion,
// route table with ETAs, and voyage-progress cards.

import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import { useStore } from '../state/store.jsx'
import { RefIcon, ref, RefLabel, RefCard, RefLinkRow, RefFooter } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { PORTS, PORT_BY_ID, VESSEL_TYPES } from '../data/ports.js'
import { COMMODITIES } from '../engine/commodities.js'
import { vesselPosition, vesselStatus } from '../engine/vessels.js'
import { motion as mo } from '../styles/tokens.js'

const GREEN = '#52BD82'
const RED = '#E0564C'
const MAP_W = 946, MAP_H = 400

const FILTERS = [
  { key: 'crude', label: 'Crude', icon: 'droplet', match: (v) => v.cargo?.commodity === 'CRUDE' },
  { key: 'lng', label: 'LNG', icon: 'flame', match: (v) => v.cargo?.commodity === 'NATGAS' },
  { key: 'products', label: 'Products', icon: 'ingot', match: (v) => !['CRUDE', 'NATGAS'].includes(v.cargo?.commodity) },
]

export default function PhysicalFlows({ onBack, onNav }) {
  const { state } = useStore()
  const day = state.dayIndex || 0
  const fleet = Array.isArray(state.fleet) ? state.fleet : []
  const [filter, setFilter] = useState('crude')
  const [land, setLand] = useState(null)

  useEffect(() => {
    let alive = true
    import('world-atlas/countries-110m.json').then(mod => {
      if (!alive) return
      const topo = mod.default || mod
      setLand(feature(topo, topo.objects.countries))
    }).catch(() => setLand(null))
    return () => { alive = false }
  }, [])

  const projection = useMemo(() => geoNaturalEarth1().fitSize([MAP_W, MAP_H], { type: 'Sphere' }), [])
  const path = useMemo(() => geoPath(projection), [projection])
  // The country outlines never change once loaded, but re-projecting all
  // ~177 features through path() is the single most expensive computation
  // on this screen — memoize it instead of calling path(f) inline in JSX,
  // which re-ran on every store dispatch while this screen was mounted.
  const landPaths = useMemo(() => land ? land.features.map((f, i) => ({ key: f.id ?? i, d: path(f) })) : null, [land, path])
  const active = FILTERS.find(f => f.key === filter) || FILTERS[0]
  const shown = fleet.filter(v => active.match(v))

  // Fleet overview counts.
  const counts = useMemo(() => ({
    total: fleet.length,
    crude: fleet.filter(v => v.cargo?.commodity === 'CRUDE').length,
    lng: fleet.filter(v => v.cargo?.commodity === 'NATGAS').length,
    product: fleet.filter(v => !['CRUDE', 'NATGAS'].includes(v.cargo?.commodity)).length,
  }), [fleet])

  // Disruptions from real vessel flags.
  const disruptions = useMemo(() => {
    const map = new Map()
    for (const v of fleet) {
      if (v.disruptReason) {
        const e = map.get(v.disruptReason) || { reason: v.disruptReason, n: 0, diverted: 0 }
        e.n += 1
        if (v.diverted) e.diverted += 1
        map.set(v.disruptReason, e)
      }
    }
    return [...map.values()].slice(0, 3).map(e => ({
      ...e,
      impact: e.diverted ? 'High impact' : e.n > 3 ? 'Elevated risk' : 'Moderate impact',
      color: e.diverted ? RED : e.n > 3 ? ref.gold : '#B9B8B6',
    }))
  }, [fleet])

  // Busiest port + congestion detail.
  const port = useMemo(() => {
    const load = new Map()
    for (const v of fleet) {
      for (const pid of [v.from, v.to]) load.set(pid, (load.get(pid) || 0) + 1)
    }
    const busiest = [...load.entries()].sort((a, b) => b[1] - a[1])[0]
    if (!busiest) return null
    const p = PORT_BY_ID[busiest[0]]
    const loading = fleet.filter(v => v.from === p?.id && vesselStatus(v, day) === 'loading').length
    const inbound = fleet.filter(v => v.to === p?.id && vesselStatus(v, day) === 'enroute').length
    return p && {
      name: p.name, country: p.country,
      vessels: busiest[1],
      status: loading > 0 ? 'Loading' : 'Open',
      queue: `${Math.max(0, loading)} berth${loading === 1 ? '' : 's'}`,
      availability: inbound > 4 ? 'Tight' : 'High',
      next: `Day ${day + 1 + (loading > 2 ? 2 : 0)}`,
    }
  }, [fleet, day])

  // Route table + key-route cards.
  const routes = useMemo(() => shown.slice(0, 8).map(v => {
    const st = vesselStatus(v, day)
    return {
      id: v.id,
      from: PORT_BY_ID[v.from]?.name || v.from,
      to: PORT_BY_ID[v.to]?.name || v.to,
      type: v.typeKey || v.type || 'VLCC',
      eta: `Day ${v.arrivalDay + (v.delayDays || 0)}`,
      status: st === 'loading' ? 'Loading' : st === 'diverted' ? 'Diverted' : st === 'delayed' ? 'Delayed' : st === 'discharging' ? 'Discharging' : 'En route',
      color: st === 'diverted' || st === 'delayed' ? RED : st === 'loading' || st === 'discharging' ? ref.gold : GREEN,
    }
  }), [shown, day])

  const keyRoutes = useMemo(() => shown.slice(0, 4).map(v => {
    const pos = vesselPosition(v, day)
    const cm = COMMODITIES[v.cargo?.commodity] || {}
    return {
      id: v.id,
      from: PORT_BY_ID[v.from]?.name || v.from,
      to: PORT_BY_ID[v.to]?.name || v.to,
      type: VESSEL_TYPES[v.typeKey]?.label?.split(' ')[0] || v.typeKey || 'VLCC',
      qty: v.cargo?.qty ? `${(v.cargo.qty / 1e6 >= 1 ? (v.cargo.qty / 1e6).toFixed(1) + 'M' : Math.round(v.cargo.qty / 1e3) + 'k')} ${cm.unit || 'bbl'}` : '—',
      eta: `Day ${v.arrivalDay + (v.delayDays || 0)}`,
      t: Math.round((pos.t || 0) * 100),
      status: vesselStatus(v, day) === 'loading' ? 'Loading' : 'En route',
      icon: v.cargo?.commodity === 'NATGAS' ? 'flame' : v.cargo?.commodity === 'CRUDE' ? 'droplet' : 'ingot',
    }
  }), [shown, day])

  const pin = (lat, lon) => projection([lon, lat]) || [0, 0]

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 960, background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        <RefLabel top={92} left={58}>Physical flows</RefLabel>
        <h1 className="absolute" style={{ top: 112, left: 57, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 42, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          Physical Flows Market
        </h1>
        <div className="absolute" style={{ top: 168, left: 58, fontSize: 15, color: '#9B9BA0', lineHeight: 1 }}>
          Track real-world movements. Identify opportunities. Stay ahead.
        </div>
        <RefLinkRow right={430} top={112} size={14} onClick={() => { sfx.click(); onBack && onBack() }}>Back to markets</RefLinkRow>

        {/* Cargo filters */}
        <div className="absolute flex" style={{ left: 58, top: 198, gap: 10 }}>
          {FILTERS.map(f => (
            <button key={f.key} onClick={() => { sfx.click(); setFilter(f.key) }}
              className="flex items-center"
              style={{
                height: 36, padding: '0 16px', borderRadius: 9, gap: 8, fontSize: 14,
                color: filter === f.key ? ref.gold : '#A6A5A9',
                border: `1px solid ${filter === f.key ? 'rgba(238,183,101,0.8)' : 'rgba(255,255,255,0.14)'}`,
                background: filter === f.key ? 'rgba(238,183,101,0.06)' : 'transparent',
              }}>
              <RefIcon name={f.icon} size={15} stroke={1.6} />
              {f.label}
            </button>
          ))}
        </div>

        {/* ── Live map ─────────────────────────────────────────────── */}
        <RefCard left={57} top={248} width={MAP_W + 4} height={MAP_H + 4} />
        <svg className="absolute" style={{ left: 59, top: 250 }} width={MAP_W} height={MAP_H} viewBox={`0 0 ${MAP_W} ${MAP_H}`}>
          {landPaths && (
            <g fill="#0B1119" stroke="#1C2127" strokeWidth="0.4">
              {landPaths.map(f => <path key={f.key} d={f.d} />)}
            </g>
          )}
          {/* routes for shown vessels */}
          {shown.map(v => {
            const a = PORT_BY_ID[v.from], b = PORT_BY_ID[v.to]
            if (!a || !b) return null
            const [x1, y1] = pin(a.lat, a.lon)
            const [x2, y2] = pin(b.lat, b.lon)
            const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 26
            return (
              <path key={`r-${v.id}`} d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} fill="none"
                stroke={v.cargo?.commodity === 'NATGAS' ? '#63B3ED' : ref.gold}
                strokeWidth="0.9" strokeOpacity="0.45"
                strokeDasharray={v.cargo?.commodity === 'NATGAS' ? '3 3' : 'none'} />
            )
          })}
          {/* ports */}
          {PORTS.map(p => {
            const [x, y] = pin(p.lat, p.lon)
            return (
              <g key={p.id}>
                <circle cx={x} cy={y} r="3.6" fill="none" stroke={ref.gold} strokeWidth="1.2" />
                <circle cx={x} cy={y} r="1.3" fill={ref.gold} />
                {p.size >= 0.9 && <text x={x + 7} y={y + 3.5} fill="#B9B8B6" fontSize="10">{p.name}</text>}
              </g>
            )
          })}
          {/* vessels */}
          {shown.map(v => {
            const pos = vesselPosition(v, day)
            const [x, y] = pin(pos.lat, pos.lon)
            const st = vesselStatus(v, day)
            return <circle key={v.id} cx={x} cy={y} r="2.6" fill={st === 'diverted' || st === 'delayed' ? RED : '#FCFBFA'} stroke={ref.gold} strokeWidth="0.8" />
          })}
        </svg>
        <div className="absolute flex items-center" style={{ left: 79, top: 620, gap: 20 }}>
          <span className="flex items-center" style={{ gap: 8 }}>
            <span style={{ width: 22, height: 2, background: ref.gold, display: 'inline-block' }} />
            <span style={{ fontSize: 12.5, color: '#9B9BA0' }}>Crude / products</span>
          </span>
          <span className="flex items-center" style={{ gap: 8 }}>
            <span style={{ width: 22, height: 0, borderTop: '2px dotted #63B3ED', display: 'inline-block' }} />
            <span style={{ fontSize: 12.5, color: '#9B9BA0' }}>LNG</span>
          </span>
        </div>

        {/* ── Right column ─────────────────────────────────────────── */}
        <RefCard left={1023} top={92} width={368} height={130} />
        <RefLabel top={112} left={1043} color="#D3D2D2">Fleet overview</RefLabel>
        {[
          { icon: 'doc', n: counts.total, l: 'Total vessels' },
          { icon: 'droplet', n: counts.crude, l: 'Crude carriers' },
          { icon: 'flame', n: counts.lng, l: 'LNG carriers' },
          { icon: 'ingot', n: counts.product, l: 'Bulk / product' },
        ].map((c, i) => (
          <React.Fragment key={c.l}>
            {i > 0 && <span className="absolute" style={{ left: 1043 + i * 88 - 10, top: 142, width: 1, height: 52, background: 'rgba(255,255,255,0.08)' }} />}
            <span className="absolute" style={{ left: 1043 + i * 88, top: 140, color: ref.gold }}><RefIcon name={c.icon} size={15} stroke={1.6} /></span>
            <span className="absolute" style={{ left: 1043 + i * 88 + 22, top: 138, fontFamily: ref.serif, fontSize: 21, fontWeight: 500, color: '#FCFBFA', lineHeight: 1 }}>{c.n}</span>
            <span className="absolute" style={{ left: 1043 + i * 88, top: 170, fontSize: 10.5, color: '#85858A', lineHeight: '14px', maxWidth: 76 }}>{c.l}</span>
          </React.Fragment>
        ))}

        <RefCard left={1023} top={238} width={368} height={158} />
        <RefLabel top={258} left={1043} color="#D3D2D2">Active disruptions</RefLabel>
        {disruptions.map((dz, i) => (
          <React.Fragment key={dz.reason}>
            <span className="absolute" style={{ left: 1043, top: 288 + i * 34, color: dz.color }}><RefIcon name="shield" size={15} stroke={1.6} /></span>
            <span className="absolute" style={{ left: 1068, top: 290 + i * 34, fontSize: 12.5, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 172, overflow: 'hidden', textOverflow: 'ellipsis' }}>{dz.reason.split('—')[0].trim()}</span>
            <span className="absolute text-right" style={{ right: 77, top: 290 + i * 34, fontSize: 12, color: dz.color, lineHeight: 1 }}>{dz.impact}</span>
          </React.Fragment>
        ))}
        {!disruptions.length && <div className="absolute" style={{ left: 1043, top: 296, fontSize: 12.5, color: '#5F6165' }}>No active disruptions — clean transits fleet-wide.</div>}
        <RefLinkRow left={1043} top={366} size={13.5} onClick={() => onNav && onNav('map')}>View world map</RefLinkRow>

        <RefCard left={1023} top={412} width={368} height={140} />
        <RefLabel top={432} left={1043} color="#D3D2D2">Port detail</RefLabel>
        {port ? (
          <>
            <div className="absolute" style={{ left: 1043, top: 458, fontFamily: ref.serif, fontSize: 17, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap' }}>
              {port.name}, {port.country}
            </div>
            <div className="absolute text-right" style={{ right: 77, top: 458, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1 }}>{port.vessels} vessels</div>
            {[
              { l: 'Status', v: port.status, gold: port.status === 'Loading' },
              { l: 'Queue', v: port.queue },
              { l: 'Availability', v: port.availability },
              { l: 'Next window', v: port.next },
            ].map((r, i) => (
              <React.Fragment key={r.l}>
                <span className="absolute" style={{ left: 1043 + (i % 4) * 88, top: 488, fontSize: 10.5, color: '#85858A', lineHeight: 1 }}>{r.l}</span>
                <span className="absolute" style={{ left: 1043 + (i % 4) * 88, top: 506, fontSize: 13, fontWeight: 500, color: r.gold ? ref.gold : '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.v}</span>
              </React.Fragment>
            ))}
          </>
        ) : <div className="absolute" style={{ left: 1043, top: 466, fontSize: 12.5, color: '#5F6165' }}>Fleet idle.</div>}

        <RefCard left={1023} top={568} width={368} height={296} />
        <RefLabel top={588} left={1043} color="#D3D2D2">Active routes</RefLabel>
        {routes.map((r, i) => (
          <React.Fragment key={r.id}>
            <span className="absolute" style={{ left: 1043, top: 616 + i * 30, fontSize: 12, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {r.from} <span style={{ color: ref.gold }}>→</span> {r.to}
            </span>
            <span className="absolute" style={{ left: 1200, top: 616 + i * 30, fontSize: 11, color: '#85858A', lineHeight: 1 }}>{r.type}</span>
            <span className="absolute" style={{ left: 1252, top: 616 + i * 30, fontSize: 11.5, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.eta}</span>
            <span className="absolute text-right" style={{ right: 77, top: 616 + i * 30, fontSize: 11.5, color: r.color, lineHeight: 1 }}>{r.status}</span>
          </React.Fragment>
        ))}
        {!routes.length && <div className="absolute" style={{ left: 1043, top: 624, fontSize: 12.5, color: '#5F6165' }}>No vessels match this filter.</div>}

        {/* ── Key routes cards ─────────────────────────────────────── */}
        <RefLabel top={668} left={58}>Key routes</RefLabel>
        {keyRoutes.map((k, i) => (
          <React.Fragment key={k.id}>
            <RefCard left={57 + i * 243} top={692} width={228} height={140} />
            <span className="absolute" style={{ left: 77 + i * 243, top: 712, color: ref.gold }}><RefIcon name={k.icon} size={15} stroke={1.6} /></span>
            <span className="absolute" style={{ left: 102 + i * 243, top: 714, fontSize: 13, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 168, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {k.from} <span style={{ color: ref.gold }}>→</span> {k.to}
            </span>
            <span className="absolute" style={{ left: 77 + i * 243, top: 740, fontSize: 11.5, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>{k.type} · {k.qty}</span>
            <span className="absolute" style={{ left: 77 + i * 243, top: 764, fontSize: 11.5, color: '#9B9BA0', lineHeight: 1 }}>ETA {k.eta}</span>
            <span className="absolute text-right" style={{ right: 1448 - (57 + i * 243) - 228 + 20, top: 764, fontSize: 11.5, color: k.status === 'Loading' ? ref.gold : GREEN, lineHeight: 1 }}>{k.status}</span>
            <div className="absolute" style={{ left: 77 + i * 243, top: 792, width: 150, height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.10)' }}>
              <div style={{ width: `${k.t}%`, height: 3, borderRadius: 2, background: ref.gold }} />
            </div>
            <span className="absolute text-right" style={{ right: 1448 - (57 + i * 243) - 228 + 20, top: 789, fontSize: 11.5, color: '#B9B8B6', lineHeight: 1 }}>{k.t}%</span>
          </React.Fragment>
        ))}

        <RefFooter top={892} />
      </motion.div>
    </div>
  )
}
