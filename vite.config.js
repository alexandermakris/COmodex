import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    rollupOptions: {
      output: {
        // Split stable third-party libraries into their own chunks so
        // browsers cache them across deploys instead of re-downloading them
        // every time app code changes. Doesn't shrink the entry bundle by
        // itself (most of its size is the game's own engine/data graph,
        // pulled in eagerly by store.jsx) but improves repeat-visit load
        // time and keeps app-code diffs from invalidating vendor code.
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-charts': ['recharts'],
        },
      },
    },
  },
})
