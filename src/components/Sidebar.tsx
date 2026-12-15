import React from 'react';
import {
  Calculator,
  Compass,
  Database,
  History,
  LayoutDashboard,
  Package,
  Settings,
  X,
} from 'lucide-react';
import { ActivePage, BrandSettings } from '../types';

interface SidebarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  brand: BrandSettings;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ActivePage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'builder', label: 'Buat Perjalanan', icon: Compass },
  { id: 'packages', label: 'Paket Wisata', icon: Package },
  { id: 'database', label: 'Database Harga', icon: Database },
  { id: 'margin', label: 'Kalkulator Margin', icon: Calculator },
  { id: 'history', label: 'Riwayat Perhitungan', icon: History },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export const BrandLogoMark: React.FC<{ logoDataUrl: string | null }> = ({
  logoDataUrl,
}) => {
  if (logoDataUrl) {
    return (
      <img
        src={logoDataUrl}
        alt="Logo Banggai Paradise"
        referrerPolicy="no-referrer"
        className="h-9 w-9 shrink-0 rounded-lg object-cover bg-white/10"
      />
    );
  }

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D9488] text-white">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2 16c2.2 0 2.8-1.5 5-1.5s2.8 1.5 5 1.5 2.8-1.5 5-1.5 2.8 1.5 5 1.5" />
        <path d="M2 20c2.2 0 2.8-1.5 5-1.5s2.8 1.5 5 1.5 2.8-1.5 5-1.5 2.8 1.5 5 1.5" />
        <path d="M7 11.5C7 8.46 9.46 6 12.5 6S18 8.46 18 11.5" />
        <path d="M12.5 3v1" />
      </svg>
    </div>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  brand,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (id: ActivePage) => {
    onNavigate(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0B1F3A] text-slate-200">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogoMark logoDataUrl={brand.logoDataUrl} />
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-white">
              DAPUR {brand.brandName.toUpperCase()}
            </div>
            <div className="truncate text-[11px] text-sky-200/80">
              {brand.tagline}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto" aria-label="Menu utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#13639C] text-white'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-[#5EEAD4]' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-4 py-4">
        <p className="text-[11px] leading-relaxed text-slate-400">
          Data tersimpan lokal di browser perangkat ini (<span className="text-slate-200 font-medium">localStorage</span>). Gunakan Backup JSON di Pengaturan untuk memindahkan data antarperangkat.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[260px] no-print">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
