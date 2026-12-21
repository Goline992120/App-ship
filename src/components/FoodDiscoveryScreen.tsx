import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  ShoppingBag,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
import { RACH_GIA_WARDS } from '../data/rachGiaData';
import {
  GroundedSource,
  Store,
  StoreFilterKey,
  UserLocation,
} from '../types/app';
import { formatDistanceKm, isSafeHttpUrl } from '../utils/geoAndStorage';

interface FoodDiscoveryScreenProps {
  stores: Store[];
  userLocation: UserLocation;
  gpsLoading: boolean;
  gpsError: string | null;
  liveLoading: boolean;
  liveError: string | null;
  liveUpdatedAt: string | null;
  liveSummary: string | null;
  mapSources: GroundedSource[];
  webSources: GroundedSource[];
  hasLiveData: boolean;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onBack: () => void;
  onOpenPersonalShopper: (prefillText?: string) => void;
  onRequestGps: () => void;
  onSelectManualWard: (wardId: string) => void;
  onRefreshLive: (query?: string) => void;
  onSelectStore: (store: Store) => void;
}

const FILTERS: Array<{ key: StoreFilterKey; label: string }> = [
  { key: 'nearby', label: 'Gần đây' },
  { key: 'promo', label: 'Có khuyến mãi' },
  { key: 'recommended', label: 'Quán gợi ý' },
];

