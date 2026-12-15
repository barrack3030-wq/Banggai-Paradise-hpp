import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Info,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  BillingUnit,
  CostBreakdown,
  MarginConfig,
  PackageTemplate,
  PriceDatabase,
  TransportCategory,
  TripDraft,
  TripStatus,
  TripTransportSelection,
} from '../types';
import {
  applyTemplateToTrip,
  calculateTransportLineTotal,
  getAllTransportItems,
  isOneDayOnlyTransport,
  syncTransportsFromDestinations,
} from '../utils/costingEngine';
import {
  formatIDR,
  formatPercent,
  generateUid,
  getCategoryLabel,
  getUnitLabel,
} from '../utils/formatters';

interface TripBuilderViewProps {
  trip: TripDraft;
  costing: CostBreakdown;
  db: PriceDatabase;
  templates: PackageTemplate[];
  config: MarginConfig;
  onChangeTrip: (updated: TripDraft) => void;
  onSaveTrip: (trip: TripDraft) => void;
  onOpenResult: () => void;
  onLoadSample: () => void;
  onResetTrip: () => void;
  onGoToDatabase: () => void;
}

const BILLING_UNITS: BillingUnit[] = [
  'per_vehicle',
  'per_trip',
  'per_person',
  'per_night',
];

const MARGIN_PRESETS = [10, 15, 20, 25, 30];

