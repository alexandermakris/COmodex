import React from 'react'
import { useStore } from '../state/store.jsx'

export default function PWAInstallPrompt() {
  const { state, dispatch } = useStore()
  if (state.pwaPromptShown || (state.daysPlayed || 0) < 3) return null

  const dismiss = () => dispatch({ type: 'MARK_PWA_PROMPT_SHOWN' })

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  const isAndroid = /Android/.test(navigator.userAgent)

  const instructions = isIOS
    ? "Tap the Share button in Safari, then 'Add to Home Screen'"
    : isAndroid
    ? "Tap the menu (\u22EE) in Chrome, then 'Add to Home Screen'"
    : "Click the install icon (\u2295) in your browser's address bar"

  return (
    <div className="card p-3 border border-[#C8A84B]/30 bg-[#1A1F2E] flex items-start gap-3">
      <span className="text-xl flex-none">📱</span>
      <div className="flex-1 min-w-0">
        <div className="text-data font-medium">Install COmodex on your device</div>
        <div className="text-micro text-text-secondary mt-0.5">{instructions} — no App Store needed.</div>
      </div>
      <button onClick={dismiss} className="text-micro text-text-secondary hover:text-text-primary flex-none">✕</button>
    </div>
  )
}
