import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // En développement, les appels à /api sont transmis à l'API Laravel (Sail, port 8000).
    // Le navigateur ne voit qu'une seule adresse (localhost:5173) : pas de problème de CORS.
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
})
