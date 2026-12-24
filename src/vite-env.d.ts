/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_USE_MOCK?: string;
  readonly VITE_MOCK_FAIL_RATE?: string;
  readonly VITE_SIGNUP_CLOSED?: string;
  readonly VITE_TRIAL_MODE?: string;
  readonly VITE_TRIAL_BOOKS_PER_CHILD?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
