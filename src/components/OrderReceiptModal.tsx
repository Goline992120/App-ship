import { CheckCircle2, Copy, Mail, MessageCircle, X } from 'lucide-react';
import { GOLINE_BRAND } from '../data/rachGiaData';
import { OrderRecord } from '../types/app';
import {
  buildGmailWebOrderUrl,
  buildMailtoOrderUrl,
} from '../utils/dispatch';
import { formatDistanceKm, formatVND } from '../utils/geoAndStorage';

interface OrderReceiptModalProps {
  order: OrderRecord | null;
  onSendZalo: (order: OrderRecord) => void;
  onCopyOrder: (order: OrderRecord) => void;
  onClose: () => void;
  onViewHistory: () => void;
}

export function OrderReceiptModal({
  order,
  onSendZalo,
  onCopyOrder,
  onClose,
  onViewHistory,
}: OrderReceiptModalProps) {
  if (!order) return null;

  const gmailWebUrl = buildGmailWebOrderUrl(order, GOLINE_BRAND.email);
  const mailtoUrl = buildMailtoOrderUrl(order, GOLINE_BRAND.email);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xác nhận đơn hàng Goline Shipper"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="sheet-enter cyber-card max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand/50 bg-brand-soft text-brand">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="btn-instant flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-surface-alt text-ink hover:border-brand/60"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <h2 className="mt-4 font-display text-xl font-bold text-ink">
          {order.type === 'shopper' ? 'Đã tạo yêu cầu mua hộ' : 'Đặt đơn thành công'}
        </h2>
        <p className="mt-1 text-xs text-muted">
          Mã đơn <span className="font-bold text-brand tabular-nums">{order.code}</span> · {order.createdAt}
        </p>

        <div className="mt-4 space-y-2.5 rounded-2xl border border-line bg-surface-alt p-4 text-sm">
          <div>
            <p className="text-xs text-muted">Dịch vụ / Cửa hàng</p>
            <p className="font-bold text-ink">{order.title}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Nội dung</p>
            <p className="font-medium text-ink">{order.itemsSummary}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Địa chỉ giao</p>
            <p className="font-medium text-ink">{order.address}</p>
          </div>
          <div className="space-y-1.5 border-t border-line pt-3">
            {order.subtotal > 0 && (
              <div className="flex justify-between text-muted">
                <span>Tiền món</span>
                <span className="tabular-nums font-medium text-ink">{formatVND(order.subtotal)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted">
              <span>Phí ship tạm tính (~{formatDistanceKm(order.distanceKm)})</span>
              <span className="tabular-nums font-medium text-ink">{formatVND(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between pt-1 text-base font-extrabold text-ink">
              <span>{order.subtotal > 0 ? 'Tổng cộng' : 'Phí giao dự kiến'}</span>
              <span className="tabular-nums text-brand">{formatVND(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Real-time Dispatch Actions: Zalo 0839190963 & Gmail hungsuashow99@gmail.com */}
        <div className="mt-4 space-y-2.5">
          <p className="text-xs font-bold text-ink">
            Gửi đơn trực tiếp tới {GOLINE_BRAND.name} ({GOLINE_BRAND.ownerAlias}):
          </p>
          <button
            type="button"
            onClick={() => onSendZalo(order)}
            className="btn-instant cyber-glow flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
          >
            <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Gửi ngay qua Zalo {GOLINE_BRAND.displayPhone}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={gmailWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-instant flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-brand/50 bg-brand-soft px-3 text-xs font-bold text-brand hover:bg-[#173d1b]"
            >
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Gmail Web</span>
            </a>
            <a
              href={mailtoUrl}
              className="btn-instant flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface-alt px-3 text-xs font-bold text-ink hover:border-brand/60"
            >
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>App Email</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => onCopyOrder(order)}
            className="btn-instant flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-canvas px-4 text-xs font-semibold text-muted hover:text-ink"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Sao chép toàn bộ nội dung đơn</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className="btn-instant min-h-[44px] rounded-2xl border border-line bg-surface-alt px-4 text-xs font-bold text-ink hover:border-brand/60"
          >
            Về trang chủ
          </button>
          <button
            type="button"
            onClick={onViewHistory}
            className="btn-instant min-h-[44px] rounded-2xl border border-brand/40 bg-brand-soft px-4 text-xs font-bold text-brand hover:bg-[#173d1b]"
          >
            Xem lịch sử
          </button>
        </div>
      </div>
    </div>
  );
}
