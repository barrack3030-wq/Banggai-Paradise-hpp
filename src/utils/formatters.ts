import { BillingUnit, TransportCategory } from '../types';

export function formatIDR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Belum diatur';
  }
  const rounded = Math.round(amount);
  const absFormatted = new Intl.NumberFormat('id-ID').format(Math.abs(rounded));
  return rounded < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(1).replace(/\.0$/, '')}%`;
}

export function formatDateID(isoDate: string): string {
  return formatDateByLang(isoDate, 'id');
}

export function formatDateByLang(isoDate: string, lang: 'id' | 'en'): string {
  if (!isoDate) return '-';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function getUnitLabel(unit: BillingUnit): string {
  switch (unit) {
    case 'per_vehicle':
      return 'Per Kendaraan';
    case 'per_trip':
      return 'Per Perjalanan';
    case 'per_person':
      return 'Per Orang';
    case 'per_night':
      return 'Per Malam';
    case 'per_day':
      return 'Per Hari';
    case 'per_unit':
      return 'Per Unit';
    default:
      return unit;
  }
}

export function getCategoryLabel(category: TransportCategory): string {
  switch (category) {
    case 'land':
      return 'Transportasi Darat / Taxi';
    case 'speed_boat':
      return 'Speed Boat';
    case 'public_ferry':
      return 'Kapal Publik / Public Ferry';
    case 'local':
      return 'Transportasi Lokal';
    default:
      return category;
  }
}

export function generateUid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
