interface ImportMetaEnv {
  /** Base URL de l'API applicative, vérifiée par la page État des services. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
