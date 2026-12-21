import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const isHostedProduction =
    Boolean(globalThis.process?.env?.RENDER) ||
    globalThis.process?.env?.NODE_ENV === 'production'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
    devtools: {
        // Keep Vite DevTools local-only; disable on preview/production/Render
        enabled: command === 'serve' && !isPreview && !isHostedProduction,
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
}))
