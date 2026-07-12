import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    // three.js core is a single ~536 kB chunk (134 kB gzip) that cannot be
    // split further; it is already isolated below for parallel download and
    // long-term caching, so the 500 kB advisory is raised just past it.
    chunkSizeWarningLimit: 560,
    rolldownOptions: {
      output: {
        // Split the heavy vendors out of the app chunk: three (~600 kB min)
        // caches independently of site code and downloads in parallel.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'vendor', test: /node_modules[\\/](gsap|lenis)[\\/]/ },
          ],
        },
      },
    },
  },
})
