import { useMemo, useState } from 'react';
import {
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { CartItem, MenuItem, MenuItemCategory, Store, UserLocation } from '../types/app';
import {
  calculateShippingFee,
  formatDistanceKm,
  formatVND,
  isSafeHttpUrl,
} from '../utils/geoAndStorage';

interface StoreMenuDrawerProps {
  store: Store | null;
  cart: CartItem[];
  userLocation: UserLocation;
  defaultPhone: string;
  onClose: () => void;
  onAddItem: (item: MenuItem) => void;
  onDecrementItem: (itemId: string) => void;
  onPlaceOrder: (payload: {
    store: Store;
    address: string;
    phone: string;
    note: string;
    subtotal: number;
    shippingFee: number;
    total: number;
  }) => void;
}

const DISH_CATEGORIES: Array<'Tất cả' | MenuItemCategory> = [
  'Tất cả',
  'Món chính',
  'Đồ uống',
  'Ăn vặt',
];

export function StoreMenuDrawer({
  store,
  cart,
  userLocation,
  defaultPhone,
  onClose,
  onAddItem,
  onDecrementItem,
  onPlaceOrder,
}: StoreMenuDrawerProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Tất cả' | MenuItemCategory>('Tất cả');
  const [deliveryAddress, setDeliveryAddress] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [showCheckoutStep, setShowCheckoutStep] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const visibleMenu = useMemo(() => {
    if (!store) return [];
    if (selectedCategory === 'Tất cả') return store.menuItems;
    return store.menuItems.filter((m) => m.category === selectedCategory);
  }, [selectedCategory, store]);

  const cartMap = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((c) => map.set(c.item.id, c.quantity));
    return map;
  }, [cart]);

  const subtotal = useMemo(
    () => cart.reduce((sum, c) => sum + c.item.price * c.quantity, 0),
    [cart],
  );
  const totalCount = useMemo(() => cart.reduce((sum, c) => sum + c.quantity, 0), [cart]);

  if (!store) return null;

  const shippingFee = calculateShippingFee(store.distanceKm);
  const total = subtotal + shippingFee;

  const handleConfirmOrder = () => {
    const finalAddress = deliveryAddress.trim() || `${userLocation.wardName}`;
    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 9) {
      setFormError('Vui lòng nhập số điện thoại liên hệ hợp lệ.');
      return;
    }
    setFormError(null);
    onPlaceOrder({
      store,
      address: finalAddress,
      phone: cleanPhone,
      note: note.trim(),
      subtotal,
      shippingFee,
      total,
    });
    setShowCheckoutStep(false);
    setNote('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Thực đơn ${store.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm lg:items-center lg:p-6"
    >
      <div className="sheet-enter flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-canvas shadow-2xl lg:rounded-3xl">
        {/* Store Hero Header */}
        <div className="relative h-44 shrink-0 bg-brand-soft">
          {store.thumbnail ? (
            <img
              src={store.thumbnail}
              alt={store.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-brand">
              <UtensilsCrossed className="h-12 w-12" aria-hidden="true" />
            </div>
          )}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thực đơn"
            className="btn-instant absolute right-3.5 top-3.5 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm hover:bg-black/75"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="absolute bottom-3.5 left-4 right-4 text-white">
            <h2 className="text-xl font-extrabold leading-tight">{store.name}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-white/90">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{store.address}</span>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className={store.isOpen ? 'font-bold text-[#86EFAC]' : 'font-bold text-[#FCA5A5]'}>
                {store.isOpen ? 'MỞ CỬA' : 'TẠM ĐÓNG'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber text-amber" aria-hidden="true" />
                {store.rating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatDistanceKm(store.distanceKm)}</span>
              <span aria-hidden="true">·</span>
              <span>{store.hours}</span>
            </div>
          </div>
        </div>

        {/* Scrollable Menu Body */}
        <div className="flex-1 overflow-y-auto p-4 pb-28">
          {/* Google Maps Link + Review Snippets */}
          {(isSafeHttpUrl(store.mapsUrl) || (store.reviewSnippets && store.reviewSnippets.length > 0)) && (
            <div className="mb-3 rounded-2xl bg-surface p-3.5 text-xs shadow-sm">
              {isSafeHttpUrl(store.mapsUrl) && (
                <a
                  href={store.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-brand hover:underline"
                >
                  <span>Xem vị trí quán trên Google Maps</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {store.reviewSnippets && store.reviewSnippets.length > 0 && (
                <div className="mt-2 space-y-1 text-muted">
                  {store.reviewSnippets.map((snippet, idx) => (
                    <p key={idx} className="leading-relaxed">
                      &ldquo;{snippet}&rdquo;
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {!showCheckoutStep ? (
            <>
              {/* Category Tabs */}
              <div className="mb-3 flex items-center gap-2 overflow-x-auto no-scrollbar" role="tablist">
                {DISH_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`btn-instant min-h-[38px] shrink-0 rounded-xl border px-3.5 py-1.5 text-xs font-bold whitespace-nowrap ${
                        active
                          ? 'border-brand bg-brand text-[#030A04]'
                          : 'border-line bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Dishes */}
              <div className="space-y-2.5">
                {visibleMenu.length === 0 ? (
                  <div className="rounded-2xl border border-line bg-surface p-5 text-center text-sm text-muted">
                    Chưa có món trong nhóm {selectedCategory}.
                  </div>
                ) : (
                  visibleMenu.map((dish) => {
                    const qty = cartMap.get(dish.id) ?? 0;
                    return (
                      <div
                        key={dish.id}
                        className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-muted">{dish.category}</p>
                          <h3 className="mt-0.5 text-sm font-extrabold text-ink">{dish.name}</h3>
                          {dish.note && (
                            <p className="mt-0.5 text-xs leading-relaxed text-muted">{dish.note}</p>
                          )}
                          <p className="mt-1.5 text-sm font-extrabold text-brand tabular-nums">
                            {formatVND(dish.price)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 self-center">
                          {qty > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={() => onDecrementItem(dish.id)}
                                aria-label={`Giảm số lượng ${dish.name}`}
                                className="btn-instant flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-line bg-surface-alt text-ink hover:border-brand/60"
                              >
                                <Minus className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <span className="min-w-[20px] text-center text-sm font-extrabold text-ink tabular-nums">
                                {qty}
                              </span>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onAddItem(dish)}
                            aria-label={`Thêm ${dish.name} vào giỏ`}
                            className="btn-instant flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl bg-brand text-[#030A04] hover:bg-brand-hover"
                          >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4 rounded-2xl bg-surface p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-ink">Thông tin giao hàng</h3>
                <button
                  type="button"
                  onClick={() => setShowCheckoutStep(false)}
                  className="text-xs font-bold text-brand hover:underline"
                >
                  Thêm món
                </button>
              </div>

              <div className="space-y-1.5 border-b border-line pb-3 text-sm">
                {cart.map((c) => (
                  <div key={c.item.id} className="flex justify-between gap-2">
                    <span className="text-ink">
                      <strong className="tabular-nums">{c.quantity}x</strong> {c.item.name}
                    </span>
                    <span className="shrink-0 font-semibold text-ink tabular-nums">
                      {formatVND(c.item.price * c.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <label htmlFor="drawer-address" className="block text-xs font-bold text-ink">
                  Địa chỉ nhận hàng
                </label>
                <input
                  id="drawer-address"
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder={`Mặc định: ${userLocation.wardName}`}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="drawer-phone" className="block text-xs font-bold text-ink">
                  Số điện thoại nhận hàng
                </label>
                <input
                  id="drawer-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Nhập số điện thoại nhận hàng của bạn"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="drawer-note" className="block text-xs font-bold text-ink">
                  Ghi chú cho quán / shipper
                </label>
                <input
                  id="drawer-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Ít đường, để nước mắm riêng..."
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>

              {formError && <p className="text-xs font-semibold text-closed">{formError}</p>}
            </div>
          )}
        </div>

        {/* Sticky Bottom Cart Bar */}
        <div className="pb-safe shrink-0 border-t border-line bg-surface px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.06)]">
          {totalCount === 0 ? (
            <p className="py-2 text-center text-xs font-medium text-muted">
              Chọn dấu <strong className="text-ink">+</strong> để thêm món vào giỏ · Phí ship dự kiến{' '}
              <strong className="text-brand tabular-nums">{formatVND(shippingFee)}</strong> ({formatDistanceKm(store.distanceKm)})
            </p>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>
                  Tạm tính (<strong className="text-ink tabular-nums">{totalCount}</strong> món) + ship{' '}
                  <span className="tabular-nums">{formatVND(shippingFee)}</span>
                </span>
                <span className="text-base font-extrabold text-brand tabular-nums">
                  {formatVND(total)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (showCheckoutStep) {
                    handleConfirmOrder();
                  } else {
                    setShowCheckoutStep(true);
                  }
                }}
                className="btn-instant cyber-glow flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
              >
                {showCheckoutStep ? `XÁC NHẬN ĐẶT ĐƠN · ${formatVND(total)}` : 'TIẾP TỤC ĐẶT ĐƠN'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
