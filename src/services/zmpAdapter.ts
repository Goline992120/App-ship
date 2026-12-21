import { APP_ENV } from '../config/env';
import { OrderRecord, ZmpUserInfo } from '../types/app';
import {
  buildOrderZaloMessage,
  buildZaloOrderUrl,
  copyTextSafely,
  detectClientEnvironment,
  openZaloChatSafely,
} from '../utils/dispatch';

interface GlobalZmpSdk {
  getUserInfo?: (opts?: { autoRequestPermission?: boolean }) => Promise<{
    userInfo?: { id?: string; name?: string; avatar?: string };
  }>;
  openChat?: (opts: { type: 'oa' | 'user'; id: string; message?: string }) => Promise<void>;
  openOutApp?: (opts: { url: string }) => Promise<void>;
  openShareSheet?: (opts: {
    type: 'link' | 'text';
    data: { title?: string; description?: string; link?: string; text?: string };
  }) => Promise<void>;
}

function getZmpRuntime(): GlobalZmpSdk | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { zmp?: GlobalZmpSdk };
  return w.zmp ?? null;
}

export function isRunningInZaloMiniApp(): boolean {
  return detectClientEnvironment().isZaloMiniApp && Boolean(APP_ENV.zaloMiniAppId || getZmpRuntime());
}

/**
 * Safely retrieves basic Zalo user info ONLY when running inside Zalo Mini App
 * and permission is granted. Never throws or crashes outside Zalo.
 */
export async function getZmpUserProfileSafe(
  autoRequestPermission = false,
): Promise<ZmpUserInfo | null> {
  const zmp = getZmpRuntime();
  if (!zmp?.getUserInfo) return null;

  try {
    const res = await zmp.getUserInfo({ autoRequestPermission });
    const info = res?.userInfo;
    if (!info?.id || !info?.name) return null;
    return {
      id: info.id,
      name: info.name,
      avatar: info.avatar,
    };
  } catch {
    return null;
  }
}

/**
 * Opens Official Account support chat inside Zalo Mini App when `VITE_ZALO_OA_ID`
 * is configured; otherwise falls back smoothly to `https://zalo.me/0839190963`.
 */
export async function openZaloSupportChannel(order?: OrderRecord): Promise<{
  ok: boolean;
  channel: 'oa' | 'zalo-me';
}> {
  const zmp = getZmpRuntime();
  const message = order ? buildOrderZaloMessage(order) : undefined;

  if (zmp?.openChat && APP_ENV.zaloOaId) {
    try {
      await zmp.openChat({
        type: 'oa',
        id: APP_ENV.zaloOaId,
        message,
      });
      return { ok: true, channel: 'oa' };
    } catch {
      // Fallback below
    }
  }

  const res = openZaloChatSafely({ phone: APP_ENV.zaloPhone, message });
  return { ok: res.opened, channel: 'zalo-me' };
}

/**
 * Shares an order through Zalo Mini App Share Sheet, Web Share API, or clipboard fallback.
 * Never crashes when appId is absent or running in desktop browsers.
 */
export async function shareOrderSafely(
  order: OrderRecord,
): Promise<'zmp' | 'web-share' | 'clipboard' | 'failed'> {
  const text = buildOrderZaloMessage(order);
  const url = buildZaloOrderUrl(APP_ENV.zaloPhone);
  const zmp = getZmpRuntime();

  if (zmp?.openShareSheet) {
    try {
      await zmp.openShareSheet({
        type: 'text',
        data: {
          title: `Đơn Goline Shipper #${order.code}`,
          description: order.title,
          text,
          link: url,
        },
      });
      return 'zmp';
    } catch {
      // Fallback below
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `Đơn Goline Shipper #${order.code}`,
        text,
      });
      return 'web-share';
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return 'web-share';
      }
    }
  }

  const copied = await copyTextSafely(text);
  return copied.ok ? 'clipboard' : 'failed';
}
