export type AppEnvName = 'development' | 'staging' | 'production';

export interface AppEnvConfig {
  env: AppEnvName;
  apiBaseUrl: string;
  webhookEndpoint: string;
  zaloMiniAppId: string;
  zaloOaId: string;
  zaloPhone: string;
  dispatchEmail: string;
  requestTimeoutMs: number;
}

function resolveEnvName(): AppEnvName {
  const raw = (import.meta.env.VITE_APP_ENV ?? '').trim().toLowerCase();
  if (raw === 'staging') return 'staging';
  if (raw === 'production' || raw === 'prod') return 'production';
  return import.meta.env.PROD ? 'production' : 'development';
}

function normalizeBaseUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\/+$/, '');
}

/**
 * Centralized environment config for Web/PWA and Zalo Mini App builds.
 * Override per environment (dev / staging / prod) using VITE_* variables.
 */
export const APP_ENV: AppEnvConfig = {
  env: resolveEnvName(),
  apiBaseUrl: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL),
  webhookEndpoint: (import.meta.env.VITE_ORDER_WEBHOOK_URL ?? '').trim() || '/api/orders',
  zaloMiniAppId: (import.meta.env.VITE_ZALO_MINI_APP_ID ?? '').trim(),
  zaloOaId: (import.meta.env.VITE_ZALO_OA_ID ?? '').trim(),
  zaloPhone: (import.meta.env.VITE_ZALO_PHONE ?? '').trim() || '0839190963',
  dispatchEmail: (import.meta.env.VITE_DISPATCH_EMAIL ?? '').trim() || 'hungsuashow99@gmail.com',
  requestTimeoutMs: 12000,
};

export function resolveApiUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  if (!APP_ENV.apiBaseUrl) return normalizedPath;
  return `${APP_ENV.apiBaseUrl}${normalizedPath}`;
}
