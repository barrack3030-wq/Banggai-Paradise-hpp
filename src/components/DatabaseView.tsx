import React, { useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import {
  BillingUnit,
  PriceDatabase,
  TransportCategory,
  TransportPriceItem,
} from '../types';
import { formatIDR, generateUid, getUnitLabel } from '../utils/formatters';
import { ConfirmModal } from './ConfirmModal';

interface DatabaseViewProps {
  db: PriceDatabase;
  onUpdateDb: (next: PriceDatabase) => void;
  onNotify: (msg: string) => void;
}

type DbTab =
  | 'land'
  | 'speed_boat'
  | 'public_ferry'
  | 'local'
  | 'hotels'
  | 'food'
  | 'tickets'
  | 'guide_drone';

const TRANSPORT_UNITS: BillingUnit[] = [
  'per_vehicle',
  'per_trip',
  'per_person',
  'per_night',
];

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  db,
  onUpdateDb,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<DbTab>('land');
  const [deleteConfirm, setDeleteConfirm] = useState<{
    title: string;
    message: string;
    action: () => void;
  } | null>(null);

  const missingTicketsCount = db.tickets.filter(
    (t) => t.priceLocal === null || t.priceLocal === undefined
  ).length;

  const updateTransportArray = (
    category: TransportCategory,
    updater: (items: TransportPriceItem[]) => TransportPriceItem[]
  ) => {
    if (category === 'land') {
      onUpdateDb({ ...db, landTransport: updater(db.landTransport) });
    } else if (category === 'speed_boat') {
      onUpdateDb({ ...db, speedBoat: updater(db.speedBoat) });
    } else if (category === 'public_ferry') {
      onUpdateDb({ ...db, publicFerry: updater(db.publicFerry) });
    } else {
      onUpdateDb({ ...db, localTransport: updater(db.localTransport) });
    }
  };

  const renderTransportTable = (
    category: TransportCategory,
    items: TransportPriceItem[],
    title: string,
    subtitle: string
  ) => (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div>
          <h3 className="text-base font-bold text-[#0B1F3A]">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            updateTransportArray(category, (prev) => [
              ...prev,
              {
                id: generateUid('trdb'),
                category,
                name: 'Rute Baru',
                price: 0,
                unit: category === 'public_ferry' ? 'per_person' : 'per_trip',
                includesRoomAndGuide: category === 'public_ferry',
                notes: '',
              },
            ]);
            onNotify('Baris tarif baru ditambahkan.');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4B75] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5C]"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Rute
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="px-5 py-3">Nama Rute</th>
              <th className="px-4 py-3">Satuan</th>
              <th className="px-4 py-3">Harga (Rp)</th>
              <th className="px-4 py-3">Keterangan</th>
              <th className="px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-5 py-3">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) =>
                      updateTransportArray(category, (prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, name: e.target.value } : x
                        )
                      )
                    }
                    className="w-full min-w-[200px] rounded border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                  />
                </td>
                <td className="px-4 py-3">
                  <select
                    value={item.unit}
                    onChange={(e) =>
                      updateTransportArray(category, (prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, unit: e.target.value as BillingUnit }
                            : x
                        )
                      )
                    }
                    className="rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    {TRANSPORT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {getUnitLabel(u)}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={item.price ?? ''}
                    placeholder="Belum diatur"
                    onChange={(e) => {
                      const v = e.target.value;
                      updateTransportArray(category, (prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? {
                                ...x,
                                price: v === '' ? null : Math.max(0, Number(v) || 0),
                              }
                            : x
                        )
                      );
                    }}
                    className="w-36 rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="space-y-1">
                    <input
                      type="text"
                      value={item.notes ?? ''}
                      onChange={(e) =>
                        updateTransportArray(category, (prev) =>
                          prev.map((x) =>
                            x.id === item.id ? { ...x, notes: e.target.value } : x
                          )
                        )
                      }
                      className="w-full min-w-[180px] rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-600"
                    />
                    {category === 'public_ferry' && (
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-600">
                        <input
                          type="checkbox"
                          checked={Boolean(item.includesRoomAndGuide)}
                          onChange={(e) =>
                            updateTransportArray(category, (prev) =>
                              prev.map((x) =>
                                x.id === item.id
                                  ? { ...x, includesRoomAndGuide: e.target.checked }
                                  : x
                              )
                            )
                          }
                        />
                        Termasuk kamar &amp; guide
                      </label>
                    )}
                    {category === 'speed_boat' && (
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-600">
                        <input
                          type="checkbox"
                          checked={Boolean(item.oneDayTripOnly)}
                          onChange={(e) =>
                            updateTransportArray(category, (prev) =>
                              prev.map((x) =>
                                x.id === item.id
                                  ? { ...x, oneDayTripOnly: e.target.checked }
                                  : x
                              )
                            )
                          }
                        />
                        Khusus One Day Trip (1 hari)
                      </label>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteConfirm({
                        title: 'Hapus Rute Transportasi',
                        message: `Hapus "${item.name}" dari database harga?`,
                        action: () => {
                          updateTransportArray(category, (prev) =>
                            prev.filter((x) => x.id !== item.id)
                          );
                          onNotify('Rute dihapus dari database.');
                        },
                      })
                    }
                    className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Hapus item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const tabs: Array<{ id: DbTab; label: string }> = [
    { id: 'land', label: 'A. Transportasi Darat' },
    { id: 'speed_boat', label: 'B. Speed Boat' },
    { id: 'public_ferry', label: 'C. Kapal Publik' },
    { id: 'local', label: 'D. Transport Lokal' },
    { id: 'hotels', label: 'E. Hotel & Penginapan' },
    { id: 'food', label: 'F. Makanan & Snack' },
    {
      id: 'tickets',
      label:
        missingTicketsCount > 0
          ? `G. Tiket Destinasi (${missingTicketsCount} belum diatur)`
          : 'G. Tiket Destinasi',
    },
    { id: 'guide_drone', label: 'H. Guide & Drone' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'land' &&
        renderTransportTable(
          'land',
          db.landTransport,
          'Transportasi Darat / Taxi',
          'Seluruh perubahan langsung memengaruhi kalkulasi baru.'
        )}

      {activeTab === 'speed_boat' &&
        renderTransportTable(
          'speed_boat',
          db.speedBoat,
          'Speed Boat',
          'Perhatikan perbedaan tarif private (per perjalanan) dan public (per orang).'
        )}

      {activeTab === 'public_ferry' &&
        renderTransportTable(
          'public_ferry',
          db.publicFerry,
          'Kapal Publik / Public Ferry',
          'Tarif per orang dengan keterangan termasuk kamar dan transportasi guide.'
        )}

      {activeTab === 'local' &&
        renderTransportTable(
          'local',
          db.localTransport,
          'Transportasi Lokal',
          'Tambahkan biaya shuttle dermaga atau transportasi lokal lainnya.'
        )}

      {activeTab === 'hotels' && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div>
              <h3 className="text-base font-bold text-[#0B1F3A]">
                Hotel &amp; Penginapan
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Tarif kamar utama berlaku untuk 1–2 orang per kamar per malam.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateDb({
                  ...db,
                  hotels: [
                    ...db.hotels,
                    {
                      id: generateUid('htl'),
                      region: 'Wilayah Baru',
                      name: 'Penginapan Baru',
                      pricePerNight: 600000,
                      maxGuestsPerRoom: 2,
                      isGuideHotel: false,
                      notes: '1–2 orang per kamar',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4B75] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5C]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Wilayah Hotel
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Wilayah</th>
                  <th className="px-4 py-3">Nama Komponen</th>
                  <th className="px-4 py-3">Harga / Malam</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.hotels.map((hotel) => (
                  <tr key={hotel.id}>
                    <td className="px-5 py-3">
                      <input
                        type="text"
                        value={hotel.region}
                        onChange={(e) =>
                          onUpdateDb({
                            ...db,
                            hotels: db.hotels.map((h) =>
                              h.id === hotel.id ? { ...h, region: e.target.value } : h
                            ),
                          })
                        }
                        className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-semibold"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={hotel.name}
                        onChange={(e) =>
                          onUpdateDb({
                            ...db,
                            hotels: db.hotels.map((h) =>
                              h.id === hotel.id ? { ...h, name: e.target.value } : h
                            ),
                          })
                        }
                        className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        value={hotel.pricePerNight}
                        onChange={(e) => {
                          const price = Math.max(0, Number(e.target.value) || 0);
                          onUpdateDb({
                            ...db,
                            hotels: db.hotels.map((h) =>
                              h.id === hotel.id ? { ...h, pricePerNight: price } : h
                            ),
                            guide: hotel.isGuideHotel
                              ? { ...db.guide, hotelPerNight: price }
                              : db.guide,
                          });
                        }}
                        className="w-36 rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {hotel.isGuideHotel ? 'Penginapan Guide' : 'Kamar Tamu (1–2 pax)'}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {!hotel.isGuideHotel && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({
                              title: 'Hapus Wilayah Hotel',
                              message: `Hapus "${hotel.name}" dari database?`,
                              action: () =>
                                onUpdateDb({
                                  ...db,
                                  hotels: db.hotels.filter((h) => h.id !== hotel.id),
                                }),
                            })
                          }
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'food' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-bold text-[#0B1F3A]">
            Makanan &amp; Snack
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Tarif Food 1 day/person sudah berstatus include Guide.
          </p>

          <div className="mt-4 space-y-3">
            {db.food.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-5">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) =>
                      onUpdateDb({
                        ...db,
                        food: db.food.map((f) =>
                          f.id === item.id ? { ...f, name: e.target.value } : f
                        ),
                      })
                    }
                    className="w-full rounded border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">{item.notes}</p>
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={item.price}
                    onChange={(e) =>
                      onUpdateDb({
                        ...db,
                        food: db.food.map((f) =>
                          f.id === item.id
                            ? { ...f, price: Math.max(0, Number(e.target.value) || 0) }
                            : f
                        ),
                      })
                    }
                    className="w-full rounded border border-slate-200 px-3 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div className="text-xs text-slate-600 sm:col-span-4">
                  {item.includesGuide
                    ? 'Include Guide (tidak dihitung ulang)'
                    : 'Dihitung per peserta'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'tickets' && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div>
              <h3 className="text-base font-bold text-[#0B1F3A]">
                Tiket Masuk Destinasi (Per Orang / Peserta)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Destinasi tanpa tarif awal memiliki kolom kosong &ldquo;Belum diatur&rdquo; yang dapat langsung diisi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const uid = generateUid('dest');
                onUpdateDb({
                  ...db,
                  tickets: [
                    ...db.tickets,
                    {
                      id: uid,
                      destinationId: uid,
                      name: 'Destinasi Baru',
                      categoryLabel: 'Wisata Alam',
                      priceLocal: null,
                    },
                  ],
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4B75] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5C]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Destinasi
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Destinasi</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Tarif Domestik / Umum (Rp)</th>
                  <th className="px-4 py-3">Tarif Foreign (Jika Ada)</th>
                  <th className="px-5 py-3 text-right">Status / Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.tickets.map((t) => {
                  const isMissing = t.priceLocal === null || t.priceLocal === undefined;
                  return (
                    <tr key={t.id} className={isMissing ? 'bg-amber-50/40' : ''}>
                      <td className="px-5 py-3">
                        <input
                          type="text"
                          value={t.name}
                          onChange={(e) =>
                            onUpdateDb({
                              ...db,
                              tickets: db.tickets.map((x) =>
                                x.id === t.id ? { ...x, name: e.target.value } : x
                              ),
                            })
                          }
                          className="w-full min-w-[160px] rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                        />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {t.categoryLabel ?? '-'}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          placeholder="Belum diatur"
                          value={t.priceLocal ?? ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdateDb({
                              ...db,
                              tickets: db.tickets.map((x) =>
                                x.id === t.id
                                  ? {
                                      ...x,
                                      priceLocal:
                                        val === '' ? null : Math.max(0, Number(val) || 0),
                                    }
                                  : x
                              ),
                            });
                          }}
                          className={`w-36 rounded border px-2.5 py-1.5 font-mono text-xs tabular-nums ${
                            isMissing
                              ? 'border-amber-400 bg-amber-50 text-amber-900 placeholder:text-amber-700'
                              : 'border-slate-200 bg-white text-slate-900'
                          }`}
                        />
                      </td>
                      <td className="px-4 py-3">
                        {t.hasForeignRate ? (
                          <input
                            type="number"
                            min={0}
                            step={5000}
                            value={t.priceForeign ?? ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdateDb({
                                ...db,
                                tickets: db.tickets.map((x) =>
                                  x.id === t.id
                                    ? {
                                        ...x,
                                        priceForeign:
                                          val === '' ? null : Math.max(0, Number(val) || 0),
                                      }
                                    : x
                                ),
                              });
                            }}
                            className="w-36 rounded border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                          />
                        ) : (
                          <span className="text-xs text-slate-400">Sama dengan umum</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-3">
                          {isMissing ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Belum diatur
                            </span>
                          ) : (
                            <span className="font-mono text-xs font-semibold text-[#0D9488] tabular-nums">
                              {formatIDR(t.priceLocal)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                title: 'Hapus Destinasi',
                                message: `Hapus destinasi "${t.name}" dari database?`,
                                action: () =>
                                  onUpdateDb({
                                    ...db,
                                    tickets: db.tickets.filter((x) => x.id !== t.id),
                                  }),
                              })
                            }
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'guide_drone' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-bold text-[#0B1F3A]">
              Tarif Guide Wajib
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Setiap perjalanan minimal menggunakan 1 guide.
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Guide Perday (Rp)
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
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Guide Hotel All Area / Malam (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={25000}
                  value={db.guide.hotelPerNight}
                  onChange={(e) => {
                    const price = Math.max(0, Number(e.target.value) || 0);
                    onUpdateDb({
                      ...db,
                      guide: { ...db.guide, hotelPerNight: price },
                      hotels: db.hotels.map((h) =>
                        h.isGuideHotel ? { ...h, pricePerNight: price } : h
                      ),
                    });
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-bold text-[#0B1F3A]">
              Tarif Drone Paisu Pok
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Komponen biaya operasional internal untuk Bonus Drone Paisu Pok.
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  1 Battery (Rp)
                </label>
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
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  1 Day + Guide as Pilot (Rp)
                </label>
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
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteConfirm)}
        title={deleteConfirm?.title ?? ''}
        message={deleteConfirm?.message ?? ''}
        confirmLabel="Hapus Data"
        onCancel={() => setDeleteConfirm(null)}
        onConfirm={() => {
          deleteConfirm?.action();
          setDeleteConfirm(null);
        }}
      />
    </div>
  );
};
