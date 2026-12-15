import {
  CostBreakdown,
  MarginConfig,
  PackageTemplate,
  PriceDatabase,
  TransportPriceItem,
  TripDraft,
  TripTransportSelection,
} from '../types';
import { formatIDR, generateUid } from './formatters';

export function getAllTransportItems(db: PriceDatabase): TransportPriceItem[] {
  return [
    ...db.landTransport,
    ...db.speedBoat,
    ...db.publicFerry,
    ...db.localTransport,
  ];
}

export function isOneDayOnlyTransport(
  sourceId: string | undefined,
  db: PriceDatabase
): boolean {
  if (!sourceId) return false;
  if (sourceId === 'boat-paisu-pok-private') return true;
  const item = getAllTransportItems(db).find((t) => t.id === sourceId);
  return Boolean(item?.oneDayTripOnly);
}

export function syncTransportsFromDestinations(
  destinationIds: string[],
  db: PriceDatabase,
  existingTransports: TripTransportSelection[] = [],
  durationDays = 1
): TripTransportSelection[] {
  const allDbItems = getAllTransportItems(db);
  const suggestedIds = new Set<string>();
  const isOneDay = durationDays === 1;

  for (const destId of destinationIds) {
    const ticket = db.tickets.find((t) => t.destinationId === destId);
    if (!ticket) continue;

    const routeIds =
      !isOneDay && ticket.multiDaySuggestedTransportIds
        ? ticket.multiDaySuggestedTransportIds
        : ticket.suggestedTransportIds;

    if (routeIds) {
      for (const tid of routeIds) {
        const item = allDbItems.find((x) => x.id === tid);
        if (item && (isOneDay || !(item.oneDayTripOnly || item.id === 'boat-paisu-pok-private'))) {
          suggestedIds.add(tid);
        }
      }
    }
  }

  // Keep manually added items + matched items, but drop one-day-only routes if trip > 1 day
  const result: TripTransportSelection[] = [];
  const addedSourceIds = new Set<string>();

  for (const existing of existingTransports) {
    const restrictedOneDay = isOneDayOnlyTransport(existing.sourceId, db);
    if (!isOneDay && restrictedOneDay) {
      continue;
    }

    if (
      !existing.sourceId ||
      suggestedIds.has(existing.sourceId) ||
      existing.category === 'public_ferry' ||
      existing.category === 'local'
    ) {
      result.push(existing);
      if (existing.sourceId) {
        addedSourceIds.add(existing.sourceId);
      }
    }
  }

  for (const sid of suggestedIds) {
    if (!addedSourceIds.has(sid)) {
      const dbItem = allDbItems.find((item) => item.id === sid);
      if (dbItem) {
        result.push({
          uid: generateUid('tr'),
          sourceId: dbItem.id,
          category: dbItem.category,
          name: dbItem.name,
          unitPrice: dbItem.price ?? 0,
          unit: dbItem.unit,
          quantity: 1,
          includesRoomAndGuide: Boolean(dbItem.includesRoomAndGuide),
        });
        addedSourceIds.add(sid);
      }
    }
  }

  return result;
}

export function calculateTransportLineTotal(
  item: TripTransportSelection,
  participants: number
): number {
  const safePax = Math.max(1, participants);
  const safeQty = Math.max(0, item.quantity);
  const safePrice = Math.max(0, item.unitPrice);

  if (item.unit === 'per_person') {
    return safePrice * safePax * safeQty;
  }
  return safePrice * safeQty;
}

