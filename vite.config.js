import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
    devtools: {
        // Remove this `apply` property to enable devtools for build as well
        apply: 'serve',
    },
    plugins: [react()],
    server: {
        host: '0.0.0.0',
        port: Number(globalThis.process?.env?.PORT) || 5173,
        allowedHosts: true,
    },
    preview: {
        host: '0.0.0.0',
        port: Number(globalThis.process?.env?.PORT) || 4173,
        allowedHosts: true,
    },
})
