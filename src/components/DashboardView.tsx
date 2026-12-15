import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  FileText,
  Pencil,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { CostBreakdown, PriceDatabase, TripDraft } from '../types';
import { calculateTripCosting } from '../utils/costingEngine';
import { formatDateID, formatIDR, formatPercent } from '../utils/formatters';

interface DashboardViewProps {
  history: TripDraft[];
  db: PriceDatabase;
  onCreateNew: () => void;
  onEditTrip: (trip: TripDraft) => void;
  onViewQuotation: (trip: TripDraft) => void;
  onNavigateHistory: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  history,
  db,
  onCreateNew,
  onEditTrip,
  onViewQuotation,
  onNavigateHistory,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const enriched = useMemo(() => {
    return history.map((trip) => ({
      trip,
      costing: calculateTripCosting(trip, db),
    }));
  }, [history, db]);

  const summary = useMemo(() => {
    const count = enriched.length;
    const totalHpp = enriched.reduce((sum, x) => sum + x.costing.totalHpp, 0);
    const totalProfit = enriched.reduce((sum, x) => sum + x.costing.totalProfit, 0);
    const avgMargin =
      count > 0
        ? enriched.reduce((sum, x) => sum + x.costing.actualGrossMarginPercent, 0) / count
        : 0;

    let highestProfitItem: { trip: TripDraft; costing: CostBreakdown } | null = null;
    for (const item of enriched) {
      if (
        !highestProfitItem ||
        item.costing.totalProfit > highestProfitItem.costing.totalProfit
      ) {
        highestProfitItem = item;
      }
    }

    return {
      count,
      totalHpp,
      totalProfit,
      avgMargin,
      highestProfitItem,
    };
  }, [enriched]);

  const chartItems = useMemo(() => {
    return enriched.slice(0, 6).reverse();
  }, [enriched]);

