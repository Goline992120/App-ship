import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Pencil,
  Save,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { GOLINE_BRAND } from '../data/rachGiaData';
import {
  fetchOwnerStatus,
  loginOwnerPasscode,
  logoutOwner,
  setupOwnerPasscode,
  subscribeOwnerOrderStream,
  updateProtectedOwnerConfig,
} from '../services/ownerApi';
import { LiveOrderEvent, OwnerConfig } from '../types/app';
import { formatDistanceKm, formatVND } from '../utils/geoAndStorage';

interface OwnerInfoScreenProps {
  config: OwnerConfig;
  ownerToken: string | null;
  onTokenChange: (token: string | null) => void;
  onSave: (next: OwnerConfig) => void;
  onNotify: (msg: string, tone?: 'brand' | 'success' | 'danger' | 'neutral') => void;
  onBack: () => void;
}

export function OwnerInfoScreen({
  config,
  ownerToken,
  onTokenChange,
  onSave,
  onNotify,
  onBack,
}: OwnerInfoScreenProps) {
  const [hasPasscode, setHasPasscode] = useState<boolean>(true);
  const [usesEnvPasscode, setUsesEnvPasscode] = useState<boolean>(false);
  const [maskedConfig, setMaskedConfig] = useState<OwnerConfig>(config);
  const [statusLoading, setStatusLoading] = useState<boolean>(true);

  const [passcodeInput, setPasscodeInput] = useState<string>('');
  const [confirmPasscode, setConfirmPasscode] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState<boolean>(false);

  const [editing, setEditing] = useState<boolean>(false);
  const [draft, setDraft] = useState<OwnerConfig>(config);
  const [liveOrders, setLiveOrders] = useState<LiveOrderEvent[]>([]);

  useEffect(() => {
    let active = true;
    fetchOwnerStatus()
      .then((res) => {
        if (!active) return;
        setHasPasscode(res.hasPasscodeConfigured);
        setUsesEnvPasscode(res.usesEnvPasscode);
        setMaskedConfig(res.maskedConfig);
      })
      .catch(() => {
        if (!active) return;
        setMaskedConfig(config);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [config]);

  // Real-time incoming order SSE stream when Owner is unlocked
  useEffect(() => {
    if (!ownerToken) return;
    const unsubscribe = subscribeOwnerOrderStream(
      ownerToken,
      (incoming) => {
        setLiveOrders((prev) => [incoming, ...prev.filter((x) => x.id !== incoming.id)].slice(0, 20));
        onNotify(`Đơn mới #${incoming.code} từ ${incoming.phone}`, 'success');
      },
      () => {
        // Keep session gracefully if preview reconnects
      },
    );
    return unsubscribe;
  }, [onNotify, ownerToken]);

  const handleSetup = async () => {
    if (passcodeInput.trim().length < 6) {
      setAuthError('Vui lòng tạo mật khẩu bảo mật tối thiểu 6 ký tự.');
      return;
    }
    if (passcodeInput !== confirmPasscode) {
      setAuthError('Mật khẩu xác nhận chưa khớp.');
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      const data = await setupOwnerPasscode(passcodeInput.trim());
      onTokenChange(data.token);
      setHasPasscode(true);
      setDraft(data.config);
      onSave(data.config);
      setLiveOrders(data.recentOrders);
      setPasscodeInput('');
      setConfirmPasscode('');
      onNotify('Đã thiết lập két bảo mật chủ sở hữu!', 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Thiết lập mật khẩu thất bại.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async () => {
    if (!passcodeInput.trim()) {
      setAuthError('Vui lòng nhập mật khẩu chủ sở hữu.');
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      const data = await loginOwnerPasscode(passcodeInput.trim());
      onTokenChange(data.token);
      setDraft(data.config);
      onSave(data.config);
      setLiveOrders(data.recentOrders);
      setPasscodeInput('');
      onNotify('Đã mở khoá thông tin bảo mật!', 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Mật khẩu không chính xác.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (ownerToken) {
      await logoutOwner(ownerToken);
    }
    onTokenChange(null);
    setEditing(false);
    setLiveOrders([]);
    onNotify('Đã khoá lại két bảo mật chủ sở hữu.', 'neutral');
  };

  const handleSaveConfig = async () => {
    if (!ownerToken) return;
    setAuthBusy(true);
    try {
      const saved = await updateProtectedOwnerConfig(ownerToken, draft);
      onSave(saved);
      setDraft(saved);
      setEditing(false);
      const status = await fetchOwnerStatus();
      setMaskedConfig(status.maskedConfig);
      onNotify('Đã lưu bảo mật thông tin chủ sở hữu!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lưu thất bại.', 'danger');
    } finally {
      setAuthBusy(false);
    }
  };

  const isUnlocked = Boolean(ownerToken);
  const displayData = isUnlocked ? config : maskedConfig;

  return (
    <div className="tab-enter space-y-4">
      <header className="cyber-card -mx-4 -mt-4 border-x-0 border-t-0 bg-surface px-4 py-3.5 sm:mx-0 sm:mt-0 sm:rounded-3xl sm:border sm:px-5 sm:py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại Tài khoản"
              className="btn-instant flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-line bg-surface-alt text-ink hover:border-brand/60"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-bold text-brand">
                Thông tin chủ sở hữu
              </h1>
              <p className="truncate text-xs text-muted">
                {isUnlocked ? 'Chế độ quản trị đã mở khoá' : 'Dữ liệu nhạy cảm được che bảo mật'}
              </p>
            </div>
          </div>

          {isUnlocked && (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (editing) {
                    void handleSaveConfig();
                  } else {
                    setDraft(config);
                    setEditing(true);
                  }
                }}
                disabled={authBusy}
                className="btn-instant inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-extrabold text-[#030A04] hover:bg-brand-hover whitespace-nowrap"
              >
                {editing ? (
                  <>
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Lưu</span>
                  </>
                ) : (
                  <>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Chỉnh sửa</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                aria-label="Khoá bảo mật"
                className="btn-instant inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-surface-alt px-3 py-2 text-xs font-bold text-ink hover:border-closed hover:text-closed whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Khoá</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Owner Identity Card */}
      <section className="cyber-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-3.5 border-b border-line pb-4">
          <img
            src={GOLINE_BRAND.logoSrc}
            alt="Logo Goline Shipper"
            className="h-14 w-14 shrink-0 rounded-2xl border border-brand/50 object-cover"
          />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-base font-bold text-ink">
              {displayData.companyName}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-brand">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isUnlocked ? 'Đã xác thực chủ sở hữu' : 'Bảo vệ bằng mã hoá scrypt'}</span>
            </p>
          </div>
        </div>

        {!editing ? (
          <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-relaxed text-ink">
            <li>
              <strong className="text-muted">Tên doanh nghiệp / thương hiệu:</strong>{' '}
              {displayData.companyName}
            </li>
            <li>
              <strong className="text-muted">Địa chỉ hoạt động:</strong>{' '}
              {displayData.headquartersAddress}
            </li>
            <li>
              <strong className="text-muted">Số ĐKKD / Hồ sơ:</strong>{' '}
              <span className="tabular-nums">{displayData.registrationNumber}</span>
              {displayData.registrationDate ? ` (${displayData.registrationDate})` : ''}
            </li>
            <li>
              <strong className="text-muted">Chủ sở hữu & bảo vệ người tiêu dùng:</strong>{' '}
              {displayData.consumerContactName}
            </li>
            <li>
              <strong className="text-muted">Hotline / Zalo nhận đơn:</strong>{' '}
              <span className="tabular-nums text-brand">{displayData.consumerContactPhone}</span>
            </li>
            <li>
              <strong className="text-muted">Gmail nhận đơn thời gian thực:</strong>{' '}
              {displayData.consumerContactEmail}
            </li>
          </ul>
        ) : (
          <div className="mt-4 space-y-3">
            {[
              { key: 'companyName' as const, label: 'Tên thương hiệu / doanh nghiệp' },
              { key: 'headquartersAddress' as const, label: 'Địa chỉ trụ sở / hoạt động' },
              { key: 'registrationNumber' as const, label: 'Số ĐKKD' },
              { key: 'registrationDate' as const, label: 'Nơi cấp / ngày cấp' },
              { key: 'consumerContactName' as const, label: 'Người đại diện / bảo vệ người tiêu dùng' },
              { key: 'consumerContactPhone' as const, label: 'Số điện thoại hiển thị' },
              { key: 'consumerContactEmail' as const, label: 'Email tiếp nhận' },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-bold text-muted">{field.label}</label>
                <input
                  type="text"
                  value={draft[field.key]}
                  onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
            ))}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="btn-instant min-h-[44px] rounded-xl border border-line bg-surface-alt px-4 text-sm font-semibold text-ink"
              >
                Huỷ
              </button>
              <button
                type="button"
                onClick={() => void handleSaveConfig()}
                disabled={authBusy}
                className="btn-instant min-h-[44px] rounded-xl bg-brand px-5 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
              >
                Lưu bảo mật
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Security Vault Unlock / First-Run Claim Panel */}
      {!isUnlocked && !statusLoading && (
        <section className="cyber-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center gap-2.5 text-brand">
            <Lock className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-bold">
              {hasPasscode
                ? 'Mở khoá quản trị chủ sở hữu'
                : 'Thiết lập mật khẩu bảo mật lần đầu'}
            </h2>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-muted">
            {hasPasscode
              ? usesEnvPasscode
                ? 'Nhập mật khẩu chủ sở hữu đã cấu hình trong Settings → Secrets để xem đầy đủ hồ sơ, chỉnh sửa và nhận đơn thời gian thực.'
                : 'Nhập mật khẩu chủ sở hữu để xem toàn bộ thông tin, chỉnh sửa và theo dõi đơn hàng trực tiếp.'
              : 'Chưa có mật khẩu bảo vệ. Tạo mật khẩu riêng (tối thiểu 6 ký tự) để khoá thông tin chủ sở hữu và mở bảng nhận đơn thời gian thực. Khuyến nghị đặt thêm OWNER_ADMIN_PASSCODE trong Settings → Secrets trước khi chia sẻ rộng rãi.'}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (hasPasscode) {
                void handleLogin();
              } else {
                void handleSetup();
              }
            }}
            className="mt-4 space-y-3"
          >
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder={hasPasscode ? 'Nhập mật khẩu chủ sở hữu' : 'Tạo mật khẩu (≥ 6 ký tự)'}
              autoComplete={hasPasscode ? 'current-password' : 'new-password'}
              className="min-h-[46px] w-full rounded-xl border border-line bg-canvas px-4 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none"
            />
            {!hasPasscode && (
              <input
                type="password"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Nhập lại mật khẩu bảo mật"
                autoComplete="new-password"
                className="min-h-[46px] w-full rounded-xl border border-line bg-canvas px-4 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none"
              />
            )}

            {authError && (
              <p role="alert" className="text-xs font-semibold text-closed">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="btn-instant cyber-glow flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover disabled:opacity-60"
            >
              <Unlock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{hasPasscode ? 'Mở khoá bảo mật' : 'Kích hoạt két bảo mật'}</span>
            </button>
          </form>
        </section>
      )}

      {/* Real-time Incoming Orders Feed (only visible when authenticated as Owner) */}
      {isUnlocked && (
        <section className="cyber-card rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-brand">
                Đơn hàng đến theo thời gian thực
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Liên kết Zalo {GOLINE_BRAND.displayPhone} · Gmail {GOLINE_BRAND.email}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={GOLINE_BRAND.zaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-instant inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-brand/40 bg-brand-soft px-3 text-xs font-bold text-brand"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Zalo</span>
              </a>
              <a
                href={`mailto:${GOLINE_BRAND.email}`}
                className="btn-instant inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-line bg-surface-alt px-3 text-xs font-bold text-ink"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gmail</span>
              </a>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {liveOrders.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line bg-canvas p-4 text-center text-xs text-muted">
                Đang lắng nghe đơn mới. Khi có khách đặt món hoặc yêu cầu mua hộ, đơn sẽ hiện ngay tại đây.
              </p>
            ) : (
              liveOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-brand/30 bg-surface-alt p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-brand tabular-nums">
                      #{ord.code} · {ord.title}
                    </span>
                    <span className="text-muted tabular-nums">{ord.createdAt}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-ink">{ord.itemsSummary}</p>
                  <p className="mt-1 text-muted">
                    {ord.address} · SĐT: <span className="text-ink tabular-nums">{ord.phone}</span>
                  </p>
                  <p className="mt-1 font-bold text-brand tabular-nums">
                    {formatDistanceKm(ord.distanceKm)} · Tổng {formatVND(ord.total)}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
