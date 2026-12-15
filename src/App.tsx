import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Menu, Plus } from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { DatabaseView } from './components/DatabaseView';
import { HistoryView } from './components/HistoryView';
import { MarginCalculatorView } from './components/MarginCalculatorView';
import { PackagesView } from './components/PackagesView';
import { QuotationResultView } from './components/QuotationResultView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TripBuilderView } from './components/TripBuilderView';
import {
  ActivePage,
  MarginConfig,
  PackageTemplate,
  PriceDatabase,
  TripDraft,
  TripStatus,
} from './types';
import {
  applyTemplateToTrip,
  buildDefaultTripDraft,
  calculateTripCosting,
  createSample4Day2PaxTrip,
} from './utils/costingEngine';
import { generateUid } from './utils/formatters';
import {
  FullBackupPayload,
  getInitialMarginConfig,
  getInitialPriceDatabase,
  getInitialTemplates,
  loadActiveDraft,
  loadMarginConfig,
  loadPackageTemplates,
  loadPriceDatabase,
  loadTripHistory,
  resetAllStorage,
  saveActiveDraft,
  saveMarginConfig,
  savePackageTemplates,
  savePriceDatabase,
  saveTripHistory,
} from './utils/storage';

const PAGE_TITLES: Record<ActivePage, string> = {
  dashboard: 'Dashboard Operasional',
  builder: 'Buat Perjalanan & Kalkulasi HPP',
  packages: 'Template Paket Wisata',
  database: 'Database Harga',
  margin: 'Kalkulator Margin Keuntungan',
  history: 'Riwayat Perhitungan',
  settings: 'Pengaturan & Backup Data',
};

