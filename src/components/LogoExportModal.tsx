import { Download, Smartphone, X } from 'lucide-react';
import { GOLINE_BRAND } from '../data/rachGiaData';
import { BrandLogo } from './BrandLogo';

interface LogoExportModalProps {
  open: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallPwa: () => void;
  onDownloadLogo: () => void;
  onClose: () => void;
}

export function LogoExportModal({
  open,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallPwa,
  onDownloadLogo,
  onClose,
}: LogoExportModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Logo và cài đặt ứng dụng GoLine Shipper"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="sheet-enter cyber-card max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold tracking-wide text-brand">
              Logo &amp; Đóng gói App
            </h2>
            <p className="text-xs text-muted">
              {GOLINE_BRAND.name} · {GOLINE_BRAND.ownerAlias} · {GOLINE_BRAND.displayPhone}
            </p>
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

        <div className="mt-4 flex flex-col items-center rounded-2xl border border-brand/30 bg-canvas p-5">
          <BrandLogo variant="emblem" size="xl" glow />

          <div className="mt-4 flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface-alt px-3 py-2.5">
            <BrandLogo variant="svg" size="sm" />
            <div className="min-w-0 text-left">
              <p className="text-xs font-bold text-ink">Biểu tượng Vector SVG</p>
              <p className="text-[11px] text-muted">Sắc nét ở favicon 16–32px &amp; header</p>
            </div>
          </div>

          <p className="mt-3 text-center text-xs leading-relaxed text-muted">
            Bộ icon chính thức đã đồng bộ cho màn hình chính (<strong className="text-ink">GoLine</strong>), Android adaptive maskable và thẻ chia sẻ Zalo/Facebook.
          </p>

          <div className="mt-4 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
            <a
              href={GOLINE_BRAND.logoSrc}
              download="goline-shipper-512.png"
              onClick={onDownloadLogo}
              className="btn-instant inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-2.5 text-xs font-extrabold text-[#030A04] hover:bg-brand-hover"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tải PNG (512px)</span>
            </a>
            <a
              href={GOLINE_BRAND.logoSvgSrc}
              download="goline-shipper-icon.svg"
              onClick={onDownloadLogo}
              className="btn-instant inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-brand/50 bg-brand-soft px-4 py-2.5 text-xs font-bold text-brand hover:bg-[#173d1b]"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tải SVG Vector</span>
            </a>
          </div>
        </div>

        {!isInstalled && (
          <div className="mt-4 rounded-2xl border border-line bg-surface-alt p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <Smartphone className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <span>Thêm vào màn hình chính điện thoại</span>
            </div>

            {isInstallable ? (
              <button
                type="button"
                onClick={onInstallPwa}
                className="btn-instant mt-3 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-brand/60 bg-brand-soft px-4 text-xs font-bold text-brand hover:bg-brand hover:text-[#030A04]"
              >
                Cài đặt GoLine Shipper ngay
              </button>
            ) : isIOS ? (
              <ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-muted">
                <li>1. Mở trang bằng <strong className="text-ink">Safari</strong> trên iPhone/iPad.</li>
                <li>2. Chạm nút <strong className="text-ink">Chia sẻ (Share)</strong> ở thanh dưới.</li>
                <li>3. Chọn <strong className="text-brand">Thêm vào MH chính</strong> rồi bấm <strong className="text-ink">Thêm</strong>.</li>
              </ol>
            ) : (
              <ol className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-muted">
                <li>1. Chạm menu <strong className="text-ink">⋮</strong> ở góc trên trình duyệt <strong className="text-ink">Chrome</strong>.</li>
                <li>2. Chọn <strong className="text-brand">Thêm vào màn hình chính</strong> hoặc <strong className="text-brand">Cài đặt ứng dụng</strong>.</li>
                <li>3. Xác nhận để lưu biểu tượng <strong className="text-ink">GoLine</strong>.</li>
              </ol>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