export function calculateTripCosting(
  trip: TripDraft,
  db: PriceDatabase
): CostBreakdown {
  const participants = Math.max(1, Math.round(trip.participants || 1));
  const durationDays = Math.max(1, Math.round(trip.durationDays || 1));
  const guideCount = Math.max(1, Math.round(trip.guideCount || 1));
  const guideDays = Math.max(1, Math.round(trip.guideDays || durationDays));
  const hotelNights = Math.max(0, Math.round(trip.hotelNights || 0));

  // 1. Transport totals
  let landTransportTotal = 0;
  let seaTransportTotal = 0;
  let localTransportTotal = 0;
  let hasPublicFerryCoverage = false;

  for (const t of trip.transports) {
    const lineTotal = calculateTransportLineTotal(t, participants);
    if (t.category === 'land') {
      landTransportTotal += lineTotal;
    } else if (t.category === 'speed_boat' || t.category === 'public_ferry') {
      seaTransportTotal += lineTotal;
      if (t.includesRoomAndGuide) {
        hasPublicFerryCoverage = true;
      }
    } else if (t.category === 'local') {
      localTransportTotal += lineTotal;
    }
  }

  // 2. Hotel Guest & Guide Hotel
  const calculatedRooms = hotelNights > 0 ? Math.ceil(participants / 2) : 0;
  const effectiveRooms =
    trip.roomsOverride !== null && trip.roomsOverride >= 0
      ? trip.roomsOverride
      : calculatedRooms;
  const guestHotelTotal = effectiveRooms * hotelNights * Math.max(0, trip.hotelNightlyRate);

  const coveredNights = hasPublicFerryCoverage
    ? Math.min(hotelNights, Math.max(0, trip.guideHotelNightsCoveredByFerry || 0))
    : 0;
  const effectiveGuideHotelNights = Math.max(0, hotelNights - coveredNights);
  const guideHotelTotal =
    guideCount * effectiveGuideHotelNights * Math.max(0, trip.guideHotelRate);

  // 3. Food & Snacks (Food 200rb already includes guide -> do NOT add guide portion again)
  const foodDays = Math.max(0, Math.round(trip.foodDays || 0));
  const foodTotal = foodDays * participants * Math.max(0, trip.foodDailyRate);
  const snackTotal =
    Math.max(0, trip.snackQtyPerPerson || 0) * participants * Math.max(0, trip.snackRate);
  const foodAndSnackTotal = foodTotal + snackTotal;

  // 4. Drone Bonus Paisu Pok (only valid if Paisu Pok is in selected destinations)
  const hasPaisuPok = trip.selectedDestinations.includes('paisu-pok');
  const droneEnabled = trip.droneMode === 'paisu_pok_bonus' && hasPaisuPok;

  let droneTotal = 0;
  let replacedGuideDays = 0;

  if (droneEnabled) {
    const batteryCost =
      Math.max(0, trip.droneBatteryCount || 0) * Math.max(0, trip.droneBatteryPrice || 0);
    const pilotDays = Math.max(0, trip.dronePilotDays || 0);
    const pilotCost = pilotDays * Math.max(0, trip.dronePilotPrice || 0);
    const customDrone = Math.max(0, trip.droneCustomCost || 0);
    droneTotal = batteryCost + pilotCost + customDrone;

    if (pilotDays > 0 && trip.dronePilotGuideMode === 'replace_regular_guide') {
      replacedGuideDays = Math.min(guideDays, pilotDays);
    }
  }

  // 5. Mandatory Guide Fee (minimum 1 guide, adjusted if drone pilot replaces regular guide day)
  const totalGuideDayUnits = guideCount * guideDays;
  const effectiveRegularGuideDays = Math.max(0, totalGuideDayUnits - replacedGuideDays);
  const guideFeeTotal = effectiveRegularGuideDays * Math.max(0, trip.guideDailyRate);

  // 6. Destination Tickets (strictly per participant, never includes guide)
  let ticketsTotal = 0;
  const ticketDetails: CostBreakdown['ticketDetails'] = [];
  const missingTicketDestinations: string[] = [];

  for (const destId of trip.selectedDestinations) {
    const ticket = db.tickets.find((t) => t.destinationId === destId);
    if (!ticket) continue;

    if (ticket.priceLocal === null || ticket.priceLocal === undefined) {
      missingTicketDestinations.push(ticket.name);
      ticketDetails.push({
        destinationId: destId,
        name: ticket.name,
        total: 0,
        missingPrice: true,
        breakdownText: 'Harga belum diatur',
      });
      continue;
    }

    let destTotal = 0;
    let breakdownText = '';

    if (ticket.hasForeignRate) {
      const foreignRate = ticket.priceForeign ?? ticket.priceLocal;
      if (trip.visitorOrigin === 'local') {
        destTotal = participants * ticket.priceLocal;
        breakdownText = `${participants} WNI × ${formatIDR(ticket.priceLocal)}`;
      } else if (trip.visitorOrigin === 'foreign') {
        destTotal = participants * foreignRate;
        breakdownText = `${participants} WNA × ${formatIDR(foreignRate)}`;
      } else {
        const localPax = Math.min(participants, Math.max(0, trip.localParticipants || 0));
        const foreignPax = Math.max(0, participants - localPax);
        destTotal = localPax * ticket.priceLocal + foreignPax * foreignRate;
        breakdownText = `${localPax} WNI × ${formatIDR(ticket.priceLocal)} + ${foreignPax} WNA × ${formatIDR(foreignRate)}`;
      }
    } else {
      destTotal = participants * ticket.priceLocal;
      breakdownText = `${participants} peserta × ${formatIDR(ticket.priceLocal)}`;
    }

    ticketsTotal += destTotal;
    ticketDetails.push({
      destinationId: destId,
      name: ticket.name,
      total: destTotal,
      missingPrice: false,
      breakdownText,
    });
  }

  // 7. Extra Costs
  const extraCostsTotal = trip.extraCosts.reduce(
    (sum, item) => sum + Math.max(0, item.amount) * Math.max(0, item.quantity),
    0
  );

  // 8. Total HPP
  const totalHpp =
    landTransportTotal +
    seaTransportTotal +
    localTransportTotal +
    guestHotelTotal +
    guideHotelTotal +
    foodAndSnackTotal +
    guideFeeTotal +
    ticketsTotal +
    droneTotal +
    extraCostsTotal;

  // 9. Margin & Selling Price
  const marginPct = Math.max(0, trip.marginPercent || 0);
  let rawSellingPrice = totalHpp;

  if (trip.marginMethod === 'markup') {
    rawSellingPrice = totalHpp * (1 + marginPct / 100);
  } else {
    const safeMargin = Math.min(99.5, marginPct);
    rawSellingPrice = totalHpp / (1 - safeMargin / 100);
  }

  let calculatedSellingPrice = rawSellingPrice;
  if (trip.roundingStep > 0) {
    const rounded = Math.round(rawSellingPrice / trip.roundingStep) * trip.roundingStep;
    calculatedSellingPrice =
      rounded < totalHpp && marginPct > 0
        ? Math.ceil(rawSellingPrice / trip.roundingStep) * trip.roundingStep
        : rounded;
  } else {
    calculatedSellingPrice = Math.round(rawSellingPrice);
  }

  const finalSellingPrice =
    trip.manualSellingPrice !== null && trip.manualSellingPrice >= 0
      ? trip.manualSellingPrice
      : calculatedSellingPrice;

  const sellingPricePerPerson = finalSellingPrice / participants;
  const totalProfit = finalSellingPrice - totalHpp;
  const actualMarkupPercent = totalHpp > 0 ? (totalProfit / totalHpp) * 100 : 0;
  const actualGrossMarginPercent =
    finalSellingPrice > 0 ? (totalProfit / finalSellingPrice) * 100 : 0;

  return {
    landTransportTotal,
    seaTransportTotal,
    localTransportTotal,
    guestHotelTotal,
    calculatedRooms,
    effectiveRooms,
    guideHotelTotal,
    effectiveGuideHotelNights,
    foodAndSnackTotal,
    foodTotal,
    snackTotal,
    guideFeeTotal,
    effectiveRegularGuideDays,
    ticketsTotal,
    ticketDetails,
    missingTicketDestinations,
    droneTotal,
    extraCostsTotal,
    totalHpp,
    rawSellingPrice,
    calculatedSellingPrice,
    finalSellingPrice,
    sellingPricePerPerson,
    totalProfit,
    actualMarkupPercent,
    actualGrossMarginPercent,
    hasPublicFerryCoverage,
  };
}

