// <globe-view> — three.js 3D trade globe + 2D equirectangular fallback,
// COMMODEX warm theme. Ported from the design handoff; esm.sh dynamic imports
// replaced with package imports, world atlas vendored into public/world/.
// Imported once for its customElements.define side effect.
//
// W1 restoration (delete fake systems, keep the world): this component is
// data-agnostic — it renders whatever setData() provides and nothing more.
// The old fake inputs (congestion, rivalCounts, routePnl) are simply no
// longer passed, so those layers never draw. The port ring slot was
// repurposed: `rings[portId] = { frac, color }` now renders the firm's
// CONFIDENCE in what it knows about a node — full bright ring = fresh
// high-confidence intel, faint sliver = stale guesswork.
import * as THREE_NS from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import * as topo from 'topojson-client'
import * as d3 from 'd3-geo'

if (!customElements.get('globe-view')) {
const GROUND = '#0B0A09', LAND = '#1A1611', LANDLINE = '#2E2820', GRAT = 'rgba(201,160,99,0.07)'

class GlobeView extends HTMLElement {
  constructor() {
    super()
    this._filter = 'all'; this._mode = '3d'; this._chokes = true; this._auto = true; this._showVessels = true
    this._heat = false; this._rivalsOn = false; this._disruptions = new Set(); this._replayDay = null; this._pnl = {}
    this._ports = []; this._routes = []; this._chokeSprites = []
    this._pan = { x: 0, y: 0, k: 1 }
  }
  connectedCallback() {
    if (this._init) return; this._init = true
    this.style.cssText = 'display:block;width:100%;height:100%;position:relative;overflow:hidden;cursor:grab;'
    this._c2 = document.createElement('canvas')
    this._c2.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:none;'
    this.appendChild(this._c2)
    if (this._data) this._boot()
  }
  setData(d) { this._data = d; if (this._init && !this._booting) this._boot() }
  setFilter(f) { this._filter = f; this._applyFilter(); if (this._mode === '2d') this._draw2d() }
  setMode(m) {
    this._mode = m
    if (this._cv3) this._cv3.style.display = m === '3d' ? 'block' : 'none'
    if (this._c2) this._c2.style.display = m === '2d' ? 'block' : 'none'
    if (m === '2d') this._draw2d()
  }
  setAutoRotate(v) { this._auto = v; if (this._controls) this._controls.autoRotate = v }
  setChokepoints(v) { this._chokes = v; if (this._chokeGroup) this._chokeGroup.visible = v; if (this._mode === '2d') this._draw2d() }
  setVessels(v) { this._showVessels = v; this._applyFilter() }
  setHeat(v) { this._heat = v; this._restyleRoutes(); if (this._mode === '2d') this._draw2d() }
  setRivals(v) { this._rivalsOn = v; this._applyFilter(); if (this._mode === '2d') this._draw2d() }
  setDisruptions(ids) { this._disruptions = new Set(ids); this._restyleRoutes(); if (this._mode === '2d') this._draw2d() }
  setReplay(day) { this._replayDay = day; if (this._controls) this._controls.autoRotate = day == null && this._auto }
  flyTo(lat, lon) {
    if (!this._camera) return
    const d = this._camera.position.length()
    this._fly = { from: this._camera.position.clone(), to: this._v3(lat, lon, 1).normalize().multiplyScalar(d), t0: performance.now() / 1000 }
    this._controls.autoRotate = false
  }
  _isDisrupted(chokes) { return !!chokes && chokes.some(c => this._disruptions.has(c)) }
  _heatColour(p) {
    if (p == null || p === 0) return '#6E6B66'
    const t = Math.max(-3, Math.min(9, p))
    return t < 0 ? `hsl(6, 72%, ${Math.round(52 + t * 5)}%)` : `hsl(${Math.round(42 + t * 11)}, 58%, 50%)`
  }
  _routeColour(r) {
    if (this._isDisrupted(r.chokepoints)) return '#D9403D'
    if (this._heat) return this._heatColour(this._pnl[r.id])
    return this._data.commodities[r.commodities[0]]?.colour || '#C9A063'
  }
  _restyleRoutes() {
    if (!this._routeGroup) return
    this._routeGroup.children.forEach(l => {
      const r = this._routeById[l.userData.id]
      l.material.color.set(this._routeColour(r))
      l.material.opacity = this._isDisrupted(r.chokepoints) ? 0.9 : 0.6
    })
  }

  async _boot() {
    this._booting = true
    const THREE = THREE_NS
    this._THREE = THREE
    const world = await (await fetch('/world/countries-110m.json')).json()
    // ---- equirectangular texture canvas (shared with 2D mode) ----
    const tc = document.createElement('canvas'); tc.width = 2048; tc.height = 1024
    const tx = tc.getContext('2d')
    const proj = d3.geoEquirectangular().scale(2048 / (2 * Math.PI)).translate([1024, 512])
    const path = d3.geoPath(proj, tx)
    tx.fillStyle = '#0E0C0A'; tx.fillRect(0, 0, 2048, 1024)
    tx.beginPath(); path(d3.geoGraticule().step([15, 15])()); tx.strokeStyle = GRAT; tx.lineWidth = 1; tx.stroke()
    const countries = topo.feature(world, world.objects.countries)
    tx.beginPath(); path(countries); tx.fillStyle = LAND; tx.fill()
    tx.beginPath(); path(topo.mesh(world, world.objects.countries)); tx.strokeStyle = LANDLINE; tx.lineWidth = 1.1; tx.stroke()
    this._texCanvas = tc

    // ---- three scene ----
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(2, devicePixelRatio))
    this._cv3 = renderer.domElement
    this._cv3.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;'
    this.insertBefore(this._cv3, this._c2)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
    camera.position.set(0.6, 0.7, 2.9)
    const controls = new OrbitControls(camera, this._cv3)
    controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08
    controls.minDistance = 1.7; controls.maxDistance = 5; controls.rotateSpeed = 0.55
    controls.autoRotate = this._auto; controls.autoRotateSpeed = 0.35
    this._controls = controls
    this._camera = camera

    const tex = new THREE.CanvasTexture(tc)
    tex.colorSpace = THREE.SRGBColorSpace
    const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), new THREE.MeshBasicMaterial({ map: tex }))
    scene.add(globe)
    // fresnel gold atmosphere
    const atm = new THREE.Mesh(new THREE.SphereGeometry(1.08, 64, 64), new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vN; void main(){ float i = pow(0.62 - dot(vN, vec3(0.0,0.0,1.0)), 4.0); gl_FragColor = vec4(0.79, 0.63, 0.39, 1.0) * i; }'
    }))
    scene.add(atm)

    const v3 = (lat, lon, r) => {
      const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180
      return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th))
    }
    this._v3 = v3

    // ---- routes: great-circle arcs ----
    const D = this._data
    this._routeById = Object.fromEntries(D.routes.map(r => [r.id, r]))
    this._pnl = D.routePnl || {}
    this._routeGroup = new THREE.Group(); scene.add(this._routeGroup)
    D.routes.forEach(r => {
      const a = D.portById[r.from], b = D.portById[r.to]
      const va = v3(a.lat, a.lon, 1), vb = v3(b.lat, b.lon, 1)
      const ang = va.angleTo(vb), lift = 0.06 + 0.09 * Math.min(1, ang / 2)
      const pts = []
      for (let i = 0; i <= 72; i++) {
        const t = i / 72
        const p = new THREE.Vector3()
          .addScaledVector(va, Math.sin((1 - t) * ang) / Math.sin(ang))
          .addScaledVector(vb, Math.sin(t * ang) / Math.sin(ang))
        p.normalize().multiplyScalar(1 + lift * Math.sin(Math.PI * t))
        pts.push(p)
      }
      const colour = D.commodities[r.commodities[0]]?.colour || '#C9A063'
      const geo = new THREE.BufferGeometry().setFromPoints(pts)
      const line = new THREE.Line(geo, new THREE.LineDashedMaterial({
        color: colour, dashSize: 0.028, gapSize: 0.022, transparent: true, opacity: 0.6
      }))
      line.computeLineDistances()
      line.userData = { kind: 'route', id: r.id, commodities: r.commodities, pts }
      this._routeGroup.add(line)
    })

    // ---- live vessel traffic ----
    this._vesselGroup = new THREE.Group(); scene.add(this._vesselGroup)
    const dotTex = {}
    const dotSprite = (colour) => {
      if (!dotTex[colour]) {
        const cv = document.createElement('canvas'); cv.width = cv.height = 32
        const c = cv.getContext('2d')
        const g = c.createRadialGradient(16, 16, 0, 16, 16, 16)
        g.addColorStop(0, '#FFF7E8'); g.addColorStop(0.3, colour); g.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = g; c.fillRect(0, 0, 32, 32)
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; dotTex[colour] = t
      }
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex[colour], transparent: true, depthWrite: false }))
      s.scale.set(0.034, 0.034, 1); return s
    }
    D.routes.forEach(r => {
      const n = Math.min(D.fleetCounts?.[r.id] || 0, 5); if (!n) return
      const line = this._routeGroup.children.find(l => l.userData.id === r.id)
      const colour = D.commodities[r.commodities[0]]?.colour || '#C9A063'
      for (let i = 0; i < n; i++) {
        const s = dotSprite(colour)
        s.userData = { pts: line.userData.pts, phase: i / n, p: i / n, speed: 0.014 + 0.009 * (i % 3), commodities: r.commodities, chokepoints: r.chokepoints || [] }
        this._vesselGroup.add(s)
      }
    })

    // ---- rival fleets (ghost traffic) ----
    this._rivalGroup = new THREE.Group(); scene.add(this._rivalGroup)
    D.routes.forEach(r => {
      const n = Math.min(D.rivalCounts?.[r.id] || 0, 4); if (!n) return
      const line = this._routeGroup.children.find(l => l.userData.id === r.id)
      for (let i = 0; i < n; i++) {
        const s = dotSprite('#8E8B86')
        s.material.opacity = 0.55; s.scale.set(0.024, 0.024, 1)
        s.userData = { pts: line.userData.pts, phase: (i + 0.5) / n, p: (i + 0.5) / n, speed: 0.011 + 0.007 * (i % 2), commodities: r.commodities, chokepoints: r.chokepoints || [] }
        this._rivalGroup.add(s)
      }
    })

    // ---- the player's own cargo: one bright marker, hers alone ----
    this._playerGroup = new THREE.Group(); scene.add(this._playerGroup)
    ;(D.playerVessels || []).forEach(pv => {
      const line = this._routeGroup.children.find(l => l.userData.id === pv.routeId)
      if (!line) return
      const pts = line.userData.pts
      const i = Math.min(pts.length - 1, Math.floor(pv.frac * (pts.length - 1)))
      const s = dotSprite('#E4C078')
      s.scale.set(0.055, 0.055, 1)
      s.position.copy(pts[i])
      this._playerGroup.add(s)
      const lb = this._labelSprite(pv.label, '#E4C078', false)
      lb.scale.multiplyScalar(0.82)
      lb.position.copy(pts[i].clone().multiplyScalar(1.03))
      this._playerGroup.add(lb)
    })

    // ---- port sprites ----
    this._portGroup = new THREE.Group(); scene.add(this._portGroup)
    D.ports.forEach(p => {
      const colour = D.commodities[p.commodities[0]]?.colour || '#C9A063'
      const sp = this._labelSprite(p.name.toUpperCase(), colour, false, D.rings?.[p.id])
      sp.position.copy(v3(p.lat, p.lon, 1.008))
      sp.userData = { kind: 'port', id: p.id, commodities: p.commodities }
      this._portGroup.add(sp)
    })

    // ---- chokepoints ----
    this._chokeGroup = new THREE.Group(); scene.add(this._chokeGroup)
    D.chokepoints.forEach(c => {
      const sp = this._labelSprite(c.name.toUpperCase(), '#D9A85C', true)
      sp.position.copy(v3(c.lat, c.lon, 1.006))
      sp.userData = { kind: 'choke', id: c.id, sx: sp.scale.x, sy: sp.scale.y }
      this._chokeGroup.add(sp)
    })
    this._chokeGroup.visible = this._chokes

    // ---- event pins ----
    this._eventGroup = new THREE.Group(); scene.add(this._eventGroup)
    ;(D.events || []).forEach(ev => {
      const sp = this._pinSprite()
      sp.position.copy(v3(ev.lat, ev.lon, 1.045))
      sp.userData = { kind: 'event', id: ev.id }
      this._eventGroup.add(sp)
    })

    // ---- sizing ----
    const size = () => {
      const w = this.clientWidth || 800, h = this.clientHeight || 600
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
      this._c2.width = w * 2; this._c2.height = h * 2
      if (this._mode === '2d') this._draw2d()
    }
    // Held so disconnectedCallback can release them. Anonymous, these outlived
    // every visit: the observer kept this element reachable and the renderer
    // kept a live WebGL context, so after ~8-16 trips to GLOBAL INTEL the
    // browser evicted the oldest context and the globe rendered black.
    this._ro = new ResizeObserver(size); this._ro.observe(this); size()
    this._renderer = renderer
    this._scene = scene
    this._controls = controls

    // ---- picking ----
    const ray = new THREE.Raycaster(); ray.params.Line.threshold = 0.03
    let down = null
    this.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; this.style.cursor = 'grabbing' })
    this.addEventListener('pointerup', e => {
      this.style.cursor = 'grab'
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) { down = null; return }
      down = null
      controls.autoRotate = false
      if (this._mode === '2d') return this._pick2d(e)
      const rect = this.getBoundingClientRect()
      const m = new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      ray.setFromCamera(m, camera)
      const hits = ray.intersectObjects([...this._eventGroup.children, ...this._portGroup.children, ...this._chokeGroup.children, ...this._routeGroup.children], false)
        .filter(h => h.object.visible && (h.object.userData.kind !== 'choke' || this._chokeGroup.visible))
      const prio = { event: 0, port: 1, choke: 2, route: 3 }
      hits.sort((a, b) => prio[a.object.userData.kind] - prio[b.object.userData.kind])
      if (hits[0]) this.dispatchEvent(new CustomEvent('pick', { detail: { kind: hits[0].object.userData.kind, id: hits[0].object.userData.id } }))
    })
    // resume slow rotation after idle
    this.addEventListener('pointerup', () => {
      clearTimeout(this._idleT)
      this._idleT = setTimeout(() => { if (this._auto) controls.autoRotate = true }, 8000)
    })

    let last = performance.now() / 1000
    const loop = () => {
      // Set by disconnectedCallback. Checked before scheduling the next frame
      // so an async _boot() that finishes after the element was removed cannot
      // start (or continue) animating a scene nobody is looking at.
      if (this._dead) return
      this._raf = requestAnimationFrame(loop)
      const now = performance.now() / 1000, dt = Math.min(0.1, now - last); last = now
      const frozen = this._replayDay != null
      const move = s => {
        const u = s.userData
        if (frozen) u.p = ((this._replayDay * 6) * u.speed + u.phase) % 1
        else u.p = (u.p + dt * u.speed * (this._isDisrupted(u.chokepoints) ? 0.3 : 1)) % 1
        const fi = u.p * (u.pts.length - 1), i0 = Math.floor(fi)
        s.position.lerpVectors(u.pts[i0], u.pts[Math.min(u.pts.length - 1, i0 + 1)], fi - i0)
      }
      this._vesselGroup.children.forEach(move)
      this._rivalGroup.children.forEach(move)
      this._chokeGroup.children.forEach(c => {
        const dis = this._disruptions.has(c.userData.id)
        c.material.color.set(dis ? '#FF7A6E' : '#FFFFFF')
        const k = dis ? 1 + 0.14 * Math.sin(now * 6) : 1
        c.scale.set(c.userData.sx * k, c.userData.sy * k, 1)
      })
      if (this._fly) {
        const k = Math.min(1, (now - this._fly.t0) / 0.9), e = 1 - Math.pow(1 - k, 3)
        const p = this._fly.from.clone().lerp(this._fly.to, e).setLength(
          this._fly.from.length() + (this._fly.to.length() - this._fly.from.length()) * e)
        camera.position.copy(p)
        if (k >= 1) this._fly = null
      }
      if (this._mode === '2d') this._draw2d(now)
      controls.update(); renderer.render(scene, camera)
    }
    loop()
    this._applyFilter()
    this.setMode(this._mode)
    this.dispatchEvent(new CustomEvent('ready'))
  }

  _labelSprite(text, colour, diamond, ring) {
    const T = this._THREE
    const cv = document.createElement('canvas'); const ctx = cv.getContext('2d')
    ctx.font = '600 24px Inter, sans-serif'
    try { ctx.letterSpacing = '4px' } catch (e) {}
    const tw = ctx.measureText(text).width
    cv.width = Math.ceil(52 + tw + 16); cv.height = 64
    const c2 = cv.getContext('2d')
    try { c2.letterSpacing = '4px' } catch (e) {}
    c2.font = '600 24px Inter, sans-serif'; c2.textBaseline = 'middle'
    if (diamond) {
      c2.save(); c2.translate(24, 32); c2.rotate(Math.PI / 4)
      c2.strokeStyle = colour; c2.lineWidth = 3; c2.strokeRect(-7, -7, 14, 14); c2.restore()
      c2.fillStyle = 'rgba(217,168,92,0.85)'
    } else {
      c2.strokeStyle = colour; c2.lineWidth = 3.5
      c2.beginPath(); c2.arc(24, 32, 11, 0, Math.PI * 2); c2.stroke()
      c2.fillStyle = colour; c2.beginPath(); c2.arc(24, 32, 4, 0, Math.PI * 2); c2.fill()
      if (ring != null) {
        c2.strokeStyle = 'rgba(74,60,42,0.9)'; c2.lineWidth = 3
        c2.beginPath(); c2.arc(24, 32, 17, 0, Math.PI * 2); c2.stroke()
        c2.strokeStyle = ring.color || '#E4C078'
        c2.beginPath(); c2.arc(24, 32, 17, -Math.PI / 2, -Math.PI / 2 + (ring.frac || 0) * Math.PI * 2); c2.stroke()
      }
      c2.fillStyle = '#B4B4B2'
    }
    c2.font = '600 24px Inter, sans-serif'
    c2.fillText(text, 48, 33)
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true }))
    const h = diamond ? 0.052 : 0.06
    sp.scale.set(h * cv.width / cv.height, h, 1)
    sp.center.set(24 / cv.width, 0.5)
    return sp
  }

  _pinSprite() {
    const T = this._THREE
    const cv = document.createElement('canvas'); cv.width = cv.height = 48
    const c = cv.getContext('2d')
    c.save(); c.translate(24, 24); c.rotate(Math.PI / 4)
    c.fillStyle = '#E4C078'; c.fillRect(-11, -11, 22, 22); c.restore()
    c.fillStyle = '#0B0A09'; c.font = '700 26px Inter, sans-serif'
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 24, 26)
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }))
    sp.scale.set(0.05, 0.05, 1)
    return sp
  }

  _visible(commodities) { return this._filter === 'all' || commodities.includes(this._filter) }
  _applyFilter() {
    if (!this._portGroup) return
    this._portGroup.children.forEach(s => s.visible = this._visible(s.userData.commodities))
    this._routeGroup.children.forEach(l => l.visible = this._visible(l.userData.commodities))
    if (this._vesselGroup) this._vesselGroup.children.forEach(s => s.visible = this._showVessels && this._visible(s.userData.commodities))
    if (this._rivalGroup) this._rivalGroup.children.forEach(s => s.visible = this._rivalsOn && this._visible(s.userData.commodities))
  }

  // ---------- 2D mode ----------
  _map2d() {
    const w = this._c2.width, h = this._c2.height
    const mw = Math.min(w, h * 2), mh = mw / 2
    const ox = (w - mw) / 2, oy = (h - mh) / 2
    return { w, h, mw, mh, ox, oy, pt: (lat, lon) => [ox + (lon + 180) / 360 * mw, oy + (90 - lat) / 180 * mh] }
  }
  _draw2d(t) {
    if (!this._texCanvas || !this._c2.width) return
    const D = this._data, ctx = this._c2.getContext('2d'), m = this._map2d()
    const now = this._replayDay != null ? this._replayDay * 6 : (t ?? performance.now() / 1000)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = GROUND; ctx.fillRect(0, 0, m.w, m.h)
    ctx.drawImage(this._texCanvas, m.ox, m.oy, m.mw, m.mh)
    D.routes.forEach(r => {
      if (!this._visible(r.commodities)) return
      const a = D.portById[r.from], b = D.portById[r.to]
      const [x1, y1] = m.pt(a.lat, a.lon), [x2, y2] = m.pt(b.lat, b.lon)
      const dis = this._isDisrupted(r.chokepoints)
      ctx.strokeStyle = this._routeColour(r)
      ctx.globalAlpha = dis ? 0.85 : 0.5; ctx.lineWidth = dis ? 3.5 : 2.5; ctx.setLineDash([10, 8])
      ctx.beginPath(); ctx.moveTo(x1, y1)
      ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - Math.abs(x2 - x1) * 0.12, x2, y2); ctx.stroke()
      ctx.globalAlpha = 1; ctx.setLineDash([])
    })
    if (this._showVessels) {
      const tt = now
      D.routes.forEach(r => {
        if (!this._visible(r.commodities)) return
        const n = Math.min(D.fleetCounts?.[r.id] || 0, 5); if (!n) return
        const a = D.portById[r.from], b = D.portById[r.to]
        const [x1, y1] = m.pt(a.lat, a.lon), [x2, y2] = m.pt(b.lat, b.lon)
        const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.12
        ctx.fillStyle = this._routeColour(r)
        const sf = this._isDisrupted(r.chokepoints) ? 0.3 : 1
        for (let i = 0; i < n; i++) {
          const u = (tt * (0.014 + 0.009 * (i % 3)) * sf + i / n) % 1, v = 1 - u
          const px = v * v * x1 + 2 * v * u * cx + u * u * x2, py = v * v * y1 + 2 * v * u * cy + u * u * y2
          ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill()
        }
      })
    }
    if (this._rivalsOn) D.routes.forEach(r => {
      if (!this._visible(r.commodities)) return
      const n = Math.min(D.rivalCounts?.[r.id] || 0, 4); if (!n) return
      const a = D.portById[r.from], b = D.portById[r.to]
      const [x1, y1] = m.pt(a.lat, a.lon), [x2, y2] = m.pt(b.lat, b.lon)
      const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.12
      ctx.fillStyle = 'rgba(142,139,134,0.6)'
      const sf = this._isDisrupted(r.chokepoints) ? 0.3 : 1
      for (let i = 0; i < n; i++) {
        const u = (now * (0.011 + 0.007 * (i % 2)) * sf + (i + 0.5) / n) % 1, v = 1 - u
        ctx.beginPath(); ctx.arc(v * v * x1 + 2 * v * u * cx + u * u * x2, v * v * y1 + 2 * v * u * cy + u * u * y2, 3.5, 0, Math.PI * 2); ctx.fill()
      }
    })
    ;(D.playerVessels || []).forEach(pv => {
      const r = D.routes.find(x => x.id === pv.routeId); if (!r) return
      const a = D.portById[r.from], b = D.portById[r.to]
      const [x1, y1] = m.pt(a.lat, a.lon), [x2, y2] = m.pt(b.lat, b.lon)
      const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.12
      const u = pv.frac, v = 1 - u
      const px = v * v * x1 + 2 * v * u * cx + u * u * x2
      const py = v * v * y1 + 2 * v * u * cy + u * u * y2
      ctx.fillStyle = '#E4C078'
      ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#E4C078'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = '#E4C078'; ctx.font = '600 17px Inter, sans-serif'
      ctx.fillText(pv.label, px + 20, py + 1)
    })
    if (this._chokes) D.chokepoints.forEach(c => {
      const [x, y] = m.pt(c.lat, c.lon)
      const dis = this._disruptions.has(c.id)
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4)
      if (dis) { ctx.fillStyle = 'rgba(217,64,61,0.35)'; ctx.fillRect(-7, -7, 14, 14) }
      ctx.strokeStyle = dis ? '#D9403D' : '#D9A85C'; ctx.lineWidth = 2.5; ctx.strokeRect(-6, -6, 12, 12); ctx.restore()
    })
    ;(D.events || []).forEach(ev => {
      const [x, y] = m.pt(ev.lat, ev.lon)
      ctx.save(); ctx.translate(x, y - 14); ctx.rotate(Math.PI / 4)
      ctx.fillStyle = '#E4C078'; ctx.fillRect(-8, -8, 16, 16); ctx.restore()
      ctx.fillStyle = '#0B0A09'; ctx.font = '700 17px Inter, sans-serif'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x, y - 13)
      ctx.textAlign = 'left'
    })
    ctx.textBaseline = 'middle'; ctx.font = '600 19px Inter, sans-serif'
    D.ports.forEach(p => {
      if (!this._visible(p.commodities)) return
      const [x, y] = m.pt(p.lat, p.lon)
      const colour = D.commodities[p.commodities[0]]?.colour || '#C9A063'
      ctx.strokeStyle = colour; ctx.lineWidth = 3
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.stroke()
      const ring = D.rings?.[p.id]
      if (ring != null) {
        ctx.strokeStyle = 'rgba(74,60,42,0.9)'; ctx.lineWidth = 2.5
        ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = ring.color || '#E4C078'
        ctx.beginPath(); ctx.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + (ring.frac || 0) * Math.PI * 2); ctx.stroke()
      }
      ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#B4B4B2'; ctx.fillText(p.name.toUpperCase(), x + 22, y + 1)
    })
  }
  _pick2d(e) {
    const D = this._data, rect = this.getBoundingClientRect(), m = this._map2d()
    const x = (e.clientX - rect.left) * 2, y = (e.clientY - rect.top) * 2
    let best = null, bd = 24
    ;(D.events || []).forEach(ev => {
      const [px, py] = m.pt(ev.lat, ev.lon)
      if (Math.hypot(px - x, (py - 14) - y) < 24) best = { kind: 'event', id: ev.id }
    })
    if (!best) D.ports.forEach(p => {
      if (!this._visible(p.commodities)) return
      const [px, py] = m.pt(p.lat, p.lon)
      const d = Math.hypot(px - x, py - y)
      if (d < bd) { bd = d; best = { kind: 'port', id: p.id } }
    })
    if (!best && this._chokes) D.chokepoints.forEach(c => {
      const [px, py] = m.pt(c.lat, c.lon)
      if (Math.hypot(px - x, py - y) < 22) best = { kind: 'choke', id: c.id }
    })
    if (!best) {
      let rd = 14
      D.routes.forEach(r => {
        if (!this._visible(r.commodities)) return
        const a = D.portById[r.from], b = D.portById[r.to]
        const [x1, y1] = m.pt(a.lat, a.lon), [x2, y2] = m.pt(b.lat, b.lon)
        const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2
        const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L2))
        const d = Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1)))
        if (d < rd) { rd = d; best = { kind: 'route', id: r.id } }
      })
    }
    if (best) this.dispatchEvent(new CustomEvent('pick', { detail: best }))
  }
  // Full teardown. This used to cancel the animation frame and nothing else,
  // which left a WebGL context, the scene graph, every route/sprite texture,
  // the OrbitControls listeners and the ResizeObserver alive per mount.
  //
  // `_dead` also closes a race: _boot() is async (it awaits the countries
  // topojson), so leaving the route before that fetch resolves used to run
  // this teardown while _raf was still undefined and then start loop() anyway
  // — a permanent 60fps render of a detached scene. loop() now checks the flag.
  disconnectedCallback() {
    this._dead = true
    cancelAnimationFrame(this._raf)
    this._raf = null
    try { this._ro?.disconnect() } catch {}
    this._ro = null
    try { this._controls?.dispose() } catch {}
    this._controls = null
    try {
      this._scene?.traverse(o => {
        o.geometry?.dispose?.()
        const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : [])
        for (const m of mats) {
          for (const k of ['map', 'alphaMap', 'envMap']) m[k]?.dispose?.()
          m.dispose?.()
        }
      })
    } catch {}
    this._scene = null
    try {
      this._renderer?.dispose?.()
      // Without this the context can sit in the driver until GC gets round to
      // it, which is exactly how the 8-16-visit ceiling was reached.
      this._renderer?.forceContextLoss?.()
    } catch {}
    this._renderer = null
  }
}
customElements.define('globe-view', GlobeView)
}
