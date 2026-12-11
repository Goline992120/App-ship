import {
  Bike,
  Clock,
  HeartHandshake,
  MapPin,
  Package,
  ShoppingBag,
  Users,
  UtensilsCrossed,
  Wallet,
  Zap,
} from 'lucide-react';
import { COMMITMENTS, SERVICES, ServiceOption } from '../types/shipping';

interface ServicesSectionProps {
  activeServiceType: string;
  onSelectService: (service: ServiceOption) => void;
  onShowFeedback: (message: string) => void;
}

function getServiceIcon(id: string) {
  switch (id) {
    case 'food':
      return <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />;
    case 'buy':
      return <ShoppingBag className="h-5 w-5" aria-hidden="true" />;
    case 'parcel':
      return <Package className="h-5 w-5" aria-hidden="true" />;
    default:
      return <Users className="h-5 w-5" aria-hidden="true" />;
  }
}

function getCommitmentIcon(id: string) {
  switch (id) {
    case 'doorstep':
      return <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
    case 'fast':
      return <Zap className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
    case 'friendly-price':
      return <Wallet className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
    default:
      return <HeartHandshake className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />;
  }
}

export function ServicesSection({
  activeServiceType,
  onSelectService,
  onShowFeedback,
}: ServicesSectionProps) {
  return (
    <div id="services-section" className="space-y-4">
      <div className="rounded-3xl border border-line bg-surface p-5 shadow-lg sm:p-6">
        <p className="text-xs font-bold text-primary">Danh mục hỗ trợ</p>
        <h2 className="mt-0.5 flex items-center gap-2 text-xl font-black tracking-tight text-white">
          <Bike className="h-5 w-5 text-primary" aria-hidden="true" />
          <span>Cần gì cũng ship</span>
        </h2>
        <p className="mt-1 text-xs font-medium leading-relaxed text-muted">
          Chạm vào từng dịch vụ để tự điền mẫu và chuyển thẳng sang khung <strong>Đặt Ship</strong>.
        </p>

        <div className="mt-4 grid gap-3">
          {SERVICES.map((service) => {
            const isSelected = activeServiceType === service.name;
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => onSelectService(service)}
                className={`btn-instant flex min-h-[68px] w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left focus-visible:outline-2 focus-visible:outline-primary ${
                  isSelected
                    ? 'border-primary/60 bg-[#1e2f1a]'
                    : 'border-transparent bg-surface2 hover:border-line hover:bg-[#20301d]'
                }`}
              >
                <div className="flex min-w-0 gap-3.5">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-bg ${
                      service.accent === 'gold' ? 'text-gold' : 'text-primary'
                    }`}
                  >
                    {getServiceIcon(service.id)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-extrabold text-white">{service.name}</h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">{service.description}</p>
                  </div>
                </div>
                <span
                  className={`mt-1 shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold whitespace-nowrap ${
                    service.accent === 'gold'
                      ? 'bg-gold/15 text-gold'
                      : 'bg-primary/15 text-primary'
                  }`}
                >
                  Đặt ngay →
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Commitments & Coverage Area */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="text-base font-black text-white">Cam kết dịch vụ</h2>
          <ul className="mt-3 space-y-1.5">
            {COMMITMENTS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onShowFeedback(item.feedback)}
                  className="btn-instant flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-white hover:bg-surface2 focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {getCommitmentIcon(item.id)}
                  <span>{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 text-base font-black text-white">
            <MapPin className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>Khu vực phục vụ</span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Rạch Giá và các khu vực lân cận — Vĩnh Thanh, TP. Rạch Giá, Kiên Giang.
          </p>
          <button
            type="button"
            onClick={() =>
              onShowFeedback('Hoạt động 07:00 – 00:00 mỗi ngày tại Rạch Giá, Vĩnh Thanh & Kiên Giang!')
            }
            className="btn-instant mt-4 flex min-h-[44px] w-full items-center gap-2 rounded-xl bg-surface2 px-3.5 py-2.5 text-left text-xs font-bold text-white hover:bg-[#22331f] focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="tabular-nums">07:00 – 00:00 · Mỗi ngày</span>
          </button>
        </div>
      </div>
    </div>
  );
}
