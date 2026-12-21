import { useState } from 'react';
import {
  ChevronRight,
  Download,
  Lock,
  MapPin,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { GOLINE_BRAND, RACH_GIA_WARDS } from '../data/rachGiaData';
import { SavedAddress, UserProfile } from '../types/app';

interface AccountScreenProps {
  profile: UserProfile;
  addresses: SavedAddress[];
  onAddAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  onDeleteAddress: (id: string) => void;
  onOpenOwnerInfo: () => void;
  onOpenLogoExport: () => void;
  onResetDemoData: () => void;
}

export function AccountScreen({
  profile,
  addresses,
  onAddAddress,
  onDeleteAddress,
  onOpenOwnerInfo,
  onOpenLogoExport,
  onResetDemoData,
}: AccountScreenProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [label, setLabel] = useState('');
  const [street, setStreet] = useState('');
  const [wardName, setWardName] = useState(RACH_GIA_WARDS[0].name);
  const [phone, setPhone] = useState(profile.phone);

  const handleSaveAddress = () => {
    if (!street.trim()) return;
    onAddAddress({
      label: label.trim() || 'Địa chỉ khác',
      address: `${street.trim()}, P. ${wardName}, TP. Rạch Giá`,
      wardName,
      phone: phone.trim() || profile.phone,
    });
    setLabel('');
    setStreet('');
    setShowAddForm(false);
  };

  return (
    <div className="tab-enter space-y-4">
      {/* Profile Summary Card */}
      <section className="cyber-card flex items-center gap-4 rounded-3xl p-5">
        <img
          src={GOLINE_BRAND.logoSrc}
          alt="Avatar Goline Shipper"
          className="cyber-glow h-16 w-16 shrink-0 rounded-2xl border border-brand/60 object-cover"
        />
        <div className="min-w-0">
          <h1 className="truncate font-display text-xl font-bold text-ink">{profile.fullName}</h1>
          <p className="mt-0.5 text-sm font-semibold text-brand tabular-nums">
            {GOLINE_BRAND.displayPhone}
          </p>
          <p className="truncate text-xs text-muted">{GOLINE_BRAND.email}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* Saved Addresses */}
        <section className="cyber-card rounded-3xl p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink">Địa chỉ đã lưu</h2>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="btn-instant inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-brand/40 bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand hover:bg-[#173d1b]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thêm địa chỉ</span>
            </button>
          </div>

          {showAddForm && (
            <div className="mt-3 space-y-3 rounded-2xl border border-line bg-surface-alt p-4">
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Nhãn (VD: Nhà ba mẹ, Văn phòng...)"
                className="min-h-[42px] w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none"
              />
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Số nhà, tên đường..."
                className="min-h-[42px] w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none"
              />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <select
                  value={wardName}
                  onChange={(e) => setWardName(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none"
                >
                  {RACH_GIA_WARDS.map((w) => (
                    <option key={w.id} value={w.name}>
                      P. {w.name}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Số điện thoại"
                  className="min-h-[42px] w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="btn-instant min-h-[40px] rounded-xl px-3.5 text-xs font-semibold text-muted hover:text-ink"
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={handleSaveAddress}
                  className="btn-instant min-h-[40px] rounded-xl bg-brand px-4 text-xs font-extrabold text-[#030A04] hover:bg-brand-hover"
                >
                  Lưu địa chỉ
                </button>
              </div>
            </div>
          )}

          <div className="mt-3 divide-y divide-line">
            {addresses.map((addr) => (
              <div key={addr.id} className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-0">
                <div className="flex min-w-0 items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink">{addr.label}</p>
                    <p className="mt-0.5 text-xs text-muted">{addr.address}</p>
                    <p className="mt-0.5 text-xs text-muted tabular-nums">{addr.phone}</p>
                  </div>
                </div>
                {addresses.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteAddress(addr.id)}
                    aria-label={`Xoá địa chỉ ${addr.label}`}
                    className="btn-instant flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface-alt hover:text-closed"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Owner Vault, Logo/App Packaging & Reset */}
        <section className="space-y-3 lg:col-span-5">
          <button
            type="button"
            onClick={onOpenOwnerInfo}
            className="btn-instant cyber-card flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl p-4 text-left hover:border-brand/60 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand/40 bg-brand-soft text-brand">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-ink">Thông tin chủ sở hữu</p>
                <p className="truncate text-xs text-muted">
                  Bảo mật mật khẩu & nhận đơn trực tiếp
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenLogoExport}
            className="btn-instant cyber-card flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl p-4 text-left hover:border-brand/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-alt text-brand">
                <Download className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-ink">Xuất logo & cài đặt app</p>
                <p className="truncate text-xs text-muted">
                  Tải logo PNG & thêm GolineShip ra màn hình chính
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onResetDemoData}
            className="btn-instant flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-xs font-bold text-closed hover:bg-closed-soft"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Demo Data (Đặt lại dữ liệu mẫu)</span>
          </button>
        </section>
      </div>
    </div>
  );
}
