import { GOLINE_BRAND } from '../data/rachGiaData';
import { OrderRecord } from '../types/app';
import { formatDistanceKm, formatVND } from './geoAndStorage';

export interface ClientEnvironment {
  isIOS: boolean;
  isAndroid: boolean;
  isMobile: boolean;
  isZaloInApp: boolean;
  isZaloMiniApp: boolean;
}

export interface CopyResult {
  ok: boolean;
  method: 'zmp' | 'clipboard-api' | 'exec-command' | 'none';
}

interface ZmpBridgeShape {
  getUserInfo?: (opts?: { autoRequestPermission?: boolean }) => Promise<{
    userInfo?: { id?: string; name?: string; avatar?: string };
  }>;
  setClipboard?: (opts: { text: string }) => Promise<void>;
  openChat?: (opts: { type?: 'oa' | 'user'; id: string; message?: string }) => Promise<void>;
  openOutApp?: (opts: { url: string }) => Promise<void>;
  openShareSheet?: (opts: {
    type?: 'link' | 'text';
    data?: { title?: string; description?: string; link?: string; text?: string };
  }) => Promise<void>;
}

function getWindowZmpBridge(): ZmpBridgeShape | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    ZaloJavaScriptInterface?: unknown;
    zmp?: ZmpBridgeShape;
    APP_ENV_ZMP?: ZmpBridgeShape;
  };
  return w.zmp ?? w.APP_ENV_ZMP ?? null;
}

export function detectClientEnvironment(): ClientEnvironment {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isIOS: false,
      isAndroid: false,
      isMobile: false,
      isZaloInApp: false,
      isZaloMiniApp: false,
    };
  }

  const ua = navigator.userAgent || '';
  const lower = ua.toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(lower);
  const isAndroid = /android/.test(lower);
  const isZaloInApp = /zalo/i.test(ua);
  const w = window as unknown as {
    ZaloJavaScriptInterface?: unknown;
    zmp?: unknown;
    __ZMP_APP_ID__?: string;
  };
  const isZaloMiniApp = Boolean(w.zmp || w.ZaloJavaScriptInterface || w.__ZMP_APP_ID__);
  const isMobile = isIOS || isAndroid || isZaloInApp || /mobile|webos|blackberry/i.test(ua);

  return { isIOS, isAndroid, isMobile, isZaloInApp, isZaloMiniApp };
}

/**
 * Standardized compact Vietnamese message optimized for pasting directly into Zalo chat
 * (Goline Shipper / Hùng Sữa - 0839190963).
 */
export function buildOrderZaloMessage(order: OrderRecord): string {
  const lines: string[] = [
    `🛵 ĐƠN ${GOLINE_BRAND.name.toUpperCase()} #${order.code}`,
    `Thời gian: ${order.createdAt}`,
    `Dịch vụ / Quán: ${order.title}`,
    `Nội dung: ${order.itemsSummary}`,
    `Giao tới: ${order.address}`,
  ];

  if (order.subtotal > 0) {
    lines.push(`Tiền món: ${formatVND(order.subtotal)}`);
  }
  lines.push(
    `Phí ship tạm tính (~${formatDistanceKm(order.distanceKm)}): ${formatVND(order.shippingFee)}`,
  );
  lines.push(`Tổng cộng: ${formatVND(order.total)}`);

  if (order.phone?.trim()) {
    lines.push(`SĐT khách: ${order.phone.trim()}`);
  }
  if (order.recipientType === 'other' && order.recipientName?.trim()) {
    lines.push(
      `Người nhận hộ: ${order.recipientName.trim()}${
        order.recipientPhone?.trim() ? ` (${order.recipientPhone.trim()})` : ''
      }`,
    );
  }
  if (order.note?.trim()) {
    lines.push(`Ghi chú: ${order.note.trim()}`);
  }

  return lines.join('\n');
}

/**
 * Backward-compatible alias for buildOrderZaloMessage.
 */
export function buildOrderDispatchText(order: OrderRecord): string {
  return buildOrderZaloMessage(order);
}

export function buildZaloOrderUrl(
  zaloPhone: string = GOLINE_BRAND.rawPhone,
  message?: string,
): string {
  const digits = zaloPhone.replace(/\D/g, '') || GOLINE_BRAND.rawPhone;
  const base = `https://zalo.me/${digits}`;
  const trimmed = message?.trim();
  if (!trimmed) return base;
  // Cap URL query payload so mobile browsers & Zalo webview never truncate or reject long orders
  const safeText = trimmed.length > 1200 ? `${trimmed.slice(0, 1197)}...` : trimmed;
  return `${base}?text=${encodeURIComponent(safeText)}`;
}

