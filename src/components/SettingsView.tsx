import React, { useRef, useState } from 'react';
import {
  Download,
  HardDrive,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {
  MarginConfig,
  MarginMethod,
  PackageTemplate,
  PriceDatabase,
  PriceRounding,
  TripDraft,
} from '../types';
import {
  exportFullBackupJson,
  FullBackupPayload,
  parseFullBackupJson,
} from '../utils/storage';
import { ConfirmModal } from './ConfirmModal';
import { BrandLogoMark } from './Sidebar';

interface SettingsViewProps {
  config: MarginConfig;
  db: PriceDatabase;
  templates: PackageTemplate[];
  history: TripDraft[];
  onUpdateConfig: (next: MarginConfig) => void;
  onUpdateDb: (next: PriceDatabase) => void;
  onRestoreBackup: (payload: FullBackupPayload) => void;
  onResetAllDefaults: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  config,
  db,
  templates,
  history,
  onUpdateConfig,
  onUpdateDb,
  onRestoreBackup,
  onResetAllDefaults,
  onNotify,
}) => {
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const guestBaseHotel = db.hotels.find((h) => !h.isGuideHotel);
  const dailyFood = db.food.find((f) => f.includesGuide);
  const snackFood = db.food.find((f) => !f.includesGuide);

  const handleExportJson = () => {
    exportFullBackupJson({
      priceDatabase: db,
      packageTemplates: templates,
      marginConfig: config,
      tripHistory: history,
    });
    onNotify('Backup JSON lengkap berhasil diunduh.');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const payload = parseFullBackupJson(text);
      onRestoreBackup(payload);
      onNotify('Backup JSON berhasil diimpor ke browser ini.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal membaca file JSON backup.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      onNotify('Ukuran logo maksimal 1 MB agar penyimpanan browser tetap ringan.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateConfig({
          ...config,
          brand: { ...config.brand, logoDataUrl: reader.result },
        });
        onNotify('Logo berhasil diperbarui.');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* LocalStorage Notice Banner */}
      <section className="rounded-xl border border-[#0E4B75]/30 bg-sky-50/60 p-5">
        <div className="flex items-start gap-3">
          <HardDrive className="mt-0.5 h-5 w-5 shrink-0 text-[#0E4B75]" />
          <div className="text-xs leading-relaxed text-slate-700">
            <h2 className="text-sm font-bold text-[#0B1F3A]">
              Informasi Penyimpanan Lokal (localStorage) &amp; Backup Data
            </h2>
            <p className="mt-1">
              Seluruh perubahan database harga, template paket, pengaturan, dan riwayat perjalanan disimpan di{' '}
              <strong>localStorage pada browser dan perangkat yang sedang Anda gunakan saat ini</strong>.
              Perubahan tersebut tidak otomatis tersimpan ke repositori GitHub maupun tersinkronisasi antarperangkat.
              Gunakan fitur <strong>Export JSON</strong> dan <strong>Import JSON</strong> di bawah ini untuk mencadangkan atau memindahkan data ke perangkat lain.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Margin & Rounding Defaults */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-[#0B1F3A]">
            Pengaturan Margin &amp; Pembulatan Default
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Digunakan otomatis setiap kali Anda membuat perhitungan perjalanan baru.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Default Margin Keuntungan (%)
              </label>
              <input
                type="number"
                min={0}
                max={95}
                step={0.5}
                value={config.defaultMarginPercent}
                onChange={(e) =>
                  onUpdateConfig({
                    ...config,
                    defaultMarginPercent: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Metode Perhitungan Margin Default
              </label>
              <select
                value={config.marginMethod}
                onChange={(e) =>
                  onUpdateConfig({
                    ...config,
                    marginMethod: e.target.value as MarginMethod,
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="markup">Metode 1: Markup dari HPP</option>
                <option value="gross_margin">Metode 2: Gross Margin dari Harga Jual</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Pembulatan Harga Jual Default
              </label>
              <select
                value={config.roundingStep}
                onChange={(e) =>
                  onUpdateConfig({
                    ...config,
                    roundingStep: Number(e.target.value) as PriceRounding,
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value={0}>Tanpa Pembulatan</option>
                <option value={10000}>Kelipatan Rp10.000</option>
                <option value={50000}>Kelipatan Rp50.000</option>
                <option value={100000}>Kelipatan Rp100.000</option>
              </select>
            </div>
          </div>
        </section>

        {/* Operational Base Rates */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-[#0B1F3A]">
            Tarif Dasar Operasional (Terhubung ke Database Harga)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Ubah cepat tarif guide, konsumsi, hotel standar, dan drone dari sini.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Tarif Guide / Hari (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={db.guide.dailyRate}
                onChange={(e) =>
                  onUpdateDb({
                    ...db,
                    guide: {
                      ...db.guide,
                      dailyRate: Math.max(0, Number(e.target.value) || 0),
                    },
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Penginapan Guide / Malam (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={25000}
                value={db.guide.hotelPerNight}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onUpdateDb({
                    ...db,
                    guide: { ...db.guide, hotelPerNight: val },
                    hotels: db.hotels.map((h) =>
                      h.isGuideHotel ? { ...h, pricePerNight: val } : h
                    ),
                  });
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Food 1 Day/Person (Include Guide)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={dailyFood?.price ?? 200000}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onUpdateDb({
                    ...db,
                    food: db.food.map((f) =>
                      f.includesGuide ? { ...f, price: val } : f
                    ),
                  });
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Travel Snack / Person (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={snackFood?.price ?? 50000}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onUpdateDb({
                    ...db,
                    food: db.food.map((f) =>
                      !f.includesGuide ? { ...f, price: val } : f
                    ),
                  });
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Tarif Kamar Hotel Tamu ({guestBaseHotel?.region})
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={guestBaseHotel?.pricePerNight ?? 600000}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onUpdateDb({
                    ...db,
                    hotels: db.hotels.map((h) =>
                      h.id === guestBaseHotel?.id ? { ...h, pricePerNight: val } : h
                    ),
                  });
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Drone 1 Battery / 1 Day Pilot (Rp)
              </label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={db.drone.batteryPrice}
                  onChange={(e) =>
                    onUpdateDb({
                      ...db,
                      drone: {
                        ...db.drone,
                        batteryPrice: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-xs tabular-nums"
                  aria-label="Harga 1 battery drone"
                />
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={db.drone.pilotDayPrice}
                  onChange={(e) =>
                    onUpdateDb({
                      ...db,
                      drone: {
                        ...db.drone,
                        pilotDayPrice: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-xs tabular-nums"
                  aria-label="Harga 1 day guide pilot drone"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Brand Identity & Logo */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-[#0B1F3A]">
            Identitas Banggai Paradise &amp; Logo Quotation
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Ditampilkan pada header sidebar, WhatsApp quotation, dan dokumen PDF pelanggan.
          </p>

          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-4">
              <BrandLogoMark logoDataUrl={config.brand.logoDataUrl} />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Unggah Logo
                </button>
                {config.brand.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConfig({
                        ...config,
                        brand: { ...config.brand, logoDataUrl: null },
                      })
                    }
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Pakai Logo Default
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Brand
                </label>
                <input
                  type="text"
                  value={config.brand.brandName}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      brand: { ...config.brand, brandName: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nomor WhatsApp
                </label>
                <input
                  type="text"
                  value={config.brand.whatsappNumber}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      brand: { ...config.brand, whatsappNumber: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email Kontak
                </label>
                <input
                  type="email"
                  value={config.brand.email}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      brand: { ...config.brand, email: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Alamat / Basecamp
                </label>
                <input
                  type="text"
                  value={config.brand.address}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      brand: { ...config.brand, address: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Backup Import / Export JSON */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-[#0B1F3A]">
            Cadangkan &amp; Pulihkan Data (Export / Import JSON)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Ekspor seluruh database harga, template paket, pengaturan, dan riwayat perhitungan ke satu file JSON.
          </p>

          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0E4B75] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3B5C]"
              >
                <Download className="h-4 w-4" />
                Export Backup JSON
              </button>

              <input
                ref={jsonInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-4 w-4" />
                Import Backup JSON
              </button>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Semua Data ke Pengaturan Awal
              </button>
            </div>
          </div>
        </section>
      </div>

      <ConfirmModal
        isOpen={confirmResetOpen}
        title="Reset Semua Data ke Awal"
        message="Seluruh perubahan database harga, template paket, pengaturan, dan riwayat perhitungan di browser ini akan dikembalikan ke data awal. Pastikan Anda sudah Export Backup JSON jika masih membutuhkan data saat ini."
        confirmLabel="Ya, Reset Data"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          onResetAllDefaults();
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
};
