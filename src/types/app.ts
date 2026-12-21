export type TabKey = 'home' | 'history' | 'news' | 'account';

export type AppScreen =
  | TabKey
  | 'food_discovery'
  | 'personal_shopper';

export type StoreCategory = 'food' | 'drink' | 'snack';

export type MenuItemCategory = 'Món chính' | 'Đồ uống' | 'Ăn vặt';

export type StoreFilterKey = 'nearby' | 'promo' | 'recommended';

export type OrderType = 'food' | 'shopper';

export type OrderStatus = 'pending' | 'delivering' | 'completed' | 'cancelled';

export interface RachGiaWard {
  id: string;
  name: string;
  fullName: string;
  latitude: number;
  longitude: number;
  defaultKmFromCenter: number;
}

export interface UserLocation {
  latitude: number;
  longitude: number;
  wardName: string;
  source: 'gps' | 'manual';
  updatedAt: string;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: MenuItemCategory;
  note?: string;
}

export interface GroundedSource {
  name: string;
  url: string;
  reviewSnippets?: string[];
}

export interface Store {
  id: string;
  name: string;
  address: string;
  category: StoreCategory;
  thumbnail?: string;
  isOpen: boolean;
  hours: string;
  rating: number;
  distanceKm: number;
  latitude?: number;
  longitude?: number;
  hasPromo?: boolean;
  promoText?: string;
  isRecommended?: boolean;
  isLive?: boolean;
  mapsUrl?: string;
  reviewSnippets?: string[];
  menuItems: MenuItem[];
}

export interface LivePlacesCache {
  stores: Store[];
  mapSources: GroundedSource[];
  webSources: GroundedSource[];
  updatedAt: string;
  query: string;
  wardName: string;
  querySummary: string;
}

export interface CartItem {
  item: MenuItem;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  code: string;
  type: OrderType;
  title: string;
  storeId?: string;
  storeName?: string;
  area: string;
  address: string;
  phone: string;
  recipientType?: 'self' | 'other';
  recipientName?: string;
  recipientPhone?: string;
  itemsSummary: string;
  note?: string;
  items?: Array<{ name: string; quantity: number; price: number }>;
  subtotal: number;
  shippingFee: number;
  total: number;
  distanceKm: number;
  status: OrderStatus;
  createdAt: string;
}

export interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  dateLabel: string;
  tag: string;
  highlightColor: 'orange' | 'amber' | 'green';
}

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  wardName: string;
  phone: string;
}

export interface UserProfile {
  fullName: string;
  phone: string;
  email: string;
  defaultWardId: string;
}

export interface OwnerConfig {
  companyName: string;
  headquartersAddress: string;
  registrationNumber: string;
  registrationDate: string;
  consumerContactName: string;
  consumerContactPhone: string;
  consumerContactEmail: string;
  zaloPhone?: string;
  dispatchEmail?: string;
}

export type OrderWebhookStatus = 'idle' | 'sending' | 'sent' | 'failed';

export interface ZmpUserInfo {
  id: string;
  name: string;
  avatar?: string;
}

export interface LiveOrderEvent {
  id: string;
  code: string;
  type: OrderType;
  title: string;
  address: string;
  phone: string;
  itemsSummary: string;
  shippingFee: number;
  total: number;
  distanceKm: number;
  createdAt: string;
  receivedAtIso: string;
}

export interface ToastState {
  id: number;
  message: string;
  tone: 'brand' | 'success' | 'danger' | 'neutral';
  visible: boolean;
}

