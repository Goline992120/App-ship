import { GOLINE_BRAND } from '../data/rachGiaData';
import { OrderRecord } from '../types/app';
import { formatDistanceKm, formatVND } from './geoAndStorage';

export function buildOrderDispatchText(order: OrderRecord): string {
  const lines = [
    `[${GOLINE_BRAND.name.toUpperCase()}] ĐƠN HÀNG MỚI #${order.code}`,
    `Loại: ${order.type === 'shopper' ? 'Mua hộ theo yêu cầu' : 'Đặt đồ ăn / thức uống'}`,
    `Dịch vụ / Quán: ${order.title}`,
    `Nội dung: ${order.itemsSummary}`,
    `Địa chỉ giao: ${order.address}`,
    `SĐT khách: ${order.phone}`,
  ];

  if (order.recipientType === 'other' && order.recipientName) {
    lines.push(
      `Người nhận hộ: ${order.recipientName}${order.recipientPhone ? ` (${order.recipientPhone})` : ''}`,
    );
  }
  if (order.note) {
    lines.push(`Ghi chú: ${order.note}`);
  }

  lines.push(`Khoảng cách ước tính: ${formatDistanceKm(order.distanceKm)}`);
  if (order.subtotal > 0) {
    lines.push(`Tiền món: ${formatVND(order.subtotal)}`);
  }
  lines.push(`Phí ship tạm tính: ${formatVND(order.shippingFee)}`);
  lines.push(`Tổng dự kiến: ${formatVND(order.total)}`);
  lines.push(`Thời gian: ${order.createdAt}`);
  return lines.join('\n');
}

export function buildZaloOrderUrl(zaloPhone = GOLINE_BRAND.rawPhone): string {
  const digits = zaloPhone.replace(/\D/g, '') || GOLINE_BRAND.rawPhone;
  return `https://zalo.me/${digits}`;
}

export function buildMailtoOrderUrl(
  order: OrderRecord,
  toEmail = GOLINE_BRAND.email,
): string {
  const subject = `[Goline Shipper] Đơn mới #${order.code} - ${order.title}`;
  const body = buildOrderDispatchText(order);
  return `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildGmailWebOrderUrl(
  order: OrderRecord,
  toEmail = GOLINE_BRAND.email,
): string {
  const subject = `[Goline Shipper] Đơn mới #${order.code} - ${order.title}`;
  const body = buildOrderDispatchText(order);
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(toEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function copyTextQuietly(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}
