import { LiveOrderEvent, OrderRecord, OwnerConfig } from '../types/app';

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
  await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: order.id,
      code: order.code,
      type: order.type,
      title: order.title,
      address: order.address,
      phone: order.phone,
      itemsSummary: order.itemsSummary,
      shippingFee: order.shippingFee,
      total: order.total,
      distanceKm: order.distanceKm,
      createdAt: order.createdAt,
    }),
  });
}

export async function fetchOwnerStatus(): Promise<OwnerStatusResponse> {
  const res = await fetch('/api/owner/status');
  if (!res.ok) throw new Error('Không tải được trạng thái bảo mật chủ sở hữu.');
  return (await res.json()) as OwnerStatusResponse;
}

export async function setupOwnerPasscode(passcode: string): Promise<OwnerAuthResponse> {
  const res = await fetch('/api/owner/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json().catch(() => ({}))) as OwnerAuthResponse & { error?: string };
  if (!res.ok) throw new Error(data.error || 'Thiết lập mật khẩu thất bại.');
  return data;
}

export async function loginOwnerPasscode(passcode: string): Promise<OwnerAuthResponse> {
  const res = await fetch('/api/owner/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json().catch(() => ({}))) as OwnerAuthResponse & { error?: string };
  if (!res.ok) throw new Error(data.error || 'Mật khẩu không chính xác.');
  return data;
}

export async function logoutOwner(token: string): Promise<void> {
  await fetch('/api/owner/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => undefined);
}

export async function updateProtectedOwnerConfig(
  token: string,
  config: OwnerConfig,
): Promise<OwnerConfig> {
  const res = await fetch('/api/owner/config', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(config),
  });
  const data = (await res.json().catch(() => ({}))) as { config?: OwnerConfig; error?: string };
  if (!res.ok || !data.config) throw new Error(data.error || 'Lưu thông tin thất bại.');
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
      const res = await fetch('/api/orders/stream', {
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
