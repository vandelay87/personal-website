interface ImportMetaEnv {
  readonly VITE_API_BASE?: string;
  readonly VITE_S3_BUCKET_HOST?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
