import { useEffect, useState } from 'react';
import { Download, Image as ImageIcon, MessageCircle, Phone, Sparkles, X } from 'lucide-react';
import { DISPLAY_PHONE, RAW_PHONE, ZALO_URL } from '../types/shipping';
import { PosterArtwork } from './PosterArtwork';

export const APP_LOGO_SRC = '/assets/aistudio/IMG_9771_1dba9969.png';

interface PosterModalProps {
  open: boolean;
  onClose: () => void;
  onCallClick: () => void;
  onZaloClick: () => void;
  onDownloadLogo?: () => void;
}

export function PosterModal({
  open,
  onClose,
  onCallClick,
  onZaloClick,
  onDownloadLogo,
}: PosterModalProps) {
  const [viewMode, setViewMode] = useState<'poster' | 'logo'>('poster');
  const [logoError, setLogoError] = useState(false);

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
      aria-label="Poster và Logo Anh Shiper CuTe"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
    >
      <div className="tab-enter relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
          <div className="flex items-center gap-1 rounded-xl bg-surface2 p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'poster'}
              onClick={() => setViewMode('poster')}
              className={`btn-instant inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                viewMode === 'poster'
                  ? 'bg-primary text-[#071006]'
                  : 'text-muted hover:text-white'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Poster dịch vụ</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'logo'}
              onClick={() => setViewMode('logo')}
              className={`btn-instant inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                viewMode === 'logo'
                  ? 'bg-primary text-[#071006]'
                  : 'text-muted hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Logo App</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="btn-instant inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface2 px-3 py-1.5 text-xs font-extrabold text-white hover:border-primary/50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Đóng</span>
          </button>
        </div>

        <div className="overflow-y-auto bg-bg p-4">
          {viewMode === 'poster' ? (
            <PosterArtwork />
          ) : (
            <div className="flex flex-col items-center rounded-2xl border border-line bg-surface p-6 text-center">
              <div className="h-56 w-56 overflow-hidden rounded-3xl border border-gold/40 bg-bg shadow-2xl sm:h-64 sm:w-64">
                {!logoError ? (
                  <img
                    src={APP_LOGO_SRC}
                    alt="Logo Anh Shiper CuTe"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-surface2 text-lg font-black text-primary">
                    ANH SHIPER CUTE
                  </div>
                )}
              </div>
              <h3 className="mt-4 text-lg font-black text-white">Logo & Icon Màn Hình Chính</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Biểu tượng chính thức khi thêm app vào màn hình chính điện thoại hoặc chia sẻ link{' '}
                <span className="font-semibold text-primary">anhshipcute.ai.studio</span>
              </p>

              <a
                href={APP_LOGO_SRC}
                download="anh-shiper-cute-logo.png"
                onClick={onDownloadLogo}
                className="btn-instant mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-gold/50 bg-[#27220c] px-5 py-2.5 text-xs font-extrabold text-gold hover:bg-[#322c10] whitespace-nowrap"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tải hình logo app (.png)</span>
              </a>
            </div>
          )}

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
