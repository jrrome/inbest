import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/*
 * El puerto es fijo porque es la URL de redirección registrada en el client inbest-frontend de Keycloak.
 * El proxy evita configurar CORS en el backend: el navegador solo habla con el origen de Vite.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': process.env.INBEST_API_URL ?? 'http://localhost:8080',
    },
  },
  css: {
    modules: {
      localsConvention: 'camelCaseOnly',
    },
  },
})
