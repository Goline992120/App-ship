import { Clock3, Home, Newspaper, User } from 'lucide-react';
import { AppScreen, TabKey } from '../types/app';

interface BottomNavProps {
  activeScreen: AppScreen;
  activeOrderCount: number;
  onSelectTab: (tab: TabKey) => void;
}

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: 'Trang chủ' },
  { key: 'history', label: 'Lịch sử' },
  { key: 'news', label: 'Tin tức' },
  { key: 'account', label: 'Tài khoản' },
];

function resolveActiveTab(screen: AppScreen): TabKey {
  if (screen === 'food_discovery' || screen === 'personal_shopper') return 'home';
  if (screen === 'owner_info') return 'account';
  return screen;
}

export function BottomNav({ activeScreen, activeOrderCount, onSelectTab }: BottomNavProps) {
  const currentTab = resolveActiveTab(activeScreen);

  return (
    <nav
      aria-label="Điều hướng chính"
      className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-xl grid-cols-4 items-center px-1">
        {TABS.map((tab) => {
          const isActive = currentTab === tab.key;
          const Icon =
            tab.key === 'home'
              ? Home
              : tab.key === 'history'
                ? Clock3
                : tab.key === 'news'
                  ? Newspaper
                  : User;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(tab.key)}
              className={`btn-instant relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[11px] leading-none whitespace-nowrap focus-visible:outline-2 focus-visible:outline-brand ${
                isActive ? 'font-bold text-brand' : 'font-medium text-muted hover:text-ink'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.4 : 1.9} aria-hidden="true" />
                {tab.key === 'history' && activeOrderCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-extrabold text-[#030A04] tabular-nums">
                    {activeOrderCount}
                  </span>
                )}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
