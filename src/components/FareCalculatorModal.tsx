import { useMemo, useState } from 'react';
import { ArrowRight, MapPin, X } from 'lucide-react';
import { RACH_GIA_WARDS } from '../data/rachGiaData';
import { UserLocation } from '../types/app';
import {
  BASE_DISTANCE_KM,
  BASE_FEE_VND,
  PER_KM_FEE_VND,
  calculateDistanceKm,
  calculateShippingFee,
  formatDistanceKm,
  formatVND,
} from '../utils/geoAndStorage';

interface FareCalculatorModalProps {
  open: boolean;
  userLocation: UserLocation;
  onClose: () => void;
  onProceedToShopper: (prefillAddress: string, estimatedKm: number) => void;
}

export function FareCalculatorModal({
  open,
  userLocation,
  onClose,
  onProceedToShopper,
}: FareCalculatorModalProps) {
  const [selectedWardId, setSelectedWardId] = useState<string>(RACH_GIA_WARDS[2].id);
  const [destinationAddress, setDestinationAddress] = useState<string>('');
  const [manualOverrideKm, setManualOverrideKm] = useState<number | null>(null);

  const selectedWard = useMemo(
    () => RACH_GIA_WARDS.find((w) => w.id === selectedWardId) ?? RACH_GIA_WARDS[0],
    [selectedWardId],
  );

  const computedKm = useMemo(() => {
    if (manualOverrideKm !== null) return manualOverrideKm;
    return calculateDistanceKm(
      userLocation.latitude,
      userLocation.longitude,
      selectedWard.latitude,
      selectedWard.longitude,
    );
  }, [manualOverrideKm, selectedWard, userLocation.latitude, userLocation.longitude]);

  const fee = calculateShippingFee(computedKm);
  const extraKm = Math.max(0, Math.ceil(computedKm - BASE_DISTANCE_KM));

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tính cước phí giao hàng"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="sheet-enter flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-ink">Ước tính cước phí</h2>
            <p className="text-xs text-muted">Từ: {userLocation.wardName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng tính cước"
            className="btn-instant flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-surface-alt text-ink hover:bg-line/70"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          <div>
            <label htmlFor="fare-ward-select" className="block text-sm font-semibold text-ink">
              Chọn phường / khu vực giao tới
            </label>
            <select
              id="fare-ward-select"
              value={selectedWardId}
              onChange={(e) => {
                setSelectedWardId(e.target.value);
                setManualOverrideKm(null);
              }}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm font-medium text-ink focus:border-brand focus:outline-none"
            >
              {RACH_GIA_WARDS.map((ward) => (
                <option key={ward.id} value={ward.id}>
                  {ward.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fare-address-input" className="block text-sm font-semibold text-ink">
              Số nhà, tên đường cụ thể (tuỳ chọn)
            </label>
            <div className="relative mt-1.5">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                id="fare-address-input"
                type="text"
                value={destinationAddress}
                onChange={(e) => setDestinationAddress(e.target.value)}
                placeholder="VD: 86 Lâm Quang Ky, P. Vĩnh Lạc..."
                className="min-h-[46px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-surface-alt p-4">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>Điều chỉnh quãng đường ước lượng</span>
              <span className="font-bold text-ink tabular-nums">{formatDistanceKm(computedKm)}</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="15"
              step="0.5"
              value={Math.min(15, Math.max(0.5, computedKm))}
              onChange={(e) => setManualOverrideKm(parseFloat(e.target.value))}
              aria-label="Quãng đường giao hàng"
              className="mt-2.5 h-2 w-full cursor-pointer accent-brand"
            />
            <div className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
              <div className="flex items-center justify-between text-muted">
                <span>Phí mở cửa ({BASE_DISTANCE_KM}km đầu)</span>
                <span className="tabular-nums font-medium text-ink">{formatVND(BASE_FEE_VND)}</span>
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>Phụ phí km thêm ({extraKm}km × {formatVND(PER_KM_FEE_VND)})</span>
                <span className="tabular-nums font-medium text-ink">
                  {formatVND(extraKm * PER_KM_FEE_VND)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2.5 text-base font-extrabold text-ink">
                <span>Cước phí tạm tính</span>
                <span className="tabular-nums text-brand">{formatVND(fee)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const fullAddr = destinationAddress.trim() || selectedWard.fullName;
              onProceedToShopper(fullAddr, computedKm);
            }}
            className="btn-instant cyber-glow flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-white"
          >
            <span>Đặt mua hộ với địa chỉ này</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
