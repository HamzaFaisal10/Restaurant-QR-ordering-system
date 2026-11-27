import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * Money is stored as integer minor units (pence, cents, paisa).
 * Percentages are stored as basis points (12.5% = 1250).
 */

export type PaymentMethod = "card" | "counter" | "cash" | "wallet";
export type OrderingStatus = "open" | "paused" | "closed";
export type CategorySchedule = { days: number[]; start: string; end: string } | null;

export const venues = pgTable("venues", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  city: text("city").notNull().default(""),
  address: text("address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  wifi: text("wifi").notNull().default(""),
  logoText: text("logo_text").notNull().default(""),
  coverColor: text("cover_color").notNull().default("#7A3B26"),
  coverPhoto: text("cover_photo"),
  region: text("region").notNull().default("intl"), // intl | pk
  currency: text("currency").notNull().default("GBP"),
  locale: text("locale").notNull().default("en-GB"),
  timezone: text("timezone").notNull().default("Europe/London"),
  taxName: text("tax_name").notNull().default("VAT"),
  taxBp: integer("tax_bp").notNull().default(2000),
  pricesIncludeTax: boolean("prices_include_tax").notNull().default(true),
  serviceBp: integer("service_bp").notNull().default(0),
  serviceEnabled: boolean("service_enabled").notNull().default(false),
  tipsEnabled: boolean("tips_enabled").notNull().default(true),
  tipOptions: jsonb("tip_options").$type<number[]>().notNull().default([10, 15, 20]),
  paymentMethods: jsonb("payment_methods").$type<PaymentMethod[]>().notNull().default(["card", "counter"]),
  languages: jsonb("languages").$type<string[]>().notNull().default(["en"]),
  orderingStatus: text("ordering_status").$type<OrderingStatus>().notNull().default("open"),
  statusMessage: text("status_message").notNull().default(""),
  statusRequiresAck: boolean("status_requires_ack").notNull().default(false),
  busyOn: boolean("busy_on").notNull().default(false),
  busyEtaMin: integer("busy_eta_min").notNull().default(25),
  busyStationId: text("busy_station_id"),
  busySince: timestamp("busy_since", { withTimezone: true }),
  pickupEnabled: boolean("pickup_enabled").notNull().default(true),
  slotCapacity: integer("slot_capacity").notNull().default(6),
  loyaltyEnabled: boolean("loyalty_enabled").notNull().default(true),
  loyaltyTarget: integer("loyalty_target").notNull().default(8),
  loyaltyMinOrder: integer("loyalty_min_order").notNull().default(1500),
  loyaltyReward: text("loyalty_reward").notNull().default("a free dessert"),
  plan: text("plan").notNull().default("growth"),
  orderSeq: integer("order_seq").notNull().default(1000),
  pickupSeq: integer("pickup_seq").notNull().default(20),
  historyThrough: timestamp("history_through", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const accounts = pgTable("accounts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const venueMembers = pgTable(
  "venue_members",
  {
    accountId: text("account_id").notNull(),
    venueId: text("venue_id").notNull(),
    role: text("role").notNull().default("owner"), // owner | manager
  },
  (t) => [primaryKey({ columns: [t.accountId, t.venueId] })]
);

export const staff = pgTable(
  "staff",
  {
    id: text("id").primaryKey(),
    venueId: text("venue_id").notNull(),
    name: text("name").notNull(),
    role: text("role").notNull(), // kitchen | bar | floor | manager | owner
    email: text("email"),
    pinHash: text("pin_hash"),
    lastActiveAt: timestamp("last_active_at", { withTimezone: true }),
    lastStation: text("last_station"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("staff_venue_idx").on(t.venueId)]
);

export const openingHours = pgTable(
  "opening_hours",
  {
    venueId: text("venue_id").notNull(),
    day: integer("day").notNull(), // 0 = Sunday
    open: text("open").notNull(),
    close: text("close").notNull(),
    closed: boolean("closed").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.venueId, t.day] })]
);

export const specialDays = pgTable("special_days", {
  id: text("id").primaryKey(),
  venueId: text("venue_id").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  label: text("label").notNull(),
  closed: boolean("closed").notNull().default(true),
});

export const areas = pgTable("areas", {
  id: text("id").primaryKey(),
  venueId: text("venue_id").notNull(),
  name: text("name").notNull(),
  isOpen: boolean("is_open").notNull().default(true),
  closedMessage: text("closed_message").notNull().default(""),
  sort: integer("sort").notNull().default(0),
});

export const tables = pgTable(
  "tables",
  {
    id: text("id").primaryKey(),
    venueId: text("venue_id").notNull(),
    areaId: text("area_id").notNull(),
    label: text("label").notNull(),
    seats: integer("seats").notNull().default(4),
    qrToken: text("qr_token").notNull(),
    x: integer("x").notNull().default(0),
    y: integer("y").notNull().default(0),
    w: integer("w").notNull().default(96),
    h: integer("h").notNull().default(72),
    shape: text("shape").notNull().default("rect"), // rect | round
    sort: integer("sort").notNull().default(0),
  },
  (t) => [uniqueIndex("tables_token_idx").on(t.qrToken), index("tables_venue_idx").on(t.venueId)]
);

export const stations = pgTable("stations", {
  id: text("id").primaryKey(),
  venueId: text("venue_id").notNull(),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("kitchen"), // kitchen | bar | dessert
  printerName: text("printer_name").notNull().default(""),
  autoPrint: boolean("auto_print").notNull().default(false),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  sort: integer("sort").notNull().default(0),
});

export const categories = pgTable(
  "categories",
  {
    id: text("id").primaryKey(),
    venueId: text("venue_id").notNull(),
    name: text("name").notNull(),
    nameUr: text("name_ur"),
    sort: integer("sort").notNull().default(0),
    isAvailable: boolean("is_available").notNull().default(true),
    schedule: jsonb("schedule").$type<CategorySchedule>(),
  },
  (t) => [index("categories_venue_idx").on(t.venueId)]
);

export const items = pgTable(
  "items",
  {
    id: text("id").primaryKey(),
    venueId: text("venue_id").notNull(),
    categoryId: text("category_id").notNull(),
    name: text("name").notNull(),
    nameUr: text("name_ur"),
    description: text("description").notNull().default(""),
    descriptionUr: text("description_ur"),
    price: integer("price").notNull(),
    photo: text("photo"),
    photoColor: text("photo_color").notNull().default("#B7834E"),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    allergens: jsonb("allergens").$type<string[]>().notNull().default([]),
    isAvailable: boolean("is_available").notNull().default(true),
    stationId: text("station_id"),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("items_venue_idx").on(t.venueId), index("items_category_idx").on(t.categoryId)]
);

export const modifierGroups = pgTable(
  "modifier_groups",
  {
    id: text("id").primaryKey(),
    itemId: text("item_id").notNull(),
    name: text("name").notNull(),
    nameUr: text("name_ur"),
    required: boolean("required").notNull().default(false),
    minSelect: integer("min_select").notNull().default(0),
    maxSelect: integer("max_select").notNull().default(1),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("modgroups_item_idx").on(t.itemId)]
);

export const modifiers = pgTable(
  "modifiers",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id").notNull(),
    name: text("name").notNull(),
    nameUr: text("name_ur"),
    priceDelta: integer("price_delta").notNull().default(0),
    isDefault: boolean("is_default").notNull().default(false),
    isAvailable: boolean("is_available").notNull().default(true),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("modifiers_group_idx").on(t.groupId)]
);

