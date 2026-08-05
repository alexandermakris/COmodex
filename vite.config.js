import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: Number(process.env.PORT) || 5173 },
  build: {
    rollupOptions: {
      output: {
        // Split stable third-party libraries into their own chunks so
        // browsers cache them across deploys instead of re-downloading them
        // every time app code changes. Doesn't shrink the entry bundle by
        // itself (most of its size is the game's own engine/data graph,
        // pulled in eagerly by store.jsx) but improves repeat-visit load
        // time and keeps app-code diffs from invalidating vendor code.
        // Function form, not the object form: with the object form React
        // ended up bundled inside vendor-motion (react/jsx-runtime wasn't
        // claimed, and the shared-dep graph let framer-motion's chunk absorb
        // it), leaving vendor-react a 73-byte re-export stub. Order matters —
        // framer/recharts first, so their own react-* named deps (react-smooth
        // etc.) don't get swept into vendor-react.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('framer-motion')) return 'vendor-motion'
          if (id.includes('recharts') || id.includes('/d3-') || id.includes('react-smooth')) return 'vendor-charts'
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) return 'vendor-react'
        },
      },
    },
  },
})
