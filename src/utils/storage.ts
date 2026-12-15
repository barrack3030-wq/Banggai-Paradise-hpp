import initialMarginConfig from '../data/marginConfig.json';
import initialPackageTemplates from '../data/packageTemplates.json';
import initialPriceDatabase from '../data/priceDatabase.json';
import {
  MarginConfig,
  PackageTemplate,
  PriceDatabase,
  TripDraft,
} from '../types';
import { createSample4Day2PaxTrip } from './costingEngine';

const STORAGE_KEYS = {
  PRICE_DB: 'dbp_price_database_v1',
  TEMPLATES: 'dbp_package_templates_v1',
  CONFIG: 'dbp_margin_config_v1',
  HISTORY: 'dbp_trip_history_v1',
  ACTIVE_DRAFT: 'dbp_active_draft_v1',
} as const;

export function getInitialPriceDatabase(): PriceDatabase {
  return JSON.parse(JSON.stringify(initialPriceDatabase)) as PriceDatabase;
}

export function getInitialTemplates(): PackageTemplate[] {
  return JSON.parse(JSON.stringify(initialPackageTemplates)) as PackageTemplate[];
}

export function getInitialMarginConfig(): MarginConfig {
  return JSON.parse(JSON.stringify(initialMarginConfig)) as MarginConfig;
}

export function loadPriceDatabase(): PriceDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRICE_DB);
    if (!raw) return getInitialPriceDatabase();
    const parsed = JSON.parse(raw) as PriceDatabase;
    return {
      ...parsed,
      speedBoat: parsed.speedBoat.map((item) =>
        item.id === 'boat-paisu-pok-private' && item.oneDayTripOnly === undefined
          ? { ...item, oneDayTripOnly: true }
          : item
      ),
      tickets: parsed.tickets.map((ticket) =>
        ticket.destinationId === 'paisu-pok' && !ticket.multiDaySuggestedTransportIds
          ? {
              ...ticket,
              multiDaySuggestedTransportIds: ['ferry-luwuk-leme', 'land-leme-salakan'],
            }
          : ticket
      ),
    };
  } catch {
    return getInitialPriceDatabase();
  }
}

export function savePriceDatabase(db: PriceDatabase): void {
  localStorage.setItem(STORAGE_KEYS.PRICE_DB, JSON.stringify(db));
}

export function loadPackageTemplates(): PackageTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TEMPLATES);
    if (!raw) return getInitialTemplates();
    return JSON.parse(raw) as PackageTemplate[];
  } catch {
    return getInitialTemplates();
  }
}

export function savePackageTemplates(templates: PackageTemplate[]): void {
  localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
}

export function loadMarginConfig(): MarginConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (!raw) return getInitialMarginConfig();
    return JSON.parse(raw) as MarginConfig;
  } catch {
    return getInitialMarginConfig();
  }
}

export function saveMarginConfig(config: MarginConfig): void {
  localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
}

export function loadTripHistory(db: PriceDatabase, config: MarginConfig): TripDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) {
      const seed = [createSample4Day2PaxTrip(db, config)];
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as TripDraft[];
  } catch {
    return [createSample4Day2PaxTrip(db, config)];
  }
}

export function saveTripHistory(history: TripDraft[]): void {
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
}

export function loadActiveDraft(): TripDraft | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_DRAFT);
    if (!raw) return null;
    return JSON.parse(raw) as TripDraft;
  } catch {
    return null;
  }
}

export function saveActiveDraft(draft: TripDraft): void {
  localStorage.setItem(STORAGE_KEYS.ACTIVE_DRAFT, JSON.stringify(draft));
}

export interface FullBackupPayload {
  appName: string;
  exportedAt: string;
  version: number;
  priceDatabase: PriceDatabase;
  packageTemplates: PackageTemplate[];
  marginConfig: MarginConfig;
  tripHistory: TripDraft[];
}

export function exportFullBackupJson(payload: Omit<FullBackupPayload, 'appName' | 'exportedAt' | 'version'>): void {
  const full: FullBackupPayload = {
    appName: 'Dapur Banggai Paradise',
    exportedAt: new Date().toISOString(),
    version: 1,
    ...payload,
  };
  const blob = new Blob([JSON.stringify(full, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `banggai-paradise-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseFullBackupJson(text: string): FullBackupPayload {
  const parsed = JSON.parse(text) as Partial<FullBackupPayload>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Format file JSON tidak valid.');
  }
  if (!parsed.priceDatabase || !parsed.packageTemplates || !parsed.marginConfig) {
    throw new Error('Struktur JSON backup tidak lengkap (butuh priceDatabase, packageTemplates, marginConfig).');
  }
  return {
    appName: parsed.appName ?? 'Dapur Banggai Paradise',
    exportedAt: parsed.exportedAt ?? new Date().toISOString(),
    version: parsed.version ?? 1,
    priceDatabase: parsed.priceDatabase,
    packageTemplates: parsed.packageTemplates,
    marginConfig: parsed.marginConfig,
    tripHistory: Array.isArray(parsed.tripHistory) ? parsed.tripHistory : [],
  };
}

export function resetAllStorage(): void {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
}
