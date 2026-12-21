export type TabKey = 'order' | 'services' | 'hub';

export type OrderStatus = 'pending' | 'sent';

export type ToastTone = 'primary' | 'gold' | 'blue';

export interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
  visible: boolean;
}

export interface OrderDraft {
  id: string;
  service: string;
  summary: string;
  rawMessage: string;
  status: OrderStatus;
  timeLabel: string;
}

export interface VisionOrderResult {
  serviceType: string;
  pickup: string;
  dropoff: string;
  note: string;
  estimatedKm: number;
  summary: string;
}

export interface ServiceOption {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  defaultNote: string;
  accent: 'primary' | 'gold';
}

export interface CommitmentItem {
  id: string;
  label: string;
  feedback: string;
}

export const RAW_PHONE = '0839190963';
export const DISPLAY_PHONE = '0839.190.963';
export const ZALO_URL = 'https://zalo.me/0839190963';
export const STORAGE_KEY = 'anh_shiper_cute_orders_v1';

export const SERVICES: ServiceOption[] = [
  {
    id: 'food',
    name: 'Ăn Uống Ship Tận Nơi',
    shortLabel: 'Ăn uống',
    description: 'Cơm, bún, trà sữa, cà phê — nóng hổi tới tay.',
    defaultNote: 'Cơm, bún, trà sữa, cà phê — giao nóng hổi tại Rạch Giá',
    accent: 'primary',
  },
  {
    id: 'buy',
    name: 'Mua Đồ Hộ',
    shortLabel: 'Mua hộ',
    description: 'Tiết kiệm thời gian, khỏi chen chợ, khỏi xếp hàng.',
    defaultNote: 'Mua đồ hộ theo danh sách tại Rạch Giá, Vĩnh Thanh',
    accent: 'primary',
  },
  {
    id: 'parcel',
    name: 'Lấy Hàng — Giao Hàng',
    shortLabel: 'Giao hàng',
    description: 'Đơn tới là chạy, giao nhanh, giữ hàng cẩn thận.',
    defaultNote: 'Lấy hàng và giao nhanh, giữ hàng cẩn thận',
    accent: 'primary',
  },
  {
    id: 'urgent',
    name: 'Không Có Xe / Cần Đi Gấp',
    shortLabel: 'Đi gấp',
    description: 'Có người hỗ trợ, alo là có mặt.',
    defaultNote: 'Cần hỗ trợ đi gấp / không có xe tại Rạch Giá',
    accent: 'gold',
  },
];

export const COMMITMENTS: CommitmentItem[] = [
  {
    id: 'doorstep',
    label: 'Ship tận nơi',
    feedback: 'Cam kết giao đúng địa chỉ, ship tận nơi tại Rạch Giá!',
  },
  {
    id: 'fast',
    label: 'Giao hàng nhanh',
    feedback: 'Nhận đơn chạy liền — giao hỏa tốc quanh Rạch Giá!',
  },
  {
    id: 'friendly-price',
    label: 'Giá hữu nghị',
    feedback: 'Báo giá rõ ràng, giá hữu nghị dễ thương!',
  },
  {
    id: 'trusted',
    label: 'Uy tín tận tâm',
    feedback: 'Giữ hàng cẩn thận — uy tín tận tâm!',
  },
];

export const RECRUITMENT_REQUIREMENTS = [
  '18–40 tuổi',
  'Có xe máy riêng',
  'Smartphone rành đường',
  'Thái độ tốt, thật thà',
];

export const RECRUITMENT_BENEFITS = [
  'Thu nhập cao',
  'Đơn hàng liên tục',
  'Thưởng tuần / tháng',
  'Môi trường hòa đồng',
];
