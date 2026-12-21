import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, PhoneCall } from 'lucide-react';
import { AccountScreen } from './components/AccountScreen';
import { BottomNav } from './components/BottomNav';
import { BrandLogo } from './components/BrandLogo';
import { FareCalculatorModal } from './components/FareCalculatorModal';
import { FeeFormulaModal } from './components/FeeFormulaModal';
import { FoodDiscoveryScreen } from './components/FoodDiscoveryScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { HomeScreen } from './components/HomeScreen';
import { LogoExportModal } from './components/LogoExportModal';
import { ManualCopyModal } from './components/ManualCopyModal';
import { NewsScreen } from './components/NewsScreen';
import { OrderReceiptModal } from './components/OrderReceiptModal';
import { PersonalShopperScreen } from './components/PersonalShopperScreen';
import { QuickActionSheet } from './components/QuickActionSheet';
import { StoreMenuDrawer } from './components/StoreMenuDrawer';
import {
  APP_IMAGES,
  DEFAULT_PROFILE,
  DEFAULT_SAVED_ADDRESSES,
  GOLINE_BRAND,
  INITIAL_ORDERS,
  INITIAL_STORES,
  NEWS_ITEMS,
  RACH_GIA_WARDS,
} from './data/rachGiaData';
import { usePWAInstall } from './hooks/usePWAInstall';
import { sendOrderWebhook } from './services/apiClient';
import { fetchLiveNearbyPlaces } from './services/placesApi';
import {
  getZmpUserProfileSafe,
  isRunningInZaloMiniApp,
  shareOrderSafely,
} from './services/zmpAdapter';
import {
  buildOrderZaloMessage,
  copyTextSafely,
  copyTextSync,
  openZaloChatSafely,
} from './utils/dispatch';
import {
  AppScreen,
  CartItem,
  GroundedSource,
  MenuItem,
  NewsItem,
  OrderRecord,
  OrderWebhookStatus,
  SavedAddress,
  Store,
  TabKey,
  ToastState,
  UserLocation,
  UserProfile,
} from './types/app';
import {
  calculateDistanceKm,
  clearAllDemoStorage,
  formatCurrentTimeHHMM,
  loadLivePlacesCache,
  loadOrders,
  loadProfile,
  loadSavedAddresses,
  loadUserLocation,
  saveLivePlacesCache,
  saveOrders,
  saveProfile,
  saveSavedAddresses,
  saveUserLocation,
} from './utils/geoAndStorage';

const DEFAULT_WARD = RACH_GIA_WARDS[0];
const DEFAULT_LOCATION: UserLocation = {
  latitude: DEFAULT_WARD.latitude,
  longitude: DEFAULT_WARD.longitude,
  wardName: DEFAULT_WARD.fullName,
  source: 'manual',
  updatedAt: 'Mặc định',
};

function findNearestWard(lat: number, lng: number) {
  let nearest = RACH_GIA_WARDS[0];
  let bestDist = Infinity;
  for (const ward of RACH_GIA_WARDS) {
    const dist = calculateDistanceKm(lat, lng, ward.latitude, ward.longitude);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = ward;
    }
  }
  return { ward: nearest, distanceKm: bestDist };
}

function decorateLiveStoreThumbnail(store: Store): Store {
  if (store.thumbnail) return store;
  const lower = store.name.toLowerCase();
  if (lower.includes('trà') || lower.includes('cà phê') || lower.includes('coffee') || store.category === 'drink') {
    return { ...store, thumbnail: APP_IMAGES.storeTraSua };
  }
  if (lower.includes('cơm')) {
    return { ...store, thumbnail: APP_IMAGES.storeComTam };
  }
  if (lower.includes('bánh mì')) {
    return { ...store, thumbnail: APP_IMAGES.storeBanhMiCoffee };
  }
  if (lower.includes('bún') || lower.includes('phở') || lower.includes('lẩu') || lower.includes('hủ tiếu')) {
    return { ...store, thumbnail: APP_IMAGES.storeBunCa };
  }
  return {
    ...store,
    thumbnail:
      store.category === 'snack' ? APP_IMAGES.storeBanhMiCoffee : APP_IMAGES.storeComTam,
  };
}