  const maxChartVal = useMemo(() => {
    const max = chartItems.reduce(
      (m, item) => Math.max(m, item.costing.totalHpp, item.costing.totalProfit, 100000),
      100000
    );
    return max * 1.12;
  }, [chartItems]);

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Perjalanan Dihitung</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
            {summary.count}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tersimpan di riwayat operasional</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Estimasi Modal (HPP)</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
            {formatIDR(summary.totalHpp)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Akumulasi seluruh biaya operasional</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Estimasi Keuntungan</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
            {formatIDR(summary.totalProfit)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Laba bersih sebelum pajak</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Rata-rata Margin Keuntungan</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0E4B75] tabular-nums">
            {formatPercent(summary.avgMargin)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Gross margin aktual dari harga jual</p>
        </div>
      </section>

      {/* Highest Profit Package Highlight + Chart */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Comparison Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0B1F3A]">
                Perbandingan Modal (HPP) vs Estimasi Keuntungan
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Menampilkan hingga 6 kalkulasi perjalanan terbaru dalam Rupiah
              </p>
            </div>
            <div className="flex items-center gap-5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-[#0E4B75]" />
                Modal (HPP)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm bg-[#0D9488]" />
                Keuntungan
              </span>
            </div>
          </div>

          {chartItems.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <TrendingUp className="h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                Belum ada data kalkulasi perjalanan
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Buat kalkulasi pertama untuk melihat grafik perbandingan modal dan keuntungan.
              </p>
              <button
                type="button"
                onClick={onCreateNew}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0E4B75] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5C]"
              >
                <Plus className="h-4 w-4" />
                Buat Perjalanan Baru
              </button>
            </div>
          ) : (
            <div className="mt-5">
              <div className="relative h-64 w-full overflow-x-auto">
                <div className="flex h-full min-w-[460px] items-end justify-around gap-4 border-b border-slate-200 px-3 pb-2 pt-6">
                  {chartItems.map((item, idx) => {
                    const hppPct = Math.max(
                      4,
                      Math.round((item.costing.totalHpp / maxChartVal) * 100)
                    );
                    const profitPct = Math.max(
                      4,
                      Math.round((Math.max(0, item.costing.totalProfit) / maxChartVal) * 100)
                    );
                    const isHovered = hoveredIdx === idx;
                    return (
                      <div
                        key={item.trip.id}
                        className="group relative flex h-full flex-1 flex-col items-center justify-end"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      >
                        {isHovered && (
                          <div className="absolute -top-2 z-10 w-48 -translate-y-full rounded-lg border border-slate-200 bg-[#0B1F3A] p-2.5 text-[11px] text-white shadow-lg">
                            <p className="truncate font-semibold">
                              {item.trip.customerName || 'Tanpa Nama'}
                            </p>
                            <div className="mt-1 flex justify-between font-mono tabular-nums text-sky-200">
                              <span>HPP:</span>
                              <span>{formatIDR(item.costing.totalHpp)}</span>
                            </div>
                            <div className="flex justify-between font-mono tabular-nums text-[#5EEAD4]">
                              <span>Laba:</span>
                              <span>{formatIDR(item.costing.totalProfit)}</span>
                            </div>
                          </div>
                        )}
                        <div className="flex h-full w-full items-end justify-center gap-1.5 px-1">
                          <div
                            className="w-6 rounded-t bg-[#0E4B75] transition-opacity group-hover:opacity-90 sm:w-8"
                            style={{ height: `${hppPct}%` }}
                            title={`Modal (HPP): ${formatIDR(item.costing.totalHpp)}`}
                          />
                          <div
                            className="w-6 rounded-t bg-[#0D9488] transition-opacity group-hover:opacity-90 sm:w-8"
                            style={{ height: `${profitPct}%` }}
                            title={`Keuntungan: ${formatIDR(item.costing.totalProfit)}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="mt-2 flex min-w-[460px] justify-around gap-4 px-3">
                {chartItems.map((item) => (
                  <div key={item.trip.id} className="flex-1 text-center">
                    <p className="truncate text-xs font-medium text-slate-700">
                      {item.trip.customerName || 'Tanpa Nama'}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {item.trip.durationDays}H · {item.trip.participants} pax
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Highest Profit Package */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 xl:col-span-4">
          <div>
            <div className="flex items-center gap-2.5 text-[#0E4B75]">
              <Award className="h-5 w-5" />
              <h2 className="text-base font-semibold text-[#0B1F3A]">
                Estimasi Keuntungan Tertinggi
              </h2>
            </div>

            {summary.highestProfitItem ? (
              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-xs text-slate-500">Nama Pelanggan / Grup</p>
                  <p className="mt-0.5 text-base font-bold text-[#0B1F3A]">
                    {summary.highestProfitItem.trip.customerName || 'Tanpa Nama'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {summary.highestProfitItem.trip.tripType} ·{' '}
                    {summary.highestProfitItem.trip.durationDays} Hari ·{' '}
                    {summary.highestProfitItem.trip.participants} Peserta
                  </p>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Total HPP</span>
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {formatIDR(summary.highestProfitItem.costing.totalHpp)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Harga Jual</span>
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {formatIDR(summary.highestProfitItem.costing.finalSellingPrice)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                    <span className="font-medium text-slate-700">Estimasi Laba</span>
                    <span className="font-mono text-base font-bold text-[#0D9488] tabular-nums">
                      {formatIDR(summary.highestProfitItem.costing.totalProfit)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                Belum ada paket perjalanan tersimpan.
              </p>
            )}
          </div>

          {summary.highestProfitItem && (
            <div className="mt-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onViewQuotation(summary.highestProfitItem!.trip)}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Lihat Costing &amp; Quotation
              </button>
              <button
                type="button"
                onClick={() => onEditTrip(summary.highestProfitItem!.trip)}
                className="rounded-lg bg-[#0E4B75] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5C] whitespace-nowrap"
              >
                Edit
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Recent Calculations Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#0B1F3A]">
              Daftar Perhitungan Terakhir
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Klik Edit untuk menyesuaikan komponen atau lihat Quotation pelanggan
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateHistory}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E4B75] hover:text-[#13639C] whitespace-nowrap"
          >
            Lihat Semua Riwayat
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {enriched.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-600">Belum ada riwayat perhitungan.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Pelanggan / Grup</th>
                  <th className="px-4 py-3">Paket &amp; Durasi</th>
                  <th className="px-4 py-3 text-right">Total HPP</th>
                  <th className="px-4 py-3 text-right">Harga Jual</th>
                  <th className="px-4 py-3 text-right">Keuntungan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enriched.slice(0, 6).map(({ trip, costing }) => (
                  <tr key={trip.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {trip.customerName || 'Tanpa Nama'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatDateID(trip.tripDate)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      <div>{trip.tripType}</div>
                      <div className="text-xs text-slate-500">
                        {trip.durationDays}H {trip.nights}M · {trip.participants} orang
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-slate-800 tabular-nums">
                      {formatIDR(costing.totalHpp)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0B1F3A] tabular-nums">
                      {formatIDR(costing.finalSellingPrice)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0D9488] tabular-nums">
                      <div>{formatIDR(costing.totalProfit)}</div>
                      <div className="text-[11px] font-normal text-slate-500">
                        Margin {formatPercent(costing.actualGrossMarginPercent)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                      {trip.status}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewQuotation(trip)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Quotation
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditTrip(trip)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#0E4B75] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#0B3B5C] whitespace-nowrap"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
