/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_APP_VERSION_CODE?: string;
  readonly VITE_APP_VERSION_NAME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
