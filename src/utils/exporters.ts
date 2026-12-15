import { jsPDF } from 'jspdf';
import {
  CostBreakdown,
  MarginConfig,
  PriceDatabase,
  QuotationLanguage,
  TripDraft,
} from '../types';
import { formatDateByLang, formatIDR, formatPercent } from './formatters';

export function buildWhatsAppQuotationText(
  trip: TripDraft,
  costing: CostBreakdown,
  db: PriceDatabase,
  config: MarginConfig,
  lang: QuotationLanguage = 'id'
): string {
  const isEn = lang === 'en';
  const destNames = trip.selectedDestinations
    .map((id) => db.tickets.find((t) => t.destinationId === id)?.name)
    .filter(Boolean);

  const hasDroneBonus =
    trip.droneMode === 'paisu_pok_bonus' &&
    trip.selectedDestinations.includes('paisu-pok');

  const transportList =
    trip.transports.length > 0
      ? trip.transports.map((t) => `• ${t.name}`).join('\n')
      : isEn
      ? '• Transportation as per trip route'
      : '• Transportasi sesuai rute perjalanan';

  const hotelName =
    db.hotels.find((h) => h.id === trip.hotelRegionId)?.region ?? trip.region;

  if (isEn) {
    const lines = [
      `*TOUR PACKAGE QUOTATION — ${config.brand.brandName.toUpperCase()}*`,
      `Prepared for: *${trip.customerName || 'Banggai Paradise Guest'}*`,
      ``,
      `📋 *Trip Summary*`,
      `• Package Type: ${trip.tripType}`,
      `• Departure Date: ${formatDateByLang(trip.tripDate, 'en')}`,
      `• Duration: ${trip.durationDays} ${trip.durationDays > 1 ? 'Days' : 'Day'} ${trip.nights} ${trip.nights === 1 ? 'Night' : 'Nights'}`,
      `• Participants: ${trip.participants} ${trip.participants > 1 ? 'Guests' : 'Guest'}`,
      ``,
      `🏝️ *Selected Destinations (${destNames.length} ${destNames.length === 1 ? 'Location' : 'Locations'})*`,
      ...(destNames.length > 0 ? destNames.map((d) => `• ${d}`) : ['• According to itinerary']),
      ``,
      `✅ *Included Facilities*`,
      `• Transportation:`,
      transportList,
      trip.hotelNights > 0
        ? `• Accommodation: ${costing.effectiveRooms} ${costing.effectiveRooms > 1 ? 'rooms' : 'room'} in ${hotelName} area (${trip.hotelNights} ${trip.hotelNights > 1 ? 'nights' : 'night'})`
        : `• Accommodation: Day trip (no overnight stay)`,
      `• Meals: Daily meals (${trip.foodDays} ${trip.foodDays > 1 ? 'days' : 'day'}) & Travel Snack`,
      `• Local Guide: ${trip.guideCount} experienced local ${trip.guideCount > 1 ? 'guides' : 'guide'}`,
      `• Entrance tickets for all destinations on the itinerary`,
      ...(hasDroneBonus
        ? [`• Paisu Pok Drone Documentation — *FREE BONUS*`]
        : []),
      ``,
      `💰 *Package Investment*`,
      `• Total Package Price: *${formatIDR(costing.finalSellingPrice)}*`,
      `• Price per Person: *${formatIDR(costing.sellingPricePerPerson)}*`,
      ``,
      `Contact us to confirm your schedule and availability:`,
      `WhatsApp: ${config.brand.whatsappNumber}`,
      `${config.brand.brandName} — ${config.brand.address}`,
    ];
    return lines.join('\n');
  }

  const lines = [
    `*PENAWARAN PAKET WISATA — ${config.brand.brandName.toUpperCase()}*`,
    `Kepada Yth: *${trip.customerName || 'Tamu Banggai Paradise'}*`,
    ``,
    `📋 *Ringkasan Perjalanan*`,
    `• Jenis Paket: ${trip.tripType}`,
    `• Tanggal Keberangkatan: ${formatDateByLang(trip.tripDate, 'id')}`,
    `• Durasi: ${trip.durationDays} Hari ${trip.nights} Malam`,
    `• Jumlah Peserta: ${trip.participants} Orang`,
    ``,
    `🏝️ *Destinasi Pilihan (${destNames.length} Lokasi)*`,
    ...(destNames.length > 0 ? destNames.map((d) => `• ${d}`) : ['• Sesuai itinerary']),
    ``,
    `✅ *Fasilitas Termasuk*`,
    `• Transportasi:`,
    transportList,
    trip.hotelNights > 0
      ? `• Akomodasi: ${costing.effectiveRooms} kamar di area ${hotelName} (${trip.hotelNights} malam)`
      : `• Akomodasi: Tanpa menginap (One Day Trip)`,
    `• Konsumsi: Makan harian (${trip.foodDays} hari) & Travel Snack`,
    `• Local Guide profesional (${trip.guideCount} guide)`,
    `• Tiket masuk destinasi sesuai itinerary`,
    ...(hasDroneBonus
      ? [`• Dokumentasi Drone Paisu Pok — *BONUS GRATIS*`]
      : []),
    ``,
    `💰 *Investasi Paket Wisata*`,
    `• Total Harga Paket: *${formatIDR(costing.finalSellingPrice)}*`,
    `• Harga per Orang: *${formatIDR(costing.sellingPricePerPerson)}*`,
    ``,
    `Hubungi kami untuk konfirmasi jadwal dan ketersediaan:`,
    `WhatsApp: ${config.brand.whatsappNumber}`,
    `${config.brand.brandName} — ${config.brand.address}`,
  ];

  return lines.join('\n');
}

