export function fmtUSD(n, opts = {}) {
  const { sign = false, decimals = 2 } = opts
  if (n == null || isNaN(n)) return '—'
  const abs = Math.abs(n)
  const formatted = abs.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  if (sign) return (n >= 0 ? '+$' : '−$') + formatted
  return (n < 0 ? '−$' : '$') + formatted
}

export function fmtPct(n, opts = {}) {
  const { sign = true, decimals = 2 } = opts
  if (n == null || isNaN(n)) return '—'
  const v = (n * 100).toFixed(decimals)
  if (sign) return (n >= 0 ? '+' : '') + v + '%'
  return v + '%'
}
