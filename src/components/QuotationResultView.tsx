import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Globe,
  Lock,
  Printer,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  CostBreakdown,
  MarginConfig,
  PriceDatabase,
  QuotationLanguage,
  TripDraft,
} from '../types';
import {
  buildWhatsAppQuotationText,
  downloadCustomerQuotationPdf,
} from '../utils/exporters';
import {
  formatDateByLang,
  formatIDR,
  formatPercent,
  getUnitLabel,
} from '../utils/formatters';
import { calculateTransportLineTotal } from '../utils/costingEngine';
import { BrandLogoMark } from './Sidebar';

interface QuotationResultViewProps {
  trip: TripDraft;
  costing: CostBreakdown;
  db: PriceDatabase;
  config: MarginConfig;
  onBack: () => void;
  onSaveToHistory: (trip: TripDraft) => void;
  onNotify: (msg: string) => void;
}

export const QuotationResultView: React.FC<QuotationResultViewProps> = ({
  trip,
  costing,
  db,
  config,
  onBack,
  onSaveToHistory,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'internal' | 'customer'>('customer');
  const [quotationLang, setQuotationLang] = useState<QuotationLanguage>('id');
  const [copiedWa, setCopiedWa] = useState(false);

  const isEn = quotationLang === 'en';

  const hasDroneBonus =
    trip.droneMode === 'paisu_pok_bonus' &&
    trip.selectedDestinations.includes('paisu-pok');

  const selectedDestNames = trip.selectedDestinations
    .map((id) => db.tickets.find((t) => t.destinationId === id)?.name)
    .filter((v): v is string => Boolean(v));

  const hotelName =
    db.hotels.find((h) => h.id === trip.hotelRegionId)?.region ?? trip.region;

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppQuotationText(trip, costing, db, config, quotationLang);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      onNotify(
        isEn
          ? 'English WhatsApp quotation copied to clipboard.'
          : 'Teks quotation Bahasa Indonesia berhasil disalin untuk WhatsApp.'
      );
      setTimeout(() => setCopiedWa(false), 2500);
    } catch {
      onNotify('Gagal menyalin otomatis. Silakan salin manual.');
    }
  };

  const handleDownloadPdf = () => {
    downloadCustomerQuotationPdf(trip, costing, db, config, quotationLang);
    onNotify(
      isEn
        ? 'Customer Quotation PDF (English) downloaded.'
        : 'PDF Quotation pelanggan (Indonesia) berhasil diunduh.'
    );
  };

  const handlePrint = () => {
    setActiveTab('customer');
    setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Editor
          </button>

          <div className="flex items-center rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('customer')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'customer'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Quotation Pelanggan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('internal')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'internal'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lock className="h-3.5 w-3.5 text-[#0E4B75]" />
              Internal Costing (Operator)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Swipe Bahasa Khusus Quotation */}
          <div className="mr-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1">
            <Globe className="h-3.5 w-3.5 text-[#0E4B75]" />
            <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
              Bahasa Quotation:
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={isEn}
              aria-label="Swipe bahasa quotation Indonesia atau Inggris"
              onClick={() => setQuotationLang((prev) => (prev === 'id' ? 'en' : 'id'))}
              className="relative inline-flex h-7 w-[116px] shrink-0 cursor-pointer items-center rounded-md bg-slate-200 p-0.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4B75]"
            >
              <span
                className={`absolute left-0.5 top-0.5 h-6 w-[56px] rounded bg-[#0B1F3A] shadow-sm transition-transform duration-200 ease-out ${
                  isEn ? 'translate-x-[56px]' : 'translate-x-0'
                }`}
              />
              <span
                className={`relative z-10 w-[56px] text-center text-[11px] font-bold transition-colors ${
                  !isEn ? 'text-white' : 'text-slate-700'
                }`}
              >
                ID
              </span>
              <span
                className={`relative z-10 w-[56px] text-center text-[11px] font-bold transition-colors ${
                  isEn ? 'text-white' : 'text-slate-700'
                }`}
              >
                EN
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            {copiedWa ? (
              <Check className="h-3.5 w-3.5 text-[#0D9488]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedWa ? 'Tersalin' : 'Copy teks WhatsApp'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Quotation
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={() => onSaveToHistory(trip)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Perhitungan
          </button>
        </div>
      </div>

      {/* Warning if missing ticket prices */}
      {costing.missingTicketDestinations.length > 0 && (
        <div className="no-print flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Peringatan: Harga tiket belum lengkap</p>
            <p className="mt-0.5 text-xs text-amber-800">
              Destinasi berikut belum memiliki harga tiket di Database Harga:{' '}
              <span className="font-semibold">
                {costing.missingTicketDestinations.join(', ')}
              </span>
              . Total HPP belum memasukkan harga tiket destinasi tersebut.
            </p>
          </div>
        </div>
      )}

      {/* TAB 1: INTERNAL COSTING */}
      {activeTab === 'internal' && (
        <div className="no-print space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0E4B75]">
                  <ShieldCheck className="h-4 w-4" />
                  KHUSUS INTERNAL OPERATOR — JANGAN BAGIKAN KE PELANGGAN
                </div>
                <h2 className="mt-1 text-xl font-bold text-[#0B1F3A]">
                  Laporan HPP &amp; Analisis Keuntungan: {trip.customerName || 'Tanpa Nama'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {trip.tripType} · {trip.durationDays} Hari {trip.nights} Malam ·{' '}
                  {trip.participants} Peserta · {trip.guideCount} Guide Wajib
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Keuntungan Bersih (sebelum pajak)</p>
                <p className="font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
                  {formatIDR(costing.totalProfit)}
                </p>
              </div>
            </div>

            {/* 9-Category Breakdown Table */}
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">Kategori Biaya Operasional</th>
                    <th className="px-4 py-3">Rincian Perhitungan</th>
                    <th className="px-4 py-3 text-right">Subtotal (HPP)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">1. Transportasi Darat / Taxi</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {trip.transports.filter((t) => t.category === 'land').length > 0
                        ? trip.transports
                            .filter((t) => t.category === 'land')
                            .map(
                              (t) =>
                                `${t.name} (${getUnitLabel(t.unit)}, ${t.quantity}×)`
                            )
                            .join(' · ')
                        : 'Tidak ada komponen darat'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.landTransportTotal)}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">2. Speed Boat &amp; Kapal Publik</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {trip.transports.filter(
                        (t) => t.category === 'speed_boat' || t.category === 'public_ferry'
                      ).length > 0
                        ? trip.transports
                            .filter(
                              (t) =>
                                t.category === 'speed_boat' || t.category === 'public_ferry'
                            )
                            .map((t) => {
                              const total = calculateTransportLineTotal(t, trip.participants);
                              return `${t.name} (${getUnitLabel(t.unit)} = ${formatIDR(total)})`;
                            })
                            .join(' · ')
                        : 'Tidak ada komponen kapal'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.seaTransportTotal)}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">3. Transportasi Lokal</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {trip.transports.filter((t) => t.category === 'local').length > 0
                        ? trip.transports
                            .filter((t) => t.category === 'local')
                            .map((t) => `${t.name} (${t.quantity}×)`)
                            .join(' · ')
                        : 'Tidak ada'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.localTransportTotal)}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">4. Hotel Tamu</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {costing.effectiveRooms} kamar × {trip.hotelNights} malam ×{' '}
                      {formatIDR(trip.hotelNightlyRate)} ({hotelName})
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.guestHotelTotal)}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">5. Penginapan Guide</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {trip.guideCount} guide × {costing.effectiveGuideHotelNights} malam ×{' '}
                      {formatIDR(trip.guideHotelRate)}
                      {costing.hasPublicFerryCoverage && trip.guideHotelNightsCoveredByFerry > 0
                        ? ` (dikurangi ${trip.guideHotelNightsCoveredByFerry} malam tercakup kapal publik)`
                        : ''}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.guideHotelTotal)}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">6. Makanan &amp; Snack</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      Makan ({trip.foodDays} hari × {trip.participants} pax, include guide):{' '}
                      {formatIDR(costing.foodTotal)} · Snack ({trip.snackQtyPerPerson}× ×{' '}
                      {trip.participants} pax): {formatIDR(costing.snackTotal)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.foodAndSnackTotal)}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">7. Jasa Guide (Wajib)</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {costing.effectiveRegularGuideDays} hari-guide efektif ×{' '}
                      {formatIDR(trip.guideDailyRate)}
                      {hasDroneBonus &&
                      trip.dronePilotDays > 0 &&
                      trip.dronePilotGuideMode === 'replace_regular_guide'
                        ? ` (dikurangi ${Math.min(trip.guideDays, trip.dronePilotDays)} hari karena sudah masuk paket Drone + Guide Pilot)`
                        : ''}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.guideFeeTotal)}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">8. Tiket Destinasi (Peserta)</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {costing.ticketDetails.length > 0
                        ? costing.ticketDetails
                            .map((d) =>
                              d.missingPrice
                                ? `${d.name} (Harga belum diatur)`
                                : `${d.name}: ${formatIDR(d.total)}`
                            )
                            .join(' · ')
                        : 'Tidak ada destinasi dipilih'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.ticketsTotal)}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">9. Operasional Bonus Drone</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {hasDroneBonus
                        ? `Aktif sebagai bonus gratis tamu (${trip.droneBatteryCount} baterai + ${trip.dronePilotDays} hari pilot + custom ${formatIDR(trip.droneCustomCost)})`
                        : 'Tanpa Drone'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.droneTotal)}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">10. Biaya Tambahan Lainnya</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {trip.extraCosts.length > 0
                        ? trip.extraCosts
                            .map((e) => `${e.name} (${e.quantity}× ${formatIDR(e.amount)})`)
                            .join(' · ')
                        : 'Tidak ada biaya tambahan'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatIDR(costing.extraCostsTotal)}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#0B1F3A] bg-slate-50 font-bold text-[#0B1F3A]">
                    <td colSpan={2} className="px-4 py-3.5 text-base">
                      TOTAL HPP (MODAL PERJALANAN)
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-lg tabular-nums">
                      {formatIDR(costing.totalHpp)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Summary Financial Strip */}
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Metode Margin</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {trip.marginMethod === 'markup'
                    ? `Markup ${formatPercent(trip.marginPercent)} dari HPP`
                    : `Gross Margin ${formatPercent(trip.marginPercent)} dari Harga Jual`}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Harga Jual Total</p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0B1F3A] tabular-nums">
                  {formatIDR(costing.finalSellingPrice)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatIDR(costing.sellingPricePerPerson)} / orang
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Persentase Aktual</p>
                <p className="mt-1 font-mono text-sm font-semibold text-[#0E4B75] tabular-nums">
                  Markup: {formatPercent(costing.actualMarkupPercent)}
                </p>
                <p className="font-mono text-xs text-slate-600 tabular-nums">
                  Gross Margin: {formatPercent(costing.actualGrossMarginPercent)}
                </p>
              </div>
              <div className="rounded-lg border border-[#0D9488]/30 bg-[#F0FDFA] p-4">
                <p className="text-xs font-medium text-[#0D9488]">
                  Keuntungan Bersih (Sebelum Pajak)
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0D9488] tabular-nums">
                  {formatIDR(costing.totalProfit)}
                </p>
              </div>
            </div>

            {trip.templateReferencePrice !== null &&
              trip.templateReferencePrice !== undefined && (
                <div className="mt-4 rounded-lg border border-slate-200 bg-[#FAF7F0] p-4 text-xs text-slate-700">
                  <span className="font-semibold text-[#0B1F3A]">
                    Perbandingan Harga Referensi Template:
                  </span>{' '}
                  Harga referensi awal template sebesar{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {formatIDR(trip.templateReferencePrice)}
                  </span>{' '}
                  (terpisah dari HPP). Selisih terhadap harga jual kalkulasi saat ini:{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {formatIDR(costing.finalSellingPrice - trip.templateReferencePrice)}
                  </span>
                  .
                </div>
              )}
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMER QUOTATION (NO HPP OR PROFIT SHOWN) */}
      {activeTab === 'customer' && (
        <div className="print-only-container mx-auto max-w-4xl overflow-hidden rounded-xl border border-slate-200 bg-white">
          {/* Header Banner */}
          <div className="bg-[#0B1F3A] px-8 py-7 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <BrandLogoMark logoDataUrl={config.brand.logoDataUrl} />
                <div>
                  <h2 className="text-xl font-bold tracking-tight">
                    {config.brand.brandName.toUpperCase()}
                  </h2>
                  <p className="text-xs text-sky-200">{config.brand.address}</p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs font-semibold tracking-wider text-[#5EEAD4]">
                  {isEn ? 'TOUR PACKAGE QUOTATION' : 'PENAWARAN PAKET WISATA'}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  {isEn ? 'Issue Date: ' : 'Tanggal Terbit: '}
                  {formatDateByLang(new Date().toISOString(), quotationLang)}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-8">
            {/* Client & Trip Overview */}
            <div className="grid grid-cols-1 gap-4 border-b border-slate-200 pb-6 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">
                  {isEn ? 'Prepared For' : 'Ditujukan Kepada'}
                </p>
                <p className="mt-1 text-lg font-bold text-[#0B1F3A]">
                  {trip.customerName ||
                    (isEn ? 'Banggai Paradise Guest' : 'Tamu Banggai Paradise')}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {isEn ? 'Region: ' : 'Wilayah: '}
                  {trip.region}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-slate-500">
                    {isEn ? 'Package Type' : 'Jenis Paket'}
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">{trip.tripType}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">
                    {isEn ? 'Departure Date' : 'Tanggal Berangkat'}
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatDateByLang(trip.tripDate, quotationLang)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">
                    {isEn ? 'Trip Duration' : 'Durasi Perjalanan'}
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {isEn
                      ? `${trip.durationDays} ${trip.durationDays > 1 ? 'Days' : 'Day'} ${trip.nights} ${trip.nights === 1 ? 'Night' : 'Nights'}`
                      : `${trip.durationDays} Hari ${trip.nights} Malam`}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">
                    {isEn ? 'Participants' : 'Jumlah Peserta'}
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {isEn
                      ? `${trip.participants} ${trip.participants > 1 ? 'Guests' : 'Guest'}`
                      : `${trip.participants} Orang`}
                  </p>
                </div>
              </div>
            </div>

            {/* Destinations */}
            <div>
              <h3 className="text-sm font-bold text-[#0E4B75]">
                {isEn
                  ? `Destinations (${selectedDestNames.length} ${selectedDestNames.length === 1 ? 'Location' : 'Locations'})`
                  : `Destinasi Kunjungan (${selectedDestNames.length} Lokasi)`}
              </h3>
              {selectedDestNames.length > 0 ? (
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {selectedDestNames.map((name) => (
                    <div
                      key={name}
                      className="border-b border-slate-100 py-1.5 text-sm text-slate-800"
                    >
                      {name}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  {isEn
                    ? 'Destinations will follow the agreed itinerary.'
                    : 'Destinasi disesuaikan dengan rencana perjalanan.'}
                </p>
              )}
            </div>

            {/* Facilities Summary */}
            <div className="border-t border-slate-200 pt-6">
              <h3 className="text-sm font-bold text-[#0E4B75]">
                {isEn ? 'Package Inclusions' : 'Fasilitas yang Termasuk dalam Paket'}
              </h3>
              <dl className="mt-3 divide-y divide-slate-100 text-sm">
                <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                  <dt className="font-medium text-slate-600">
                    {isEn ? 'Transportation' : 'Transportasi'}
                  </dt>
                  <dd className="text-slate-900 sm:col-span-2">
                    {trip.transports.length > 0
                      ? trip.transports.map((t) => t.name).join(', ')
                      : isEn
                      ? 'Land & sea transportation as per route'
                      : 'Transportasi darat & laut sesuai rute'}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                  <dt className="font-medium text-slate-600">
                    {isEn ? 'Accommodation' : 'Akomodasi'}
                  </dt>
                  <dd className="text-slate-900 sm:col-span-2">
                    {trip.hotelNights > 0
                      ? isEn
                        ? `${costing.effectiveRooms} ${costing.effectiveRooms > 1 ? 'rooms' : 'room'} in ${hotelName} area (${trip.hotelNights} ${trip.hotelNights > 1 ? 'nights' : 'night'})`
                        : `${costing.effectiveRooms} kamar di area ${hotelName} (${trip.hotelNights} malam)`
                      : isEn
                      ? 'One day trip (no overnight stay)'
                      : 'Perjalanan 1 hari tanpa menginap'}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                  <dt className="font-medium text-slate-600">
                    {isEn ? 'Meals & Snacks' : 'Makanan & Snack'}
                  </dt>
                  <dd className="text-slate-900 sm:col-span-2">
                    {isEn
                      ? `Daily meals (${trip.foodDays} ${trip.foodDays > 1 ? 'days' : 'day'}) & Travel Snack for ${trip.participants} ${trip.participants > 1 ? 'guests' : 'guest'}`
                      : `Makan selama perjalanan (${trip.foodDays} hari) & Travel Snack untuk ${trip.participants} peserta`}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                  <dt className="font-medium text-slate-600">Local Guide</dt>
                  <dd className="text-slate-900 sm:col-span-2">
                    {isEn
                      ? `${trip.guideCount} experienced local ${trip.guideCount > 1 ? 'tour guides' : 'tour guide'} throughout the trip`
                      : `${trip.guideCount} pemandu wisata lokal berpengalaman selama perjalanan`}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                  <dt className="font-medium text-slate-600">
                    {isEn ? 'Entrance Tickets' : 'Tiket Destinasi'}
                  </dt>
                  <dd className="text-slate-900 sm:col-span-2">
                    {isEn
                      ? `All destination entrance fees included for ${trip.participants} ${trip.participants > 1 ? 'guests' : 'guest'}`
                      : `Tiket masuk seluruh destinasi sesuai itinerary untuk ${trip.participants} peserta`}
                  </dd>
                </div>
                {hasDroneBonus && (
                  <div className="grid grid-cols-1 gap-1 bg-[#F0FDFA] px-3 py-3 sm:grid-cols-3">
                    <dt className="font-semibold text-[#0D9488]">
                      {isEn ? 'Drone Documentation' : 'Dokumentasi Drone'}
                    </dt>
                    <dd className="font-semibold text-[#0B1F3A] sm:col-span-2">
                      {isEn
                        ? 'Paisu Pok Drone Documentation — FREE BONUS for Guests'
                        : 'Dokumentasi Drone Paisu Pok — BONUS GRATIS untuk Tamu'}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Customer Price Callout */}
            <div className="rounded-xl border border-[#0D9488]/30 bg-[#F0FDFA] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#0D9488]">
                    {isEn
                      ? 'TOUR PACKAGE QUOTATION PRICE'
                      : 'HARGA PENAWARAN PAKET WISATA'}
                  </p>
                  <p className="mt-1 font-mono text-3xl font-extrabold text-[#0B1F3A] tabular-nums">
                    {formatIDR(costing.finalSellingPrice)}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {isEn
                      ? `Total for ${trip.participants} ${trip.participants > 1 ? 'guests' : 'guest'} (${trip.tripType})`
                      : `Total untuk ${trip.participants} peserta (${trip.tripType})`}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">
                    {isEn ? 'Estimated per Person' : 'Estimasi per Peserta'}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-[#0E4B75] tabular-nums">
                    {formatIDR(costing.sellingPricePerPerson)}
                    <span className="text-xs font-normal text-slate-600">
                      {isEn ? ' / person' : ' / orang'}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {trip.notes && (
              <div className="border-t border-slate-100 pt-4 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">
                  {isEn ? 'Additional Notes:' : 'Catatan Tambahan:'}
                </span>{' '}
                {trip.notes}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-500">
              <span>
                {isEn ? 'Booking & Confirmation: WhatsApp ' : 'Konfirmasi & Pemesanan: WhatsApp '}
                {config.brand.whatsappNumber}
              </span>
              <span>
                {config.brand.brandName} · {config.brand.email}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