export function App() {
  const [db, setDb] = useState<PriceDatabase>(() => loadPriceDatabase());
  const [templates, setTemplates] = useState<PackageTemplate[]>(() =>
    loadPackageTemplates()
  );
  const [config, setConfig] = useState<MarginConfig>(() => loadMarginConfig());
  const [history, setHistory] = useState<TripDraft[]>(() =>
    loadTripHistory(loadPriceDatabase(), loadMarginConfig())
  );
  const [activeDraft, setActiveDraft] = useState<TripDraft>(
    () =>
      loadActiveDraft() ??
      buildDefaultTripDraft(loadPriceDatabase(), loadMarginConfig())
  );

  const [activePage, setActivePage] = useState<ActivePage>(() => {
    const hash = window.location.hash.replace('#', '') as ActivePage;
    return PAGE_TITLES[hash] ? hash : 'dashboard';
  });
  const [showQuotationTrip, setShowQuotationTrip] = useState<TripDraft | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    savePriceDatabase(db);
  }, [db]);

  useEffect(() => {
    savePackageTemplates(templates);
  }, [templates]);

  useEffect(() => {
    saveMarginConfig(config);
  }, [config]);

  useEffect(() => {
    saveTripHistory(history);
  }, [history]);

  useEffect(() => {
    saveActiveDraft(activeDraft);
  }, [activeDraft]);

  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const navigate = (page: ActivePage) => {
    setShowQuotationTrip(null);
    setActivePage(page);
    window.location.hash = page;
  };

  const activeCosting = useMemo(
    () => calculateTripCosting(activeDraft, db),
    [activeDraft, db]
  );

  const quotationCosting = useMemo(
    () => (showQuotationTrip ? calculateTripCosting(showQuotationTrip, db) : null),
    [showQuotationTrip, db]
  );

  const handleCreateNewTrip = () => {
    const fresh = buildDefaultTripDraft(db, config);
    setActiveDraft(fresh);
    navigate('builder');
  };

  const handleSaveTripToHistory = (tripToSave: TripDraft) => {
    const stamped: TripDraft = {
      ...tripToSave,
      customerName: tripToSave.customerName.trim() || 'Tamu Banggai Paradise',
      updatedAt: new Date().toISOString(),
    };
    setActiveDraft(stamped);

    setHistory((prev) => {
      const exists = prev.some((t) => t.id === stamped.id);
      if (exists) {
        return prev.map((t) => (t.id === stamped.id ? stamped : t));
      }
      return [stamped, ...prev];
    });

    notify('Perhitungan berhasil disimpan ke Riwayat Perhitungan.');
  };

  const handleEditTrip = (trip: TripDraft) => {
    setActiveDraft(JSON.parse(JSON.stringify(trip)) as TripDraft);
    navigate('builder');
  };

  const handleDuplicateTrip = (trip: TripDraft) => {
    const copy: TripDraft = {
      ...(JSON.parse(JSON.stringify(trip)) as TripDraft),
      id: generateUid('trip'),
      customerName: `${trip.customerName || 'Paket'} (Salinan)`,
      status: 'Draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setHistory((prev) => [copy, ...prev]);
    notify('Perhitungan berhasil diduplikasi.');
  };

  const handleDeleteTrip = (tripId: string) => {
    setHistory((prev) => prev.filter((t) => t.id !== tripId));
    notify('Perhitungan dihapus dari riwayat.');
  };

  const handleUpdateTripStatus = (tripId: string, status: TripStatus) => {
    setHistory((prev) =>
      prev.map((t) =>
        t.id === tripId ? { ...t, status, updatedAt: new Date().toISOString() } : t
      )
    );
    if (activeDraft.id === tripId) {
      setActiveDraft((prev) => ({ ...prev, status }));
    }
    notify(`Status diperbarui menjadi ${status}.`);
  };

  const handleUseTemplate = (tpl: PackageTemplate) => {
    const base = buildDefaultTripDraft(db, config);
    const applied = applyTemplateToTrip(tpl, base, db);
    setActiveDraft(applied);
    navigate('builder');
    notify(`Template "${tpl.tripType} — ${tpl.name}" dimuat ke Buat Perjalanan.`);
  };

  const handleLoadSampleTrip = () => {
    const sample = createSample4Day2PaxTrip(db, config);
    sample.id = generateUid('trip');
    setActiveDraft(sample);
    notify('Contoh perjalanan 2 orang selama 4 hari berhasil dimuat.');
  };

  const handleRestoreBackup = (payload: FullBackupPayload) => {
    setDb(payload.priceDatabase);
    setTemplates(payload.packageTemplates);
    setConfig(payload.marginConfig);
    setHistory(payload.tripHistory);
    setActiveDraft(buildDefaultTripDraft(payload.priceDatabase, payload.marginConfig));
  };

  const handleResetAllDefaults = () => {
    resetAllStorage();
    const initDb = getInitialPriceDatabase();
    const initTpl = getInitialTemplates();
    const initCfg = getInitialMarginConfig();
    const initHist = [createSample4Day2PaxTrip(initDb, initCfg)];
    setDb(initDb);
    setTemplates(initTpl);
    setConfig(initCfg);
    setHistory(initHist);
    setActiveDraft(buildDefaultTripDraft(initDb, initCfg));
    notify('Seluruh data berhasil dikembalikan ke pengaturan awal.');
  };

  return (
    <div className="min-h-screen bg-[#F5F8FA] text-[#0F172A]">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
        brand={config.brand}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-[260px]">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="Buka navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="truncate text-xs text-slate-500">
                Dapur {config.brand.brandName}
              </p>
              <h1 className="truncate text-base font-bold text-[#0B1F3A] sm:text-lg">
                {showQuotationTrip
                  ? 'Internal Costing & Quotation Pelanggan'
                  : PAGE_TITLES[activePage]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCreateNewTrip}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4B75] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B3B5C] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Buat Perjalanan
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="mx-auto max-w-[1380px] p-4 sm:p-6 lg:p-8">
          {showQuotationTrip && quotationCosting ? (
            <QuotationResultView
              trip={showQuotationTrip}
              costing={quotationCosting}
              db={db}
              config={config}
              onBack={() => setShowQuotationTrip(null)}
              onSaveToHistory={handleSaveTripToHistory}
              onNotify={notify}
            />
          ) : (
            <>
              {activePage === 'dashboard' && (
                <DashboardView
                  history={history}
                  db={db}
                  onCreateNew={handleCreateNewTrip}
                  onEditTrip={handleEditTrip}
                  onViewQuotation={(trip) => setShowQuotationTrip(trip)}
                  onNavigateHistory={() => navigate('history')}
                />
              )}

              {activePage === 'builder' && (
                <TripBuilderView
                  trip={activeDraft}
                  costing={activeCosting}
                  db={db}
                  templates={templates}
                  config={config}
                  onChangeTrip={setActiveDraft}
                  onSaveTrip={handleSaveTripToHistory}
                  onOpenResult={() => setShowQuotationTrip(activeDraft)}
                  onLoadSample={handleLoadSampleTrip}
                  onResetTrip={() => {
                    setActiveDraft(buildDefaultTripDraft(db, config));
                    notify('Form perjalanan direset.');
                  }}
                  onGoToDatabase={() => navigate('database')}
                />
              )}

              {activePage === 'packages' && (
                <PackagesView
                  templates={templates}
                  db={db}
                  onUpdateTemplates={setTemplates}
                  onUseTemplate={handleUseTemplate}
                />
              )}

              {activePage === 'database' && (
                <DatabaseView db={db} onUpdateDb={setDb} onNotify={notify} />
              )}

              {activePage === 'margin' && (
                <MarginCalculatorView
                  activeTrip={activeDraft}
                  activeCosting={activeCosting}
                  onApplyToActiveTrip={(patch) => {
                    setActiveDraft((prev) => ({
                      ...prev,
                      ...patch,
                      updatedAt: new Date().toISOString(),
                    }));
                    navigate('builder');
                    notify('Pengaturan margin diterapkan ke draft perjalanan aktif.');
                  }}
                />
              )}

              {activePage === 'history' && (
                <HistoryView
                  history={history}
                  db={db}
                  onEditTrip={handleEditTrip}
                  onDuplicateTrip={handleDuplicateTrip}
                  onDeleteTrip={handleDeleteTrip}
                  onUpdateStatus={handleUpdateTripStatus}
                  onViewQuotation={(trip) => setShowQuotationTrip(trip)}
                  onNotify={notify}
                />
              )}

              {activePage === 'settings' && (
                <SettingsView
                  config={config}
                  db={db}
                  templates={templates}
                  history={history}
                  onUpdateConfig={setConfig}
                  onUpdateDb={setDb}
                  onRestoreBackup={handleRestoreBackup}
                  onResetAllDefaults={handleResetAllDefaults}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-[#0D9488]/30 bg-[#0B1F3A] px-4 py-3 text-xs font-medium text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default App;
