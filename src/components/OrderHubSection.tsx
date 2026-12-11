import { Award, CheckCircle2, Clock3, Copy, Phone, Plus, Trash2, Trophy } from 'lucide-react';
import {
  DISPLAY_PHONE,
  OrderDraft,
  RAW_PHONE,
  RECRUITMENT_BENEFITS,
  RECRUITMENT_REQUIREMENTS,
} from '../types/shipping';

interface OrderHubSectionProps {
  orders: OrderDraft[];
  onCreateNewOrder: () => void;
  onToggleOrderStatus: (id: string) => void;
  onCopySavedOrder: (order: OrderDraft) => void;
  onDeleteOrder: (id: string) => void;
  onClearAllOrders: () => void;
  onApplyCall: () => void;
  onCopyApplyTemplate: () => void;
}

export function OrderHubSection({
  orders,
  onCreateNewOrder,
  onToggleOrderStatus,
  onCopySavedOrder,
  onDeleteOrder,
  onClearAllOrders,
  onApplyCall,
  onCopyApplyTemplate,
}: OrderHubSectionProps) {
  return (
    <div id="hub-section" className="space-y-4">
      {/* Local Order Draft Log */}
      <div className="rounded-3xl border border-line bg-surface p-5 shadow-lg sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-primary">Nhật ký đơn trên thiết bị</p>
            <h2 className="mt-0.5 text-xl font-black tracking-tight text-white">
              Đơn nháp & ghi chú ship
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCreateNewOrder}
              className="btn-instant inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-primary px-3.5 py-2 text-xs font-black text-[#071006] hover:brightness-105 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tạo đơn</span>
            </button>

            {orders.length > 0 && (
              <button
                type="button"
                onClick={onClearAllOrders}
                className="btn-instant inline-flex min-h-[40px] items-center rounded-xl border border-line bg-surface2 px-3 py-2 text-xs font-bold text-muted hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary"
              >
                Xoá hết
              </button>
            )}
          </div>
        </div>

        <p className="mt-1.5 text-xs text-muted">
          Chạm vào trạng thái từng đơn để chuyển giữa <strong>Chờ chốt</strong> và <strong>Đã gửi</strong>.
        </p>

        <div className="mt-4 space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-bg/70 p-5 text-center text-xs leading-relaxed text-muted">
              Chưa có đơn nháp nào. Soạn đơn ở mục <strong>Đặt Ship</strong> rồi bấm{' '}
              <strong>Lưu vào mục Đơn</strong> để lưu lại trên máy của bạn.
            </div>
          ) : (
            orders.map((item) => {
              const isSent = item.status === 'sent';
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-line bg-surface2 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className="font-bold text-primary">
                          {item.service || 'Ship nhanh Rạch Giá'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.timeLabel}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold leading-snug text-white [overflow-wrap:anywhere]">
                        {item.summary}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleOrderStatus(item.id)}
                      className={`btn-instant inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary ${
                        isSent
                          ? 'bg-primary text-[#071006]'
                          : 'border border-gold/40 bg-gold/15 text-gold'
                      }`}
                    >
                      {isSent ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isSent ? 'Đã gửi' : 'Chờ chốt'}</span>
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-line/60 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onCopySavedOrder(item)}
                      className="btn-instant inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold text-muted hover:bg-bg/60 hover:text-white whitespace-nowrap"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Chép lại</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOrder(item.id)}
                      className="btn-instant inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold text-muted hover:bg-bg/60 hover:text-white whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Xoá</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Shipper Recruitment Card */}
      <div
        id="recruitment-section"
        className="overflow-hidden rounded-3xl border border-gold/30 bg-[#1a1708] p-5 shadow-lg sm:p-6"
      >
        <p className="text-xs font-bold text-gold">Tuyển shipper</p>
        <h2 className="mt-1 text-xl font-black leading-tight text-white">
          Chạy cùng Anh Shiper CuTe?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Muốn có đơn liên tục, thu nhập ổn định tại Rạch Giá & Vĩnh Thanh thì alo ngay.
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-extrabold text-white">Yêu cầu</h3>
            <ul className="mt-2.5 space-y-2">
              {RECRUITMENT_REQUIREMENTS.map((req) => (
                <li key={req} className="flex items-center gap-2.5 text-sm text-[#e8e2c8]">
                  <Award className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-white">Quyền lợi</h3>
            <ul className="mt-2.5 space-y-2">
              {RECRUITMENT_BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-center gap-2.5 text-sm text-[#e8e2c8]">
                  <Trophy className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <a
            href={`tel:${RAW_PHONE}`}
            onClick={onApplyCall}
            className="btn-instant flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gold px-4 py-3 text-sm font-extrabold text-[#1a1708] hover:brightness-105 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">Ứng tuyển: {DISPLAY_PHONE}</span>
          </a>

          <button
            type="button"
            onClick={onCopyApplyTemplate}
            className="btn-instant flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-gold/40 bg-[#27220c] px-4 py-3 text-sm font-extrabold text-gold hover:bg-[#322c10] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-gold"
          >
            <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Chép mẫu đăng ký shipper</span>
          </button>
        </div>
      </div>
    </div>
  );
}
