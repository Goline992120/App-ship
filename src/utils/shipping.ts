import { OrderDraft, STORAGE_KEY } from '../types/shipping';

export function formatVnd(amount: number): string {
  try {
    return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
  } catch {
    return `${Math.round(amount)}đ`;
  }
}

export function calculateFeeEstimate(km: number): { minFee: number; maxFee: number; label: string } {
  const safeKm = Number.isFinite(km) && km > 0 ? km : 4;
  const baseMin = safeKm <= 2 ? 12000 : 12000 + (safeKm - 2) * 3500;
  const minFee = Math.round(baseMin / 1000) * 1000;
  const maxFee = minFee + 5000;
  return {
    minFee,
    maxFee,
    label: `~ ${formatVnd(minFee)} – ${formatVnd(maxFee)}`,
  };
}

export function formatDistanceLabel(km: number): string {
  const safeKm = Number.isFinite(km) && km > 0 ? km : 4;
  return `${safeKm.toFixed(1).replace(/\.0$/, '')} km`;
}

export interface OrderMessageParams {
  serviceType: string;
  pickup: string;
  dropoff: string;
  note: string;
  km: number;
}

export function buildOrderMessage(params: OrderMessageParams): string {
  const pickup = params.pickup.trim();
  const dropoff = params.dropoff.trim();
  const note = params.note.trim();
  const safeKm = Number.isFinite(params.km) && params.km > 0 ? params.km : 4;

  const parts: string[] = ['Anh Shiper CuTe ơi, mình đặt ship tại Rạch Giá'];
  if (params.serviceType) parts.push(`Dịch vụ: ${params.serviceType}`);
  if (pickup) parts.push(`Điểm lấy: ${pickup}`);
  if (dropoff) parts.push(`Điểm giao: ${dropoff}`);
  if (note) parts.push(`Chi tiết: ${note}`);
  parts.push(`Quãng đường ước tính: ~${formatDistanceLabel(safeKm)}`);

  return parts.join(' | ');
}

export async function copyTextSafely(
  text: string,
  fallbackInput?: HTMLInputElement | null,
): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below when clipboard API is restricted
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    if (ok) return true;
  } catch {
    // Try input fallback below
  }

  if (fallbackInput) {
    try {
      fallbackInput.focus();
      fallbackInput.select();
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }

  return false;
}

export function loadOrdersFromStorage(): OrderDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is OrderDraft =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as OrderDraft).id === 'string' &&
        typeof (item as OrderDraft).summary === 'string',
    );
  } catch {
    return [];
  }
}

export function saveOrdersToStorage(orders: OrderDraft[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota or private mode errors
  }
}
