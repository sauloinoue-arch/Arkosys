import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Imagens importadas de até 16 kB (logo da tela de acesso) vão embutidas no código, sem requisição separada.
  build: { assetsInlineLimit: 16384 },
})
