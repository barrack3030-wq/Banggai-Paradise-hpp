export type BillingUnit = 'per_vehicle' | 'per_trip' | 'per_person' | 'per_night' | 'per_day' | 'per_unit';

export type TransportCategory = 'land' | 'speed_boat' | 'public_ferry' | 'local';

export type TripType = 'Private Trip' | 'Open Trip';

export type MarginMethod = 'markup' | 'gross_margin';

export type PriceRounding = 0 | 10000 | 50000 | 100000;

export type TripStatus = 'Draft' | 'Quotation' | 'Confirmed';

export type VisitorOrigin = 'local' | 'foreign' | 'mixed';

export type DroneMode = 'none' | 'paisu_pok_bonus';

export type DronePilotGuideMode = 'replace_regular_guide' | 'additional_to_guide';

export type QuotationLanguage = 'id' | 'en';

export interface TransportPriceItem {
  id: string;
  category: TransportCategory;
  name: string;
  price: number | null;
  unit: BillingUnit;
  includesRoomAndGuide?: boolean;
  oneDayTripOnly?: boolean;
  notes?: string;
}

export interface HotelPriceItem {
  id: string;
  region: string;
  name: string;
  pricePerNight: number;
  maxGuestsPerRoom: number;
  isGuideHotel: boolean;
  notes?: string;
}

export interface FoodPriceItem {
  id: string;
  name: string;
  price: number;
  unit: BillingUnit;
  includesGuide: boolean;
  notes?: string;
}

export interface TicketPriceItem {
  id: string;
  destinationId: string;
  name: string;
  categoryLabel?: string;
  priceLocal: number | null;
  priceForeign?: number | null;
  hasForeignRate?: boolean;
  suggestedTransportIds?: string[];
  multiDaySuggestedTransportIds?: string[];
  notes?: string;
}

export interface GuidePriceConfig {
  dailyRate: number;
  hotelPerNight: number;
}

export interface DronePriceConfig {
  batteryPrice: number;
  pilotDayPrice: number;
}

export interface PriceDatabase {
  landTransport: TransportPriceItem[];
  speedBoat: TransportPriceItem[];
  publicFerry: TransportPriceItem[];
  localTransport: TransportPriceItem[];
  hotels: HotelPriceItem[];
  food: FoodPriceItem[];
  tickets: TicketPriceItem[];
  guide: GuidePriceConfig;
  drone: DronePriceConfig;
}

export interface PackageTemplate {
  id: string;
  tripType: TripType;
  name: string;
  durationDays: number;
  nights: number;
  referencePrice: number | null;
  region: string;
  destinationIds: string[];
  notes?: string;
}

export interface BrandSettings {
  brandName: string;
  tagline: string;
  whatsappNumber: string;
  address: string;
  email: string;
  logoDataUrl: string | null;
}

export interface MarginConfig {
  defaultMarginPercent: number;
  marginMethod: MarginMethod;
  roundingStep: PriceRounding;
  brand: BrandSettings;
}

export interface TripTransportSelection {
  uid: string;
  sourceId?: string;
  category: TransportCategory;
  name: string;
  unitPrice: number;
  unit: BillingUnit;
  quantity: number;
  includesRoomAndGuide?: boolean;
}

export interface ExtraCostItem {
  uid: string;
  name: string;
  amount: number;
  quantity: number;
  notes?: string;
}

export interface TripDraft {
  id: string;
  customerName: string;
  tripDate: string;
  createdAt: string;
  updatedAt: string;
  tripType: TripType;
  templateId?: string;
  templateReferencePrice?: number | null;
  participants: number;
  visitorOrigin: VisitorOrigin;
  localParticipants: number;
  foreignParticipants: number;
  durationDays: number;
  nights: number;
  region: string;
  selectedDestinations: string[];
  autoSyncTransport: boolean;
  transports: TripTransportSelection[];

  // Hotel & Accommodation
  hotelRegionId: string;
  hotelNightlyRate: number;
  roomsOverride: number | null;
  hotelNights: number;
  guideHotelRate: number;
  guideHotelNightsCoveredByFerry: number;

  // Food & Snacks
  foodDays: number;
  foodDailyRate: number;
  snackQtyPerPerson: number;
  snackRate: number;

  // Guide (Mandatory >= 1)
  guideCount: number;
  guideDays: number;
  guideDailyRate: number;

  // Drone Bonus Paisu Pok
  droneMode: DroneMode;
  droneBatteryCount: number;
  droneBatteryPrice: number;
  dronePilotDays: number;
  dronePilotPrice: number;
  dronePilotGuideMode: DronePilotGuideMode;
  droneCustomCost: number;

  // Extra Costs
  extraCosts: ExtraCostItem[];

  // Margin & Pricing
  marginMethod: MarginMethod;
  marginPercent: number;
  roundingStep: PriceRounding;
  manualSellingPrice: number | null;

  status: TripStatus;
  notes: string;
}

export interface CostBreakdown {
  landTransportTotal: number;
  seaTransportTotal: number; // Speed Boat + Public Ferry
  localTransportTotal: number;
  guestHotelTotal: number;
  calculatedRooms: number;
  effectiveRooms: number;
  guideHotelTotal: number;
  effectiveGuideHotelNights: number;
  foodAndSnackTotal: number;
  foodTotal: number;
  snackTotal: number;
  guideFeeTotal: number;
  effectiveRegularGuideDays: number;
  ticketsTotal: number;
  ticketDetails: Array<{
    destinationId: string;
    name: string;
    total: number;
    missingPrice: boolean;
    breakdownText: string;
  }>;
  missingTicketDestinations: string[];
  droneTotal: number;
  extraCostsTotal: number;
  totalHpp: number;

  // Pricing outputs
  rawSellingPrice: number;
  calculatedSellingPrice: number;
  finalSellingPrice: number;
  sellingPricePerPerson: number;
  totalProfit: number;
  actualMarkupPercent: number;
  actualGrossMarginPercent: number;
  hasPublicFerryCoverage: boolean;
}

export type ActivePage =
  | 'dashboard'
  | 'builder'
  | 'packages'
  | 'database'
  | 'margin'
  | 'history'
  | 'settings';
