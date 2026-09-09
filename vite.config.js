import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: Number(process.env.PORT) || 5173 },
  // Pre-bundle every runtime dep up front. Without this, Vite discovers
  // deps lazily through the route-level dynamic imports and re-optimizes
  // mid-session — invalidating already-served module URLs, which surfaces
  // as 504 "Outdated Optimize Dep" / "Failed to fetch dynamically
  // imported module" on lazy routes (seen repeatedly on DailyLoop).
  optimizeDeps: {
    include: [
      '@supabase/supabase-js', 'd3-geo', 'framer-motion', 'react',
      'react-dom', 'topojson-client',
      // The lazy world/city routes discover these mid-session otherwise —
      // the exact 504 this list exists to prevent (leaflet bit us on the
      // CityPage restoration; three rides globe-view the same way).
      'leaflet', 'three',
      'three/examples/jsm/controls/OrbitControls.js',
    ],
  },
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
