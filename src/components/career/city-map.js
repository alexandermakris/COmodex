// <city-map> — Leaflet street map, COMMODEX dark-gold theme. Ported from the
// design handoff; the global-Leaflet wait replaced with a package import.
// Imported once for its customElements.define side effect.
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

if (!customElements.get('city-map')) {
const CSS = `
.cmdx-city-map .leaflet-tile-pane { filter: invert(1) hue-rotate(195deg) brightness(0.62) contrast(1.05) saturate(0.28) sepia(0.22); }
.cmdx-city-map.leaflet-container { background: #0B0A09; font-family: Inter, sans-serif; outline: none; }
.cmdx-city-map .leaflet-control-attribution { background: rgba(11,10,9,0.75); color: #6E6B66; font-size: 9px; }
.cmdx-city-map .leaflet-control-attribution a { color: #8E8B86; }
.cmdx-city-map .leaflet-control-zoom a { background: #12100E; color: #C9A063; border: 1px solid #3A3226; border-radius: 0; }
.cmdx-city-map .leaflet-control-zoom a:hover { background: #1A1611; color: #E4C078; }
.cmdx-city-map .leaflet-bar { border: none; border-radius: 0; box-shadow: 0 2px 10px rgba(0,0,0,0.6); }
.cmdx-tip { background: rgba(11,10,9,0.88); border: 1px solid #3A3226; border-radius: 0; color: #B4B4B2;
  font: 600 10px Inter, sans-serif; letter-spacing: 0.14em; padding: 2px 7px; box-shadow: none; }
.cmdx-tip.cmdx-tip-elig { border-color: #5FA96B; color: #7DC489; }
.cmdx-tip::before { display: none; }`

class CityMap extends HTMLElement {
  connectedCallback() {
    if (this._init) return; this._init = true
    this.style.cssText = 'display:block;width:100%;height:100%;position:relative;'
    if (!document.getElementById('cmdx-city-css')) {
      const s = document.createElement('style'); s.id = 'cmdx-city-css'; s.textContent = CSS
      document.head.appendChild(s)
    }
    const div = document.createElement('div')
    div.style.cssText = 'position:absolute;inset:0;'
    this.appendChild(div)
    this._map = L.map(div, { zoomControl: true, attributionControl: true, zoomSnap: 0.25 })
    this._map.getContainer().classList.add('cmdx-city-map')
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors', maxZoom: 18
    }).addTo(this._map)
    this._layer = L.layerGroup().addTo(this._map)
    // Held so disconnectedCallback can release it (see below).
    this._ro = new ResizeObserver(() => {
      if (!this._map) return
      this._map.invalidateSize()
      const el = this._map.getContainer()
      if (this._needsFit && this._pts && this._pts.length && el.clientWidth && el.clientHeight) {
        this._needsFit = false
        this._map.fitBounds(L.latLngBounds(this._pts).pad(0.25))
      }
    })
    this._ro.observe(this)
    if (this._pending) { this.update(this._pending); this._pending = null }
    this.dispatchEvent(new CustomEvent('ready'))
  }
  // update({ city, offices: [{id,shortName,lat,lon,stars,exact,eligible,colour,label,selected}] })
  update(data) {
    if (!this._map) { this._pending = data; return }
    this._layer.clearLayers()
    const pts = []
    ;(data.offices || []).forEach(o => {
      if (o.lat == null) return
      pts.push([o.lat, o.lon])
      const ring = o.selected ? '#EDE8DE' : o.eligible ? '#5FA96B' : o.colour
      const m = L.circleMarker([o.lat, o.lon], {
        radius: o.stars >= 5 ? 9 : o.stars >= 4 ? 7.5 : 6,
        color: ring, weight: 2, dashArray: o.exact ? null : '3 3',
        fillColor: o.selected ? o.colour : '#0B0A09', fillOpacity: 0.9
      })
      if (o.label) m.bindTooltip(o.label, {
        permanent: true, direction: 'right', offset: [10, 0],
        className: 'cmdx-tip' + (o.eligible ? ' cmdx-tip-elig' : '')
      })
      else m.bindTooltip(o.shortName.toUpperCase(), { direction: 'right', offset: [10, 0], className: 'cmdx-tip' })
      m.on('click', () => this.dispatchEvent(new CustomEvent('pick', { detail: { id: o.id } })))
      this._layer.addLayer(m)
    })
    if (data.city !== this._city && pts.length) {
      this._city = data.city
      this._pts = pts
      const el = this._map.getContainer()
      if (el.clientWidth && el.clientHeight) {
        this._map.invalidateSize()
        this._map.fitBounds(L.latLngBounds(pts).pad(0.25))
        this._needsFit = false
      } else this._needsFit = true // container hidden — refit when ResizeObserver sees real size
    }
  }
  focusOn(lat, lon) { if (this._map && lat != null) this._map.panTo([lat, lon]) }

  // This element had no teardown at all. Leaflet's default trackResize option
  // registers a window resize listener that only map.remove() unregisters, so
  // every abandoned map — its tiles, layers and DOM — stayed reachable from
  // window for the rest of the session, and each visit to THE STREET added
  // another. market-chart.js in this folder already models the lifecycle
  // correctly; this now matches it.
  disconnectedCallback() {
    try { this._ro?.disconnect() } catch {}
    this._ro = null
    try { this._map?.remove() } catch {}
    this._map = null
    this._layer = null
    this._pts = null
    this._pending = null
  }
}
customElements.define('city-map', CityMap)
}
