import { useMemo, useState } from 'react';
import { ChevronLeft, Info } from 'lucide-react';
import { APP_IMAGES, SERVICE_AREAS } from '../data/rachGiaData';
import { UserProfile } from '../types/app';
import { calculateShippingFee, formatDistanceKm, formatVND } from '../utils/geoAndStorage';

interface PersonalShopperScreenProps {
  profile: UserProfile;
  prefillAddress?: string;
  prefillRequest?: string;
  prefillKm?: number;
  onBack: () => void;
  onOpenFeeFormula: () => void;
  onSubmitRequest: (payload: {
    area: string;
    recipientType: 'self' | 'other';
    recipientName?: string;
    recipientPhone?: string;
    address: string;
    phone: string;
    requestText: string;
    distanceKm: number;
    shippingFee: number;
  }) => void;
}

export function PersonalShopperScreen({
  profile,
  prefillAddress = '',
  prefillRequest = '',
  prefillKm = 2.5,
  onBack,
  onOpenFeeFormula,
  onSubmitRequest,
}: PersonalShopperScreenProps) {
  const [area, setArea] = useState<string>('TP Rạch Giá');
  const [recipientType, setRecipientType] = useState<'self' | 'other'>('self');
  const [address, setAddress] = useState<string>(prefillAddress);
  const [phone, setPhone] = useState<string>('');
  const [recipientName, setRecipientName] = useState<string>('');
  const [recipientPhone, setRecipientPhone] = useState<string>('');
  const [requestText, setRequestText] = useState<string>(prefillRequest);
  const [distanceKm, setDistanceKm] = useState<number>(prefillKm);
  const [formError, setFormError] = useState<string | null>(null);

  const estimatedFee = useMemo(() => calculateShippingFee(distanceKm), [distanceKm]);

  const handleSubmit = () => {
    if (!address.trim()) {
      setFormError('Vui lòng nhập địa chỉ giao hàng (số nhà, tên đường).');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 9) {
      setFormError('Vui lòng nhập số điện thoại liên hệ hợp lệ.');
      return;
    }
    if (recipientType === 'other' && (!recipientName.trim() || recipientPhone.replace(/\D/g, '').length < 9)) {
      setFormError('Vui lòng điền tên và số điện thoại người nhận.');
      return;
    }
    if (!requestText.trim()) {
      setFormError('Vui lòng mô tả món đồ hoặc việc bạn cần shipper mua hộ.');
      return;
    }

    setFormError(null);
    onSubmitRequest({
      area,
      recipientType,
      recipientName: recipientType === 'other' ? recipientName.trim() : undefined,
      recipientPhone: recipientType === 'other' ? recipientPhone.trim() : undefined,
      address: address.trim(),
      phone: phone.trim(),
      requestText: requestText.trim(),
      distanceKm,
      shippingFee: estimatedFee,
    });
  };

  return (
    <div className="tab-enter pb-28 lg:pb-6">
      {/* Hero Banner */}
      <div className="relative -mx-4 -mt-4 h-48 overflow-hidden bg-brand sm:mx-0 sm:mt-0 sm:h-56 sm:rounded-3xl">
        <img
          src={APP_IMAGES.personalShopperHero}
          alt="Dịch vụ mua hộ theo yêu cầu tại Rạch Giá"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/20"
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại"
          className="btn-instant absolute left-4 top-3.5 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/60"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="absolute bottom-4 left-4 right-4 text-white sm:left-6 sm:right-6">
          <h1 className="text-2xl font-extrabold leading-tight">Mua hộ theo yêu cầu</h1>
          <p className="mt-1 text-xs text-white/90 sm:text-sm">
            Cần mua đồ ăn, thuốc men, tạp hoá hay lấy hàng — shipper đi giúp ngay!
          </p>
        </div>
      </div>

      {/* Form Card */}
      <div className="mt-4 space-y-5 rounded-3xl bg-surface p-5 shadow-sm sm:p-6">
        {/* Area selector */}
        <div>
          <label htmlFor="shopper-area" className="block text-sm font-bold text-ink">
            Khu vực phục vụ
          </label>
          <select
            id="shopper-area"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm font-medium text-ink focus:border-brand focus:outline-none"
          >
            {SERVICE_AREAS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Radio toggle: Self vs Other */}
        <div>
          <p className="text-sm font-bold text-ink">Bạn đặt cho ai?</p>
          <div className="mt-2 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Người nhận">
            <label
              className={`btn-instant flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 text-sm font-semibold ${
                recipientType === 'self'
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-line bg-surface text-ink'
              }`}
            >
              <input
                type="radio"
                name="recipientType"
                value="self"
                checked={recipientType === 'self'}
                onChange={() => setRecipientType('self')}
                className="h-4 w-4 accent-brand"
              />
              <span>Đặt cho bạn</span>
            </label>

            <label
              className={`btn-instant flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 text-sm font-semibold ${
                recipientType === 'other'
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-line bg-surface text-ink'
              }`}
            >
              <input
                type="radio"
                name="recipientType"
                value="other"
                checked={recipientType === 'other'}
                onChange={() => setRecipientType('other')}
                className="h-4 w-4 accent-brand"
              />
              <span>Đặt hộ người khác</span>
            </label>
          </div>
        </div>

        {/* Address */}
        <div>
          <label htmlFor="shopper-address" className="block text-sm font-bold text-ink">
            Nhập địa chỉ của bạn
          </label>
          <input
            id="shopper-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Viết ra địa chỉ số nhà, tên đường ..."
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none"
          />
        </div>

        {/* Phone */}
        <div>
          <label htmlFor="shopper-phone" className="block text-sm font-bold text-ink">
            Số điện thoại nhận hàng / liên hệ
          </label>
          <input
            id="shopper-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Nhập số điện thoại của bạn"
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none"
          />
        </div>

        {/* Recipient fields when ordering for someone else */}
        {recipientType === 'other' && (
          <div className="grid gap-3 rounded-2xl bg-surface-alt p-4 sm:grid-cols-2">
            <div>
              <label htmlFor="recipient-name" className="block text-xs font-bold text-ink">
                Tên người nhận
              </label>
              <input
                id="recipient-name"
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="VD: Chị Lan, Anh Minh..."
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="recipient-phone" className="block text-xs font-bold text-ink">
                Số điện thoại người nhận
              </label>
              <input
                id="recipient-phone"
                type="tel"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="Nhập SĐT người nhận"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Request Textarea */}
        <div>
          <label htmlFor="shopper-request" className="block text-sm font-bold text-ink">
            Nhập yêu cầu của bạn
          </label>
          <textarea
            id="shopper-request"
            rows={4}
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            placeholder="Vd: Bạn cần mua hộ những gì, ở đâu? (Nếu không biết chỗ mua shipper sẽ tự tìm giúp bạn)"
            className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none"
          />
        </div>

        {/* Distance slider & helper fee note */}
        <div className="rounded-2xl bg-surface-alt p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Khoảng cách ước lượng</span>
            <span className="font-bold text-ink tabular-nums">{formatDistanceKm(distanceKm)}</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="15"
            step="0.5"
            value={distanceKm}
            onChange={(e) => setDistanceKm(parseFloat(e.target.value))}
            aria-label="Khoảng cách ước lượng km"
            className="mt-2 h-2 w-full cursor-pointer accent-brand"
          />
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-muted">Phí ship tạm tính</span>
            <span className="font-extrabold text-brand tabular-nums">{formatVND(estimatedFee)}</span>
          </div>
        </div>

        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          <p>
            Phí dịch vụ mua hộ và giao hàng được tính tự động theo khoảng cách thực tế tại Rạch Giá.{' '}
            <button
              type="button"
              onClick={onOpenFeeFormula}
              className="font-bold text-brand underline hover:text-brand-hover"
            >
              BẤM VÀO ĐÂY để xem cách tính cước phí dịch vụ
            </button>
          </p>
        </div>

        {formError && (
          <p role="alert" className="text-sm font-semibold text-closed">
            {formError}
          </p>
        )}

        {/* Desktop inline CTA */}
        <button
          type="button"
          onClick={handleSubmit}
          className="btn-instant cyber-glow hidden min-h-[52px] w-full items-center justify-center rounded-2xl bg-brand px-5 py-3.5 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover lg:flex"
        >
          XÁC NHẬN YÊU CẦU · {formatVND(estimatedFee)}
        </button>
      </div>

      {/* Sticky Bottom Full-Width Neon Green CTA on Mobile */}
      <div className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={handleSubmit}
          className="btn-instant cyber-glow flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-brand px-5 py-3 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
        >
          XÁC NHẬN YÊU CẦU
        </button>
      </div>
    </div>
  );
}
