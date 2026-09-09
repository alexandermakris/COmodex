// <market-chart> — canvas chart web component (candles + volume + MA +
// crosshair, or a curve line), COMMODEX theme. Ported verbatim from the
// trading-terminal handoff: it is framework-agnostic by design, so React
// mounts it with a ref and pushes data through setCandles/setLine.
//
// Two rules the handoff calls out and this file depends on: never set
// style.cssText on the element (it clobbers the explicit width/height the
// mount needs), and always pass w/h in opts so the first paint is
// synchronous — a canvas that mounts at 0x0 with only deferred retries
// never paints at all.
if (!customElements.get('market-chart')) {
const UP = '#5FA96B', DOWN = '#D9403D', GOLD = '#C9A063', BRIGHT = '#E4C078', MUTED = '#6E6B66', GRID = 'rgba(255,255,255,0.05)';
const MONO = 'JetBrains Mono, monospace';

class MarketChart extends HTMLElement {
  connectedCallback() {
    if (this._i) return; this._i = 1;
    // Set individually — cssText would clobber explicit width/height set on the mount.
    this.style.display = 'block';
    this.style.position = 'relative';
    this.style.overflow = 'hidden';
    if (!this.style.width) this.style.width = '100%';
    if (!this.style.height) this.style.height = '100%';
    this._cv = document.createElement('canvas');
    this._cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    this.appendChild(this._cv);
    new ResizeObserver(() => this._drawWhenSized()).observe(this);
    this._onVis = () => { if (!document.hidden) this._drawWhenSized(); };
    document.addEventListener('visibilitychange', this._onVis);
    this._cv.addEventListener('mousemove', e => {
      const r = this._cv.getBoundingClientRect();
      this._mx = e.clientX - r.left; this._my = e.clientY - r.top; this._draw();
    });
    this._cv.addEventListener('mouseleave', () => { this._mx = null; this._draw(); });
  }
  _drawWhenSized() {
    // First paint must be synchronous — deferred callbacks are suspended while the
    // document is hidden. Explicit px sizes on the mount make this branch always hit.
    if (this._size().w && this._size().h) { this._draw(); this._painted = true; return; }
    if (this._iv) return;
    this._iv = setInterval(() => {
      if (!this._data) return;
      if (this._size().w && this._size().h) {
        this._draw(); this._painted = true;
        clearInterval(this._iv); this._iv = null;
      }
    }, 150);
  }
  _size() {
    const o = this._opts || {};
    return { w: this.clientWidth || o.w || 0, h: this.clientHeight || o.h || 0 };
  }
  setCandles(candles, opts) { this._mode = 'c'; this._data = candles; this._opts = opts || {}; this._drawWhenSized(); }
  setLine(points, opts) { this._mode = 'l'; this._data = points; this._opts = opts || {}; this._drawWhenSized(); }
  disconnectedCallback() {
    clearInterval(this._iv); this._iv = null;
    if (this._onVis) document.removeEventListener('visibilitychange', this._onVis);
  }
  _fmt(v) {
    const d = this._opts.dec != null ? this._opts.dec : 2;
    return v >= 1000 ? v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : v.toFixed(d);
  }
  _draw() {
    const sz = this._size(), w = sz.w, h = sz.h;
    if (!w || !h || !this._data || !this._data.length) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    this._cv.width = w * dpr; this._cv.height = h * dpr;
    const x = this._cv.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, h);
    this._mode === 'c' ? this._candles(x, w, h) : this._line(x, w, h);
  }
  _candles(x, w, h) {
    const cs = this._data, o = this._opts;
    const padR = 62, padT = 26, padB = 22, volH = Math.round(h * 0.15);
    const cw = (w - padR - 10) / cs.length;
    let hi = -1e12, lo = 1e12, vmax = 0;
    cs.forEach(c => { hi = Math.max(hi, c.h); lo = Math.min(lo, c.l); vmax = Math.max(vmax, c.v); });
    const span = (hi - lo) || 1, ch = h - padT - volH - padB;
    const Y = v => padT + (hi - v) / span * ch;
    // Daily price-limit band + prior settlement (grains/softs)
    if (o.limitUp != null && o.limitDn != null) {
      const yU = Y(o.limitUp), yD = Y(o.limitDn);
      x.fillStyle = 'rgba(217,64,61,0.05)';
      x.fillRect(6, padT, w - padR - 6, Math.max(0, yU - padT));
      x.fillRect(6, yD, w - padR - 6, Math.max(0, padT + ch - yD));
      x.strokeStyle = 'rgba(217,64,61,0.45)'; x.setLineDash([2, 4]); x.lineWidth = 1;
      [yU, yD].forEach(y => { if (y > padT && y < padT + ch) { x.beginPath(); x.moveTo(6, y); x.lineTo(w - padR, y); x.stroke(); } });
      x.setLineDash([]);
      x.font = '9px ' + MONO; x.fillStyle = 'rgba(217,64,61,0.85)';
      if (yU > padT + 8) x.fillText('LIMIT UP', 10, yU - 4);
      if (yD < padT + ch - 4) x.fillText('LIMIT DOWN', 10, yD + 10);
    }
    if (o.settle != null) {
      const ys = Y(o.settle);
      if (ys > padT && ys < padT + ch) {
        x.strokeStyle = 'rgba(142,139,134,0.7)'; x.setLineDash([6, 3]); x.lineWidth = 1;
        x.beginPath(); x.moveTo(6, ys); x.lineTo(w - padR, ys); x.stroke(); x.setLineDash([]);
        x.font = '9px ' + MONO; x.fillStyle = '#8E8B86'; x.fillText('PRIOR SETTLE', 10, ys - 4);
      }
    }
    x.font = '10px ' + MONO;
    for (let i = 0; i <= 4; i++) {
      const v = hi - span * i / 4, y = Y(v);
      x.strokeStyle = GRID; x.beginPath(); x.moveTo(6, y); x.lineTo(w - padR, y); x.stroke();
      x.fillStyle = MUTED; x.textAlign = 'left'; x.fillText(this._fmt(v), w - padR + 8, y + 3);
    }
    (o.labels || []).forEach(l => {
      const cx = 10 + l.i * cw + cw / 2;
      x.fillStyle = MUTED; x.textAlign = 'center'; x.fillText(l.txt, cx, h - 8);
    });
    x.textAlign = 'left';
    cs.forEach((c, i) => {
      const cx = 10 + i * cw + cw / 2, up = c.c >= c.o;
      const col = up ? UP : DOWN;
      x.strokeStyle = col; x.lineWidth = 1;
      x.beginPath(); x.moveTo(cx, Y(c.h)); x.lineTo(cx, Y(c.l)); x.stroke();
      const bt = Y(Math.max(c.o, c.c)), bb = Y(Math.min(c.o, c.c));
      x.fillStyle = col;
      const bw = Math.max(2, cw * 0.6);
      x.fillRect(cx - bw / 2, bt, bw, Math.max(1, bb - bt));
      const vh = vmax ? c.v / vmax * (volH - 8) : 0;
      x.globalAlpha = 0.32; x.fillRect(cx - bw / 2, h - padB - vh, bw, vh); x.globalAlpha = 1;
    });
    const per = o.ma || 20;
    if (cs.length > per) {
      x.strokeStyle = GOLD; x.lineWidth = 1.3; x.beginPath();
      let st = false;
      for (let i = per - 1; i < cs.length; i++) {
        let s = 0; for (let j = i - per + 1; j <= i; j++) s += cs[j].c;
        const cx = 10 + i * cw + cw / 2, y = Y(s / per);
        st ? x.lineTo(cx, y) : (x.moveTo(cx, y), st = true);
      }
      x.stroke();
    }
    const last = cs[cs.length - 1].c, ly = Y(last);
    x.strokeStyle = BRIGHT; x.setLineDash([4, 4]); x.lineWidth = 1;
    x.beginPath(); x.moveTo(6, ly); x.lineTo(w - padR, ly); x.stroke(); x.setLineDash([]);
    const lt = this._fmt(last), tw = x.measureText(lt).width + 12;
    x.fillStyle = BRIGHT; x.fillRect(w - padR + 2, ly - 8, tw, 16);
    x.fillStyle = '#0B0A09'; x.font = '600 10px ' + MONO; x.fillText(lt, w - padR + 8, ly + 3);
    if (this._mx != null && this._mx > 6 && this._mx < w - padR) {
      const i = Math.max(0, Math.min(cs.length - 1, Math.floor((this._mx - 10) / cw)));
      const c = cs[i], cx = 10 + i * cw + cw / 2;
      x.strokeStyle = 'rgba(201,160,99,0.35)'; x.setLineDash([3, 3]);
      x.beginPath(); x.moveTo(cx, padT - 8); x.lineTo(cx, h - padB); x.stroke();
      if (this._my > padT && this._my < h - padB) {
        x.beginPath(); x.moveTo(6, this._my); x.lineTo(w - padR, this._my); x.stroke();
      }
      x.setLineDash([]);
      x.font = '10px ' + MONO;
      const up = c.c >= c.o, col = up ? UP : DOWN;
      let ox = 10;
      [['O', c.o], ['H', c.h], ['L', c.l], ['C', c.c]].forEach(([k, v]) => {
        x.fillStyle = MUTED; x.fillText(k, ox, 14); ox += 10;
        x.fillStyle = col; const s = this._fmt(v); x.fillText(s, ox, 14); ox += x.measureText(s).width + 12;
      });
      x.fillStyle = MUTED; x.fillText('VOL', ox, 14); ox += 26;
      x.fillStyle = '#B4B4B2'; x.fillText(Math.round(c.v).toLocaleString(), ox, 14);
    }
  }
  _line(x, w, h) {
    const pts = this._data, n = pts.length;
    let mn = 1e12, mx = -1e12;
    pts.forEach(p => { mn = Math.min(mn, p.value); mx = Math.max(mx, p.value); });
    const pad = (mx - mn) * 0.25 || 1; mn -= pad; mx += pad;
    const X = i => 26 + i / (n - 1) * (w - 52);
    const Y = v => 22 + (mx - v) / (mx - mn) * (h - 58);
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(201,160,99,0.14)'); g.addColorStop(1, 'rgba(201,160,99,0)');
    x.beginPath(); x.moveTo(X(0), h - 24);
    pts.forEach((p, i) => x.lineTo(X(i), Y(p.value)));
    x.lineTo(X(n - 1), h - 24); x.closePath(); x.fillStyle = g; x.fill();
    x.strokeStyle = GOLD; x.lineWidth = 1.5; x.beginPath();
    pts.forEach((p, i) => i ? x.lineTo(X(i), Y(p.value)) : x.moveTo(X(i), Y(p.value)));
    x.stroke();
    x.font = '9px ' + MONO; x.textAlign = 'center';
    const sparse = w < 250;
    pts.forEach((p, i) => {
      x.fillStyle = BRIGHT; x.beginPath(); x.arc(X(i), Y(p.value), 3, 0, Math.PI * 2); x.fill();
      if (!sparse || i === 0 || i === n - 1) {
        x.fillStyle = '#B4B4B2'; x.fillText(this._fmt(p.value), X(i), Y(p.value) - 8);
      }
      x.fillStyle = MUTED; x.fillText(p.label, X(i), h - 8);
    });
    x.textAlign = 'left';
  }
}
customElements.define('market-chart', MarketChart);
}
