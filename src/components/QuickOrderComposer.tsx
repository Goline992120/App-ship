import { ChangeEvent, ClipboardEvent, DragEvent, RefObject, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  Copy,
  Loader2,
  MessageCircle,
  RotateCcw,
  ScanEye,
  Trash2,
  X,
} from 'lucide-react';
import { SERVICES } from '../types/shipping';
import { calculateFeeEstimate, formatDistanceLabel } from '../utils/shipping';

interface QuickOrderComposerProps {
  idPrefix?: string;
  sectionRef?: RefObject<HTMLElement | null>;
  pickupInputRef?: RefObject<HTMLInputElement | null>;
  noteInputRef?: RefObject<HTMLInputElement | null>;
  activeServiceType: string;
  pickup: string;
  dropoff: string;
  note: string;
  distanceKm: number;
  visionLoading: boolean;
  visionPreviewUrl: string | null;
  visionSummary: string | null;
  visionError: string | null;
  canUndoVision: boolean;
  onScanImageFile: (file: File) => void;
  onCancelVision: () => void;
  onClearVision: () => void;
  onUndoVision: () => void;
  onSelectPreset: (serviceName: string) => void;
  onPickupChange: (value: string) => void;
  onDropoffChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onDistanceChange: (km: number) => void;
  onClear: () => void;
  onCopyOrder: () => void;
  onSaveOrder: () => void;
  onSendZalo: () => void;
}

