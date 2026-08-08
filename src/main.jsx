import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { AuthProvider } from './state/authContext.jsx'
import './index.css'

// Offline support is a production concern. In dev the service worker is
// poison: it caches Vite module URLs, and whenever the dev server restarts
// its network-failure fallback silently serves the STALE app from cache —
// which looks like "clicking a button brings back the old version".
// Register in prod; in dev, tear down any previously-registered worker and
// purge its caches so stale bundles can never resurface.
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // SW registration failed silently — app still works without it
      })
    })
  } else {
    navigator.serviceWorker.getRegistrations()
      .then(regs => regs.forEach(r => r.unregister()))
      .catch(() => {})
    if (window.caches?.keys) {
      caches.keys().then(keys => keys.forEach(k => caches.delete(k))).catch(() => {})
    }
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
)
