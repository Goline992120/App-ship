import { Clock, Megaphone, X } from 'lucide-react';
import { NewsItem } from '../types/app';

interface NewsScreenProps {
  items: NewsItem[];
  selectedItem: NewsItem | null;
  onSelectItem: (item: NewsItem | null) => void;
  onOpenFoodDiscovery: () => void;
}

export function NewsScreen({
  items,
  selectedItem,
  onSelectItem,
  onOpenFoodDiscovery,
}: NewsScreenProps) {
  return (
    <div className="tab-enter space-y-4">
      <header>
        <h1 className="text-2xl font-extrabold text-ink">Tin tức & ưu đãi</h1>
        <p className="mt-0.5 text-sm text-muted">
          Thông báo vận hành và chương trình khuyến mãi mới nhất tại Rạch Giá.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectItem(item)}
            className="btn-instant flex flex-col rounded-3xl bg-surface p-5 text-left shadow-sm hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand"
          >
            <div className="flex items-center gap-2 text-xs text-muted">
              <span
                className={`font-bold ${
                  item.highlightColor === 'orange'
                    ? 'text-brand'
                    : item.highlightColor === 'amber'
                      ? 'text-amber-700'
                      : 'text-open'
                }`}
              >
                {item.tag}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {item.dateLabel}
              </span>
            </div>

            <h2 className="mt-2 text-base font-extrabold leading-snug text-ink">
              {item.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.excerpt}</p>

            <span className="mt-4 text-xs font-bold text-brand">Xem chi tiết</span>
          </button>
        ))}
      </div>

      {/* Article Reader Modal */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) onSelectItem(null);
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div className="sheet-enter w-full max-w-lg rounded-t-3xl bg-surface p-5 shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <Megaphone className="h-5 w-5" aria-hidden="true" />
              </span>
              <button
                type="button"
                onClick={() => onSelectItem(null)}
                aria-label="Đóng tin tức"
                className="btn-instant flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-surface-alt text-ink hover:bg-line/70"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-4 text-xs font-bold text-brand">
              {selectedItem.tag} · {selectedItem.dateLabel}
            </p>
            <h2 className="mt-1 text-xl font-extrabold leading-snug text-ink">
              {selectedItem.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{selectedItem.body}</p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onSelectItem(null)}
                className="btn-instant min-h-[46px] rounded-2xl bg-surface-alt px-4 text-sm font-bold text-ink hover:bg-line/70"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectItem(null);
                  onOpenFoodDiscovery();
                }}
                className="btn-instant min-h-[46px] rounded-2xl bg-brand px-4 text-sm font-extrabold text-[#030A04] hover:bg-brand-hover"
              >
                Đặt món ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
