import { resolveApiUrl } from '../config/env';
import { LiveOrderEvent, OrderRecord, OwnerConfig } from '../types/app';
import { apiRequestJson, sendOrderWebhook } from './apiClient';

export interface OwnerStatusResponse {
  hasPasscodeConfigured: boolean;
  usesEnvPasscode: boolean;
  maskedConfig: OwnerConfig;
}

export interface OwnerAuthResponse {
  token: string;
  config: OwnerConfig;
  recentOrders: LiveOrderEvent[];
}

export async function dispatchOrderToServer(order: OrderRecord): Promise<void> {
  await sendOrderWebhook(order);
}

export async function fetchOwnerStatus(): Promise<OwnerStatusResponse> {
  return apiRequestJson<OwnerStatusResponse>('/api/owner/status', {
    method: 'GET',
  });
}

export async function setupOwnerPasscode(passcode: string): Promise<OwnerAuthResponse> {
  return apiRequestJson<OwnerAuthResponse>('/api/owner/setup', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
}

export async function loginOwnerPasscode(passcode: string): Promise<OwnerAuthResponse> {
  return apiRequestJson<OwnerAuthResponse>('/api/owner/login', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
}

export async function logoutOwner(token: string): Promise<void> {
  await apiRequestJson('/api/owner/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => undefined);
}

export async function updateProtectedOwnerConfig(
  token: string,
  config: OwnerConfig,
): Promise<OwnerConfig> {
  const data = await apiRequestJson<{ config?: OwnerConfig }>('/api/owner/config', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(config),
  });
  if (!data.config) {
    throw new Error('Lưu thông tin thất bại.');
  }
  return data.config;
}

export function subscribeOwnerOrderStream(
  token: string,
  onOrder: (order: LiveOrderEvent) => void,
  onError: () => void,
): () => void {
  const controller = new AbortController();

  void (async () => {
    try {
      const res = await fetch(resolveApiUrl('/api/orders/stream'), {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        onError();
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!controller.signal.aborted) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';

        for (const chunk of parts) {
          const line = chunk.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const event = JSON.parse(line.slice(6)) as LiveOrderEvent;
            onOrder(event);
          } catch {
            // Skip malformed SSE frame
          }
        }
      }
    } catch {
      if (!controller.signal.aborted) {
        onError();
      }
    }
  })();

  return () => controller.abort();
}
