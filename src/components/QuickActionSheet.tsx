import { Calculator, PhoneCall, X } from 'lucide-react';

interface QuickActionSheetProps {
  open: boolean;
  onClose: () => void;
  onRequestCallback: () => void;
  onOpenFareCalculator: () => void;
}

export function QuickActionSheet({
  open,
  onClose,
  onRequestCallback,
  onOpenFareCalculator,
}: QuickActionSheetProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hỗ trợ nhanh Goline Shipper"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="sheet-enter cyber-card w-full max-w-md rounded-t-3xl p-5 sm:rounded-3xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-brand">Goline Shipper hỗ trợ nhanh</h2>
            <p className="mt-1 text-sm text-muted">
              Chọn thao tác bên dưới để liên hệ Hùng Sữa (0839.190.963) hoặc xem cước phí.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="btn-instant flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-line bg-surface-alt text-ink hover:border-brand/60 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={onRequestCallback}
            className="btn-instant cyber-glow flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-brand px-5 py-3.5 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-white"
          >
            <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Gọi lại cho tôi</span>
          </button>

          <button
            type="button"
            onClick={onOpenFareCalculator}
            className="btn-instant flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-brand/50 bg-brand-soft px-5 py-3.5 text-sm font-bold text-brand hover:bg-[#173d1b] focus-visible:outline-2 focus-visible:outline-brand"
          >
            <Calculator className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Nhập địa chỉ xem cước phí</span>
          </button>
        </div>
      </div>
    </div>
  );
}