export function buildDefaultTripDraft(
  db: PriceDatabase,
  config: MarginConfig,
  overrides: Partial<TripDraft> = {}
): TripDraft {
  const defaultHotel = db.hotels.find((h) => !h.isGuideHotel) ?? db.hotels[0];
  const guideHotel = db.hotels.find((h) => h.isGuideHotel);
  const dailyFood = db.food.find((f) => f.includesGuide) ?? db.food[0];
  const snackFood = db.food.find((f) => !f.includesGuide) ?? db.food[1];

  const today = new Date().toISOString().slice(0, 10);
  const durationDays = overrides.durationDays ?? 4;
  const nights = overrides.nights ?? Math.max(0, durationDays - 1);
  const participants = overrides.participants ?? 2;

  return {
    id: generateUid('trip'),
    customerName: '',
    tripDate: today,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    tripType: 'Private Trip',
    templateReferencePrice: null,
    participants,
    visitorOrigin: 'local',
    localParticipants: participants,
    foreignParticipants: 0,
    durationDays,
    nights,
    region: 'Banggai Kepulauan & Banggai Laut',
    selectedDestinations: [],
    autoSyncTransport: true,
    transports: [],
    hotelRegionId: defaultHotel?.id ?? 'hotel-paisu-pok',
    hotelNightlyRate: defaultHotel?.pricePerNight ?? 600000,
    roomsOverride: null,
    hotelNights: nights,
    guideHotelRate: guideHotel?.pricePerNight ?? db.guide.hotelPerNight,
    guideHotelNightsCoveredByFerry: 0,
    foodDays: durationDays,
    foodDailyRate: dailyFood?.price ?? 200000,
    snackQtyPerPerson: 1,
    snackRate: snackFood?.price ?? 50000,
    guideCount: 1,
    guideDays: durationDays,
    guideDailyRate: db.guide.dailyRate,
    droneMode: 'none',
    droneBatteryCount: 1,
    droneBatteryPrice: db.drone.batteryPrice,
    dronePilotDays: 0,
    dronePilotPrice: db.drone.pilotDayPrice,
    dronePilotGuideMode: 'replace_regular_guide',
    droneCustomCost: 0,
    extraCosts: [],
    marginMethod: config.marginMethod,
    marginPercent: config.defaultMarginPercent,
    roundingStep: config.roundingStep,
    manualSellingPrice: null,
    status: 'Draft',
    notes: '',
    ...overrides,
  };
}

