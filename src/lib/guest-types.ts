export type GuestModifier = { id: string; name: string; nameUr: string | null; priceDelta: number; isDefault: boolean; isAvailable: boolean };
export type GuestGroup = {
  id: string;
  name: string;
  nameUr: string | null;
  required: boolean;
  min: number;
  max: number;
  options: GuestModifier[];
};
export type GuestItem = {
  id: string;
  categoryId: string;
  name: string;
  nameUr: string | null;
  description: string;
  descriptionUr: string | null;
  price: number;
  basePrice: number;
  photo: string | null;
  photoColor: string;
  tags: string[];
  allergens: string[];
  available: boolean;
  groups: GuestGroup[];
  specialId: string | null;
};
export type GuestCategory = { id: string; name: string; nameUr: string | null; scheduleLabel: string | null };
export type GuestSpecial = {
  id: string;
  itemId: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number;
  popup: boolean;
  untilLabel: string;
  whenLabel: string;
  left: number | null;
  photo: string | null;
  photoColor: string;
};

export type GuestVenue = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  address: string;
  wifi: string;
  logoText: string;
  coverColor: string;
  coverPhoto: string | null;
  region: string;
  currency: string;
  locale: string;
  timezone: string;
  taxName: string;
  taxBp: number;
  pricesIncludeTax: boolean;
  serviceBp: number;
  serviceEnabled: boolean;
  tipsEnabled: boolean;
  tipOptions: number[];
  paymentMethods: string[];
  languages: string[];
  loyaltyEnabled: boolean;
  loyaltyTarget: number;
  loyaltyReward: string;
  loyaltyMinOrder: number;
  pickupEnabled: boolean;
};

export type GuestContext =
  | { mode: "table"; tableToken: string; tableLabel: string; areaName: string; areaOpen: boolean; areaMessage: string }
  | { mode: "pickup" };

export type GuestStatus = {
  ordering: "open" | "paused" | "closed";
  message: string;
  requiresAck: boolean;
  openLabel: string;
  openNow: boolean;
  busy: { on: boolean; etaMin: number; stationName: string | null };
};

export type GuestPayload = {
  venue: GuestVenue;
  categories: GuestCategory[];
  items: GuestItem[];
  specials: GuestSpecial[];
  status: GuestStatus;
  context: GuestContext;
  serverTime: string;
};

export type CartLine = {
  key: string;
  itemId: string;
  name: string;
  nameUr: string | null;
  qty: number;
  unitPrice: number;
  modifierIds: string[];
  modifierNames: string[];
  notes: string;
};