export const TripBuilderView: React.FC<TripBuilderViewProps> = ({
  trip,
  costing,
  db,
  templates,
  onChangeTrip,
  onSaveTrip,
  onOpenResult,
  onLoadSample,
  onResetTrip,
  onGoToDatabase,
}) => {
  const [selectedTransportAddId, setSelectedTransportAddId] = useState<string>('');
  const [customDurationMode, setCustomDurationMode] = useState<boolean>(
    ![1, 2, 3, 4, 5, 6].includes(trip.durationDays)
  );

  const allDbTransports = useMemo(() => getAllTransportItems(db), [db]);
  const hasPaisuPok = trip.selectedDestinations.includes('paisu-pok');

  const updateField = <K extends keyof TripDraft>(key: K, value: TripDraft[K]) => {
    onChangeTrip({
      ...trip,
      [key]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleParticipantsChange = (rawVal: number) => {
    const pax = Math.max(1, Math.round(rawVal || 1));
    let localPax = trip.localParticipants;
    let foreignPax = trip.foreignParticipants;

    if (trip.visitorOrigin === 'local') {
      localPax = pax;
      foreignPax = 0;
    } else if (trip.visitorOrigin === 'foreign') {
      localPax = 0;
      foreignPax = pax;
    } else {
      localPax = Math.min(pax, localPax);
      foreignPax = Math.max(0, pax - localPax);
    }

    onChangeTrip({
      ...trip,
      participants: pax,
      localParticipants: localPax,
      foreignParticipants: foreignPax,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDurationSelect = (days: number) => {
    const safeDays = Math.max(1, Math.round(days || 1));
    const defaultNights = Math.max(0, safeDays - 1);
    const nextTransports = trip.autoSyncTransport
      ? syncTransportsFromDestinations(
          trip.selectedDestinations,
          db,
          trip.transports,
          safeDays
        )
      : trip.transports;

    onChangeTrip({
      ...trip,
      durationDays: safeDays,
      nights: defaultNights,
      hotelNights: defaultNights,
      foodDays: safeDays,
      guideDays: safeDays,
      transports: nextTransports,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleTemplateApply = (templateId: string) => {
    if (!templateId) return;
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    setCustomDurationMode(![1, 2, 3, 4, 5, 6].includes(tpl.durationDays));
    onChangeTrip(applyTemplateToTrip(tpl, trip, db));
  };

  const handleToggleDestination = (destId: string) => {
    const exists = trip.selectedDestinations.includes(destId);
    const nextDests = exists
      ? trip.selectedDestinations.filter((d) => d !== destId)
      : [...trip.selectedDestinations, destId];

    const nextTransports = trip.autoSyncTransport
      ? syncTransportsFromDestinations(
          nextDests,
          db,
          trip.transports,
          trip.durationDays
        )
      : trip.transports;

    onChangeTrip({
      ...trip,
      selectedDestinations: nextDests,
      transports: nextTransports,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddTransportFromDb = () => {
    if (!selectedTransportAddId) return;
    const item = allDbTransports.find((t) => t.id === selectedTransportAddId);
    if (!item) return;
    const nextItem: TripTransportSelection = {
      uid: generateUid('tr'),
      sourceId: item.id,
      category: item.category,
      name: item.name,
      unitPrice: item.price ?? 0,
      unit: item.unit,
      quantity: 1,
      includesRoomAndGuide: Boolean(item.includesRoomAndGuide),
    };
    updateField('transports', [...trip.transports, nextItem]);
    setSelectedTransportAddId('');
  };

  const handleAddCustomTransport = (category: TransportCategory) => {
    const nextItem: TripTransportSelection = {
      uid: generateUid('tr'),
      category,
      name: 'Rute Transportasi Custom',
      unitPrice: 0,
      unit: category === 'public_ferry' ? 'per_person' : 'per_trip',
      quantity: 1,
      includesRoomAndGuide: category === 'public_ferry',
    };
    updateField('transports', [...trip.transports, nextItem]);
  };

  const handleUpdateTransport = (
    uid: string,
    patch: Partial<TripTransportSelection>
  ) => {
    const updated = trip.transports.map((t) =>
      t.uid === uid ? { ...t, ...patch } : t
    );
    updateField('transports', updated);
  };

  const handleRemoveTransport = (uid: string) => {
    updateField(
      'transports',
      trip.transports.filter((t) => t.uid !== uid)
    );
  };

  const handleHotelRegionChange = (hotelId: string) => {
    const hotel = db.hotels.find((h) => h.id === hotelId);
    onChangeTrip({
      ...trip,
      hotelRegionId: hotelId,
      hotelNightlyRate: hotel?.pricePerNight ?? trip.hotelNightlyRate,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddExtraCost = () => {
    updateField('extraCosts', [
      ...trip.extraCosts,
      {
        uid: generateUid('ext'),
        name: 'Biaya Operasional Tambahan',
        amount: 0,
        quantity: 1,
      },
    ]);
  };

  const handleUpdateExtraCost = (
    uid: string,
    patch: Partial<TripDraft['extraCosts'][number]>
  ) => {
    updateField(
      'extraCosts',
      trip.extraCosts.map((e) => (e.uid === uid ? { ...e, ...patch } : e))
    );
  };

  const handleRemoveExtraCost = (uid: string) => {
    updateField(
      'extraCosts',
      trip.extraCosts.filter((e) => e.uid !== uid)
    );
  };

  const guestHotels = db.hotels.filter((h) => !h.isGuideHotel);

  return (
    <div className="space-y-6">
      {/* Builder Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="template-loader"
              className="text-xs font-semibold text-slate-600 whitespace-nowrap"
            >
              Gunakan Template:
            </label>
            <select
              id="template-loader"
              value={trip.templateId ?? ''}
              onChange={(e) => handleTemplateApply(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#0E4B75] focus:outline-none"
            >
              <option value="">— Pilih Template Paket —</option>
              <optgroup label="Private Trip">
                {templates
                  .filter((t) => t.tripType === 'Private Trip')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.durationDays} Hari)
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Open Trip">
                {templates
                  .filter((t) => t.tripType === 'Open Trip')
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.durationDays} Hari)
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>

          <button
            type="button"
            onClick={onLoadSample}
            className="rounded-lg border border-[#0D9488]/40 bg-[#F0FDFA] px-3 py-1.5 text-xs font-semibold text-[#0D9488] hover:bg-[#CCFBF1]/60 whitespace-nowrap"
          >
            Muat Contoh 2 Orang / 4 Hari
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label="Status perhitungan"
            value={trip.status}
            onChange={(e) => updateField('status', e.target.value as TripStatus)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#0E4B75] focus:outline-none"
          >
            <option value="Draft">Status: Draft</option>
            <option value="Quotation">Status: Quotation</option>
            <option value="Confirmed">Status: Confirmed</option>
          </select>

          <button
            type="button"
            onClick={onResetTrip}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Left/Center Form Column */}
        <div className="space-y-6 xl:col-span-8">
          {/* 1. INFORMASI PERJALANAN */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-[#0B1F3A]">
              01. Informasi Perjalanan
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Identitas tamu, jumlah peserta, durasi, dan wilayah perjalanan
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Pelanggan / Grup
                </label>
                <input
                  type="text"
                  value={trip.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  placeholder="Contoh: Ibu Rina & Keluarga"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-[#0E4B75] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Tanggal Perjalanan
                </label>
                <input
                  type="date"
                  value={trip.tripDate}
                  onChange={(e) => updateField('tripDate', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-[#0E4B75] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Jenis Perjalanan
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                  {(['Private Trip', 'Open Trip'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => updateField('tripType', type)}
                      className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                        trip.tripType === type
                          ? 'bg-white text-[#0B1F3A] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Wilayah Perjalanan
                </label>
                <input
                  type="text"
                  value={trip.region}
                  onChange={(e) => updateField('region', e.target.value)}
                  placeholder="Contoh: Banggai Kepulauan & Banggai Laut"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-[#0E4B75] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Jumlah Peserta (Orang)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleParticipantsChange(trip.participants - 1)}
                    className="h-9 w-9 rounded-lg border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={trip.participants}
                    onChange={(e) => handleParticipantsChange(Number(e.target.value))}
                    className="h-9 w-24 rounded-lg border border-slate-200 px-3 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-[#0E4B75] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleParticipantsChange(trip.participants + 1)}
                    className="h-9 w-9 rounded-lg border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Kategori Wisatawan (Untuk Tiket Paisu Pok)
                </label>
                <select
                  value={trip.visitorOrigin}
                  onChange={(e) => {
                    const origin = e.target.value as TripDraft['visitorOrigin'];
                    onChangeTrip({
                      ...trip,
                      visitorOrigin: origin,
                      localParticipants:
                        origin === 'local'
                          ? trip.participants
                          : origin === 'foreign'
                          ? 0
                          : trip.localParticipants,
                      foreignParticipants:
                        origin === 'foreign'
                          ? trip.participants
                          : origin === 'local'
                          ? 0
                          : Math.max(0, trip.participants - trip.localParticipants),
                      updatedAt: new Date().toISOString(),
                    });
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0E4B75] focus:outline-none"
                >
                  <option value="local">Domestik / WNI (Paisu Pok Rp25.000)</option>
                  <option value="foreign">Mancanegara / WNA (Paisu Pok Rp60.000)</option>
                  <option value="mixed">Campuran WNI + WNA</option>
                </select>
                {trip.visitorOrigin === 'mixed' && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[11px] text-slate-500">Peserta WNI</span>
                      <input
                        type="number"
                        min={0}
                        max={trip.participants}
                        value={trip.localParticipants}
                        onChange={(e) => {
                          const l = Math.min(
                            trip.participants,
                            Math.max(0, Number(e.target.value) || 0)
                          );
                          onChangeTrip({
                            ...trip,
                            localParticipants: l,
                            foreignParticipants: trip.participants - l,
                            updatedAt: new Date().toISOString(),
                          });
                        }}
                        className="mt-0.5 w-full rounded border border-slate-200 px-2.5 py-1 font-mono text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">Peserta WNA</span>
                      <input
                        type="number"
                        min={0}
                        max={trip.participants}
                        value={trip.foreignParticipants}
                        readOnly
                        className="mt-0.5 w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-600 tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Durasi Perjalanan (Hari) &amp; Malam Menginap
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {[1, 2, 3, 4, 5, 6].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setCustomDurationMode(false);
                        handleDurationSelect(d);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        !customDurationMode && trip.durationDays === d
                          ? 'border-[#0E4B75] bg-[#0E4B75] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {d} Hari
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCustomDurationMode(true)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      customDurationMode
                        ? 'border-[#0E4B75] bg-[#0E4B75] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Custom
                  </button>

                  {customDurationMode && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        value={trip.durationDays}
                        onChange={(e) => handleDurationSelect(Number(e.target.value))}
                        className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums"
                      />
                      <span className="text-xs text-slate-500">hari</span>
                    </div>
                  )}

                  <div className="ml-auto flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-600">Malam menginap:</span>
                    <input
                      type="number"
                      min={0}
                      value={trip.nights}
                      onChange={(e) => {
                        const n = Math.max(0, Math.round(Number(e.target.value) || 0));
                        onChangeTrip({
                          ...trip,
                          nights: n,
                          hotelNights: n,
                          updatedAt: new Date().toISOString(),
                        });
                      }}
                      className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-center font-mono text-xs font-semibold tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. PILIHAN DESTINASI */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  02. Pilihan Destinasi ({trip.selectedDestinations.length} dipilih)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Harga tiket masuk dihitung khusus untuk peserta (bukan guide). Destinasi tanpa harga akan ditandai.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={trip.autoSyncTransport}
                  onChange={(e) => updateField('autoSyncTransport', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0E4B75]"
                />
                Otomatis ambil rute transportasi terkait
              </label>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {db.tickets.map((ticket) => {
                const checked = trip.selectedDestinations.includes(ticket.destinationId);
                const missing = ticket.priceLocal === null || ticket.priceLocal === undefined;

                return (
                  <label
                    key={ticket.id}
                    className={`flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3 transition-colors ${
                      checked
                        ? 'border-[#0E4B75] bg-sky-50/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleDestination(ticket.destinationId)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-[#0E4B75]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">
                          {ticket.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {ticket.categoryLabel}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {missing ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                          <AlertTriangle className="h-3 w-3" />
                          Harga belum diatur
                        </span>
                      ) : ticket.hasForeignRate ? (
                        <div className="font-mono text-[11px] text-slate-700 tabular-nums">
                          <div>WNI: {formatIDR(ticket.priceLocal)}</div>
                          <div>WNA: {formatIDR(ticket.priceForeign)}</div>
                        </div>
                      ) : (
                        <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                          {formatIDR(ticket.priceLocal)}/org
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {costing.missingTicketDestinations.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Harga belum diatur untuk:{' '}
                    <strong>{costing.missingTicketDestinations.join(', ')}</strong>.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onGoToDatabase}
                  className="font-semibold text-[#0E4B75] underline hover:text-[#13639C]"
                >
                  Atur di Database Harga
                </button>
              </div>
            )}
          </section>

          {/* 3. TRANSPORTASI */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  03. Transportasi (Multi-Rute &amp; Satuan Jelas)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Membedakan tarif per kendaraan, per perjalanan, per orang, dan per malam
                </p>
              </div>
            </div>

            {/* Add Transport Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <select
                value={selectedTransportAddId}
                onChange={(e) => setSelectedTransportAddId(e.target.value)}
                className="min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#0E4B75] focus:outline-none"
              >
                <option value="">— Pilih rute dari Database Harga —</option>
                <optgroup label="1. Transportasi Darat / Taxi">
                  {db.landTransport.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({formatIDR(t.price)} · {getUnitLabel(t.unit)})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="2. Speed Boat">
                  {db.speedBoat.map((t) => {
                    const isRestricted =
                      (Boolean(t.oneDayTripOnly) || t.id === 'boat-paisu-pok-private') &&
                      trip.durationDays > 1;
                    return (
                      <option key={t.id} value={t.id} disabled={isRestricted}>
                        {t.name} ({formatIDR(t.price)} · {getUnitLabel(t.unit)})
                        {t.oneDayTripOnly || t.id === 'boat-paisu-pok-private'
                          ? ' · Khusus 1 Day Trip'
                          : ''}
                      </option>
                    );
                  })}
                </optgroup>
                <optgroup label="3. Kapal Publik / Public Ferry">
                  {db.publicFerry.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({formatIDR(t.price)} · {getUnitLabel(t.unit)} · Include Kamar &amp; Guide)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="4. Transportasi Lokal">
                  {db.localTransport.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({formatIDR(t.price)} · {getUnitLabel(t.unit)})
                    </option>
                  ))}
                </optgroup>
              </select>

              <button
                type="button"
                onClick={handleAddTransportFromDb}
                disabled={!selectedTransportAddId}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E4B75] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3B5C] disabled:opacity-40 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Rute
              </button>

              <button
                type="button"
                onClick={() => handleAddCustomTransport('local')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                + Rute Custom
              </button>
            </div>

            {trip.durationDays > 1 &&
              trip.transports.some((t) => isOneDayOnlyTransport(t.sourceId, db)) && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      <strong>Luwuk – Paisu Pok Private</strong> hanya diperuntukkan bagi{' '}
                      <strong>One Day Trip (1 hari)</strong>, sedangkan durasi saat ini{' '}
                      {trip.durationDays} hari.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'transports',
                        trip.transports.filter(
                          (t) => !isOneDayOnlyTransport(t.sourceId, db)
                        )
                      )
                    }
                    className="rounded-md bg-amber-700 px-3 py-1.5 font-semibold text-white hover:bg-amber-800 whitespace-nowrap"
                  >
                    Hapus Private Boat
                  </button>
                </div>
              )}

            {costing.hasPublicFerryCoverage && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#0D9488]/30 bg-[#F0FDFA] px-4 py-3 text-xs text-slate-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                <div>
                  <span className="font-semibold text-[#0B1F3A]">
                    Kapal Publik dipilih:
                  </span>{' '}
                  Tarif kapal publik sudah mencakup kamar dan transportasi guide. Anda dapat mengatur pengurangan malam hotel guide pada Bagian 04 agar tidak terhitung ganda.
                </div>
              </div>
            )}

            {/* Selected Transport List */}
            {trip.transports.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                Belum ada rute transportasi ditambahkan. Pilih destinasi di atas atau tambahkan rute secara manual.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {trip.transports.map((item) => {
                  const lineTotal = calculateTransportLineTotal(item, trip.participants);
                  return (
                    <div
                      key={item.uid}
                      className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5"
                    >
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
                        <div className="md:col-span-4">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) =>
                              handleUpdateTransport(item.uid, { name: e.target.value })
                            }
                            className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                          />
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                            <span>{getCategoryLabel(item.category)}</span>
                            {item.includesRoomAndGuide && (
                              <span>· Termasuk kamar &amp; guide</span>
                            )}
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] text-slate-500">Satuan</label>
                          <select
                            value={item.unit}
                            onChange={(e) =>
                              handleUpdateTransport(item.uid, {
                                unit: e.target.value as BillingUnit,
                              })
                            }
                            className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800"
                          >
                            {BILLING_UNITS.map((u) => (
                              <option key={u} value={u}>
                                {getUnitLabel(u)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] text-slate-500">Tarif (Rp)</label>
                          <input
                            type="number"
                            min={0}
                            step={10000}
                            value={item.unitPrice}
                            onChange={(e) =>
                              handleUpdateTransport(item.uid, {
                                unitPrice: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                          />
                        </div>

                        <div className="md:col-span-1">
                          <label className="block text-[10px] text-slate-500">Qty</label>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              handleUpdateTransport(item.uid, {
                                quantity: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="mt-0.5 w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-center font-mono text-xs text-slate-900 tabular-nums"
                          />
                        </div>

                        <div className="flex items-center justify-between md:col-span-3 md:justify-end md:gap-3">
                          <div className="text-right">
                            <p className="font-mono text-xs font-bold text-[#0B1F3A] tabular-nums">
                              {formatIDR(lineTotal)}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {item.unit === 'per_person'
                                ? `${trip.participants} org × ${item.quantity}×`
                                : `${item.quantity} × ${getUnitLabel(item.unit)}`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveTransport(item.uid)}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Hapus rute"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 4. HOTEL & PENGINAPAN */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-[#0B1F3A]">
              04. Hotel &amp; Penginapan (Tamu + Guide Terpisah)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tarif dasar 1 kamar berlaku untuk 1–2 orang. Jumlah kamar otomatis dibulatkan ke atas.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Wilayah Penginapan
                </label>
                <select
                  value={trip.hotelRegionId}
                  onChange={(e) => handleHotelRegionChange(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {guestHotels.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.region} ({formatIDR(h.pricePerNight)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Tarif Kamar / Malam
                </label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={trip.hotelNightlyRate}
                  onChange={(e) =>
                    updateField('hotelNightlyRate', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700">
                    Jumlah Kamar
                  </label>
                  {trip.roomsOverride !== null && (
                    <button
                      type="button"
                      onClick={() => updateField('roomsOverride', null)}
                      className="text-[11px] font-medium text-[#0E4B75] hover:underline"
                    >
                      Auto ({costing.calculatedRooms})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min={0}
                  value={
                    trip.roomsOverride !== null
                      ? trip.roomsOverride
                      : costing.calculatedRooms
                  }
                  onChange={(e) =>
                    updateField(
                      'roomsOverride',
                      Math.max(0, Math.round(Number(e.target.value) || 0))
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Otomatis: ⌈{trip.participants} / 2⌉ = {costing.calculatedRooms} kamar
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Jumlah Malam
                </label>
                <input
                  type="number"
                  min={0}
                  value={trip.hotelNights}
                  onChange={(e) =>
                    updateField(
                      'hotelNights',
                      Math.max(0, Math.round(Number(e.target.value) || 0))
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums"
                />
                <p className="mt-1 font-mono text-xs font-semibold text-[#0B1F3A] tabular-nums">
                  Subtotal Tamu: {formatIDR(costing.guestHotelTotal)}
                </p>
              </div>
            </div>

            {/* Separate Guide Hotel Box */}
            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-[#0B1F3A]">
                    Penginapan Guide (Ditampilkan Terpisah)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Tarif penginapan guide Rp300.000/malam per guide, kecuali malam yang sudah tercakup kapal publik.
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-[#0B1F3A] tabular-nums">
                  {formatIDR(costing.guideHotelTotal)}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Tarif Penginapan Guide / Malam
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={25000}
                    value={trip.guideHotelRate}
                    onChange={(e) =>
                      updateField(
                        'guideHotelRate',
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    }
                    className="mt-1 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Malam Tercakup Kapal Publik
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={trip.hotelNights}
                    disabled={!costing.hasPublicFerryCoverage}
                    value={
                      costing.hasPublicFerryCoverage
                        ? trip.guideHotelNightsCoveredByFerry
                        : 0
                    }
                    onChange={(e) =>
                      updateField(
                        'guideHotelNightsCoveredByFerry',
                        Math.max(0, Math.round(Number(e.target.value) || 0))
                      )
                    }
                    className="mt-1 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>

                <div className="flex flex-col justify-end text-xs text-slate-600">
                  <span>
                    Malam tagih guide:{' '}
                    <strong className="font-mono text-slate-900">
                      {costing.effectiveGuideHotelNights} malam
                    </strong>{' '}
                    × {trip.guideCount} guide
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 5. MAKANAN & KONSUMSI */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-[#0B1F3A]">
              05. Makanan &amp; Konsumsi
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tarif makan Rp200.000/hari/orang sudah berstatus &ldquo;include Guide&rdquo;, sehingga porsi makan guide tidak dihitung ulang.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    Food 1 Day/Person (Include Guide)
                  </span>
                  <span className="font-mono text-xs font-bold text-[#0B1F3A] tabular-nums">
                    {formatIDR(costing.foodTotal)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500">Jumlah Hari Makan</label>
                    <input
                      type="number"
                      min={0}
                      value={trip.foodDays}
                      onChange={(e) =>
                        updateField('foodDays', Math.max(0, Math.round(Number(e.target.value) || 0)))
                      }
                      className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500">Tarif / Hari / Orang</label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={trip.foodDailyRate}
                      onChange={(e) =>
                        updateField('foodDailyRate', Math.max(0, Number(e.target.value) || 0))
                      }
                      className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-[#0D9488]">
                  Dihitung untuk {trip.participants} peserta × {trip.foodDays} hari (include guide).
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    Travel Snack / Person
                  </span>
                  <span className="font-mono text-xs font-bold text-[#0B1F3A] tabular-nums">
                    {formatIDR(costing.snackTotal)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500">Paket Snack / Peserta</label>
                    <input
                      type="number"
                      min={0}
                      value={trip.snackQtyPerPerson}
                      onChange={(e) =>
                        updateField(
                          'snackQtyPerPerson',
                          Math.max(0, Math.round(Number(e.target.value) || 0))
                        )
                      }
                      className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500">Tarif Snack / Orang</label>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={trip.snackRate}
                      onChange={(e) =>
                        updateField('snackRate', Math.max(0, Number(e.target.value) || 0))
                      }
                      className="mt-1 w-full rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Dihitung untuk {trip.participants} peserta × {trip.snackQtyPerPerson} paket.
                </p>
              </div>
            </div>
          </section>

          {/* 6. GUIDE WAJIB */}
          <section className="rounded-xl border border-[#0E4B75]/30 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#0E4B75]">
                  <ShieldAlert className="h-4 w-4" />
                  ATURAN UTAMA: GUIDE WAJIB (MINIMAL 1 GUIDE)
                </div>
                <h2 className="mt-1 text-base font-bold text-[#0B1F3A]">
                  06. Jasa Guide &amp; Operasional Guide
                </h2>
              </div>
              <span className="font-mono text-base font-bold text-[#0B1F3A] tabular-nums">
                {formatIDR(costing.guideFeeTotal)}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Jumlah Guide (Minimal 1)
                </label>
                <input
                  type="number"
                  min={1}
                  value={trip.guideCount}
                  onChange={(e) =>
                    updateField(
                      'guideCount',
                      Math.max(1, Math.round(Number(e.target.value) || 1))
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Jumlah Hari Guide
                </label>
                <input
                  type="number"
                  min={1}
                  value={trip.guideDays}
                  onChange={(e) =>
                    updateField(
                      'guideDays',
                      Math.max(1, Math.round(Number(e.target.value) || 1))
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Tarif Guide / Hari
                </label>
                <input
                  type="number"
                  min={0}
                  step={50000}
                  value={trip.guideDailyRate}
                  onChange={(e) =>
                    updateField('guideDailyRate', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600 sm:grid-cols-2">
              <div>
                Hari-guide efektif ditagih:{' '}
                <strong className="font-mono text-slate-900">
                  {costing.effectiveRegularGuideDays} hari
                </strong>{' '}
                (dari {trip.guideCount} guide × {trip.guideDays} hari)
              </div>
              <div>
                Penginapan guide terpisah:{' '}
                <strong className="font-mono text-slate-900">
                  {formatIDR(costing.guideHotelTotal)}
                </strong>{' '}
                · Tiket destinasi hanya untuk peserta.
              </div>
            </div>
          </section>

          {/* 7. BONUS DOKUMENTASI DRONE */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  07. BONUS DOKUMENTASI DRONE
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Bonus dokumentasi gratis untuk tamu (tidak menambah harga jual langsung), namun biaya operasional tetap masuk ke HPP.
                </p>
              </div>
              <span className="font-mono text-base font-bold text-[#0B1F3A] tabular-nums">
                {formatIDR(costing.droneTotal)}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <label
                className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-4 py-2.5 text-xs font-semibold ${
                  trip.droneMode === 'none'
                    ? 'border-[#0E4B75] bg-sky-50/60 text-[#0B1F3A]'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="droneMode"
                  checked={trip.droneMode === 'none'}
                  onChange={() => updateField('droneMode', 'none')}
                />
                Tanpa Drone
              </label>

              <label
                className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-4 py-2.5 text-xs font-semibold ${
                  trip.droneMode === 'paisu_pok_bonus'
                    ? 'border-[#0D9488] bg-[#F0FDFA] text-[#0B1F3A]'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="droneMode"
                  checked={trip.droneMode === 'paisu_pok_bonus'}
                  onChange={() => updateField('droneMode', 'paisu_pok_bonus')}
                />
                Bonus Drone Paisu Pok
              </label>
            </div>

            {trip.droneMode === 'paisu_pok_bonus' && !hasPaisuPok && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Bonus Drone Paisu Pok hanya berlaku jika destinasi <strong>Paisu Pok</strong> dipilih.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleDestination('paisu-pok')}
                  className="rounded-md bg-amber-700 px-3 py-1.5 font-semibold text-white hover:bg-amber-800"
                >
                  Tambahkan Paisu Pok
                </button>
              </div>
            )}

            {trip.droneMode === 'paisu_pok_bonus' && hasPaisuPok && (
              <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                <div className="flex items-start gap-2 rounded-lg border border-[#0D9488]/30 bg-[#F0FDFA] p-3 text-xs text-slate-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                  <span>
                    Pada quotation pelanggan akan tercantum sebagai{' '}
                    <strong>BONUS GRATIS</strong>, sedangkan komponen biaya berikut dicatat ke laporan HPP internal.
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Jumlah Baterai (Rp{new Intl.NumberFormat('id-ID').format(trip.droneBatteryPrice)})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={trip.droneBatteryCount}
                      onChange={(e) =>
                        updateField(
                          'droneBatteryCount',
                          Math.max(0, Math.round(Number(e.target.value) || 0))
                        )
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      1 Day + Guide as Pilot (Hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={trip.dronePilotDays}
                      onChange={(e) =>
                        updateField(
                          'dronePilotDays',
                          Math.max(0, Math.round(Number(e.target.value) || 0))
                        )
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Tarif gabungan: {formatIDR(trip.dronePilotPrice)} / hari
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Custom Biaya Drone (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={trip.droneCustomCost}
                      onChange={(e) =>
                        updateField('droneCustomCost', Math.max(0, Number(e.target.value) || 0))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums"
                    />
                  </div>
                </div>

                {trip.dronePilotDays > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold text-slate-800">
                      Pengaturan Komponen Gabungan &ldquo;1 Day + Guide as Pilot&rdquo;:
                    </p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:gap-5">
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                        <input
                          type="radio"
                          name="dronePilotGuideMode"
                          checked={trip.dronePilotGuideMode === 'replace_regular_guide'}
                          onChange={() =>
                            updateField('dronePilotGuideMode', 'replace_regular_guide')
                          }
                        />
                        Menggantikan jasa guide reguler (hindari hitung ganda)
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                        <input
                          type="radio"
                          name="dronePilotGuideMode"
                          checked={trip.dronePilotGuideMode === 'additional_to_guide'}
                          onChange={() =>
                            updateField('dronePilotGuideMode', 'additional_to_guide')
                          }
                        />
                        Tambahan di luar jasa guide reguler
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 8. BIAYA TAMBAHAN LAINNYA */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A]">
                  08. Biaya Tambahan Lainnya &amp; Catatan
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sewa alat snorkeling, pelampung, parkir pelabuhan, atau biaya insidental lainnya
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddExtraCost}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Item
              </button>
            </div>

            {trip.extraCosts.length > 0 && (
              <div className="mt-4 space-y-2.5">
                {trip.extraCosts.map((item) => (
                  <div
                    key={item.uid}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12 sm:items-center"
                  >
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) =>
                        handleUpdateExtraCost(item.uid, { name: e.target.value })
                      }
                      placeholder="Nama biaya tambahan"
                      className="rounded border border-slate-200 px-2.5 py-1.5 text-xs sm:col-span-5"
                    />
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={item.amount}
                      onChange={(e) =>
                        handleUpdateExtraCost(item.uid, {
                          amount: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="rounded border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums sm:col-span-3"
                    />
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        handleUpdateExtraCost(item.uid, {
                          quantity: Math.max(1, Math.round(Number(e.target.value) || 1)),
                        })
                      }
                      className="rounded border border-slate-200 px-2.5 py-1.5 text-center font-mono text-xs tabular-nums sm:col-span-2"
                    />
                    <div className="flex items-center justify-between sm:col-span-2 sm:justify-end sm:gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {formatIDR(item.amount * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveExtraCost(item.uid)}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Hapus biaya tambahan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Catatan Perjalanan / Keterangan Quotation
              </label>
              <textarea
                rows={2}
                value={trip.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Catatan khusus untuk tamu atau operator..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#0E4B75] focus:outline-none"
              />
            </div>
          </section>
        </div>

        {/* Sticky Right Column: Live HPP Breakdown & Margin Calculator */}
        <aside className="space-y-5 xl:sticky xl:top-6 xl:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-[#0B1F3A]">
              Ringkasan HPP &amp; Margin
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Terhitung otomatis secara langsung per kategori
            </p>

            {/* 9-Category HPP Breakdown */}
            <dl className="mt-4 divide-y divide-slate-100 text-xs">
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">1. Transportasi Darat</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.landTransportTotal)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">2. Speed Boat &amp; Kapal Publik</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.seaTransportTotal)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">3. Transportasi Lokal</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.localTransportTotal)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">
                  4. Hotel Tamu ({costing.effectiveRooms} kmr × {trip.hotelNights} mlm)
                </dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.guestHotelTotal)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">
                  5. Penginapan Guide ({costing.effectiveGuideHotelNights} mlm)
                </dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.guideHotelTotal)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">6. Makanan &amp; Snack</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.foodAndSnackTotal)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">
                  7. Jasa Guide ({costing.effectiveRegularGuideDays} hari efektif)
                </dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.guideFeeTotal)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">8. Tiket Destinasi (Peserta)</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.ticketsTotal)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">9. Operasional Drone</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.droneTotal)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-600">10. Biaya Tambahan Lainnya</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatIDR(costing.extraCostsTotal)}
                </dd>
              </div>
            </dl>

            <div className="mt-3 flex items-center justify-between border-t-2 border-[#0B1F3A] pt-3">
              <span className="text-sm font-bold text-[#0B1F3A]">TOTAL HPP</span>
              <span className="font-mono text-lg font-extrabold text-[#0B1F3A] tabular-nums">
                {formatIDR(costing.totalHpp)}
              </span>
            </div>

            {/* Margin Controls */}
            <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Metode Perhitungan Margin
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => updateField('marginMethod', 'markup')}
                    className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                      trip.marginMethod === 'markup'
                        ? 'bg-white text-[#0B1F3A] shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Markup dari HPP
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField('marginMethod', 'gross_margin')}
                    className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                      trip.marginMethod === 'gross_margin'
                        ? 'bg-white text-[#0B1F3A] shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Gross Margin Jual
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {trip.marginMethod === 'markup'
                    ? 'Rumus: HPP × (1 + %Markup). Keuntungan dihitung dari persentase modal.'
                    : 'Rumus: HPP / (1 − %Margin). Keuntungan dihitung dari persentase harga jual.'}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Persentase Margin (%)
                  </label>
                  <span className="font-mono text-xs font-bold text-[#0E4B75] tabular-nums">
                    {formatPercent(trip.marginPercent)}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {MARGIN_PRESETS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => {
                        onChangeTrip({
                          ...trip,
                          marginPercent: pct,
                          manualSellingPrice: null,
                          updatedAt: new Date().toISOString(),
                        });
                      }}
                      className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                        trip.marginPercent === pct && trip.manualSellingPrice === null
                          ? 'border-[#0E4B75] bg-[#0E4B75] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    max={95}
                    step={0.5}
                    value={trip.marginPercent}
                    onChange={(e) => {
                      onChangeTrip({
                        ...trip,
                        marginPercent: Math.max(0, Number(e.target.value) || 0),
                        manualSellingPrice: null,
                        updatedAt: new Date().toISOString(),
                      });
                    }}
                    className="w-20 rounded-md border border-slate-200 px-2 py-1 font-mono text-xs tabular-nums"
                    aria-label="Custom margin persen"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Pembulatan Harga
                  </label>
                  <select
                    value={trip.roundingStep}
                    onChange={(e) =>
                      updateField('roundingStep', Number(e.target.value) as TripDraft['roundingStep'])
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    <option value={0}>Tanpa Pembulatan</option>
                    <option value={10000}>Ke Rp10.000</option>
                    <option value={50000}>Ke Rp50.000</option>
                    <option value={100000}>Ke Rp100.000</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Harga Manual
                    </label>
                    {trip.manualSellingPrice !== null && (
                      <button
                        type="button"
                        onClick={() => updateField('manualSellingPrice', null)}
                        className="text-[10px] font-semibold text-[#0E4B75] hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    placeholder="Opsional"
                    value={trip.manualSellingPrice ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateField(
                        'manualSellingPrice',
                        val === '' ? null : Math.max(0, Number(val) || 0)
                      );
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Final Selling Price & Profit Box */}
            <div className="mt-5 rounded-xl border border-[#0D9488]/30 bg-[#F0FDFA] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0D9488]">
                  HARGA JUAL TOTAL
                </span>
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  {formatIDR(costing.sellingPricePerPerson)} / orang
                </span>
              </div>
              <p className="mt-1 font-mono text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                {formatIDR(costing.finalSellingPrice)}
              </p>

              <div className="mt-3 space-y-1 border-t border-[#0D9488]/20 pt-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Keuntungan (Rp)</span>
                  <span className="font-mono font-bold text-[#0D9488] tabular-nums">
                    {formatIDR(costing.totalProfit)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Markup / Gross Margin Aktual</span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">
                    {formatPercent(costing.actualMarkupPercent)} /{' '}
                    {formatPercent(costing.actualGrossMarginPercent)}
                  </span>
                </div>
              </div>
            </div>

            {trip.templateReferencePrice !== null &&
              trip.templateReferencePrice !== undefined && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-[#FAF7F0] p-3 text-[11px] text-slate-700">
                  Harga Referensi Template:{' '}
                  <strong className="font-mono tabular-nums">
                    {formatIDR(trip.templateReferencePrice)}
                  </strong>{' '}
                  (terpisah dari hasil kalkulasi HPP di atas).
                </div>
              )}

            {/* Primary Action Buttons */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onSaveTrip(trip)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F766E] whitespace-nowrap"
              >
                <Save className="h-4 w-4" />
                Simpan Perhitungan
              </button>
              <button
                type="button"
                onClick={onOpenResult}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#122D52] whitespace-nowrap"
              >
                <FileText className="h-4 w-4" />
                Quotation &amp; Costing
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
