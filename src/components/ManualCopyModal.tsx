import { useEffect, useRef, useState } from 'react';
import { Check, Copy, MessageCircle, X } from 'lucide-react';
import { GOLINE_BRAND } from '../data/rachGiaData';
import { copyTextSafely, copyTextSync, openZaloChatSafely } from '../utils/dispatch';

interface ManualCopyModalProps {
  open: boolean;
  orderCode: string;
  message: string;
  onClose: () => void;
  onCopied?: () => void;
}

/**
 * Lightweight fallback bottom sheet shown if automatic clipboard access fails
 * (e.g., restricted mobile webview permissions). Pre-selects full order text.
 */
export function ManualCopyModal({
  open,
  orderCode,
  message,
  onClose,
  onCopied,
}: ManualCopyModalProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [copiedNow, setCopiedNow] = useState(false);

  useEffect(() => {
    if (!open) {
      setCopiedNow(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.select();
      try {
        el.setSelectionRange(0, el.value.length);
      } catch {
        // Ignore on unsupported mobile webviews
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, message]);

  if (!open) return null;

  const handleManualCopy = () => {
    const el = textareaRef.current;
    if (el) {
      el.focus();
      el.select();
      try {
        el.setSelectionRange(0, el.value.length);
      } catch {
        // Ignore
      }
    }

    // Try synchronous copy inside the click gesture first (best for iOS Safari / Zalo In-App)
    const syncOk = copyTextSync(message);
    if (syncOk) {
      setCopiedNow(true);
      onCopied?.();
      return;
    }

    void copyTextSafely(message).then((res) => {
      if (res.ok) {
        setCopiedNow(true);
        onCopied?.();
      }
    });
  };

  const handleOpenZalo = () => {
    openZaloChatSafely({ phone: GOLINE_BRAND.rawPhone, message });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sao chép thủ công nội dung đơn hàng"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[55] flex items-end justify-center bg-black/85 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="sheet-enter cyber-card w-full max-w-md rounded-t-3xl p-5 sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">
              Sao chép đơn #{orderCode}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Trình duyệt hạn chế tự động copy. Chạm nút <strong className="text-brand">Copy thủ công</strong> hoặc nhấn giữ khung bên dưới để chọn & sao chép, rồi dán vào Zalo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="btn-instant flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full border border-line bg-surface-alt text-ink hover:border-brand/60"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <textarea
          ref={textareaRef}
          readOnly
          value={message}
          rows={8}
          onFocus={(e) => {
            e.currentTarget.select();
            try {
              e.currentTarget.setSelectionRange(0, e.currentTarget.value.length);
            } catch {
              // Ignore
            }
          }}
          aria-label="Nội dung đơn hàng để sao chép"
          className="mt-3 w-full resize-none rounded-2xl border border-brand/40 bg-canvas p-3 font-mono text-xs leading-relaxed text-ink focus:border-brand focus:outline-none"
        />

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleManualCopy}
            className="btn-instant flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-brand/60 bg-brand-soft px-4 text-xs font-extrabold text-brand hover:bg-[#173d1b]"
          >
            {copiedNow ? (
              <>
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Đã copy thành công</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Copy thủ công</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleOpenZalo}
            className="btn-instant flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-xs font-extrabold text-[#030A04] hover:bg-brand-hover"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Mở Zalo {GOLINE_BRAND.displayPhone}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