export function QuickOrderComposer({
  idPrefix = 'order',
  sectionRef,
  pickupInputRef,
  noteInputRef,
  activeServiceType,
  pickup,
  dropoff,
  note,
  distanceKm,
  visionLoading,
  visionPreviewUrl,
  visionSummary,
  visionError,
  canUndoVision,
  onScanImageFile,
  onCancelVision,
  onClearVision,
  onUndoVision,
  onSelectPreset,
  onPickupChange,
  onDropoffChange,
  onNoteChange,
  onDistanceChange,
  onClear,
  onCopyOrder,
  onSaveOrder,
  onSendZalo,
}: QuickOrderComposerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const estimate = calculateFeeEstimate(distanceKm);
  const pickupId = `${idPrefix}-pickupInput`;
  const dropoffId = `${idPrefix}-dropoffInput`;
  const noteId = `${idPrefix}-orderNoteInput`;
  const rangeId = `${idPrefix}-distanceRange`;
  const fileId = `${idPrefix}-visionFileInput`;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      onScanImageFile(file);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onScanImageFile(file);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          onScanImageFile(file);
          return;
        }
      }
    }
  };

  return (
    <section
      ref={sectionRef}
      id={`${idPrefix}-quickOrderBox`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className={`rounded-3xl border bg-surface p-5 shadow-lg transition-colors sm:p-6 ${
        isDragging ? 'border-primary bg-[#152413]' : 'border-line'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-primary">Soạn đơn tức thì</p>
          <h2 className="mt-0.5 text-xl font-black tracking-tight text-white">
            Đặt ship nhanh tại Rạch Giá
          </h2>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="btn-instant inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface2 px-3 py-2 text-xs font-bold text-muted hover:border-primary/40 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Xoá nội dung</span>
        </button>
      </div>

      {/* AI Vision Quick-Scan Box */}
      <div className="mt-4 rounded-2xl border border-primary/30 bg-bg/85 p-3.5">
        <input
          ref={fileInputRef}
          id={fileId}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
        />

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              {visionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ScanEye className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-white">Quét ảnh đơn bằng AI Vision</p>
              <p className="text-[11px] text-muted">
                Chụp thực đơn, bill, kiện hàng hoặc dán ảnh để tự điền đơn
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {visionLoading ? (
              <button
                type="button"
                onClick={onCancelVision}
                className="btn-instant inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-surface2 px-3 py-1.5 text-xs font-extrabold text-muted hover:text-white whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Huỷ</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-instant inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-black text-[#071006] hover:brightness-105 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
              >
                <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{visionPreviewUrl ? 'Quét ảnh khác' : 'Chọn / Chụp ảnh'}</span>
              </button>
            )}
          </div>
        </div>

        {(visionPreviewUrl || visionLoading || visionSummary || visionError) && (
          <div className="mt-3 flex items-start gap-3 border-t border-line/60 pt-3">
            {visionPreviewUrl && (
              <img
                src={visionPreviewUrl}
                alt="Ảnh đơn hàng đang quét"
                className="h-14 w-14 shrink-0 rounded-xl border border-line object-cover"
              />
            )}

            <div className="min-w-0 flex-1">
              {visionLoading && (
                <p className="text-xs font-bold text-primary">
                  Đang đọc món ăn, địa chỉ & hàng hoá từ ảnh…
                </p>
              )}

              {!visionLoading && visionSummary && (
                <p className="text-xs font-semibold leading-relaxed text-[#dff2c4]">
                  {visionSummary}
                </p>
              )}

              {!visionLoading && visionError && (
                <p className="text-xs font-semibold leading-relaxed text-[#f7b267]">
                  {visionError}
                </p>
              )}

              {!visionLoading && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {canUndoVision && (
                    <button
                      type="button"
                      onClick={onUndoVision}
                      className="btn-instant inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-gold/40 bg-gold/10 px-2.5 py-1 text-[11px] font-bold text-gold hover:bg-gold/20"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Hoàn tác điền đơn</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClearVision}
                    className="btn-instant inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-muted hover:text-white"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    <span>Ẩn ảnh</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Interactive service selector buttons */}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Chọn nhanh loại dịch vụ">
        {SERVICES.map((service) => {
          const isSelected = activeServiceType === service.name;
          return (
            <button
              key={service.id}
              type="button"
              onClick={() => onSelectPreset(service.name)}
              aria-pressed={isSelected}
              className={`btn-instant min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary ${
                isSelected
                  ? service.accent === 'gold'
                    ? 'border-gold bg-gold text-[#1a1708]'
                    : 'border-primary bg-primary text-[#071006]'
                  : 'border-line bg-surface2 text-muted hover:border-primary/60 hover:text-white'
              }`}
            >
              + {service.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Pickup & Dropoff fields */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={pickupId} className="block text-xs font-bold text-muted">
            Điểm lấy hàng / mua đồ
          </label>
          <input
            ref={pickupInputRef}
            id={pickupId}
            type="text"
            value={pickup}
            onChange={(e) => onPickupChange(e.target.value)}
            placeholder="VD: Chợ Rạch Giá, Nguyễn Trung Trực..."
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-line bg-surface2 px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-muted/60 focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor={dropoffId} className="block text-xs font-bold text-muted">
            Điểm giao tới
          </label>
          <input
            id={dropoffId}
            type="text"
            value={dropoff}
            onChange={(e) => onDropoffChange(e.target.value)}
            placeholder="VD: Vĩnh Thanh, Lạc Hồng, Rạch Giá..."
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-line bg-surface2 px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-muted/60 focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Note field */}
      <div className="mt-3">
        <label htmlFor={noteId} className="block text-xs font-bold text-muted">
          Món ăn / hàng hoá / ghi chú
        </label>
        <input
          ref={noteInputRef}
          id={noteId}
          type="text"
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder="VD: 2 phần cơm tấm, 1 trà sữa, giao gấp..."
          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-line bg-surface2 px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-muted/60 focus:border-primary focus:outline-none"
        />
      </div>

      {/* Distance slider & reference fee estimate */}
      <div className="mt-4 border-t border-line/70 pt-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-muted">Ước lượng quãng đường Rạch Giá:</span>
          <span className="font-black text-primary tabular-nums">{formatDistanceLabel(distanceKm)}</span>
        </div>
        <input
          id={rangeId}
          type="range"
          min="1"
          max="20"
          step="0.5"
          value={distanceKm}
          onChange={(e) => onDistanceChange(parseFloat(e.target.value) || 4)}
          aria-label="Ước lượng quãng đường km"
          className="mt-2.5 h-2 w-full cursor-pointer accent-[#8bc53f]"
        />
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted">Phí tham khảo (chốt trực tiếp với shiper):</span>
          <span className="font-extrabold text-gold tabular-nums">{estimate.label}</span>
        </div>
      </div>

      {/* Composer action buttons */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={onCopyOrder}
          className="btn-instant inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface2 px-3.5 py-2.5 text-xs font-extrabold text-white hover:border-primary/60 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary"
        >
          <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Chép tin nhắn đơn</span>
        </button>

        <button
          type="button"
          onClick={onSaveOrder}
          className="btn-instant inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-primary/50 bg-primary/15 px-3.5 py-2.5 text-xs font-extrabold text-primary hover:bg-primary/25 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary"
        >
          <BookmarkPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Lưu vào mục Đơn</span>
        </button>

        <button
          type="button"
          onClick={onSendZalo}
          className="btn-instant inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0a6cff] px-3.5 py-2.5 text-xs font-extrabold text-white hover:brightness-110 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Mở Zalo chốt đơn</span>
        </button>
      </div>
    </section>
  );
}
