import {
  ChevronRight,
  Clock,
  Download,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  PhoneCall,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
import { GOLINE_BRAND } from '../data/rachGiaData';
import { NewsItem, Store, UserLocation } from '../types/app';
import { formatDistanceKm, getTimeGreeting } from '../utils/geoAndStorage';

interface HomeScreenProps {
  userLocation: UserLocation;
  featuredStores: Store[];
  newsItems: NewsItem[];
  onOpenFoodDiscovery: () => void;
  onOpenPersonalShopper: () => void;
  onOpenQuickActions: () => void;
  onOpenLogoExport: () => void;
  onSelectStore: (store: Store) => void;
  onSelectNews: (item: NewsItem) => void;
}

export function HomeScreen({
  userLocation,
  featuredStores,
  newsItems,
  onOpenFoodDiscovery,
  onOpenPersonalShopper,
  onOpenQuickActions,
  onOpenLogoExport,
  onSelectStore,
  onSelectNews,
}: HomeScreenProps) {
  const greeting = getTimeGreeting();

  return (
    <div className="tab-enter space-y-5 lg:space-y-6">
      {/* Cyberpunk Greeting Hero Card with Goline Shipper Logo */}
      <section className="cyber-card overflow-hidden rounded-3xl">
        <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12 lg:items-center lg:gap-6 lg:p-6">
          <div className="flex items-center gap-4 lg:col-span-7">
            <button
              type="button"
              onClick={onOpenLogoExport}
              aria-label="Xem và tải logo Goline Shipper"
              className="btn-instant cyber-glow relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-brand/60 bg-black sm:h-28 sm:w-28 lg:h-32 lg:w-32"
            >
              <img
                src={GOLINE_BRAND.logoSrc}
                alt="Goline Shipper — Hùng Sữa 0839190963"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </button>

            <div className="min-w-0 flex-1">
              <p className="inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-muted">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                <span className="truncate">{userLocation.wardName}</span>
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-wide text-ink text-balance sm:text-3xl">
                {GOLINE_BRAND.name}
              </h1>
              <p className="mt-1 text-xs font-medium text-muted sm:text-sm">
                {greeting} · {GOLINE_BRAND.ownerAlias} ·{' '}
                <span className="font-bold text-brand tabular-nums">{GOLINE_BRAND.displayPhone}</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a
                  href={GOLINE_BRAND.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-instant inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-3.5 py-1.5 text-xs font-extrabold text-[#030A04] hover:bg-brand-hover whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Zalo</span>
                </a>
                <a
                  href={`mailto:${GOLINE_BRAND.email}`}
                  className="btn-instant inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-brand/40 bg-brand-soft px-3.5 py-1.5 text-xs font-bold text-brand hover:bg-[#173d1b] whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Gmail</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenLogoExport}
                  className="btn-instant inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line bg-surface-alt px-3 py-1.5 text-xs font-bold text-ink hover:border-brand/60 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                  <span>Logo & App</span>
                </button>
              </div>
            </div>
          </div>

          {/* Two Primary Service Selector Cards */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <button
              type="button"
              onClick={onOpenFoodDiscovery}
              className="btn-instant flex min-h-[120px] flex-col items-start justify-between rounded-2xl border border-brand/40 bg-brand-soft p-4 text-left hover:border-brand focus-visible:outline-2 focus-visible:outline-brand"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-[#030A04]">
                <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="mt-3">
                <p className="font-display text-[15px] font-bold text-ink">Thức ăn, uống</p>
                <p className="mt-0.5 text-xs text-muted">Quán ngon gần bạn</p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenPersonalShopper}
              className="btn-instant flex min-h-[120px] flex-col items-start justify-between rounded-2xl border border-line bg-surface-alt p-4 text-left hover:border-brand/50 focus-visible:outline-2 focus-visible:outline-brand"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber/50 bg-[#2a2408] text-amber">
                <Package className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="mt-3">
                <p className="font-display text-[15px] font-bold text-ink">Giao hàng / Mua hộ</p>
                <p className="mt-0.5 text-xs text-muted">Gửi ngay Zalo & Gmail</p>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Quick Support Trigger */}
      <section>
        <button
          type="button"
          onClick={onOpenQuickActions}
          className="btn-instant cyber-glow flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl bg-brand px-5 py-3.5 text-left text-[#030A04] hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-white"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/15">
              <PhoneCall className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold">
                Hỗ trợ nhanh & tính cước phí
              </p>
              <p className="truncate text-xs font-medium text-[#030A04]/80">
                Yêu cầu gọi lại {GOLINE_BRAND.displayPhone} hoặc nhập địa chỉ xem giá
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </button>
      </section>

      {/* Desktop 2-column split: Featured nearby stores + Promo notices */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display text-lg font-bold text-ink">Gợi ý gần bạn</h2>
            <button
              type="button"
              onClick={onOpenFoodDiscovery}
              className="btn-instant min-h-[40px] px-2 text-sm font-bold text-brand hover:underline whitespace-nowrap"
            >
              Xem tất cả
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {featuredStores.slice(0, 4).map((store) => (
              <button
                key={store.id}
                type="button"
                onClick={() => onSelectStore(store)}
                className="btn-instant cyber-card flex flex-col overflow-hidden rounded-2xl text-left hover:border-brand/60 focus-visible:outline-2 focus-visible:outline-brand"
              >
                <div className="relative h-32 w-full bg-surface-alt">
                  {store.thumbnail ? (
                    <img
                      src={store.thumbnail}
                      alt={store.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-brand-soft text-brand">
                      <UtensilsCrossed className="h-8 w-8" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-3.5">
                  <h3 className="line-clamp-1 text-sm font-extrabold text-ink">{store.name}</h3>
                  <p className="mt-1 line-clamp-1 text-xs text-muted">{store.address}</p>

                  <div className="mt-auto flex items-center gap-1.5 pt-2.5 text-xs">
                    <span className={store.isOpen ? 'font-bold text-open' : 'font-bold text-closed'}>
                      {store.isOpen ? 'MỞ CỬA' : 'TẠM ĐÓNG'}
                    </span>
                    <span className="text-muted" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 font-semibold text-ink tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-amber text-amber" aria-hidden="true" />
                      {store.rating.toFixed(1)}
                    </span>
                    <span className="text-muted" aria-hidden="true">·</span>
                    <span className="font-medium text-muted tabular-nums">
                      {formatDistanceKm(store.distanceKm)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Promo & Dispatch Notices */}
        <section className="space-y-3 lg:col-span-5">
          <div className="px-1">
            <h2 className="font-display text-lg font-bold text-ink">Thông báo & ưu đãi</h2>
          </div>

          <div className="space-y-3">
            {newsItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNews(item)}
                className="btn-instant cyber-card block w-full rounded-2xl p-4 text-left hover:border-brand/60 focus-visible:outline-2 focus-visible:outline-brand"
              >
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span
                    className={`font-bold ${
                      item.highlightColor === 'amber' ? 'text-amber' : 'text-brand'
                    }`}
                  >
                    {item.tag}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {item.dateLabel}
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-extrabold leading-snug text-ink">
                  {item.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                  {item.excerpt}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
