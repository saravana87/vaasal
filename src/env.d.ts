// Put in at build time by vite.config.ts. Empty strings when there is no backend.
interface ImportMetaEnv {
  readonly AMPLIFY_BACKEND_URL: string
  readonly AMPLIFY_BACKEND_PUBLISHABLE_KEY: string
}
