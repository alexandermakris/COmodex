import { useState } from 'react'
import { useStore } from '../state/store.jsx'

const COMMODITIES = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']

const COMMODITY_LABELS = {
  CRUDE:  'Crude',
  NATGAS: 'NatGas',
  GOLD:   'Gold',
  COPPER: 'Copper',
  WHEAT:  'Wheat',
}

const COMMODITY_COLORS = {
  CRUDE:  '#FC8181',
  NATGAS: '#63B3ED',
  GOLD:   '#EEB765',
  COPPER: '#F6AD55',
  WHEAT:  '#9AE6B4',
}

const MAX_ALERTS = 5

export default function PriceAlertPanel() {
  const { state, dispatch } = useStore()

  const alerts    = state?.priceAlerts || []
  const prices    = state?.prices      || {}
  const dayIndex  = state?.dayIndex    ?? 0

  const [formOpen,    setFormOpen]    = useState(false)
  const [selCommodity, setSelCommodity] = useState('CRUDE')
  const [direction,   setDirection]   = useState('above')
  const [priceInput,  setPriceInput]  = useState('')

  const activeAlerts    = alerts.filter(a => !a.triggered)
  const atLimit         = activeAlerts.length >= MAX_ALERTS
  const isEmpty         = alerts.length === 0

  function openForm() {
    const defaultPrice = prices[selCommodity] ?? ''
    setPriceInput(String(defaultPrice))
    setFormOpen(true)
  }

  function handleCommoditySelect(id) {
    setSelCommodity(id)
    setPriceInput(String(prices[id] ?? ''))
  }

  function handleSetAlert() {
    const parsed = parseFloat(priceInput)
    if (isNaN(parsed) || parsed <= 0) return
    dispatch({
      type:        'ADD_PRICE_ALERT',
      commodity:   selCommodity,
      targetPrice: parsed,
      direction,
      setDay:      dayIndex,
    })
    setFormOpen(false)
    setPriceInput('')
  }

  function handleRemove(id) {
    dispatch({ type: 'REMOVE_PRICE_ALERT', id })
  }

  return (
    <div className="card p-3 flex flex-col gap-2">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-text-primary">Price Alerts</div>
        {!formOpen && !atLimit && (
          <button
            onClick={openForm}
            className="text-xs text-accent hover:text-accent-light transition-colors"
          >
            + Add alert
          </button>
        )}
        {!formOpen && atLimit && (
          <span className="text-xs text-text-secondary">Max 5 alerts</span>
        )}
      </div>

      {/* Alert list */}
      {alerts.length > 0 && (
        <div className="flex flex-col gap-1">
          {alerts.map(alert => (
            <div
              key={alert.id}
              className="flex items-center gap-2 py-1 px-1.5 rounded bg-bg-secondary"
            >
              {/* Commodity dot + name */}
              <span
                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: COMMODITY_COLORS[alert.commodity] }}
              />
              <span className="text-xs font-medium text-text-primary w-12 flex-shrink-0">
                {COMMODITY_LABELS[alert.commodity] ?? alert.commodity}
              </span>

              {/* Direction */}
              <span className="text-xs text-text-secondary flex-shrink-0">
                {alert.direction === 'above' ? '≥' : '≤'}
              </span>

              {/* Target price */}
              <span className="text-xs font-mono text-text-primary flex-shrink-0">
                ${Number(alert.targetPrice).toFixed(2)}
              </span>

              {/* Status */}
              <span className="flex-1" />
              {alert.triggered ? (
                <span className="text-xs font-semibold" style={{ color: '#68D391' }}>
                  ✓ Hit
                </span>
              ) : (
                <span className="text-xs text-text-secondary">Active</span>
              )}

              {/* Remove */}
              <button
                onClick={() => handleRemove(alert.id)}
                className="text-text-secondary hover:text-red-400 transition-colors text-xs ml-1"
                aria-label="Remove alert"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {isEmpty && !formOpen && (
        <p className="text-xs text-text-secondary italic">
          No alerts set. Add one to get notified when price hits your level.
        </p>
      )}

      {/* New alert form */}
      {formOpen && (
        <div className="flex flex-col gap-2 border border-border rounded p-2 bg-bg-secondary">
          {/* Commodity selector */}
          <div>
            <div className="text-[10px] text-text-secondary mb-1 uppercase tracking-wide">Commodity</div>
            <div className="flex flex-wrap gap-1">
              {COMMODITIES.map(id => (
                <button
                  key={id}
                  onClick={() => handleCommoditySelect(id)}
                  className="px-2 py-0.5 rounded text-xs font-medium transition-colors"
                  style={
                    selCommodity === id
                      ? { backgroundColor: COMMODITY_COLORS[id] + '33', color: COMMODITY_COLORS[id], border: `1px solid ${COMMODITY_COLORS[id]}` }
                      : { backgroundColor: 'transparent', color: '#A6A5A9', border: '1px solid #282D33' }
                  }
                >
                  {COMMODITY_LABELS[id]}
                </button>
              ))}
            </div>
          </div>

          {/* Direction toggle */}
          <div>
            <div className="text-[10px] text-text-secondary mb-1 uppercase tracking-wide">Direction</div>
            <div className="flex gap-1">
              {['above', 'below'].map(d => (
                <button
                  key={d}
                  onClick={() => setDirection(d)}
                  className={`px-3 py-0.5 rounded text-xs font-medium transition-colors ${
                    direction === d
                      ? 'bg-accent text-white'
                      : 'bg-bg-tertiary text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {d === 'above' ? 'Above' : 'Below'}
                </button>
              ))}
            </div>
          </div>

          {/* Price input */}
          <div>
            <div className="text-[10px] text-text-secondary mb-1 uppercase tracking-wide">Target price</div>
            <input
              type="number"
              min="0"
              step="0.01"
              value={priceInput}
              onChange={e => setPriceInput(e.target.value)}
              className="w-full bg-bg-primary border border-border rounded px-2 py-1 text-xs font-mono text-text-primary focus:outline-none focus:border-accent"
              placeholder="0.00"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleSetAlert}
              disabled={!priceInput || isNaN(parseFloat(priceInput))}
              className="flex-1 py-1 rounded text-xs font-semibold bg-accent hover:bg-accent-light disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
            >
              Set alert
            </button>
            <button
              onClick={() => setFormOpen(false)}
              className="px-3 py-1 rounded text-xs text-text-secondary hover:text-text-primary transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
