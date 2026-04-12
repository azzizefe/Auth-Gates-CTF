import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Provide defaults for the playground to be standalone
    '__firebase_config': 'undefined',
    '__app_id': '"rate-limit-playground"',
    '__initial_auth_token': 'undefined'
  }
})
