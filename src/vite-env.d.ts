/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string
  readonly VITE_ENABLE_AI?: string
  readonly VITE_ENABLE_PARENT?: string
  readonly VITE_ENABLE_TEACHER?: string
  readonly VITE_ENABLE_SYNC?: string
  readonly VITE_ENABLE_TV_MODE?: string
  readonly VITE_ENABLE_ONLINE_CONTENT?: string
  readonly VITE_ENABLE_ADMIN?: string
  readonly VITE_ENABLE_SOUND?: string
  readonly VITE_ENABLE_SCHOOL?: string
  readonly VITE_LICENSE_SERVER_URL?: string
  readonly VITE_CONTENT_ENDPOINT_URL?: string
  readonly VITE_SUPPORT_EMAIL?: string
  readonly VITE_LGS_EXAM_DATE?: string
  readonly DEV: boolean
  readonly PROD: boolean
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Allow CSS imports
declare module '*.css' {
  const content: Record<string, string>
  export default content
}