export function buildMailtoOrderUrl(
  order: OrderRecord,
  toEmail: string = GOLINE_BRAND.email,
): string {
  const subject = `[Goline Shipper] Đơn mới #${order.code} - ${order.title}`;
  const body = buildOrderZaloMessage(order);
  return `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildGmailWebOrderUrl(
  order: OrderRecord,
  toEmail: string = GOLINE_BRAND.email,
): string {
  const subject = `[Goline Shipper] Đơn mới #${order.code} - ${order.title}`;
  const body = buildOrderZaloMessage(order);
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(toEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Synchronous DOM textarea copy fallback.
 * Crucial on Safari iOS & Zalo In-App Browser where async awaits can drop user activation.
 */
export function copyTextSync(text: string): boolean {
  if (typeof document === 'undefined') return false;
  let el: HTMLTextAreaElement | null = null;
  try {
    el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.top = '0';
    el.style.left = '-9999px';
    el.style.width = '2em';
    el.style.height = '2em';
    el.style.opacity = '0';
    document.body.appendChild(el);

    el.focus();
    el.select();
    el.setSelectionRange(0, text.length);

    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (el && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }
}

/**
 * Cross-platform clipboard helper:
 * 1) Zalo Mini App native clipboard (when available)
 * 2) Standard navigator.clipboard.writeText
 * 3) Synchronous hidden textarea + execCommand('copy') fallback
 */
export async function copyTextSafely(text: string): Promise<CopyResult> {
  const zmp = getWindowZmpBridge();
  if (zmp?.setClipboard) {
    try {
      await zmp.setClipboard({ text });
      return { ok: true, method: 'zmp' };
    } catch {
      // Fall through to Web APIs
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, method: 'clipboard-api' };
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (copyTextSync(text)) {
    return { ok: true, method: 'exec-command' };
  }

  return { ok: false, method: 'none' };
}

export async function copyTextQuietly(text: string): Promise<boolean> {
  const result = await copyTextSafely(text);
  return result.ok;
}

/**
 * Opens Zalo chat to 0839190963 directly with the order message attached when supported:
 * - Inside Zalo Mini App: native openChat({ message }) pre-fills the composer box directly.
 * - On Safari iOS / Android Chrome / Zalo In-App Browser: navigates synchronously to
 *   `https://zalo.me/0839190963?text=...` while keeping the copied text ready for 1-tap Paste.
 */
export function openZaloChatSafely(options?: {
  phone?: string;
  message?: string;
  preferDeepLink?: boolean;
}): { opened: boolean; url: string; mode: 'zmp' | 'location' | 'popup' } {
  const phone = options?.phone ?? GOLINE_BRAND.rawPhone;
  const digits = phone.replace(/\D/g, '') || GOLINE_BRAND.rawPhone;
  const message = options?.message?.trim();
  const zaloUrl = buildZaloOrderUrl(digits, message);
  const env = detectClientEnvironment();
  const zmp = getWindowZmpBridge();

  // 1) Inside Zalo Mini App runtime: prefer native openChat (pre-fills message box)
  if (env.isZaloMiniApp && zmp?.openChat && message) {
    try {
      void zmp.openChat({ type: 'user', id: digits, message }).catch(() => {
        try {
          window.location.href = zaloUrl;
        } catch {
          // Ignore navigation errors in restricted webviews
        }
      });
      return { opened: true, url: zaloUrl, mode: 'zmp' };
    } catch {
      // Fall through below
    }
  }

  if (env.isZaloMiniApp && zmp?.openOutApp) {
    try {
      void zmp.openOutApp({ url: zaloUrl }).catch(() => {
        try {
          window.location.href = zaloUrl;
        } catch {
          // Ignore navigation errors in restricted webviews
        }
      });
      return { opened: true, url: zaloUrl, mode: 'zmp' };
    } catch {
      // Fall through to standard URL navigation
    }
  }

  // 2) Mobile browsers (iOS Safari, Android Chrome, Zalo In-App Browser):
  // Navigate directly within the click tick to avoid popup blocking.
  if (env.isMobile || env.isZaloInApp) {
    try {
      window.location.href = zaloUrl;
      return { opened: true, url: zaloUrl, mode: 'location' };
    } catch {
      try {
        window.location.assign(zaloUrl);
        return { opened: true, url: zaloUrl, mode: 'location' };
      } catch {
        return { opened: false, url: zaloUrl, mode: 'location' };
      }
    }
  }

  // 3) Desktop browsers: open in new tab synchronously, fallback to same tab if blocked
  try {
    const popup = window.open(zaloUrl, '_blank', 'noopener,noreferrer');
    if (popup) {
      return { opened: true, url: zaloUrl, mode: 'popup' };
    }
    window.location.href = zaloUrl;
    return { opened: true, url: zaloUrl, mode: 'location' };
  } catch {
    return { opened: false, url: zaloUrl, mode: 'popup' };
  }
}
