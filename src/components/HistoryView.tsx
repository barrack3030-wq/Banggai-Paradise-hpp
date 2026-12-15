import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  FileText,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { PriceDatabase, TripDraft, TripStatus } from '../types';
import { calculateTripCosting } from '../utils/costingEngine';
import { exportHistoryToCsv } from '../utils/exporters';
import { formatDateID, formatIDR, formatPercent } from '../utils/formatters';
import { ConfirmModal } from './ConfirmModal';

interface HistoryViewProps {
  history: TripDraft[];
  db: PriceDatabase;
  onEditTrip: (trip: TripDraft) => void;
  onDuplicateTrip: (trip: TripDraft) => void;
  onDeleteTrip: (tripId: string) => void;
  onUpdateStatus: (tripId: string, status: TripStatus) => void;
  onViewQuotation: (trip: TripDraft) => void;
  onNotify: (msg: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  db,
  onEditTrip,
  onDuplicateTrip,
  onDeleteTrip,
  onUpdateStatus,
  onViewQuotation,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TripStatus>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<TripDraft | null>(null);

  const filtered = useMemo(() => {
    return history.filter((t) => {
      const matchName = (t.customerName || '')
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;
      const matchFrom = !dateFrom || t.tripDate >= dateFrom;
      const matchTo = !dateTo || t.tripDate <= dateTo;
      return matchName && matchStatus && matchFrom && matchTo;
    });
  }, [history, searchQuery, statusFilter, dateFrom, dateTo]);

  const handleExportCsv = () => {
    exportHistoryToCsv(filtered, (t) => calculateTripCosting(t, db));
    onNotify('Riwayat berhasil diekspor ke file CSV (kompatibel Excel).');
  };

  return (
    <div className="space-y-6">
      {/* Filter & Search Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-600">
              Cari Nama Pelanggan / Grup
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nama pelanggan..."
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#0E4B75] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">
              Filter Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | TripStatus)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
            >
              <option value="ALL">Semua Status</option>
              <option value="Draft">Draft</option>
              <option value="Quotation">Quotation</option>
              <option value="Confirmed">Confirmed</option>
            </select>
          </div>

          <div className="md:col-span-2 md:text-right">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0E4B75] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5C] disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>
      </section>

      {/* History Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A]">
              Riwayat Perhitungan ({filtered.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Klik status untuk mengubah progres penjualan dari Draft ke Quotation atau Confirmed
            </p>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada data perhitungan yang cocok dengan filter Anda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Pelanggan &amp; Tanggal</th>
                  <th className="px-4 py-3">Paket</th>
                  <th className="px-4 py-3 text-right">Total HPP</th>
                  <th className="px-4 py-3 text-right">Margin</th>
                  <th className="px-4 py-3 text-right">Harga Jual</th>
                  <th className="px-4 py-3 text-right">Keuntungan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((trip) => {
                  const costing = calculateTripCosting(trip, db);
                  return (
                    <tr key={trip.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {trip.customerName || 'Tanpa Nama'}
                        </div>
                        <div className="text-xs text-slate-500">
                          Trip: {formatDateID(trip.tripDate)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        <div className="font-medium text-slate-900">{trip.tripType}</div>
                        <div>
                          {trip.durationDays} Hari · {trip.participants} orang
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-800 tabular-nums">
                        {formatIDR(costing.totalHpp)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                        <div>{formatPercent(trip.marginPercent)}</div>
                        <div className="text-[11px] text-slate-400">
                          {trip.marginMethod === 'markup' ? 'Markup' : 'Gross'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0B1F3A] tabular-nums">
                        {formatIDR(costing.finalSellingPrice)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0D9488] tabular-nums">
                        {formatIDR(costing.totalProfit)}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Status ${trip.customerName}`}
                          value={trip.status}
                          onChange={(e) =>
                            onUpdateStatus(trip.id, e.target.value as TripStatus)
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                        >
                          <option value="Draft">Draft</option>
                          <option value="Quotation">Quotation</option>
                          <option value="Confirmed">Confirmed</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewQuotation(trip)}
                            className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                            title="Lihat Costing & Quotation"
                            aria-label="Lihat Quotation"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTrip(trip)}
                            className="rounded border border-slate-200 p-1.5 text-[#0E4B75] hover:bg-sky-50"
                            title="Edit Perhitungan"
                            aria-label="Edit Perhitungan"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateTrip(trip)}
                            className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                            title="Duplikasi"
                            aria-label="Duplikasi"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(trip)}
                            className="rounded border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
                            title="Hapus"
                            aria-label="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Riwayat Perhitungan"
        message={`Hapus perhitungan untuk "${deleteTarget?.customerName || 'Tanpa Nama'}" secara permanen dari browser ini?`}
        confirmLabel="Hapus Permanen"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteTrip(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
