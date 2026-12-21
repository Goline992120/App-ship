import { useMemo, useState } from 'react';
import { Clock3, Mail, MessageCircle, Package, RotateCcw, UtensilsCrossed, XCircle } from 'lucide-react';
import { GOLINE_BRAND } from '../data/rachGiaData';
import { OrderRecord, OrderStatus } from '../types/app';
import { buildGmailWebOrderUrl } from '../utils/dispatch';
import { formatDistanceKm, formatVND } from '../utils/geoAndStorage';

interface HistoryScreenProps {
  orders: OrderRecord[];
  onReorder: (order: OrderRecord) => void;
  onCancelOrder: (orderId: string) => void;
  onSendZaloOrder: (order: OrderRecord) => void;
  onStartOrdering: () => void;
}

const STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: 'Chờ nhận đơn', className: 'text-amber font-bold' },
  delivering: { label: 'Đang giao', className: 'text-brand font-bold' },
  completed: { label: 'Hoàn thành', className: 'text-open font-bold' },
  cancelled: { label: 'Đã huỷ', className: 'text-closed font-bold' },
};

export function HistoryScreen({
  orders,
  onReorder,
  onCancelOrder,
  onSendZaloOrder,
  onStartOrdering,
}: HistoryScreenProps) {
  const [filter, setFilter] = useState<'all' | 'food' | 'shopper'>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return orders;
    return orders.filter((o) => o.type === filter);
  }, [filter, orders]);

  return (
    <div className="tab-enter space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Lịch sử đơn hàng</h1>
          <p className="mt-0.5 text-sm text-muted">
            Quản lý đơn và gửi lại nhanh tới Zalo {GOLINE_BRAND.displayPhone} hoặc Gmail {GOLINE_BRAND.email}.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-line bg-surface p-1" role="tablist">
          {[
            { key: 'all' as const, label: 'Tất cả' },
            { key: 'food' as const, label: 'Đồ ăn' },
            { key: 'shopper' as const, label: 'Mua hộ' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filter === tab.key}
              onClick={() => setFilter(tab.key)}
              className={`btn-instant min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                filter === tab.key
                  ? 'bg-brand text-[#030A04]'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {filtered.length === 0 ? (
        <div className="cyber-card rounded-3xl p-8 text-center">
          <Clock3 className="mx-auto h-10 w-10 text-muted/60" aria-hidden="true" />
          <p className="mt-3 text-base font-extrabold text-ink">Chưa có đơn hàng nào</p>
          <p className="mt-1 text-sm text-muted">
            Đặt món ngon hoặc tạo yêu cầu mua hộ cùng Goline Shipper để xem tại đây.
          </p>
          <button
            type="button"
            onClick={onStartOrdering}
            className="btn-instant mt-5 min-h-[48px] rounded-2xl bg-brand px-6 py-3 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
          >
            Khám phá quán ngon
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filtered.map((order) => {
            const statusInfo = STATUS_META[order.status];
            const canCancel = order.status === 'pending' || order.status === 'delivering';

            return (
              <article
                key={order.id}
                className="cyber-card flex flex-col rounded-2xl p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        order.type === 'food'
                          ? 'bg-brand-soft text-brand'
                          : 'bg-[#2a2408] text-amber'
                      }`}
                    >
                      {order.type === 'food' ? (
                        <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Package className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-extrabold text-ink">{order.title}</h2>
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
                        {order.code} · {order.createdAt}
                      </p>
                    </div>
                  </div>
                  <span className={`shrink-0 text-xs whitespace-nowrap ${statusInfo.className}`}>
                    {statusInfo.label}
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 text-sm text-ink">{order.itemsSummary}</p>
                <p className="mt-1 line-clamp-1 text-xs text-muted">{order.address}</p>

                <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs">
                  <span className="text-muted tabular-nums">
                    {formatDistanceKm(order.distanceKm)} · Phí ship {formatVND(order.shippingFee)}
                  </span>
                  <span className="text-sm font-extrabold text-brand tabular-nums">
                    {formatVND(order.total)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onSendZaloOrder(order)}
                    className="btn-instant inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-brand/40 bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand hover:bg-[#173d1b]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Zalo</span>
                  </button>
                  <a
                    href={buildGmailWebOrderUrl(order, GOLINE_BRAND.email)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-instant inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-line bg-surface-alt px-3 py-1.5 text-xs font-bold text-ink hover:border-brand/60"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Gmail</span>
                  </a>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => onCancelOrder(order.id)}
                      className="btn-instant inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-closed-soft px-3 py-1.5 text-xs font-bold text-closed"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Huỷ</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onReorder(order)}
                    className="btn-instant inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-brand px-3 py-1.5 text-xs font-extrabold text-[#030A04] hover:bg-brand-hover"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Đặt lại</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
