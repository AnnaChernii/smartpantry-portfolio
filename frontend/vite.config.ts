import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        assetFileNames: (asset) =>
          asset.names.includes('logo.png')
            ? 'assets/logo[extname]'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
})