function recomputeStoreDistances(stores: Store[], location: UserLocation): Store[] {
  return stores.map((store) => {
    if (typeof store.latitude === 'number' && typeof store.longitude === 'number') {
      return {
        ...store,
        distanceKm: calculateDistanceKm(
          location.latitude,
          location.longitude,
          store.latitude,
          store.longitude,
        ),
      };
    }
    return store;
  });
}

function buildOrderCode(prefix: 'RG' | 'MH'): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState<AppScreen>('home');
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile(DEFAULT_PROFILE));
  const [addresses, setAddresses] = useState<SavedAddress[]>(() =>
    loadSavedAddresses(DEFAULT_SAVED_ADDRESSES),
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() => loadOrders(INITIAL_ORDERS));
  const [userLocation, setUserLocation] = useState<UserLocation>(() =>
    loadUserLocation(DEFAULT_LOCATION),
  );

  // Live grounded places cache
  const initialCache = useMemo(() => loadLivePlacesCache(), []);
  const [liveStores, setLiveStores] = useState<Store[]>(() =>
    initialCache ? initialCache.stores.map(decorateLiveStoreThumbnail) : [],
  );
  const [mapSources, setMapSources] = useState<GroundedSource[]>(
    () => initialCache?.mapSources ?? [],
  );
  const [webSources, setWebSources] = useState<GroundedSource[]>(
    () => initialCache?.webSources ?? [],
  );
  const [liveUpdatedAt, setLiveUpdatedAt] = useState<string | null>(
    () => initialCache?.updatedAt ?? null,
  );
  const [liveSummary, setLiveSummary] = useState<string | null>(
    () => initialCache?.querySummary ?? null,
  );
  const [liveLoading, setLiveLoading] = useState<boolean>(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);

  const { isInstallable, isInstalled, isIOS, install: installPwa } = usePWAInstall();

  // Modals & sheets
  const [showQuickActions, setShowQuickActions] = useState<boolean>(false);
  const [showCallbackConfirm, setShowCallbackConfirm] = useState<boolean>(false);
  const [showFareCalculator, setShowFareCalculator] = useState<boolean>(false);
  const [showFeeFormula, setShowFeeFormula] = useState<boolean>(false);
  const [showLogoExport, setShowLogoExport] = useState<boolean>(false);
  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);
  const [webhookStatus, setWebhookStatus] = useState<OrderWebhookStatus>('idle');
  const [webhookError, setWebhookError] = useState<string | null>(null);
  const [zaloAutoSent, setZaloAutoSent] = useState<boolean>(false);
  const [zaloCopiedHint, setZaloCopiedHint] = useState<boolean>(false);
  const [manualCopyState, setManualCopyState] = useState<{
    open: boolean;
    orderCode: string;
    message: string;
  }>({ open: false, orderCode: '', message: '' });

  // Prefill state when handing off from Search or Fare Calculator into Personal Shopper
  const [shopperPrefill, setShopperPrefill] = useState<{
    address: string;
    request: string;
    km: number;
    nonce: number;
  }>({ address: '', request: '', km: 2.5, nonce: 0 });

  const [toast, setToast] = useState<ToastState>({
    id: 0,
    message: '',
    tone: 'brand',
    visible: false,
  });

  const toastTimerRef = useRef<number | null>(null);
  const liveAbortRef = useRef<AbortController | null>(null);

  // Persist to localStorage
  useEffect(() => saveOrders(orders), [orders]);
  useEffect(() => saveProfile(profile), [profile]);
  useEffect(() => saveSavedAddresses(addresses), [addresses]);
  useEffect(() => saveUserLocation(userLocation), [userLocation]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      liveAbortRef.current?.abort();
    };
  }, []);

  // Silently hydrate Zalo user profile if already authorized inside Zalo Mini App
  useEffect(() => {
    let active = true;
    void getZmpUserProfileSafe(false).then((zmpUser) => {
      if (!active || !zmpUser?.name) return;
      setProfile((prev) =>
        prev.fullName === DEFAULT_PROFILE.fullName ? { ...prev, fullName: zmpUser.name } : prev,
      );
    });
    return () => {
      active = false;
    };
  }, []);

  const hasAnyModalOpen =
    showQuickActions ||
    showCallbackConfirm ||
    showFareCalculator ||
    showFeeFormula ||
    showLogoExport ||
    manualCopyState.open ||
    Boolean(receiptOrder) ||
    Boolean(selectedStore) ||
    Boolean(selectedNews);

  useEffect(() => {
    if (!hasAnyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (manualCopyState.open) setManualCopyState((prev) => ({ ...prev, open: false }));
      else if (showLogoExport) setShowLogoExport(false);
      else if (showFeeFormula) setShowFeeFormula(false);
      else if (receiptOrder) setReceiptOrder(null);
      else if (showCallbackConfirm) setShowCallbackConfirm(false);
      else if (showFareCalculator) setShowFareCalculator(false);
      else if (showQuickActions) setShowQuickActions(false);
      else if (selectedStore) setSelectedStore(null);
      else if (selectedNews) setSelectedNews(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    hasAnyModalOpen,
    manualCopyState.open,
    receiptOrder,
    selectedNews,
    selectedStore,
    showCallbackConfirm,
    showFareCalculator,
    showFeeFormula,
    showLogoExport,
    showQuickActions,
  ]);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'brand') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, tone, visible: true });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2600);
  }, []);

  // Recompute Haversine distances whenever user coordinates change
  const combinedStores = useMemo(() => {
    const base = liveStores.length > 0 ? liveStores : INITIAL_STORES;
    return recomputeStoreDistances(base, userLocation).sort((a, b) => a.distanceKm - b.distanceKm);
  }, [liveStores, userLocation]);

  const activeOrderCount = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'delivering').length,
    [orders],
  );

  const navigateTo = useCallback((screen: AppScreen) => {
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectTab = useCallback(
    (tab: TabKey) => {
      navigateTo(tab);
    },
    [navigateTo],
  );

  const handleOpenPersonalShopper = useCallback(
    (prefillText?: string, prefillAddr?: string, prefillKm?: number) => {
      setShopperPrefill({
        address: prefillAddr ?? addresses[0]?.address ?? '',
        request: prefillText ?? '',
        km: prefillKm ?? 2.5,
        nonce: Date.now(),
      });
      setShowFareCalculator(false);
      setShowQuickActions(false);
      navigateTo('personal_shopper');
    },
    [addresses, navigateTo],
  );

  const handleRefreshLivePlaces = useCallback(
    async (queryText?: string, overrideLocation?: UserLocation) => {
      const targetLocation = overrideLocation ?? userLocation;
      liveAbortRef.current?.abort();
      const controller = new AbortController();
      liveAbortRef.current = controller;

      setLiveLoading(true);
      setLiveError(null);

      try {
        const result = await fetchLiveNearbyPlaces({
          latitude: targetLocation.latitude,
          longitude: targetLocation.longitude,
          wardName: targetLocation.wardName,
          query: queryText ?? searchQuery,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const decorated = result.stores.map(decorateLiveStoreThumbnail);
        setLiveStores(decorated);
        setMapSources(result.mapSources);
        setWebSources(result.webSources);
        setLiveUpdatedAt(result.updatedAt || formatCurrentTimeHHMM());
        setLiveSummary(result.querySummary);

        saveLivePlacesCache({
          ...result,
          stores: decorated,
          updatedAt: result.updatedAt || formatCurrentTimeHHMM(),
        });

        if (decorated.length > 0) {
          showToast(`Đã cập nhật ${decorated.length} quán thực tế quanh bạn!`, 'success');
        } else {
          showToast('Chưa thấy quán khớp — bạn có thể đặt mua hộ ngay.', 'neutral');
        }
      } catch (err: unknown) {
        if (controller.signal.aborted || (err as { name?: string })?.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'Chưa thể tải dữ liệu trực tiếp từ bản đồ lúc này.';
        setLiveError(message);
        showToast(message, 'danger');
      } finally {
        if (liveAbortRef.current === controller) {
          liveAbortRef.current = null;
          setLiveLoading(false);
        }
      }
    },
    [searchQuery, showToast, userLocation],
  );

  const handleRequestGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError('Trình duyệt không hỗ trợ định vị GPS. Vui lòng chọn phường bên dưới.');
      return;
    }

    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const nearest = findNearestWard(lat, lng);
        const wardLabel =
          nearest.distanceKm <= 15
            ? nearest.ward.fullName
            : `Vị trí hiện tại (${lat.toFixed(3)}, ${lng.toFixed(3)})`;

        const nextLoc: UserLocation = {
          latitude: lat,
          longitude: lng,
          wardName: wardLabel,
          source: 'gps',
          updatedAt: formatCurrentTimeHHMM(),
        };

        setUserLocation(nextLoc);
        setGpsLoading(false);
        showToast(`Đã cập nhật GPS: ${wardLabel}`, 'success');
        void handleRefreshLivePlaces(searchQuery, nextLoc);
      },
      (err) => {
        setGpsLoading(false);
        const reason =
          err.code === err.PERMISSION_DENIED
            ? 'Bạn đã từ chối quyền vị trí. Hãy chọn phường tại Rạch Giá bên dưới.'
            : 'Không lấy được tín hiệu GPS lúc này. Vui lòng chọn phường tại Rạch Giá bên dưới.';
        setGpsError(reason);
        showToast('Đang dùng vị trí phường thủ công', 'neutral');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, [handleRefreshLivePlaces, searchQuery, showToast]);

  const handleSelectManualWard = useCallback(
    (wardId: string) => {
      const ward = RACH_GIA_WARDS.find((w) => w.id === wardId) ?? RACH_GIA_WARDS[0];
      const nextLoc: UserLocation = {
        latitude: ward.latitude,
        longitude: ward.longitude,
        wardName: ward.fullName,
        source: 'manual',
        updatedAt: formatCurrentTimeHHMM(),
      };
      setUserLocation(nextLoc);
      setGpsError(null);
      showToast(`Đã chuyển khu vực: ${ward.fullName}`, 'brand');
    },
    [showToast],
  );

  const handleSelectStore = useCallback((store: Store) => {
    setSelectedStore(store);
    setCart([]);
  }, []);

  const handleAddItem = useCallback((item: MenuItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.item.id === item.id);
      if (idx === -1) return [...prev, { item, quantity: 1 }];
      const next = [...prev];
      next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
      return next;
    });
  }, []);

  const handleDecrementItem = useCallback((itemId: string) => {
    setCart((prev) =>
      prev
        .map((c) => (c.item.id === itemId ? { ...c, quantity: c.quantity - 1 } : c))
        .filter((c) => c.quantity > 0),
    );
  }, []);

  const dispatchOrderWithStatus = useCallback(
    (order: OrderRecord) => {
      setWebhookStatus('sending');
      setWebhookError(null);
      setZaloAutoSent(false);
      const source = isRunningInZaloMiniApp() ? 'zalo-mini-app' : 'web';
      void sendOrderWebhook(order, source)
        .then((res) => {
          setWebhookStatus('sent');
          setWebhookError(null);
          if (res.zaloAutoSent) {
            setZaloAutoSent(true);
            showToast('Đơn đã tự động gửi thẳng vào Zalo Goline Shipper!', 'success');
          }
        })
        .catch((err: unknown) => {
          setWebhookStatus('failed');
          setWebhookError(
            err instanceof Error ? err.message : 'Chưa đồng bộ tự động tới máy chủ.',
          );
        });
    },
    [showToast],
  );

  const handleRetryWebhook = useCallback(
    (order: OrderRecord) => {
      dispatchOrderWithStatus(order);
      showToast('Đang thử gửi lại đơn về hệ thống Goline Shipper...', 'neutral');
    },
    [dispatchOrderWithStatus, showToast],
  );

  const handlePlaceFoodOrder = useCallback(
    (payload: {
      store: Store;
      address: string;
      phone: string;
      note: string;
      subtotal: number;
      shippingFee: number;
      total: number;
    }) => {
      const newOrder: OrderRecord = {
        id: `ord_${Date.now()}`,
        code: buildOrderCode('RG'),
        type: 'food',
        title: payload.store.name,
        storeId: payload.store.id,
        storeName: payload.store.name,
        area: userLocation.wardName,
        address: payload.address,
        phone: payload.phone,
        itemsSummary: cart.map((c) => `${c.quantity}x ${c.item.name}`).join(', '),
        note: payload.note || undefined,
        items: cart.map((c) => ({
          name: c.item.name,
          quantity: c.quantity,
          price: c.item.price,
        })),
        subtotal: payload.subtotal,
        shippingFee: payload.shippingFee,
        total: payload.total,
        distanceKm: payload.store.distanceKm,
        status: 'pending',
        createdAt: `Hôm nay · ${formatCurrentTimeHHMM()}`,
      };

      setOrders((prev) => [newOrder, ...prev]);
      setSelectedStore(null);
      setCart([]);
      setZaloCopiedHint(false);
      setReceiptOrder(newOrder);
      dispatchOrderWithStatus(newOrder);
      showToast('Đã đặt đơn & đang đồng bộ tới Goline Shipper!', 'success');
    },
    [cart, dispatchOrderWithStatus, showToast, userLocation.wardName],
  );

  const handleSubmitPersonalShopper = useCallback(
    (payload: {
      area: string;
      recipientType: 'self' | 'other';
      recipientName?: string;
      recipientPhone?: string;
      address: string;
      phone: string;
      requestText: string;
      distanceKm: number;
      shippingFee: number;
    }) => {
      const newOrder: OrderRecord = {
        id: `ord_${Date.now()}`,
        code: buildOrderCode('MH'),
        type: 'shopper',
        title: 'Mua hộ theo yêu cầu',
        area: payload.area,
        address: payload.address,
        phone: payload.phone,
        recipientType: payload.recipientType,
        recipientName: payload.recipientName,
        recipientPhone: payload.recipientPhone,
        itemsSummary: payload.requestText,
        subtotal: 0,
        shippingFee: payload.shippingFee,
        total: payload.shippingFee,
        distanceKm: payload.distanceKm,
        status: 'pending',
        createdAt: `Hôm nay · ${formatCurrentTimeHHMM()}`,
      };

      setOrders((prev) => [newOrder, ...prev]);
      setZaloCopiedHint(false);
      setReceiptOrder(newOrder);
      dispatchOrderWithStatus(newOrder);
      showToast('Đã tạo yêu cầu mua hộ & đang đồng bộ!', 'success');
    },
    [dispatchOrderWithStatus, showToast],
  );

  const handleSendZaloOrder = useCallback(
    (order: OrderRecord) => {
      const message = buildOrderZaloMessage(order);
      const copiedToastText = 'Đã copy đơn — Trong Zalo bấm Gửi (hoặc Dán & Gửi)';

      // Step 1: Try synchronous execCommand copy inside the user click tick first
      // (preserves gesture activation on Safari iOS, Android Chrome & Zalo In-App Browser)
      const syncCopied = copyTextSync(message);
      if (syncCopied) {
        setZaloCopiedHint(true);
        showToast(copiedToastText, 'success');
        openZaloChatSafely({ phone: GOLINE_BRAND.rawPhone, message });
        return;
      }

      // Step 2: Try async ZMP / navigator.clipboard API; fallback to ManualCopyModal if blocked
      void copyTextSafely(message).then((result) => {
        if (result.ok) {
          setZaloCopiedHint(true);
          showToast(copiedToastText, 'success');
          openZaloChatSafely({ phone: GOLINE_BRAND.rawPhone, message });
        } else {
          setManualCopyState({
            open: true,
            orderCode: order.code,
            message,
          });
          showToast('Chạm "Copy thủ công" rồi mở Zalo để dán đơn.', 'neutral');
        }
      });
    },
    [showToast],
  );

  const handleCopyOrderRecord = useCallback(
    (order: OrderRecord) => {
      const message = buildOrderZaloMessage(order);
      const syncCopied = copyTextSync(message);
      if (syncCopied) {
        setZaloCopiedHint(true);
        showToast('Đã copy đơn — Chỉ cần Dán (Paste) & Gửi trong Zalo', 'success');
        return;
      }

      void copyTextSafely(message).then((result) => {
        if (result.ok) {
          setZaloCopiedHint(true);
          showToast('Đã copy đơn — Chỉ cần Dán (Paste) & Gửi trong Zalo', 'success');
        } else {
          setManualCopyState({
            open: true,
            orderCode: order.code,
            message,
          });
        }
      });
    },
    [showToast],
  );

  const handleShareOrder = useCallback(
    (order: OrderRecord) => {
      // Quietly keep clipboard ready in the same click tick without interrupting native share
      const message = buildOrderZaloMessage(order);
      copyTextSync(message);
      void shareOrderSafely(order).then((outcome) => {
        if (outcome === 'clipboard') {
          setZaloCopiedHint(true);
          showToast('Đã copy đơn — Chỉ cần Dán (Paste) & Gửi trong Zalo', 'success');
        } else if (outcome === 'failed') {
          setManualCopyState({
            open: true,
            orderCode: order.code,
            message,
          });
        }
      });
    },
    [showToast],
  );

  const handleInstallPwa = useCallback(() => {
    void installPwa().then((accepted) => {
      if (accepted) {
        showToast('Đã cài đặt Goline Shipper lên màn hình chính!', 'success');
      }
    });
  }, [installPwa, showToast]);

  const handleReorder = useCallback(
    (order: OrderRecord) => {
      if (order.type === 'shopper') {
        handleOpenPersonalShopper(order.itemsSummary, order.address, order.distanceKm);
        return;
      }
      const matchedStore = combinedStores.find((s) => s.id === order.storeId || s.name === order.storeName);
      if (matchedStore) {
        setSelectedStore(matchedStore);
        setCart([]);
        showToast(`Đã mở lại thực đơn ${matchedStore.name}`, 'brand');
      } else {
        handleOpenPersonalShopper(`Đặt lại: ${order.itemsSummary} (${order.title})`, order.address, order.distanceKm);
      }
    },
    [combinedStores, handleOpenPersonalShopper, showToast],
  );

  const handleCancelOrder = useCallback(
    (orderId: string) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)),
      );
      showToast('Đã huỷ đơn hàng', 'neutral');
    },
    [showToast],
  );

  const handleAddAddress = useCallback(
    (addr: Omit<SavedAddress, 'id'>) => {
      const next: SavedAddress = { ...addr, id: `addr_${Date.now()}` };
      setAddresses((prev) => [next, ...prev]);
      showToast('Đã lưu địa chỉ mới', 'success');
    },
    [showToast],
  );

  const handleDeleteAddress = useCallback(
    (id: string) => {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Đã xoá địa chỉ', 'neutral');
    },
    [showToast],
  );

  const handleResetDemoData = useCallback(() => {
    clearAllDemoStorage();
    setOrders(INITIAL_ORDERS);
    setProfile(DEFAULT_PROFILE);
    setAddresses(DEFAULT_SAVED_ADDRESSES);
    setUserLocation(DEFAULT_LOCATION);
    setLiveStores([]);
    setMapSources([]);
    setWebSources([]);
    setLiveUpdatedAt(null);
    setLiveSummary(null);
    setLiveError(null);
    setGpsError(null);
    setSearchQuery('');
    setCart([]);
    setSelectedStore(null);
    saveLivePlacesCache(null);
    showToast('Đã đặt lại dữ liệu mẫu thành công!', 'success');
  }, [showToast]);

  const currentNavTab: TabKey =
    activeScreen === 'food_discovery' || activeScreen === 'personal_shopper'
      ? 'home'
      : activeScreen;

  const showMobileBottomNav = activeScreen !== 'personal_shopper';

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Desktop Top Navigation Bar (Clean 3-zone contract) */}
      <header className="sticky top-0 z-30 hidden border-b border-line bg-surface/95 backdrop-blur-md lg:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="whitespace-nowrap shrink-0"
          >
            <BrandLogo variant="full" size="sm" />
          </button>

          <nav className="flex items-center gap-6 text-sm font-semibold">
            {(
              [
                { key: 'home', label: 'Trang chủ' },
                { key: 'history', label: `Lịch sử${activeOrderCount > 0 ? ` (${activeOrderCount})` : ''}` },
                { key: 'news', label: 'Tin tức' },
                { key: 'account', label: 'Tài khoản' },
              ] as const
            ).map((nav) => (
              <button
                key={nav.key}
                type="button"
                onClick={() => handleSelectTab(nav.key)}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-brand ${
                  currentNavTab === nav.key ? 'text-brand underline underline-offset-8' : 'text-muted'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowLogoExport(true)}
              className="btn-instant inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-surface-alt px-3 text-xs font-bold text-ink hover:border-brand/60 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>Logo & App</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenPersonalShopper()}
              className="btn-instant min-h-[40px] rounded-xl bg-brand px-4 py-2 text-xs font-extrabold text-[#030A04] hover:bg-brand-hover whitespace-nowrap"
            >
              Đặt mua hộ
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main
        className={`mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:pb-12 lg:pt-6 ${
          showMobileBottomNav ? 'pb-24' : 'pb-6'
        }`}
      >
        {activeScreen === 'home' && (
          <HomeScreen
            userLocation={userLocation}
            featuredStores={combinedStores}
            newsItems={NEWS_ITEMS}
            onOpenFoodDiscovery={() => navigateTo('food_discovery')}
            onOpenPersonalShopper={() => handleOpenPersonalShopper()}
            onOpenQuickActions={() => setShowQuickActions(true)}
            onOpenLogoExport={() => setShowLogoExport(true)}
            onSelectStore={handleSelectStore}
            onSelectNews={(item) => {
              setSelectedNews(item);
              navigateTo('news');
            }}
          />
        )}

        {activeScreen === 'food_discovery' && (
          <FoodDiscoveryScreen
            stores={combinedStores}
            userLocation={userLocation}
            gpsLoading={gpsLoading}
            gpsError={gpsError}
            liveLoading={liveLoading}
            liveError={liveError}
            liveUpdatedAt={liveUpdatedAt}
            liveSummary={liveSummary}
            mapSources={mapSources}
            webSources={webSources}
            hasLiveData={liveStores.length > 0}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            onBack={() => navigateTo('home')}
            onOpenPersonalShopper={(text) => handleOpenPersonalShopper(text)}
            onRequestGps={handleRequestGps}
            onSelectManualWard={handleSelectManualWard}
            onRefreshLive={(q) => void handleRefreshLivePlaces(q)}
            onSelectStore={handleSelectStore}
          />
        )}

        {activeScreen === 'personal_shopper' && (
          <PersonalShopperScreen
            key={shopperPrefill.nonce}
            profile={profile}
            prefillAddress={shopperPrefill.address}
            prefillRequest={shopperPrefill.request}
            prefillKm={shopperPrefill.km}
            onBack={() => navigateTo('home')}
            onOpenFeeFormula={() => setShowFeeFormula(true)}
            onSubmitRequest={handleSubmitPersonalShopper}
          />
        )}

        {activeScreen === 'history' && (
          <HistoryScreen
            orders={orders}
            onReorder={handleReorder}
            onCancelOrder={handleCancelOrder}
            onSendZaloOrder={handleSendZaloOrder}
            onStartOrdering={() => navigateTo('food_discovery')}
          />
        )}

        {activeScreen === 'news' && (
          <NewsScreen
            items={NEWS_ITEMS}
            selectedItem={selectedNews}
            onSelectItem={setSelectedNews}
            onOpenFoodDiscovery={() => navigateTo('food_discovery')}
          />
        )}

        {activeScreen === 'account' && (
          <AccountScreen
            profile={profile}
            addresses={addresses}
            onAddAddress={handleAddAddress}
            onDeleteAddress={handleDeleteAddress}
            onOpenLogoExport={() => setShowLogoExport(true)}
            onResetDemoData={handleResetDemoData}
          />
        )}
      </main>

      {/* Mobile 4-Tab Bottom Navigation Bar */}
      {showMobileBottomNav && (
        <BottomNav
          activeScreen={activeScreen}
          activeOrderCount={activeOrderCount}
          onSelectTab={handleSelectTab}
        />
      )}

      {/* Quick Action Bottom Sheet */}
      <QuickActionSheet
        open={showQuickActions}
        onClose={() => setShowQuickActions(false)}
        onRequestCallback={() => {
          setShowQuickActions(false);
          setShowCallbackConfirm(true);
          showToast('Shipper đang ở gần sẽ gọi lại cho bạn!', 'success');
        }}
        onOpenFareCalculator={() => {
          setShowQuickActions(false);
          setShowFareCalculator(true);
        }}
      />

      {/* Callback Confirmation Modal */}
      {showCallbackConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận gọi lại"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCallbackConfirm(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="tab-enter cyber-card w-full max-w-sm rounded-3xl p-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-brand/50 bg-brand-soft text-brand">
              <PhoneCall className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg font-bold text-ink">
              Shipper đang ở gần sẽ gọi lại cho bạn!
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              Vui lòng để ý điện thoại <strong className="text-brand tabular-nums">{GOLINE_BRAND.displayPhone}</strong> ({GOLINE_BRAND.ownerAlias})
              {profile.phone ? (
                <>
                  {' '}hoặc số <strong className="text-ink tabular-nums">{profile.phone}</strong>
                </>
              ) : null}{' '}
              trong ít phút tới.
            </p>
            <button
              type="button"
              onClick={() => setShowCallbackConfirm(false)}
              className="btn-instant mt-5 min-h-[48px] w-full rounded-2xl bg-brand px-5 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      {/* Distance / Fare Calculator Modal */}
      <FareCalculatorModal
        open={showFareCalculator}
        userLocation={userLocation}
        onClose={() => setShowFareCalculator(false)}
        onProceedToShopper={(addr, km) => handleOpenPersonalShopper('', addr, km)}
      />

      {/* Fee Formula Explanation Modal */}
      <FeeFormulaModal open={showFeeFormula} onClose={() => setShowFeeFormula(false)} />

      {/* Store Menu & Cart Drawer */}
      <StoreMenuDrawer
        key={selectedStore?.id ?? 'none'}
        store={selectedStore}
        cart={cart}
        userLocation={userLocation}
        defaultPhone=""
        onClose={() => setSelectedStore(null)}
        onAddItem={handleAddItem}
        onDecrementItem={handleDecrementItem}
        onPlaceOrder={handlePlaceFoodOrder}
      />

      {/* Logo Export & Home Screen PWA Install Modal */}
      <LogoExportModal
        open={showLogoExport}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallPwa={handleInstallPwa}
        onDownloadLogo={() => showToast('Đang tải hình logo Goline Shipper (.png)', 'success')}
        onClose={() => setShowLogoExport(false)}
      />

      {/* Order Receipt Modal */}
      <OrderReceiptModal
        order={receiptOrder}
        webhookStatus={webhookStatus}
        webhookError={webhookError}
        zaloAutoSent={zaloAutoSent}
        zaloCopiedHint={zaloCopiedHint}
        onRetryWebhook={handleRetryWebhook}
        onSendZalo={handleSendZaloOrder}
        onCopyOrder={handleCopyOrderRecord}
        onShareOrder={handleShareOrder}
        onClose={() => {
          setReceiptOrder(null);
          setZaloCopiedHint(false);
          setZaloAutoSent(false);
          navigateTo('home');
        }}
        onViewHistory={() => {
          setReceiptOrder(null);
          setZaloCopiedHint(false);
          setZaloAutoSent(false);
          navigateTo('history');
        }}
      />

      {/* Fallback Manual Copy Sheet (shown only if clipboard API is blocked) */}
      <ManualCopyModal
        open={manualCopyState.open}
        orderCode={manualCopyState.orderCode}
        message={manualCopyState.message}
        onCopied={() => {
          setZaloCopiedHint(true);
          showToast('Đã copy đơn — Chỉ cần Dán (Paste) & Gửi trong Zalo', 'success');
        }}
        onClose={() => setManualCopyState((prev) => ({ ...prev, open: false }))}
      />

      {/* Toast Feedback */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed left-1/2 top-4 z-[60] max-w-[92vw] -translate-x-1/2 rounded-2xl px-4 py-2.5 text-xs font-extrabold shadow-xl transition-all duration-150 lg:bottom-6 lg:top-auto ${
          toast.tone === 'success'
            ? 'bg-open text-[#030A04]'
            : toast.tone === 'danger'
              ? 'bg-closed text-white'
              : toast.tone === 'neutral'
                ? 'border border-line bg-surface-alt text-ink'
                : 'bg-brand text-[#030A04]'
        } ${toast.visible ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0 lg:translate-y-3'}`}
      >
        <span className="line-clamp-2">{toast.message}</span>
      </div>
    </div>
  );
}