export function downloadCustomerQuotationPdf(
  trip: TripDraft,
  costing: CostBreakdown,
  db: PriceDatabase,
  config: MarginConfig,
  lang: QuotationLanguage = 'id'
): void {
  const isEn = lang === 'en';
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 18;

  // Header bar (Deep Navy)
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(config.brand.brandName.toUpperCase(), 16, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(186, 230, 253);
  doc.text(
    isEn ? 'OFFICIAL TOUR PACKAGE QUOTATION' : 'PENAWARAN PAKET WISATA RESMI',
    16,
    22
  );
  doc.text(`${config.brand.address}  |  WA: ${config.brand.whatsappNumber}`, 16, 28);

  y = 46;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    isEn
      ? `Quotation for: ${trip.customerName || 'Banggai Paradise Guest'}`
      : `Penawaran untuk: ${trip.customerName || 'Tamu Banggai Paradise'}`,
    16,
    y
  );

  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    isEn
      ? `${trip.tripType}  •  ${trip.durationDays} ${trip.durationDays > 1 ? 'Days' : 'Day'} ${trip.nights} ${trip.nights === 1 ? 'Night' : 'Nights'}  •  ${trip.participants} ${trip.participants > 1 ? 'Guests' : 'Guest'}  •  Departure: ${formatDateByLang(trip.tripDate, 'en')}`
      : `${trip.tripType}  •  ${trip.durationDays} Hari ${trip.nights} Malam  •  ${trip.participants} Peserta  •  Berangkat: ${formatDateByLang(trip.tripDate, 'id')}`,
    16,
    y
  );

  y += 8;
  doc.setDrawColor(226, 232, 240);
  doc.line(16, y, pageWidth - 16, y);

  // Destinations
  y += 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(14, 75, 117);
  doc.text(isEn ? 'Destinations' : 'Destinasi Kunjungan', 16, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);

  const destNames = trip.selectedDestinations
    .map((id) => db.tickets.find((t) => t.destinationId === id)?.name)
    .filter((v): v is string => Boolean(v));
  const destText =
    destNames.length > 0
      ? destNames.join(', ')
      : isEn
      ? 'According to itinerary'
      : 'Sesuai rencana perjalanan';
  const wrappedDest = doc.splitTextToSize(destText, pageWidth - 32);
  doc.text(wrappedDest, 16, y);
  y += wrappedDest.length * 5 + 6;

  // Facilities included
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(14, 75, 117);
  doc.text(isEn ? 'Package Inclusions' : 'Rincian Fasilitas Paket', 16, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);

  const hotelName =
    db.hotels.find((h) => h.id === trip.hotelRegionId)?.region ?? trip.region;
  const hasDroneBonus =
    trip.droneMode === 'paisu_pok_bonus' &&
    trip.selectedDestinations.includes('paisu-pok');

  const facilities = isEn
    ? [
        `Transportation: ${trip.transports.length > 0 ? trip.transports.map((t) => t.name).join(', ') : 'Customized to route'}`,
        trip.hotelNights > 0
          ? `Accommodation: ${costing.effectiveRooms} ${costing.effectiveRooms > 1 ? 'rooms' : 'room'} in ${hotelName} area (${trip.hotelNights} ${trip.hotelNights > 1 ? 'nights' : 'night'})`
          : 'Accommodation: One day trip without overnight stay',
        `Meals & Snacks: Daily meals (${trip.foodDays} ${trip.foodDays > 1 ? 'days' : 'day'}) & Travel Snack for ${trip.participants} ${trip.participants > 1 ? 'guests' : 'guest'}`,
        `Local Guide: ${trip.guideCount} experienced local ${trip.guideCount > 1 ? 'guides' : 'guide'}`,
        `Destination Entrance Tickets: Included for all guests`,
        ...(hasDroneBonus
          ? ['Paisu Pok Drone Documentation: FREE BONUS for guests']
          : []),
      ]
    : [
        `Transportasi: ${trip.transports.length > 0 ? trip.transports.map((t) => t.name).join(', ') : 'Disesuaikan'}`,
        trip.hotelNights > 0
          ? `Akomodasi: ${costing.effectiveRooms} kamar hotel/penginapan area ${hotelName} (${trip.hotelNights} malam)`
          : 'Akomodasi: Perjalanan 1 hari tanpa menginap',
        `Makanan & Konsumsi: Paket makan ${trip.foodDays} hari & Travel Snack untuk ${trip.participants} peserta`,
        `Local Guide: ${trip.guideCount} pemandu wisata lokal berpengalaman`,
        `Tiket Masuk Destinasi: Termasuk untuk seluruh peserta`,
        ...(hasDroneBonus
          ? ['Dokumentasi Drone Paisu Pok: BONUS GRATIS untuk tamu']
          : []),
      ];

  for (const line of facilities) {
    const wrapped = doc.splitTextToSize(`• ${line}`, pageWidth - 34);
    doc.text(wrapped, 18, y);
    y += wrapped.length * 5.2 + 1.5;
  }

  // Price Box (Customer Quotation ONLY - NO HPP or profit!)
  y += 6;
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(13, 148, 136);
  doc.roundedRect(16, y, pageWidth - 32, 30, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(13, 148, 136);
  doc.text(
    isEn ? 'TOUR PACKAGE QUOTATION PRICE' : 'HARGA PENAWARAN PAKET WISATA',
    22,
    y + 9
  );

  doc.setFontSize(17);
  doc.setTextColor(11, 31, 58);
  doc.text(formatIDR(costing.finalSellingPrice), 22, y + 19);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    isEn
      ? `Or ${formatIDR(costing.sellingPricePerPerson)} / person (${trip.participants} ${trip.participants > 1 ? 'guests' : 'guest'})`
      : `Atau ${formatIDR(costing.sellingPricePerPerson)} / orang (${trip.participants} peserta)`,
    22,
    y + 25
  );

  y += 42;
  if (trip.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(isEn ? 'Additional Notes:' : 'Catatan:', 16, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    const noteLines = doc.splitTextToSize(trip.notes, pageWidth - 32);
    doc.text(noteLines, 16, y);
    y += noteLines.length * 5 + 6;
  }

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    isEn
      ? `Issued by ${config.brand.brandName} · ${config.brand.email} · ${config.brand.whatsappNumber}`
      : `Dokumen dibuat melalui ${config.brand.brandName} · ${config.brand.email} · ${config.brand.whatsappNumber}`,
    16,
    280
  );

  const safeName = (trip.customerName || (isEn ? 'guest' : 'tamu'))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`Quotation-${safeName || 'banggai-paradise'}-${lang}.pdf`);
}

export function exportHistoryToCsv(
  trips: TripDraft[],
  calculateFn: (trip: TripDraft) => CostBreakdown
): void {
  const headers = [
    'Nama Pelanggan',
    'Tanggal Perjalanan',
    'Jenis Paket',
    'Peserta',
    'Durasi (Hari)',
    'Malam',
    'Total HPP',
    'Metode Margin',
    'Margin (%)',
    'Harga Jual',
    'Harga per Orang',
    'Total Keuntungan',
    'Gross Margin Aktual (%)',
    'Status',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = trips.map((t) => {
    const c = calculateFn(t);
    return [
      t.customerName || 'Tanpa Nama',
      t.tripDate,
      t.tripType,
      t.participants,
      t.durationDays,
      t.nights,
      Math.round(c.totalHpp),
      t.marginMethod === 'markup' ? 'Markup dari HPP' : 'Gross Margin dari Jual',
      formatPercent(t.marginPercent),
      Math.round(c.finalSellingPrice),
      Math.round(c.sellingPricePerPerson),
      Math.round(c.totalProfit),
      formatPercent(c.actualGrossMarginPercent),
      t.status,
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `riwayat-perhitungan-banggai-paradise-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
