import React, { useState } from 'react';
import { ArrowRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import { PackageTemplate, PriceDatabase, TripType } from '../types';
import { formatIDR, generateUid } from '../utils/formatters';
import { ConfirmModal } from './ConfirmModal';

interface PackagesViewProps {
  templates: PackageTemplate[];
  db: PriceDatabase;
  onUpdateTemplates: (next: PackageTemplate[]) => void;
  onUseTemplate: (template: PackageTemplate) => void;
}

export const PackagesView: React.FC<PackagesViewProps> = ({
  templates,
  db,
  onUpdateTemplates,
  onUseTemplate,
}) => {
  const [filterType, setFilterType] = useState<'ALL' | TripType>('ALL');
  const [editing, setEditing] = useState<PackageTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PackageTemplate | null>(null);

  const filtered = templates.filter((t) =>
    filterType === 'ALL' ? true : t.tripType === filterType
  );

  const getDestNames = (ids: string[]) =>
    ids
      .map((id) => db.tickets.find((t) => t.destinationId === id)?.name)
      .filter((v): v is string => Boolean(v));

  const handleOpenNew = () => {
    setEditing({
      id: generateUid('tpl'),
      tripType: 'Private Trip',
      name: 'Paket Baru',
      durationDays: 3,
      nights: 2,
      referencePrice: null,
      region: 'Banggai Kepulauan',
      destinationIds: ['paisu-pok'],
      notes: '',
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const exists = templates.some((t) => t.id === editing.id);
    const next = exists
      ? templates.map((t) => (t.id === editing.id ? editing : t))
      : [...templates, editing];
    onUpdateTemplates(next);
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['ALL', 'Private Trip', 'Open Trip'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterType(tab)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filterType === tab
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'ALL' ? 'Semua Paket' : tab}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4B75] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5C] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Tambah Template Paket
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((tpl) => {
          const destNames = getDestNames(tpl.destinationIds);
          return (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#0E4B75]">
                      {tpl.tripType} · {tpl.durationDays} Hari {tpl.nights} Malam
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-[#0B1F3A]">
                      {tpl.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">{tpl.region}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">Harga Referensi</p>
                    <p className="font-mono text-sm font-bold text-[#0B1F3A] tabular-nums">
                      {tpl.referencePrice !== null
                        ? formatIDR(tpl.referencePrice)
                        : 'Belum diatur'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-700">
                    Destinasi ({destNames.length}):
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {destNames.length > 0 ? destNames.join(', ') : 'Belum dipilih'}
                  </p>
                </div>

                {tpl.notes && (
                  <p className="mt-2.5 text-[11px] text-slate-500">{tpl.notes}</p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...tpl })}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(tpl)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] whitespace-nowrap"
                >
                  Hitung Paket Ini
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Edit / Add Template Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEdit}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0B1F3A]">
                Edit Template Paket Wisata
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Jenis Paket
                </label>
                <select
                  value={editing.tripType}
                  onChange={(e) =>
                    setEditing({ ...editing, tripType: e.target.value as TripType })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Private Trip">Private Trip</option>
                  <option value="Open Trip">Open Trip</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Paket
                </label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Durasi (Hari)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editing.durationDays}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      durationDays: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Jumlah Malam
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editing.nights}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      nights: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Wilayah
                </label>
                <input
                  type="text"
                  value={editing.region}
                  onChange={(e) => setEditing({ ...editing, region: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Harga Referensi Awal (Opsional, bukan HPP)
                </label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  placeholder="Kosongkan jika belum diatur"
                  value={editing.referencePrice ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      referencePrice:
                        e.target.value === ''
                          ? null
                          : Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Pilih Destinasi Template
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {db.tickets.map((t) => {
                  const checked = editing.destinationIds.includes(t.destinationId);
                  return (
                    <label
                      key={t.id}
                      className="flex cursor-pointer items-center gap-2 rounded border border-slate-200 px-2.5 py-1.5 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const nextIds = checked
                            ? editing.destinationIds.filter((x) => x !== t.destinationId)
                            : [...editing.destinationIds, t.destinationId];
                          setEditing({ ...editing, destinationIds: nextIds });
                        }}
                      />
                      <span className="truncate">{t.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Catatan Template
              </label>
              <input
                type="text"
                value={editing.notes ?? ''}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0E4B75] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5C]"
              >
                Simpan Template
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Template Paket"
        message={`Yakin ingin menghapus template "${deleteTarget?.name}" (${deleteTarget?.tripType})?`}
        confirmLabel="Hapus Template"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onUpdateTemplates(templates.filter((t) => t.id !== deleteTarget.id));
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
