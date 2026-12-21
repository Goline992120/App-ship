import { X } from 'lucide-react';
import {
  BASE_DISTANCE_KM,
  BASE_FEE_VND,
  PER_KM_FEE_VND,
  formatVND,
} from '../utils/geoAndStorage';

interface FeeFormulaModalProps {
  open: boolean;
  onClose: () => void;
}

export function FeeFormulaModal({ open, onClose }: FeeFormulaModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cách tính cước phí dịch vụ"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div className="tab-enter w-full max-w-md rounded-3xl bg-surface p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-ink">Cách tính cước phí dịch vụ</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="btn-instant flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-surface-alt text-ink hover:bg-line/70"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-muted">
          Cước phí được tính minh bạch dựa trên khoảng cách thực tế từ điểm lấy hàng đến địa chỉ nhận tại TP. Rạch Giá.
        </p>

        <div className="mt-4 space-y-2.5 rounded-2xl bg-surface-alt p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted">Trong {BASE_DISTANCE_KM}km đầu tiên</span>
            <span className="font-bold text-ink tabular-nums">{formatVND(BASE_FEE_VND)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-line pt-2.5">
            <span className="text-muted">Mỗi km tiếp theo (làm tròn lên)</span>
            <span className="font-bold text-ink tabular-nums">+{formatVND(PER_KM_FEE_VND)} / km</span>
          </div>
        </div>

        <div className="mt-4 space-y-1.5 text-xs leading-relaxed text-muted">
          <p className="font-semibold text-ink">Ví dụ nhanh:</p>
          <p>· Quãng đường 1.5km: <span className="font-semibold text-ink tabular-nums">{formatVND(15000)}</span></p>
          <p>· Quãng đường 3.2km (tính +2km): <span className="font-semibold text-ink tabular-nums">{formatVND(25000)}</span></p>
          <p>· Mua hộ nhiều điểm hoặc hàng cồng kềnh shipper sẽ báo trước khi chạy.</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-instant mt-5 min-h-[48px] w-full rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
        >
          Đã hiểu
        </button>
      </div>
    </div>
  );
}
