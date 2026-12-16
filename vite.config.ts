import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// The Amplify build sets AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY
// for every deployment of an app with a backend. Both are safe in browser code:
// the key only grants what the row level security rules in migrations/ allow.
// On a laptop they can come from .env.local; with neither, the app runs without
// the public wall (see src/lib/backend.ts).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'AMPLIFY_BACKEND_')
  return {
    plugins: [react()],
    define: {
      'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(env.AMPLIFY_BACKEND_URL ?? ''),
      'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? ''),
    },
  }
})
