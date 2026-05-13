import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function PWAUpdateBanner() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const handler = () => setShow(true)
    document.addEventListener('swUpdate', handler)
    return () => document.removeEventListener('swUpdate', handler)
  }, [])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          className="fixed top-0 left-0 right-0 z-[200] bg-gold text-black px-4 py-2 flex items-center justify-between text-data"
        >
          <span className="font-semibold">A new version of COmodex is available.</span>
          <div className="flex gap-2">
            <button
              onClick={() => window.location.reload()}
              className="bg-black text-white px-3 py-1 rounded text-micro font-semibold"
            >
              Update now
            </button>
            <button onClick={() => setShow(false)} className="text-micro opacity-70">Later</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
