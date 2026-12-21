import {
  LivePlacesCache,
  OrderRecord,
  OwnerConfig,
  SavedAddress,
  UserLocation,
  UserProfile,
} from '../types/app';

export const BASE_FEE_VND = 15000;
export const BASE_DISTANCE_KM = 2;
export const PER_KM_FEE_VND = 5000;

export const STORAGE_KEYS = {
  orders: 'rg_delivery_orders_v1',
  profile: 'rg_delivery_profile_v1',
  addresses: 'rg_delivery_addresses_v1',
  ownerConfig: 'rg_delivery_owner_v1',
  userLocation: 'rg_delivery_location_v1',
  livePlacesCache: 'rg_delivery_live_places_v1',
} as const;

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const raw = R * c;
  return Math.max(0.2, Math.round(raw * 10) / 10);
}

export function calculateShippingFee(distanceKm: number): number {
  const safeKm = Number.isFinite(distanceKm) && distanceKm > 0 ? distanceKm : BASE_DISTANCE_KM;
  if (safeKm <= BASE_DISTANCE_KM) {
    return BASE_FEE_VND;
  }
  const extraKm = Math.ceil(safeKm - BASE_DISTANCE_KM);
  return BASE_FEE_VND + extraKm * PER_KM_FEE_VND;
}

export function formatVND(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('vi-VN')}đ`;
}

export function formatDistanceKm(km: number): string {
  if (!Number.isFinite(km) || km <= 0) return '0.5km';
  return `${km.toFixed(1)}km`;
}

export function formatCurrentTimeHHMM(date: Date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function isSafeHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return 'Chào buổi sáng';
  if (hour >= 11 && hour < 14) return 'Chào buổi trưa';
  if (hour >= 14 && hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

export function loadOrders(fallback: OrderRecord[]): OrderRecord[] {
  const data = readStorage<OrderRecord[]>(STORAGE_KEYS.orders, fallback);
  return Array.isArray(data) ? data : fallback;
}

export function saveOrders(orders: OrderRecord[]): void {
  writeStorage(STORAGE_KEYS.orders, orders);
}

export function loadProfile(fallback: UserProfile): UserProfile {
  return { ...fallback, ...readStorage<Partial<UserProfile>>(STORAGE_KEYS.profile, {}) };
}

export function saveProfile(profile: UserProfile): void {
  writeStorage(STORAGE_KEYS.profile, profile);
}

export function loadSavedAddresses(fallback: SavedAddress[]): SavedAddress[] {
  const data = readStorage<SavedAddress[]>(STORAGE_KEYS.addresses, fallback);
  return Array.isArray(data) ? data : fallback;
}

export function saveSavedAddresses(addresses: SavedAddress[]): void {
  writeStorage(STORAGE_KEYS.addresses, addresses);
}

export function loadOwnerConfig(fallback: OwnerConfig): OwnerConfig {
  return { ...fallback, ...readStorage<Partial<OwnerConfig>>(STORAGE_KEYS.ownerConfig, {}) };
}

export function saveOwnerConfig(config: OwnerConfig): void {
  writeStorage(STORAGE_KEYS.ownerConfig, config);
}

export function loadUserLocation(fallback: UserLocation): UserLocation {
  const saved = readStorage<UserLocation | null>(STORAGE_KEYS.userLocation, null);
  if (
    saved &&
    typeof saved.latitude === 'number' &&
    typeof saved.longitude === 'number' &&
    Number.isFinite(saved.latitude) &&
    Number.isFinite(saved.longitude)
  ) {
    return saved;
  }
  return fallback;
}

export function saveUserLocation(location: UserLocation): void {
  writeStorage(STORAGE_KEYS.userLocation, location);
}

export function loadLivePlacesCache(): LivePlacesCache | null {
  return readStorage<LivePlacesCache | null>(STORAGE_KEYS.livePlacesCache, null);
}

export function saveLivePlacesCache(cache: LivePlacesCache | null): void {
  if (!cache) {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.livePlacesCache);
    } catch {
      // Ignore
    }
    return;
  }
  writeStorage(STORAGE_KEYS.livePlacesCache, cache);
}

export function clearAllDemoStorage(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore
  }
}