export const specials = pgTable("specials", {
  id: text("id").primaryKey(),
  venueId: text("venue_id").notNull(),
  itemId: text("item_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  specialPrice: integer("special_price").notNull(),
  days: jsonb("days").$type<number[]>().notNull().default([0, 1, 2, 3, 4, 5, 6]),
  startTime: text("start_time").notNull().default("00:00"),
  endTime: text("end_time").notNull().default("23:59"),
  popup: boolean("popup").notNull().default(true),
  dailyLimit: integer("daily_limit"),
  isActive: boolean("is_active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export type OrderLineModifier = { name: string; priceDelta: number };

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    venueId: text("venue_id").notNull(),
    code: text("code").notNull(),
    type: text("type").notNull(), // table | pickup
    tableId: text("table_id"),
    pickupAt: timestamp("pickup_at", { withTimezone: true }),
    customerName: text("customer_name"),
    phone: text("phone"),
    email: text("email"),
    note: text("note"),
    status: text("status").notNull().default("placed"), // placed | accepted | preparing | ready | served | collected | cancelled
    subtotal: integer("subtotal").notNull(),
    service: integer("service").notNull().default(0),
    tax: integer("tax").notNull().default(0),
    tip: integer("tip").notNull().default(0),
    total: integer("total").notNull(),
    paymentMethod: text("payment_method").notNull(),
    paymentStatus: text("payment_status").notNull().default("unpaid"), // unpaid | paid | refunded | partially_refunded
    cardBrand: text("card_brand"),
    cardLast4: text("card_last4"),
    refundedAmount: integer("refunded_amount").notNull().default(0),
    guestToken: text("guest_token").notNull(),
    stampAwarded: boolean("stamp_awarded").notNull().default(false),
    isSeed: boolean("is_seed").notNull().default(false),
    seedOffsetMin: integer("seed_offset_min"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    readyAt: timestamp("ready_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("orders_venue_created_idx").on(t.venueId, t.createdAt),
    index("orders_venue_status_idx").on(t.venueId, t.status),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").notNull(),
    venueId: text("venue_id").notNull(),
    itemId: text("item_id"),
    name: text("name").notNull(),
    qty: integer("qty").notNull(),
    unitPrice: integer("unit_price").notNull(),
    modifiers: jsonb("modifiers").$type<OrderLineModifier[]>().notNull().default([]),
    notes: text("notes"),
    stationId: text("station_id"),
    stationStatus: text("station_status").notNull().default("new"), // new | preparing | ready | served
    startedAt: timestamp("started_at", { withTimezone: true }),
    readyAt: timestamp("ready_at", { withTimezone: true }),
    bumpedAt: timestamp("bumped_at", { withTimezone: true }),
  },
  (t) => [index("order_items_order_idx").on(t.orderId), index("order_items_venue_idx").on(t.venueId)]
);

export const assistRequests = pgTable(
  "assist_requests",
  {
    id: text("id").primaryKey(),
    venueId: text("venue_id").notNull(),
    tableId: text("table_id").notNull(),
    type: text("type").notNull(), // waiter | bill
    reason: text("reason"),
    status: text("status").notNull().default("open"), // open | ack | done
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("assist_venue_idx").on(t.venueId, t.status)]
);

export const loyaltyCards = pgTable(
  "loyalty_cards",
  {
    venueId: text("venue_id").notNull(),
    phone: text("phone").notNull(),
    stamps: integer("stamps").notNull().default(0),
    redeemed: integer("redeemed").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.venueId, t.phone] })]
);

export const refunds = pgTable("refunds", {
  id: text("id").primaryKey(),
  orderId: text("order_id").notNull(),
  venueId: text("venue_id").notNull(),
  amount: integer("amount").notNull(),
  reason: text("reason").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Venue = typeof venues.$inferSelect;
export type Item = typeof items.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type ModifierGroup = typeof modifierGroups.$inferSelect;
export type Modifier = typeof modifiers.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Station = typeof stations.$inferSelect;
export type Area = typeof areas.$inferSelect;
export type Table = typeof tables.$inferSelect;
export type Special = typeof specials.$inferSelect;
