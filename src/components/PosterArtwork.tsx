import { useState } from 'react';
import { Bike, Clock, Expand, MapPin, Phone, ShieldCheck, Zap } from 'lucide-react';
import { DISPLAY_PHONE } from '../types/shipping';

export const POSTER_IMAGE_SRC =
  '/assets/aistudio/939719854_1827623118356631_8614245753559518365_n_80ebb404.webp';

interface PosterArtworkProps {
  compact?: boolean;
  onOpenModal?: () => void;
  onFocusComposer?: () => void;
}

export function PosterArtwork({
  compact = false,
  onOpenModal,
  onFocusComposer,
}: PosterArtworkProps) {
  const [imgError, setImgError] = useState(false);

  if (compact) {
    return (
      <div className="relative h-[400px] w-full overflow-hidden bg-bg sm:h-[480px] lg:h-[520px]">
        {!imgError ? (
          <img
            src={POSTER_IMAGE_SRC}
            alt="Poster Cần gì cũng ship Rạch Giá — Anh Shiper CuTe"
            referrerPolicy="no-referrer"
            onClick={onOpenModal}
            onError={() => setImgError(true)}
            className="h-full w-full cursor-zoom-in object-cover object-top transition-transform duration-300 hover:scale-[1.015]"
          />
        ) : (
          <FallbackPosterContent />
        )}

        {/* Measured bottom gradient scrim for legible overlay controls */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg via-bg/20 to-transparent"
          aria-hidden="true"
        />

        <div className="absolute bottom-3.5 left-3.5 right-3.5 z-10 flex flex-wrap items-end justify-between gap-2.5 sm:bottom-4 sm:left-5 sm:right-5">
          <div className="rounded-2xl border border-white/10 bg-black/75 px-3.5 py-2 backdrop-blur-md">
            <p className="text-[11px] font-extrabold tracking-wider text-gold">CẦN GÌ CŨNG SHIP</p>
            <p className="mt-0.5 text-base font-black leading-none text-white sm:text-lg">
              ANH SHIPER CUTE
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onOpenModal && (
              <button
                type="button"
                onClick={onOpenModal}
                className="btn-instant inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/20 bg-black/80 px-3.5 py-2 text-xs font-extrabold text-white backdrop-blur-md hover:border-gold/60 hover:text-gold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <Expand className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Xem ảnh</span>
              </button>
            )}
            {onFocusComposer && (
              <button
                type="button"
                onClick={onFocusComposer}
                className="btn-instant min-h-[44px] rounded-xl bg-primary px-4 py-2 text-xs font-black text-[#071006] shadow-lg hover:brightness-105 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
              >
                Đặt ship nhanh
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-line bg-bg">
      {!imgError ? (
        <img
          src={POSTER_IMAGE_SRC}
          alt="Poster Cần gì cũng ship Rạch Giá — Anh Shiper CuTe"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-auto w-full object-contain"
        />
      ) : (
        <div className="p-5">
          <FallbackPosterContent />
        </div>
      )}
    </div>
  );
}

function FallbackPosterContent() {
  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#192b14] via-[#0e180b] to-[#070b06] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted">
        <span className="inline-flex items-center gap-1.5 text-primary">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>TP. Rạch Giá · Vĩnh Thanh · Kiên Giang</span>
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums text-gold">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>07:00 – 00:00 mỗi ngày</span>
        </span>
      </div>

      <div className="my-6 flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-primary/40 bg-surface2 text-primary shadow-xl">
          <Bike className="h-12 w-12" strokeWidth={2} aria-hidden="true" />
          <span className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-xl border border-gold/40 bg-[#1a1708] text-gold shadow-md">
            <Zap className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold tracking-wider text-gold">
            Cần gì cũng ship — Đơn tới là chạy
          </p>
          <h2 className="mt-1.5 text-2xl font-black leading-tight tracking-tight text-white text-balance sm:text-3xl">
            Alo là có mặt, giao tận nơi quanh Rạch Giá!
          </h2>
          <p className="mt-2 text-sm font-medium leading-relaxed text-muted">
            Ăn uống · Mua đồ hộ · Lấy hàng giao hàng · Hỗ trợ đi gấp
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/80 pt-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Phone className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted">Hotline / Zalo</p>
            <p className="text-base font-black tracking-wide text-white tabular-nums">{DISPLAY_PHONE}</p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Ship tận nơi · Giá hữu nghị · Uy tín tận tâm</span>
        </div>
      </div>
    </div>
  );
}