export function applyTemplateToTrip(
  template: PackageTemplate,
  currentTrip: TripDraft,
  db: PriceDatabase
): TripDraft {
  const transports = syncTransportsFromDestinations(
    template.destinationIds,
    db,
    [],
    template.durationDays
  );
  return {
    ...currentTrip,
    tripType: template.tripType,
    templateId: template.id,
    templateReferencePrice: template.referencePrice,
    durationDays: template.durationDays,
    nights: template.nights,
    hotelNights: template.nights,
    foodDays: template.durationDays,
    guideDays: template.durationDays,
    region: template.region,
    selectedDestinations: [...template.destinationIds],
    transports,
    updatedAt: new Date().toISOString(),
  };
}

export function createSample4Day2PaxTrip(
  db: PriceDatabase,
  config: MarginConfig
): TripDraft {
  const destinations = [
    'piala-waterfall',
    'paisu-pok',
    'kawalu-bay',
    'paisu-batango',
    'mandel-beach',
    'pompon-beach',
    'poganda-beach',
  ];

  // Realistic 4D3N 2-pax itinerary transport mix:
  // Luwuk Area, Luwuk-Leme-Leme Public Ferry (PP / 2x), Leme-Leme-Salakan, Salakan-Tebing, Salakan-Mandel & Pompon
  const selectedTransportIds = [
    'land-luwuk-area',
    'ferry-luwuk-leme',
    'land-leme-salakan',
    'land-salakan-tebing',
    'land-salakan-mandel-pompon',
  ];

  const allDbItems = getAllTransportItems(db);
  const transports: TripTransportSelection[] = selectedTransportIds
    .map((id) => allDbItems.find((item) => item.id === id))
    .filter((item): item is TransportPriceItem => Boolean(item))
    .map((item) => ({
      uid: generateUid('tr'),
      sourceId: item.id,
      category: item.category,
      name: item.name,
      unitPrice: item.price ?? 0,
      unit: item.unit,
      quantity: item.id === 'ferry-luwuk-leme' ? 2 : 1,
      includesRoomAndGuide: Boolean(item.includesRoomAndGuide),
    }));

  return buildDefaultTripDraft(db, config, {
    id: 'sample-4d-2pax',
    customerName: 'Contoh Grup 2 Pax (4D3N Banggai Kepulauan)',
    tripDate: new Date().toISOString().slice(0, 10),
    tripType: 'Private Trip',
    participants: 2,
    visitorOrigin: 'local',
    localParticipants: 2,
    foreignParticipants: 0,
    durationDays: 4,
    nights: 3,
    hotelNights: 3,
    guideHotelNightsCoveredByFerry: 1,
    foodDays: 4,
    snackQtyPerPerson: 1,
    guideCount: 1,
    guideDays: 4,
    region: 'Luwuk & Banggai Kepulauan',
    selectedDestinations: destinations,
    autoSyncTransport: false,
    transports,
    droneMode: 'paisu_pok_bonus',
    droneBatteryCount: 1,
    dronePilotDays: 1,
    dronePilotGuideMode: 'replace_regular_guide',
    status: 'Quotation',
    notes: 'Contoh kalkulasi uji coba 2 peserta selama 4 hari 3 malam dengan Bonus Drone Paisu Pok.',
  });
}
