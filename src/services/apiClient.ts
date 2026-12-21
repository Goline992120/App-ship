import { APP_ENV, resolveApiUrl } from '../config/env';
import { OrderRecord } from '../types/app';

export class ApiClientError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
  }
}

export async function apiRequestJson<T>(
  pathOrUrl: string,
  options: RequestInit = {},
  timeoutMs = APP_ENV.requestTimeoutMs,
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const signal = options.signal ?? controller.signal;
  if (options.signal) {
    options.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const res = await fetch(resolveApiUrl(pathOrUrl), {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
      signal,
    });

    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      throw new ApiClientError(
        data.error || `Lỗi kết nối máy chủ (${res.status}).`,
        res.status,
      );
    }
    return data;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if ((err as { name?: string })?.name === 'AbortError') {
      throw new ApiClientError('Yêu cầu quá thời gian chờ. Vui lòng thử lại.', 408);
    }
    throw new ApiClientError('Không thể kết nối máy chủ. Kiểm tra mạng và thử lại.', 0);
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export interface OrderWebhookResponse {
  ok: boolean;
  webhookForwarded?: boolean;
  zaloAutoSent?: boolean;
  dispatch?: {
    zaloPhone?: string;
    email?: string;
  };
}

/**
 * Dispatches an order payload to the configured backend / webhook endpoint.
 * Easy to swap per environment using VITE_API_BASE_URL and VITE_ORDER_WEBHOOK_URL.
 */
export async function sendOrderWebhook(
  order: OrderRecord,
  source: 'web' | 'zalo-mini-app' = 'web',
): Promise<OrderWebhookResponse> {
  return apiRequestJson<OrderWebhookResponse>(APP_ENV.webhookEndpoint, {
    method: 'POST',
    body: JSON.stringify({
      id: order.id,
      code: order.code,
      type: order.type,
      title: order.title,
      area: order.area,
      address: order.address,
      phone: order.phone,
      recipientType: order.recipientType,
      recipientName: order.recipientName,
      recipientPhone: order.recipientPhone,
      itemsSummary: order.itemsSummary,
      note: order.note,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      total: order.total,
      distanceKm: order.distanceKm,
      createdAt: order.createdAt,
      source,
    }),
  });
}
