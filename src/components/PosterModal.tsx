import { useEffect } from 'react';
import { MessageCircle, Phone, X } from 'lucide-react';
import { DISPLAY_PHONE, RAW_PHONE, ZALO_URL } from '../types/shipping';
import { PosterArtwork } from './PosterArtwork';

interface PosterModalProps {
  open: boolean;
  onClose: () => void;
  onCallClick: () => void;
  onZaloClick: () => void;
}

export function PosterModal({ open, onClose, onCallClick, onZaloClick }: PosterModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Poster dịch vụ ship Rạch Giá"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
    >
      <div className="tab-enter relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <span className="text-sm font-extrabold text-primary">Poster dịch vụ ship Rạch Giá</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng poster"
            className="btn-instant inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface2 px-3 py-1.5 text-xs font-extrabold text-white hover:border-primary/50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Đóng</span>
          </button>
        </div>

        <div className="overflow-y-auto bg-bg p-4">
          <PosterArtwork />
          <div className="mt-4 grid grid-cols-2 gap-3">
            <a
              href={`tel:${RAW_PHONE}`}
              onClick={onCallClick}
              className="btn-instant flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-extrabold text-[#071006] hover:brightness-105 whitespace-nowrap"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">Gọi {DISPLAY_PHONE}</span>
            </a>
            <a
              href={ZALO_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onZaloClick}
              className="btn-instant flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-line bg-[#0a6cff] px-4 py-3 text-sm font-extrabold text-white hover:brightness-110 whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Nhắn Zalo</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
