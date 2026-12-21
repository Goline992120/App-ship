import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  MessageCircle,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { GOLINE_BRAND } from '../data/rachGiaData';
import { OrderRecord, OrderWebhookStatus } from '../types/app';
import {
  buildGmailWebOrderUrl,
  buildMailtoOrderUrl,
  buildOrderZaloMessage,
} from '../utils/dispatch';
import { formatDistanceKm, formatVND } from '../utils/geoAndStorage';

interface OrderReceiptModalProps {
  order: OrderRecord | null;
  webhookStatus: OrderWebhookStatus;
  webhookError: string | null;
  zaloAutoSent: boolean;
  zaloCopiedHint: boolean;
  onRetryWebhook: (order: OrderRecord) => void;
  onSendZalo: (order: OrderRecord) => void;
  onCopyOrder: (order: OrderRecord) => void;
  onShareOrder: (order: OrderRecord) => void;
  onClose: () => void;
  onViewHistory: () => void;
}

export function OrderReceiptModal({
  order,
  webhookStatus,
  webhookError,
  zaloAutoSent,
  zaloCopiedHint,
  onRetryWebhook,
  onSendZalo,
  onCopyOrder,
  onShareOrder,
  onClose,
  onViewHistory,
}: OrderReceiptModalProps) {
  if (!order) return null;

  const gmailWebUrl = buildGmailWebOrderUrl(order, GOLINE_BRAND.email);
  const mailtoUrl = buildMailtoOrderUrl(order, GOLINE_BRAND.email);
  const zaloMessage = buildOrderZaloMessage(order);
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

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

        {/* Live API / Webhook sync status */}
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-alt px-3 py-2 text-xs">
          {webhookStatus === 'sending' && (
            <span className="flex items-center gap-2 font-medium text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" aria-hidden="true" />
              <span>Đang gửi đơn về hệ thống chủ app...</span>
            </span>
          )}
          {webhookStatus === 'sent' && (
            <span className="flex items-center gap-2 font-semibold text-open">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {zaloAutoSent
                  ? `Đã tự gửi thẳng vào Zalo ${GOLINE_BRAND.displayPhone}`
                  : 'Đã đồng bộ đơn về máy chủ Goline Shipper'}
              </span>
            </span>
          )}
          {webhookStatus === 'failed' && (
            <>
              <span className="flex items-center gap-1.5 font-semibold text-amber">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="line-clamp-1">
                  {webhookError || 'Chưa đồng bộ tự động (mạng yếu)'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onRetryWebhook(order)}
                className="btn-instant inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber/50 bg-canvas px-2.5 py-1 text-[11px] font-bold text-amber hover:border-brand hover:text-brand"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Thử lại</span>
              </button>
            </>
          )}
          {webhookStatus === 'idle' && (
            <span className="text-muted">Sẵn sàng gửi đơn qua Zalo hoặc Email.</span>
          )}
        </div>

        {/* Order details */}
        <div className="mt-3 space-y-2.5 rounded-2xl border border-line bg-surface-alt p-4 text-sm">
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
          {(order.phone || order.note) && (
            <div className="grid grid-cols-1 gap-1.5 border-t border-line pt-2 text-xs text-muted">
              {order.phone && (
                <p>
                  SĐT liên hệ: <strong className="text-ink tabular-nums">{order.phone}</strong>
                </p>
              )}
              {order.note && (
                <p>
                  Ghi chú: <strong className="text-ink">{order.note}</strong>
                </p>
              )}
            </div>
          )}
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
          <div className="rounded-2xl border border-brand/35 bg-canvas p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-brand">
                Tin nhắn đơn hàng gửi tới Zalo {GOLINE_BRAND.displayPhone}
              </p>
              <span className="text-[10px] font-semibold text-muted">Sẵn sàng gửi</span>
            </div>
            <pre className="mt-2 max-h-36 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-ink">
              {zaloMessage}
            </pre>
          </div>

          {zaloCopiedHint && (
            <div
              role="status"
              className="rounded-xl border border-brand/60 bg-brand-soft px-3 py-2 text-xs font-bold text-brand"
            >
              Đã copy &amp; đính kèm đơn — Trong Zalo chỉ cần bấm Gửi (nếu ô chat trống, chạm Dán / Paste rồi Gửi)
            </div>
          )}

          {canNativeShare ? (
            <>
              <button
                type="button"
                onClick={() => onShareOrder(order)}
                className="btn-instant cyber-glow flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
              >
                <Share2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Gửi ngay sang Zalo (hiện sẵn nội dung)</span>
              </button>
              <p className="text-center text-[11px] leading-snug text-muted">
                Chọn <strong className="text-ink">Zalo → {GOLINE_BRAND.ownerAlias} ({GOLINE_BRAND.displayPhone}) → Gửi</strong> (không cần dán).
              </p>
              <button
                type="button"
                onClick={() => onSendZalo(order)}
                className="btn-instant flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-brand/60 bg-brand-soft px-4 py-2.5 text-xs font-extrabold text-brand hover:bg-[#173d1b]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Mở thẳng chat Zalo {GOLINE_BRAND.displayPhone}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onSendZalo(order)}
              className="btn-instant cyber-glow flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
            >
              <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Gửi ngay qua Zalo {GOLINE_BRAND.displayPhone}</span>
            </button>
          )}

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
            className="btn-instant flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-canvas px-3 text-xs font-semibold text-muted hover:text-ink"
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