export function FoodDiscoveryScreen({
  stores,
  userLocation,
  gpsLoading,
  gpsError,
  liveLoading,
  liveError,
  liveUpdatedAt,
  liveSummary,
  mapSources,
  webSources,
  hasLiveData,
  searchQuery,
  onSearchQueryChange,
  onBack,
  onOpenPersonalShopper,
  onRequestGps,
  onSelectManualWard,
  onRefreshLive,
  onSelectStore,
}: FoodDiscoveryScreenProps) {
  const [activeFilter, setActiveFilter] = useState<StoreFilterKey>('nearby');
  const [showWardPicker, setShowWardPicker] = useState<boolean>(false);

  const filteredStores = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = [...stores];

    if (q) {
      list = list.filter(
        (store) =>
          store.name.toLowerCase().includes(q) ||
          store.address.toLowerCase().includes(q) ||
          store.menuItems.some((item) => item.name.toLowerCase().includes(q)),
      );
    }

    if (activeFilter === 'promo') {
      list = list.filter((s) => s.hasPromo);
    } else if (activeFilter === 'recommended') {
      list = list.filter((s) => s.isRecommended || s.rating >= 4.6);
    }

    list.sort((a, b) => a.distanceKm - b.distanceKm);
    return list;
  }, [activeFilter, searchQuery, stores]);

  const currentWardId =
    RACH_GIA_WARDS.find((w) => w.name === userLocation.wardName)?.id ?? RACH_GIA_WARDS[0].id;

  return (
    <div className="tab-enter space-y-4">
      {/* Top Cyberpunk Header */}
      <header className="cyber-card -mx-4 -mt-4 border-x-0 border-t-0 bg-surface px-4 pb-4 pt-3 text-ink sm:mx-0 sm:mt-0 sm:rounded-3xl sm:border sm:px-5 sm:py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại Trang chủ"
              className="btn-instant flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-line bg-surface-alt text-ink hover:border-brand/60 focus-visible:outline-2 focus-visible:outline-brand"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold leading-tight text-brand">
                Thức ăn, uống
              </h1>
              <p className="truncate text-xs text-muted">{userLocation.wardName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRefreshLive(searchQuery)}
            disabled={liveLoading}
            className="btn-instant inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-brand/40 bg-brand-soft px-3 py-2 text-xs font-bold text-brand hover:bg-[#173d1b] disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${liveLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Làm mới thực đơn</span>
          </button>
        </div>

        {/* Search Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onRefreshLive(searchQuery);
          }}
          className="relative mt-3.5"
        >
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Nhập tên món hoặc tên cửa hàng..."
            aria-label="Tìm tên món hoặc cửa hàng"
            className="min-h-[46px] w-full rounded-2xl border border-line bg-canvas pl-10 pr-24 text-sm font-medium text-ink placeholder:text-muted/80 focus:border-brand focus:outline-none"
          />
          <button
            type="submit"
            disabled={liveLoading}
            className="btn-instant absolute right-1.5 top-1/2 min-h-[34px] -translate-y-1/2 rounded-xl bg-brand px-3 text-xs font-extrabold text-[#030A04] hover:bg-brand-hover disabled:opacity-60"
          >
            Tìm live
          </button>
        </form>
      </header>

      {/* Real-time Geolocation & Cache Timestamp Bar */}
      <section className="rounded-2xl bg-surface p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
              <span className="truncate">{userLocation.wardName}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-muted tabular-nums">
              {userLocation.latitude.toFixed(4)}, {userLocation.longitude.toFixed(4)}
              {userLocation.source === 'gps' ? ' · GPS thực tế' : ' · Khu vực đã chọn'}
              {liveUpdatedAt ? ` · Cập nhật lúc ${liveUpdatedAt}` : ''}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onRequestGps}
              disabled={gpsLoading}
              className="btn-instant inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-brand/40 bg-brand-soft px-3 py-2 text-xs font-bold text-brand hover:bg-[#173d1b] disabled:opacity-60 whitespace-nowrap"
            >
              {gpsLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Cập nhật vị trí hiện tại</span>
            </button>
            <button
              type="button"
              onClick={() => setShowWardPicker((prev) => !prev)}
              className="btn-instant min-h-[40px] rounded-xl border border-line bg-surface-alt px-3 py-2 text-xs font-semibold text-ink hover:border-brand/60 whitespace-nowrap"
            >
              Đổi phường
            </button>
          </div>
        </div>

        {(showWardPicker || gpsError) && (
          <div className="mt-3 border-t border-line pt-3">
            {gpsError && (
              <p className="mb-2 text-xs font-medium text-closed">{gpsError}</p>
            )}
            <label htmlFor="ward-fallback-select" className="block text-xs font-semibold text-muted">
              Chọn nhanh phường tại TP. Rạch Giá (khi tắt GPS):
            </label>
            <select
              id="ward-fallback-select"
              value={currentWardId}
              onChange={(e) => {
                onSelectManualWard(e.target.value);
                setShowWardPicker(false);
              }}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-line bg-canvas px-3 text-sm font-medium text-ink focus:border-brand focus:outline-none"
            >
              {RACH_GIA_WARDS.map((ward) => (
                <option key={ward.id} value={ward.id}>
                  {ward.fullName}
                </option>
              ))}
            </select>
          </div>
        )}

        {liveError && (
          <p className="mt-2.5 border-t border-line pt-2.5 text-xs font-medium text-closed">
            {liveError}
          </p>
        )}

        {!liveError && liveSummary && (
          <p className="mt-2.5 border-t border-line pt-2.5 text-xs text-muted">
            {hasLiveData ? 'Đồng bộ trực tiếp: ' : ''}
            {liveSummary}
          </p>
        )}
      </section>

      {/* Prominent Personal Shopper CTA */}
      <button
        type="button"
        onClick={() => onOpenPersonalShopper(searchQuery)}
        className="btn-instant flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl border border-brand/50 bg-brand-soft px-5 py-3.5 text-sm font-extrabold text-brand hover:bg-[#173d1b] focus-visible:outline-2 focus-visible:outline-brand"
      >
        <ShoppingBag className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>Mua hộ theo yêu cầu</span>
      </button>

      {/* Filter Segmented Controls */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5" role="tablist">
        {FILTERS.map((filter) => {
          const isActive = activeFilter === filter.key;
          return (
            <button
              key={filter.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveFilter(filter.key)}
              className={`btn-instant min-h-[40px] shrink-0 rounded-xl border px-4 py-2 text-xs font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-brand ${
                isActive
                  ? 'border-brand bg-brand text-[#030A04]'
                  : 'border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Loading Indicator */}
      {liveLoading && (
        <div className="flex items-center gap-3 rounded-2xl border border-brand/40 bg-surface p-4 text-sm font-medium text-ink">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand" aria-hidden="true" />
          <span>Đang tìm quán ăn & thực đơn thực tế quanh {userLocation.wardName}…</span>
        </div>
      )}

      {/* Store List */}
      {filteredStores.length === 0 ? (
        <div className="cyber-card rounded-3xl p-6 text-center">
          <p className="text-base font-extrabold text-ink">
            Chưa tìm thấy quán khớp &ldquo;{searchQuery.trim()}&rdquo;
          </p>
          <p className="mt-1.5 text-sm text-muted">
            Bạn có thể bấm nút bên dưới để nhờ Goline Shipper tìm mua món này tại Rạch Giá ngay.
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => onOpenPersonalShopper(searchQuery.trim())}
              className="btn-instant min-h-[48px] rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
            >
              Đặt mua hộ món này theo yêu cầu
            </button>
            <button
              type="button"
              onClick={() => {
                onSearchQueryChange('');
                setActiveFilter('nearby');
              }}
              className="btn-instant min-h-[48px] rounded-2xl bg-surface-alt px-5 py-3 text-sm font-semibold text-ink hover:bg-line/70"
            >
              Xem lại danh sách quán
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filteredStores.map((store) => (
            <button
              key={store.id}
              type="button"
              onClick={() => onSelectStore(store)}
              className="btn-instant flex w-full gap-3.5 rounded-2xl bg-surface p-3.5 text-left shadow-sm hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand"
            >
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-alt sm:h-28 sm:w-28">
                {store.thumbnail ? (
                  <img
                    src={store.thumbnail}
                    alt={store.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-brand-soft px-2 text-center text-brand">
                    <UtensilsCrossed className="h-6 w-6" aria-hidden="true" />
                    <span className="mt-1 text-[10px] font-bold">
                      {store.isLive ? 'Bản đồ' : 'Quán'}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col">
                <h2 className="line-clamp-1 text-[15px] font-extrabold text-ink">{store.name}</h2>
                <p className="mt-0.5 line-clamp-1 text-xs text-muted">{store.address}</p>

                <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
                  <span className={store.isOpen ? 'font-bold text-open' : 'font-bold text-closed'}>
                    {store.isOpen ? 'MỞ CỬA' : 'TẠM ĐÓNG'}
                  </span>
                  <span className="text-muted" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-muted tabular-nums">
                    <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {store.hours}
                  </span>
                </div>

                <div className="mt-1 flex items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center gap-0.5 font-semibold text-ink tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-amber text-amber" aria-hidden="true" />
                    {store.rating.toFixed(1)}
                  </span>
                  <span className="text-muted" aria-hidden="true">·</span>
                  <span className="font-bold text-brand tabular-nums">
                    {formatDistanceKm(store.distanceKm)}
                  </span>
                  {store.isLive && (
                    <>
                      <span className="text-muted" aria-hidden="true">·</span>
                      <span className="font-medium text-muted">Thực tế</span>
                    </>
                  )}
                </div>

                {store.promoText && (
                  <p className="mt-auto line-clamp-1 pt-1.5 text-xs font-semibold text-brand">
                    {store.promoText}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* One-tap Custom Shopper fallback even when results exist */}
      {searchQuery.trim() && filteredStores.length > 0 && (
        <button
          type="button"
          onClick={() => onOpenPersonalShopper(searchQuery.trim())}
          className="btn-instant flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-surface-alt px-4 py-3 text-xs font-bold text-ink hover:bg-line/70"
        >
          Chưa thấy đúng quán? Đặt mua hộ &ldquo;{searchQuery.trim()}&rdquo; theo yêu cầu
        </button>
      )}

      {/* Grounded Google Maps & Web Sources (rendered as clickable links) */}
      {(mapSources.length > 0 || webSources.length > 0) && (
        <section className="rounded-2xl bg-surface p-4 shadow-sm">
          <h3 className="text-xs font-bold text-ink">Nguồn dữ liệu bản đồ & thực đơn</h3>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-2">
            {[...mapSources, ...webSources]
              .filter((src) => isSafeHttpUrl(src.url))
              .slice(0, 8)
              .map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[32px] max-w-full items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  <span className="truncate">{src.name}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
