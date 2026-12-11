import { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bike,
  Check,
  Clock,
  Copy,
  MessageCircle,
  Phone,
  ShoppingBag,
  Users,
  Zap,
} from 'lucide-react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { OrderHubSection } from './components/OrderHubSection';
import { POSTER_IMAGE_SRC, PosterArtwork } from './components/PosterArtwork';
import { PosterModal } from './components/PosterModal';
import { QuickOrderComposer } from './components/QuickOrderComposer';
import { ServicesSection } from './components/ServicesSection';
import {
  DISPLAY_PHONE,
  OrderDraft,
  RAW_PHONE,
  ServiceOption,
  TabKey,
  ToastState,
  ToastTone,
  ZALO_URL,
} from './types/shipping';
import {
  buildOrderMessage,
  copyTextSafely,
  formatDistanceLabel,
  loadOrdersFromStorage,
  saveOrdersToStorage,
} from './utils/shipping';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('order');
  const [activeServiceType, setActiveServiceType] = useState<string>('');
  const [pickup, setPickup] = useState<string>('');
  const [dropoff, setDropoff] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [distanceKm, setDistanceKm] = useState<number>(4);
  const [orders, setOrders] = useState<OrderDraft[]>(() => loadOrdersFromStorage());
  const [copiedPhone, setCopiedPhone] = useState<boolean>(false);
  const [isPosterModalOpen, setIsPosterModalOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState>({
    id: 0,
    message: '',
    tone: 'primary',
    visible: false,
  });

  const toastTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const mobileComposerRef = useRef<HTMLElement | null>(null);
  const desktopComposerRef = useRef<HTMLElement | null>(null);
  const mobilePickupRef = useRef<HTMLInputElement | null>(null);
  const desktopPickupRef = useRef<HTMLInputElement | null>(null);
  const mobileNoteRef = useRef<HTMLInputElement | null>(null);
  const desktopNoteRef = useRef<HTMLInputElement | null>(null);

  const isDesktopViewport = () =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;

  const getActiveComposerElements = () => {
    const isDesktop = isDesktopViewport();
    return {
      section: isDesktop ? desktopComposerRef.current : mobileComposerRef.current,
      pickupInput: isDesktop ? desktopPickupRef.current : mobilePickupRef.current,
      noteInput: isDesktop ? desktopNoteRef.current : mobileNoteRef.current,
    };
  };

  useEffect(() => {
    saveOrdersToStorage(orders);
  }, [orders]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const showToast = (message: string, tone: ToastTone = 'primary') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, tone, visible: true });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2400);
  };

  const handleCopyPhone = async () => {
    await copyTextSafely(RAW_PHONE, phoneInputRef.current);
    setCopiedPhone(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedPhone(false), 1800);
    showToast(`Đã sao chép số ${DISPLAY_PHONE}!`, 'primary');
  };

  const handleSelectPreset = (serviceName: string) => {
    setActiveServiceType(serviceName);
    if (!note.trim()) {
      setNote(`${serviceName} tại Rạch Giá`);
    }
    showToast(`Đã chọn dịch vụ: ${serviceName}`, 'primary');
  };

  const handleSelectServiceFromList = (service: ServiceOption) => {
    setActiveServiceType(service.name);
    setNote(service.defaultNote);
    setActiveTab('order');
    window.setTimeout(() => {
      const { section, noteInput } = getActiveComposerElements();
      section?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      noteInput?.focus();
    }, 100);
    showToast(`Đã chọn "${service.name}" — điền thêm điểm lấy/giao nhé!`, 'primary');
  };

  const handleFocusComposer = () => {
    setActiveTab('order');
    window.setTimeout(() => {
      const { section, pickupInput } = getActiveComposerElements();
      section?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      pickupInput?.focus();
    }, 100);
    showToast('Sẵn sàng nhận đơn ship tại Rạch Giá!', 'primary');
  };

  const handleClearOrder = () => {
    setActiveServiceType('');
    setPickup('');
    setDropoff('');
    setNote('');
    setDistanceKm(4);
    showToast('Đã xoá nội dung đơn nhanh', 'primary');
  };

  const handleCopyOrder = async () => {
    const msg = buildOrderMessage({
      serviceType: activeServiceType,
      pickup,
      dropoff,
      note,
      km: distanceKm,
    });
    const { noteInput } = getActiveComposerElements();
    await copyTextSafely(msg, noteInput);
    showToast('Đã sao chép tin nhắn đặt ship!', 'primary');
  };

  const handleSaveOrder = () => {
    const cleanPickup = pickup.trim();
    const cleanDropoff = dropoff.trim();
    const cleanNote = note.trim();
    const summaryText =
      [cleanPickup && `Lấy: ${cleanPickup}`, cleanDropoff && `Giao: ${cleanDropoff}`, cleanNote]
        .filter(Boolean)
        .join(' · ') || `Đơn ship nhanh (~${formatDistanceLabel(distanceKm)}) tại Rạch Giá`;

    const rawMessage = buildOrderMessage({
      serviceType: activeServiceType,
      pickup: cleanPickup,
      dropoff: cleanDropoff,
      note: cleanNote,
      km: distanceKm,
    });

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    const newOrder: OrderDraft = {
      id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      service: activeServiceType || 'Ship nhanh Rạch Giá',
      summary: summaryText,
      rawMessage,
      status: 'pending',
      timeLabel: `Lưu lúc ${hh}:${mm} · ~${formatDistanceLabel(distanceKm)}`,
    };

    setOrders((prev) => [newOrder, ...prev].slice(0, 20));
    showToast('Đã lưu đơn vào mục Đơn & Tuyển!', 'primary');
  };

  const handleSendZaloOrder = async () => {
    const msg = buildOrderMessage({
      serviceType: activeServiceType,
      pickup,
      dropoff,
      note,
      km: distanceKm,
    });
    const { noteInput } = getActiveComposerElements();
    await copyTextSafely(msg, noteInput);
    showToast('Đã chép đơn & đang mở Zalo…', 'blue');
  };

  const handleToggleOrderStatus = (id: string) => {
    setOrders((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: item.status === 'sent' ? 'pending' : 'sent' } : item,
      ),
    );
    showToast('Đã cập nhật trạng thái đơn', 'primary');
  };

  const handleCopySavedOrder = async (order: OrderDraft) => {
    const text = order.rawMessage || `${order.service}: ${order.summary}`;
    await copyTextSafely(text);
    showToast('Đã sao chép nội dung đơn đã lưu!', 'primary');
  };

  const handleDeleteOrder = (id: string) => {
    setOrders((prev) => prev.filter((item) => item.id !== id));
    showToast('Đã xoá đơn khỏi danh sách', 'gold');
  };

  const handleClearAllOrders = () => {
    setOrders([]);
    showToast('Đã xoá toàn bộ đơn nháp', 'gold');
  };

  const handleCopyApplyTemplate = async () => {
    const applyText = `Ứng tuyển shipper cùng Anh Shiper CuTe tại Rạch Giá (18–40 tuổi, có xe máy riêng, smartphone rành đường, thái độ tốt, thật thà). SĐT liên hệ: ${DISPLAY_PHONE}`;
    await copyTextSafely(applyText);
    showToast('Đã sao chép mẫu đăng ký shipper!', 'gold');
  };

  const switchMobileTab = (tab: TabKey) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollDesktopSection = (elementId: string) => {
    document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-bg text-[#f3f6ec]">
      {/* Live Feedback Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-20 left-1/2 z-50 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full border border-primary/50 bg-surface/95 px-4 py-2.5 text-xs font-extrabold text-[#f3f6ec] shadow-2xl backdrop-blur transition-all duration-150 lg:bottom-6 ${
          toast.visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        }`}
      >
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${
            toast.tone === 'gold'
              ? 'bg-gold'
              : toast.tone === 'blue'
                ? 'bg-[#0a6cff]'
                : 'bg-primary'
          }`}
        />
        <span className="truncate">{toast.message}</span>
      </div>

      {/* Top Navigation Bar — 3 clean zones on desktop, compact 1-row bar on mobile */}
      <header className="sticky top-0 z-30 overflow-hidden border-b border-line bg-bg/95 backdrop-blur-md">
        <img
          src={POSTER_IMAGE_SRC}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-25"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-bg/90 via-bg/75 to-bg/90"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              switchMobileTab('order');
            }}
            className="text-base font-black tracking-tight text-primary whitespace-nowrap shrink-0 sm:text-lg"
          >
            Anh Shiper CuTe
          </a>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-muted lg:flex">
            <button
              type="button"
              onClick={() => scrollDesktopSection('desktop-quickOrderBox')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Đặt ship
            </button>
            <button
              type="button"
              onClick={() => scrollDesktopSection('services-section')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Dịch vụ
            </button>
            <button
              type="button"
              onClick={() => scrollDesktopSection('hub-section')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Đơn nháp ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => scrollDesktopSection('recruitment-section')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Tuyển shipper
            </button>
          </nav>

          <a
            href={`tel:${RAW_PHONE}`}
            onClick={() => showToast(`Đang mở cuộc gọi ${DISPLAY_PHONE}…`, 'primary')}
            className="btn-instant inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-xs font-black text-[#071006] hover:brightness-105 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
          >
            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{DISPLAY_PHONE}</span>
          </a>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="mx-auto max-w-6xl px-4 pb-24 pt-4 sm:px-6 lg:pb-12 lg:pt-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column (7 cols on desktop): Hero Poster + Hotline + Services */}
          <div className="space-y-6 lg:col-span-7">
            {/* Hero & Direct Contact Card (Visible on 'order' tab on mobile, always visible on desktop) */}
            <section className={activeTab === 'order' ? 'tab-enter block' : 'hidden lg:block'}>
              <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_24px_70px_rgba(0,0,0,0.45)]">
                <PosterArtwork
                  compact
                  onOpenModal={() => {
                    setIsPosterModalOpen(true);
                    showToast('Đang mở poster đầy đủ', 'gold');
                  }}
                  onFocusComposer={handleFocusComposer}
                />

                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
                    <span>Rạch Giá · Vĩnh Thanh · Kiên Giang</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums text-primary">07:00 – 00:00 mỗi ngày</span>
                  </div>

                  <h1 className="mt-2 text-3xl font-black leading-tight tracking-tight text-white text-balance sm:text-4xl">
                    Anh Shiper CuTe
                  </h1>
                  <p className="mt-2 max-w-xl text-base font-medium leading-relaxed text-muted">
                    Đơn tới là chạy, không ngại đường xa — Cần gì alo là có mặt!
                  </p>

                  {/* Interactive trust triggers */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        showToast('Cam kết giao đúng địa chỉ, ship tận nơi tại Rạch Giá!', 'primary')
                      }
                      className="btn-instant inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-surface2 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#22331f] whitespace-nowrap"
                    >
                      <BadgeCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                      <span>Ship tận nơi</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        showToast('Nhận đơn chạy liền — giao hỏa tốc quanh Rạch Giá!', 'primary')
                      }
                      className="btn-instant inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-surface2 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#22331f] whitespace-nowrap"
                    >
                      <Zap className="h-4 w-4 text-gold" aria-hidden="true" />
                      <span>Giao hàng nhanh</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        showToast('Mở cửa 07:00 – 00:00 mỗi ngày tại Rạch Giá & Vĩnh Thanh!', 'primary')
                      }
                      className="btn-instant inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-surface2 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#22331f] whitespace-nowrap"
                    >
                      <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                      <span className="tabular-nums">07:00 – 00:00</span>
                    </button>
                  </div>

                  {/* Primary Call & Zalo CTAs */}
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <a
                      href={`tel:${RAW_PHONE}`}
                      onClick={() => showToast(`Đang mở cuộc gọi ${DISPLAY_PHONE}…`, 'primary')}
                      className="btn-instant flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-extrabold text-[#071006] shadow-lg shadow-primary/20 hover:brightness-105 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Gọi ngay</span>
                    </a>

                    <a
                      href={ZALO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => showToast('Đang mở Zalo Anh Shiper CuTe…', 'blue')}
                      className="btn-instant flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-line bg-[#0a6cff] px-4 py-3 text-sm font-extrabold text-white hover:brightness-110 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Nhắn Zalo</span>
                    </a>
                  </div>

                  {/* Copyable Hotline Row */}
                  <div className="mt-3 flex items-center gap-2 rounded-2xl border border-line bg-surface2 p-2 pl-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-muted">Hotline / Zalo</p>
                      <input
                        ref={phoneInputRef}
                        readOnly
                        aria-label={`Số điện thoại ${DISPLAY_PHONE}`}
                        className="w-full bg-transparent text-lg font-black tracking-wide text-white tabular-nums outline-none"
                        value={DISPLAY_PHONE}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      className="btn-instant inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-[#071006] hover:brightness-105 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
                    >
                      {copiedPhone ? (
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{copiedPhone ? 'Đã chép' : 'Chép số'}</span>
                    </button>
                  </div>

                  <p className="mt-3 text-center text-xs font-semibold text-muted">
                    Mai dô mai dô — alo là chạy!
                  </p>
                </div>
              </div>
            </section>

            {/* Mobile Quick Order Composer (shown on 'order' tab on mobile, moved to right column on lg) */}
            <div className={activeTab === 'order' ? 'tab-enter block lg:hidden' : 'hidden'}>
              <QuickOrderComposer
                idPrefix="mobile"
                sectionRef={mobileComposerRef}
                pickupInputRef={mobilePickupRef}
                noteInputRef={mobileNoteRef}
                activeServiceType={activeServiceType}
                pickup={pickup}
                dropoff={dropoff}
                note={note}
                distanceKm={distanceKm}
                onSelectPreset={handleSelectPreset}
                onPickupChange={setPickup}
                onDropoffChange={setDropoff}
                onNoteChange={setNote}
                onDistanceChange={setDistanceKm}
                onClear={handleClearOrder}
                onCopyOrder={handleCopyOrder}
                onSaveOrder={handleSaveOrder}
                onSendZalo={handleSendZaloOrder}
              />
            </div>

            {/* Services Section (shown on 'services' tab on mobile, always visible on desktop) */}
            <section className={activeTab === 'services' ? 'tab-enter block' : 'hidden lg:block'}>
              <ServicesSection
                activeServiceType={activeServiceType}
                onSelectService={handleSelectServiceFromList}
                onShowFeedback={(msg) => showToast(msg, 'primary')}
              />
            </section>
          </div>

          {/* Right Column (5 cols on desktop): Quick Order Composer + Order Hub & Recruitment */}
          <div className="space-y-6 lg:col-span-5">
            <div className="hidden lg:block">
              <QuickOrderComposer
                idPrefix="desktop"
                sectionRef={desktopComposerRef}
                pickupInputRef={desktopPickupRef}
                noteInputRef={desktopNoteRef}
                activeServiceType={activeServiceType}
                pickup={pickup}
                dropoff={dropoff}
                note={note}
                distanceKm={distanceKm}
                onSelectPreset={handleSelectPreset}
                onPickupChange={setPickup}
                onDropoffChange={setDropoff}
                onNoteChange={setNote}
                onDistanceChange={setDistanceKm}
                onClear={handleClearOrder}
                onCopyOrder={handleCopyOrder}
                onSaveOrder={handleSaveOrder}
                onSendZalo={handleSendZaloOrder}
              />
            </div>

            <section className={activeTab === 'hub' ? 'tab-enter block' : 'hidden lg:block'}>
              <OrderHubSection
                orders={orders}
                onCreateNewOrder={handleFocusComposer}
                onToggleOrderStatus={handleToggleOrderStatus}
                onCopySavedOrder={handleCopySavedOrder}
                onDeleteOrder={handleDeleteOrder}
                onClearAllOrders={handleClearAllOrders}
                onApplyCall={() =>
                  showToast(`Đang gọi ứng tuyển shipper ${DISPLAY_PHONE}…`, 'gold')
                }
                onCopyApplyTemplate={handleCopyApplyTemplate}
              />
            </section>
          </div>
        </div>

        <footer className="mt-8 border-t border-line/70 pt-6 text-center">
          <p className="text-xs font-bold tracking-wide text-muted">
            Anh Shiper CuTe · Rạch Giá — Kiên Giang
          </p>
          <p className="mt-1 text-xs text-muted">Cần gì cũng ship — Đơn tới là chạy.</p>
        </footer>
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Điều hướng chính"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-xl grid-cols-3 gap-1.5 px-2.5 py-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'order'}
            onClick={() => switchMobileTab('order')}
            className={`btn-instant flex flex-col items-center justify-center gap-0.5 rounded-2xl px-2 text-[11px] whitespace-nowrap ${
              activeTab === 'order'
                ? 'bg-primary font-black text-[#071006]'
                : 'bg-surface2 font-bold text-muted hover:text-white'
            }`}
          >
            <Bike className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Đặt Ship</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'services'}
            onClick={() => switchMobileTab('services')}
            className={`btn-instant flex flex-col items-center justify-center gap-0.5 rounded-2xl px-2 text-[11px] whitespace-nowrap ${
              activeTab === 'services'
                ? 'bg-primary font-black text-[#071006]'
                : 'bg-surface2 font-bold text-muted hover:text-white'
            }`}
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Dịch Vụ</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hub'}
            onClick={() => switchMobileTab('hub')}
            className={`btn-instant relative flex flex-col items-center justify-center gap-0.5 rounded-2xl px-2 text-[11px] whitespace-nowrap ${
              activeTab === 'hub'
                ? 'bg-primary font-black text-[#071006]'
                : 'bg-surface2 font-bold text-muted hover:text-white'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Đơn & Tuyển{orders.length > 0 ? ` (${orders.length})` : ''}
            </span>
          </button>
        </div>
      </nav>

      {/* Poster Full Preview Modal */}
      <PosterModal
        open={isPosterModalOpen}
        onClose={() => setIsPosterModalOpen(false)}
        onCallClick={() => showToast(`Đang mở cuộc gọi ${DISPLAY_PHONE}…`, 'primary')}
        onZaloClick={() => showToast('Đang mở Zalo Anh Shiper CuTe…', 'blue')}
      />
      <SpeedInsights />
    </div>
  );
}
