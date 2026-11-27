/* Seed content for the two venues. Prices are in minor units (pence / paisa). */

export type SeedModGroup = {
  name: string;
  nameUr?: string;
  required?: boolean;
  min?: number;
  max?: number;
  options: { name: string; nameUr?: string; price?: number; default?: boolean }[];
};

export type SeedItem = {
  key: string;
  name: string;
  nameUr?: string;
  description: string;
  descriptionUr?: string;
  price: number;
  color: string;
  tags?: string[];
  allergens?: string[];
  station: string; // station key
  groups?: SeedModGroup[];
  soldOut?: boolean;
  popular?: number; // weight for history generation
};

export type SeedCategory = {
  name: string;
  nameUr?: string;
  schedule?: { days: number[]; start: string; end: string };
  available?: boolean;
  items: SeedItem[];
};

export type SeedVenue = {
  slug: string;
  name: string;
  tagline: string;
  city: string;
  address: string;
  phone: string;
  wifi: string;
  logoText: string;
  coverColor: string;
  region: "intl" | "pk";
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
  paymentMethods: ("card" | "counter" | "cash" | "wallet")[];
  languages: string[];
  loyaltyTarget: number;
  loyaltyMinOrder: number;
  loyaltyReward: string;
  slotCapacity: number;
  hours: { day: number; open: string; close: string }[];
  stations: { key: string; name: string; kind: string; printer: string; autoPrint: boolean }[];
  areas: { name: string; tables: { label: string; seats: number; shape?: "rect" | "round"; x: number; y: number; w?: number; h?: number }[] }[];
  categories: SeedCategory[];
  specials: { item: string; title: string; description: string; price: number; days: number[]; start: string; end: string; popup: boolean; limit?: number }[];
  owner: { name: string; email: string };
  managers: { name: string; email: string }[];
  staff: { name: string; role: string; pin: string }[];
  ordersPerDay: [number, number]; // min, max on a quiet weekday
};

const side: SeedModGroup = {
  name: "Choose your side",
  required: true,
  min: 1,
  max: 1,
  options: [
    { name: "Saffron rice", default: true },
    { name: "Skin-on fries" },
    { name: "Charred greens", price: 100 },
    { name: "Flatbread" },
  ],
};
const grillExtras: SeedModGroup = {
  name: "Extras",
  min: 0,
  max: 3,
  options: [
    { name: "Extra toum", price: 80 },
    { name: "Halloumi slice", price: 250 },
    { name: "Pickled chillies", price: 60 },
  ],
};
const doneness: SeedModGroup = {
  name: "How would you like it?",
  required: true,
  min: 1,
  max: 1,
  options: [{ name: "Medium", default: true }, { name: "Medium well" }, { name: "Well done" }],
};
const burgerExtras: SeedModGroup = {
  name: "Add to your burger",
  min: 0,
  max: 4,
  options: [
    { name: "Smoked bacon", price: 150 },
    { name: "Extra patty", price: 400 },
    { name: "Fried egg", price: 120 },
    { name: "Swap to gluten-free bun", price: 100 },
  ],
};
const heat: SeedModGroup = {
  name: "Spice level",
  required: true,
  min: 1,
  max: 1,
  options: [{ name: "Mild" }, { name: "Medium", default: true }, { name: "Hot" }],
};
const ice: SeedModGroup = {
  name: "Ice",
  min: 0,
  max: 1,
  options: [{ name: "Regular ice", default: true }, { name: "Less ice" }, { name: "No ice" }],
};
const coffeeMilk: SeedModGroup = {
  name: "Milk",
  min: 0,
  max: 1,
  options: [{ name: "Whole milk", default: true }, { name: "Oat milk", price: 40 }, { name: "Skimmed" }],
};
const cream: SeedModGroup = {
  name: "Serve with",
  min: 0,
  max: 1,
  options: [{ name: "Vanilla ice cream", price: 150 }, { name: "Clotted cream", price: 150 }],
};

export const LONDON: SeedVenue = {
  slug: "saffron-ember",
  name: "Saffron & Ember",
  tagline: "Modern grill",
  city: "London",
  address: "42 St John St, London EC1M 4AY",
  phone: "020 7946 0321",
  wifi: "SaffronGuest",
  logoText: "S&E",
  coverColor: "#7A3B26",
  region: "intl",
  currency: "GBP",
  locale: "en-GB",
  timezone: "Europe/London",
  taxName: "VAT",
  taxBp: 2000,
  pricesIncludeTax: true,
  serviceBp: 1250,
  serviceEnabled: true,
  tipsEnabled: true,
  tipOptions: [10, 15, 20],
  paymentMethods: ["card", "counter", "cash"],
  languages: ["en"],
  loyaltyTarget: 8,
  loyaltyMinOrder: 1500,
  loyaltyReward: "a free dessert",
  slotCapacity: 6,
  // Open around the clock so visitors in any timezone can try ordering. Owners change this in Hours.
  hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: "00:00", close: "23:59" })),
  stations: [
    { key: "grill", name: "Grill & kitchen", kind: "kitchen", printer: "Kitchen 80mm", autoPrint: false },
    { key: "bar", name: "Bar", kind: "bar", printer: "Bar 80mm", autoPrint: false },
    { key: "pastry", name: "Desserts", kind: "dessert", printer: "", autoPrint: false },
  ],
  areas: [
    {
      name: "Inside",
      tables: [
        { label: "T1", seats: 4, x: 24, y: 48 },
        { label: "T2", seats: 4, x: 140, y: 48 },
        { label: "T3", seats: 4, x: 256, y: 48 },
        { label: "T4", seats: 2, x: 372, y: 44, w: 80, h: 80, shape: "round" },
        { label: "T5", seats: 6, x: 24, y: 150, w: 150, h: 80 },
        { label: "T6", seats: 4, x: 196, y: 150, h: 80 },
        { label: "T7", seats: 4, x: 314, y: 150, h: 80 },
        { label: "T8", seats: 4, x: 24, y: 258 },
        { label: "T9", seats: 2, x: 140, y: 258 },
        { label: "T10", seats: 4, x: 256, y: 258 },
      ],
    },
    {
      name: "Patio",
      tables: [
        { label: "T11", seats: 2, x: 24, y: 46, w: 76, h: 76, shape: "round" },
        { label: "T12", seats: 4, x: 116, y: 46, w: 76, h: 76, shape: "round" },
        { label: "T13", seats: 4, x: 208, y: 46, w: 76, h: 76, shape: "round" },
        { label: "T14", seats: 2, x: 24, y: 138, w: 76, h: 76, shape: "round" },
        { label: "T15", seats: 4, x: 116, y: 138, w: 76, h: 76, shape: "round" },
        { label: "T16", seats: 6, x: 208, y: 138, w: 76, h: 76, shape: "round" },
      ],
    },
    {
      name: "Bar",
      tables: [
        { label: "B1", seats: 1, x: 24, y: 48, w: 66, h: 66 },
        { label: "B2", seats: 1, x: 104, y: 48, w: 66, h: 66 },
        { label: "B3", seats: 1, x: 184, y: 48, w: 66, h: 66 },
        { label: "B4", seats: 1, x: 264, y: 48, w: 66, h: 66 },
      ],
    },
  ],
  categories: [
    {
      name: "Small plates",
      items: [
        { key: "halloumi", name: "Charred halloumi, hot honey", description: "Pomegranate, mint, toasted sesame", price: 850, color: "#B7834E", tags: ["Veg"], allergens: ["Dairy", "Sesame"], station: "grill", popular: 7 },
        { key: "kofta", name: "Lamb kofta skewers", description: "Smoked yoghurt, pickled onion, flatbread", price: 900, color: "#6E3A28", tags: ["Spicy"], allergens: ["Dairy", "Gluten"], station: "grill", groups: [heat], popular: 10 },
        { key: "cauli", name: "Crispy cauliflower, tahini", description: "Sumac, parsley, lemon", price: 750, color: "#C9A27A", tags: ["Vegan"], allergens: ["Sesame"], station: "grill", popular: 6 },
        { key: "aubergine", name: "Smoked aubergine, flatbread", description: "Garlic, pomegranate molasses, walnuts", price: 700, color: "#5B3A4A", tags: ["Vegan"], allergens: ["Nuts", "Gluten"], station: "grill", popular: 4 },
        { key: "wings", name: "Chicken wings, saffron glaze", description: "Six wings, spring onion, lime", price: 800, color: "#A8602F", allergens: [], station: "grill", groups: [heat], popular: 7 },
        { key: "feta", name: "Whipped feta, chilli butter", description: "Warm pitta for dipping", price: 650, color: "#D9B38C", tags: ["Veg"], allergens: ["Dairy", "Gluten"], station: "grill", popular: 5 },
        { key: "prawns", name: "Grilled king prawns", description: "Garlic, chilli, lemon butter", price: 1200, color: "#C2603F", allergens: ["Shellfish", "Dairy"], station: "grill", popular: 4 },
      ],
    },
    {
      name: "From the grill",
      items: [
        { key: "chicken", name: "Saffron chicken thigh", description: "Charcoal-grilled, saffron yoghurt marinade, garlic toum", price: 1650, color: "#A8602F", tags: ["Gluten-free", "Halal"], allergens: ["Dairy", "Sesame"], station: "grill", groups: [side, grillExtras], popular: 9 },
        { key: "lamb", name: "Slow lamb shoulder", description: "Eight-hour lamb, pomegranate jus, charred greens", price: 2300, color: "#9C5B34", allergens: [], station: "grill", groups: [side], popular: 6 },
        { key: "ribeye", name: "Dry-aged ribeye, 300g", description: "Chimichurri, roast garlic", price: 3200, color: "#5A2C22", tags: ["Gluten-free"], allergens: [], station: "grill", groups: [doneness, side], popular: 4 },
        { key: "seabass", name: "Whole grilled sea bass", description: "Lemon, capers, herb oil", price: 2200, color: "#7B8A80", tags: ["Gluten-free"], allergens: ["Fish"], station: "grill", groups: [side], popular: 3 },
        { key: "shortrib", name: "Beef short rib", description: "Smoked chilli glaze, pickled shallot", price: 2400, color: "#4E2A20", allergens: [], station: "grill", groups: [side], popular: 4 },
        { key: "mixedgrill", name: "Mixed grill for two", description: "Lamb kofta, chicken thigh, short rib, two sides", price: 4600, color: "#7A3B26", allergens: ["Dairy"], station: "grill", popular: 3 },
        { key: "veggrill", name: "Grilled vegetable platter", description: "Peppers, courgette, halloumi, harissa", price: 1500, color: "#6F7B3C", tags: ["Veg"], allergens: ["Dairy"], station: "grill", groups: [side], popular: 3 },
      ],
    },
    {
      name: "Burgers",
      items: [
        { key: "emberburger", name: "Ember burger", description: "Aged beef, smoked cheddar, burnt onion mayo", price: 1500, color: "#8A4A2A", allergens: ["Dairy", "Gluten", "Egg"], station: "grill", groups: [doneness, burgerExtras], popular: 8 },
        { key: "chickenburger", name: "Fried chicken burger", description: "Buttermilk chicken, slaw, hot honey", price: 1400, color: "#B0753A", allergens: ["Dairy", "Gluten", "Egg"], station: "grill", groups: [burgerExtras], popular: 6 },
        { key: "lambburger", name: "Spiced lamb burger", description: "Feta, harissa mayo, rocket", price: 1550, color: "#6B3B2B", tags: ["Spicy"], allergens: ["Dairy", "Gluten", "Egg"], station: "grill", groups: [burgerExtras], popular: 4 },
        { key: "halloumiburger", name: "Halloumi burger", description: "Grilled halloumi, roasted peppers, aioli", price: 1350, color: "#C49A5E", tags: ["Veg"], allergens: ["Dairy", "Gluten", "Egg"], station: "grill", groups: [burgerExtras], popular: 4 },
      ],
    },
    {
      name: "Sides",
      items: [
        { key: "fries", name: "Skin-on fries", description: "Sea salt", price: 450, color: "#D6A24E", tags: ["Vegan"], allergens: [], station: "grill", popular: 8 },
        { key: "saffronrice", name: "Saffron rice", description: "Barberries, toasted almonds", price: 450, color: "#E0A93A", tags: ["Vegan"], allergens: ["Nuts"], station: "grill", popular: 4 },
        { key: "greens", name: "Charred greens", description: "Tenderstem, lemon, chilli", price: 500, color: "#4F6B3A", tags: ["Vegan", "Gluten-free"], allergens: [], station: "grill", popular: 4 },
        { key: "flatbread", name: "Garlic flatbread", description: "Za'atar butter", price: 400, color: "#C8A06A", tags: ["Veg"], allergens: ["Gluten", "Dairy"], station: "grill", popular: 5 },
        { key: "slaw", name: "Ember slaw", description: "Red cabbage, tahini dressing", price: 400, color: "#7A3C5C", tags: ["Vegan"], allergens: ["Sesame"], station: "grill", popular: 2 },
        { key: "salad", name: "Tomato and herb salad", description: "Red onion, sumac, olive oil", price: 450, color: "#B5432E", tags: ["Vegan", "Gluten-free"], allergens: [], station: "grill", popular: 2 },
      ],
    },
    {
      name: "Brunch",
      schedule: { days: [0, 6], start: "10:00", end: "14:00" },
      items: [
        { key: "shakshuka", name: "Shakshuka", description: "Baked eggs, spiced tomato, feta, sourdough", price: 1100, color: "#B23A24", tags: ["Veg"], allergens: ["Egg", "Dairy", "Gluten"], station: "grill", popular: 3 },
        { key: "turkisheggs", name: "Turkish eggs", description: "Poached eggs, garlic yoghurt, chilli butter", price: 1050, color: "#D9A65A", tags: ["Veg"], allergens: ["Egg", "Dairy", "Gluten"], station: "grill", popular: 2 },
        { key: "brunchburger", name: "Brunch burger", description: "Beef patty, fried egg, hash brown", price: 1450, color: "#8A4A2A", allergens: ["Egg", "Dairy", "Gluten"], station: "grill", popular: 2 },
        { key: "pancakes", name: "Buttermilk pancakes", description: "Berries, maple, whipped butter", price: 950, color: "#C58A4A", tags: ["Veg"], allergens: ["Egg", "Dairy", "Gluten"], station: "pastry", popular: 2 },
        { key: "avotoast", name: "Smashed avocado toast", description: "Dukkah, chilli, lime", price: 900, color: "#6C7A3A", tags: ["Vegan"], allergens: ["Nuts", "Gluten"], station: "grill", popular: 2 },
      ],
    },
    {
      name: "Desserts",
      items: [
        { key: "ricepudding", name: "Saffron rice pudding", description: "Pistachio, rose", price: 650, color: "#E3B85A", tags: ["Veg"], allergens: ["Dairy", "Nuts"], station: "pastry", popular: 4 },
        { key: "kunafa", name: "Pistachio kunafa", description: "Warm, with orange blossom syrup", price: 750, color: "#C57A2E", tags: ["Veg"], allergens: ["Dairy", "Nuts", "Gluten"], station: "pastry", popular: 4 },
        { key: "toffee", name: "Sticky toffee pudding", description: "Dates, toffee sauce", price: 700, color: "#6B3A22", tags: ["Veg"], allergens: ["Dairy", "Gluten", "Egg"], station: "pastry", groups: [cream], popular: 4 },
        { key: "chocolate", name: "Dark chocolate mousse", description: "Sea salt, olive oil", price: 650, color: "#3E2620", tags: ["Veg", "Gluten-free"], allergens: ["Dairy", "Egg"], station: "pastry", popular: 3 },
        { key: "sorbet", name: "Blood orange sorbet", description: "Two scoops", price: 500, color: "#C2413A", tags: ["Vegan", "Gluten-free"], allergens: [], station: "pastry", popular: 2 },
      ],
    },
    {
      name: "Drinks",
      items: [
        { key: "lemonade", name: "Mint lemonade", description: "Fresh mint, lemon, soda", price: 450, color: "#9CB35A", tags: ["Vegan"], allergens: [], station: "bar", groups: [ice], popular: 8 },
        { key: "ayran", name: "Salted ayran", description: "Chilled yoghurt drink", price: 400, color: "#D8D2C4", tags: ["Veg"], allergens: ["Dairy"], station: "bar", popular: 2 },
        { key: "applesoda", name: "Spiced apple soda", description: "Cinnamon, ginger", price: 480, color: "#B35A2E", tags: ["Vegan"], allergens: [], station: "bar", groups: [ice], popular: 3 },
        { key: "cola", name: "Cola", description: "330 ml", price: 350, color: "#3A1E18", tags: ["Vegan"], allergens: [], station: "bar", groups: [ice], popular: 5 },
        { key: "water", name: "Sparkling water", description: "750 ml bottle", price: 450, color: "#8AA5A8", tags: ["Vegan"], allergens: [], station: "bar", popular: 4 },
        { key: "flatwhite", name: "Flat white", description: "Double shot", price: 380, color: "#8A5A3A", tags: ["Veg"], allergens: ["Dairy"], station: "bar", groups: [coffeeMilk], popular: 4 },
        { key: "mintea", name: "Fresh mint tea", description: "Pot for one", price: 350, color: "#6C8A4A", tags: ["Vegan"], allergens: [], station: "bar", popular: 3 },
        { key: "martini", name: "Espresso martini", description: "Vodka, coffee liqueur, espresso", price: 1100, color: "#2E1C16", tags: ["18+"], allergens: [], station: "bar", popular: 4 },
        { key: "redwine", name: "House red, 175ml", description: "Montepulciano d'Abruzzo", price: 850, color: "#5E1F2A", tags: ["18+"], allergens: ["Sulphites"], station: "bar", popular: 4 },
      ],
    },
  ],
  specials: [
    { item: "lamb", title: "Slow lamb shoulder for one", description: "Eight-hour lamb, saffron rice, charred greens and pomegranate jus. Only 14 portions each day.", price: 1950, days: [1, 2, 3, 4, 5], start: "12:00", end: "15:00", popup: true, limit: 14 },
    { item: "ricepudding", title: "Saffron rice pudding", description: "Our dessert of the week, finished with pistachio and rose.", price: 550, days: [0, 1, 2, 3, 4, 5, 6], start: "12:00", end: "23:00", popup: false },
    { item: "mixedgrill", title: "Mixed grill for two", description: "Kofta, chicken thigh and short rib with two sides. Perfect for sharing.", price: 4200, days: [4, 5, 6], start: "17:00", end: "23:00", popup: true },
  ],
  owner: { name: "Marco Alvarez", email: "marco@saffronember.co.uk" },
  managers: [{ name: "Hannah Okafor", email: "hannah@saffronember.co.uk" }],
  staff: [
    { name: "Dev Raman", role: "kitchen", pin: "1111" },
    { name: "Lucia Costa", role: "kitchen", pin: "2222" },
    { name: "Tom Brennan", role: "bar", pin: "3333" },
    { name: "Aisha Noor", role: "floor", pin: "4444" },
    { name: "Jack Wilson", role: "floor", pin: "5555" },
  ],
  ordersPerDay: [40, 70],
};

const chaiSugar: SeedModGroup = {
  name: "Sugar",
  nameUr: "چینی",
  required: true,
  min: 1,
  max: 1,
  options: [
    { name: "Regular", nameUr: "عام", default: true },
    { name: "Less sugar", nameUr: "کم چینی" },
    { name: "No sugar", nameUr: "بغیر چینی" },
  ],
};
const chaiSize: SeedModGroup = {
  name: "Cup size",
  nameUr: "کپ کا سائز",
  required: true,
  min: 1,
  max: 1,
  options: [
    { name: "Regular", nameUr: "ریگولر", default: true },
    { name: "Large", nameUr: "بڑا", price: 6000 },
  ],
};
const parathaExtra: SeedModGroup = {
  name: "Extras",
  nameUr: "اضافی",
  min: 0,
  max: 2,
  options: [
    { name: "Extra egg", nameUr: "اضافی انڈا", price: 6000 },
    { name: "Extra yoghurt", nameUr: "اضافی دہی", price: 5000 },
  ],
};
const rollSpice: SeedModGroup = {
  name: "Spice level",
  nameUr: "مرچ",
  required: true,
  min: 1,
  max: 1,
  options: [
    { name: "Mild", nameUr: "کم" },
    { name: "Medium", nameUr: "درمیانی", default: true },
    { name: "Hot", nameUr: "تیز" },
  ],
};
const rollCheese: SeedModGroup = {
  name: "Add cheese",
  nameUr: "پنیر شامل کریں",
  min: 0,
  max: 1,
  options: [{ name: "Cheese slice", nameUr: "چیز سلائس", price: 8000 }],
};

const rs = (n: number) => n * 100;

export const KARACHI: SeedVenue = {
  slug: "chai-khana-social",
  name: "Chai Khana Social",
  tagline: "Cafe",
  city: "Karachi",
  address: "Block 2, Clifton, Karachi",
  phone: "021 3587 4410",
  wifi: "ChaiKhana-Guest",
  logoText: "CK",
  coverColor: "#8A5A2B",
  region: "pk",
  currency: "PKR",
  locale: "en-PK",
  timezone: "Asia/Karachi",
  taxName: "Sales tax",
  taxBp: 1500,
  pricesIncludeTax: false,
  serviceBp: 0,
  serviceEnabled: false,
  tipsEnabled: false,
  tipOptions: [5, 10],
  paymentMethods: ["counter", "cash", "wallet", "card"],
  languages: ["en", "ur"],
  loyaltyTarget: 10,
  loyaltyMinOrder: rs(500),
  loyaltyReward: "a free karak chai",
  slotCapacity: 8,
  hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open: "00:00", close: "23:59" })),
  stations: [
    { key: "kitchen", name: "Kitchen", kind: "kitchen", printer: "Kitchen 80mm", autoPrint: false },
    { key: "chai", name: "Chai counter", kind: "bar", printer: "Counter 80mm", autoPrint: false },
  ],
  areas: [
    {
      name: "Inside",
      tables: [
        { label: "1", seats: 4, x: 24, y: 48 },
        { label: "2", seats: 4, x: 140, y: 48 },
        { label: "3", seats: 2, x: 256, y: 48 },
        { label: "4", seats: 2, x: 372, y: 44, w: 80, h: 80, shape: "round" },
        { label: "5", seats: 6, x: 24, y: 150, w: 150, h: 80 },
        { label: "6", seats: 4, x: 196, y: 150, h: 80 },
        { label: "7", seats: 4, x: 314, y: 150, h: 80 },
        { label: "8", seats: 4, x: 24, y: 258 },
        { label: "9", seats: 2, x: 140, y: 258 },
        { label: "10", seats: 4, x: 256, y: 258 },
      ],
    },
    {
      name: "Rooftop",
      tables: [
        { label: "R1", seats: 4, x: 24, y: 46, w: 76, h: 76, shape: "round" },
        { label: "R2", seats: 4, x: 116, y: 46, w: 76, h: 76, shape: "round" },
        { label: "R3", seats: 4, x: 208, y: 46, w: 76, h: 76, shape: "round" },
        { label: "R4", seats: 2, x: 24, y: 138, w: 76, h: 76, shape: "round" },
        { label: "R5", seats: 6, x: 116, y: 138, w: 76, h: 76, shape: "round" },
        { label: "R6", seats: 4, x: 208, y: 138, w: 76, h: 76, shape: "round" },
      ],
    },
    {
      name: "Family hall",
      tables: [
        { label: "F1", seats: 6, x: 24, y: 48, w: 110, h: 70 },
        { label: "F2", seats: 6, x: 150, y: 48, w: 110, h: 70 },
        { label: "F3", seats: 8, x: 276, y: 48, w: 110, h: 70 },
        { label: "F4", seats: 8, x: 24, y: 130, w: 110, h: 70 },
      ],
    },
  ],
  categories: [
    {
      name: "Chai",
      nameUr: "چائے",
      items: [
        { key: "karak", name: "Karak chai", nameUr: "کڑک چائے", description: "Strong cardamom tea brewed with milk", descriptionUr: "الائچی والی تیز پتی، دودھ کے ساتھ", price: rs(180), color: "#B57A45", tags: ["Veg"], allergens: ["Dairy"], station: "chai", groups: [chaiSugar, chaiSize], popular: 10 },
        { key: "doodhpatti", name: "Doodh patti", nameUr: "دودھ پتی", description: "Tea leaves simmered in whole milk", descriptionUr: "خالص دودھ میں پکی ہوئی پتی", price: rs(220), color: "#C9A27A", tags: ["Veg"], allergens: ["Dairy"], station: "chai", groups: [chaiSugar, chaiSize], popular: 8 },
        { key: "kashmiri", name: "Kashmiri chai", nameUr: "کشمیری چائے", description: "Pink tea with pistachio and almond", descriptionUr: "پستے اور بادام کے ساتھ گلابی چائے", price: rs(350), color: "#C98A8A", tags: ["Veg"], allergens: ["Dairy", "Nuts"], station: "chai", groups: [chaiSugar], popular: 5 },
        { key: "gur", name: "Gur wali chai", nameUr: "گڑ والی چائے", description: "Sweetened with jaggery instead of sugar", descriptionUr: "چینی کی جگہ گڑ کے ساتھ", price: rs(240), color: "#8A5A2B", tags: ["Veg"], allergens: ["Dairy"], station: "chai", popular: 4 },
        { key: "greentea", name: "Green tea", nameUr: "سبز چائے", description: "Lemon and mint", descriptionUr: "لیموں اور پودینے کے ساتھ", price: rs(200), color: "#7A8A4A", tags: ["Vegan"], allergens: [], station: "chai", popular: 3 },
        { key: "chaipot", name: "Pot of chai for two", nameUr: "دو افراد کی چائے کی کیتلی", description: "Karak chai in a clay pot", descriptionUr: "مٹی کی کیتلی میں کڑک چائے", price: rs(450), color: "#9C5B34", tags: ["Veg"], allergens: ["Dairy"], station: "chai", groups: [chaiSugar], popular: 4 },
        { key: "coffee", name: "Whipped coffee", nameUr: "پھینٹی ہوئی کافی", description: "Instant coffee whipped with milk", descriptionUr: "دودھ کے ساتھ پھینٹی ہوئی کافی", price: rs(300), color: "#6B4A32", tags: ["Veg"], allergens: ["Dairy"], station: "chai", popular: 3 },
      ],
    },
    {
      name: "Breakfast",
      nameUr: "ناشتہ",
      items: [
        { key: "alooparatha", name: "Aloo paratha", nameUr: "آلو پراٹھا", description: "Desi ghee, with yoghurt and pickle", descriptionUr: "دیسی گھی، دہی اور اچار کے ساتھ", price: rs(280), color: "#C08A4E", tags: ["Veg"], allergens: ["Gluten", "Dairy"], station: "kitchen", groups: [parathaExtra], popular: 7 },
        { key: "halwapuri", name: "Halwa puri plate", nameUr: "حلوہ پوری", description: "Two puris, chana, suji halwa", descriptionUr: "دو پوریاں، چنے اور سوجی کا حلوہ", price: rs(450), color: "#D9A65A", tags: ["Veg"], allergens: ["Gluten", "Dairy"], station: "kitchen", popular: 6 },
        { key: "andaparatha", name: "Anda paratha", nameUr: "انڈا پراٹھا", description: "Paratha with fried egg", descriptionUr: "فرائی انڈے کے ساتھ پراٹھا", price: rs(320), color: "#D8B06A", allergens: ["Gluten", "Egg"], station: "kitchen", groups: [parathaExtra], popular: 5 },
        { key: "omelette", name: "Masala omelette and toast", nameUr: "آملیٹ اور ٹوسٹ", description: "Masala omelette, two toasts", descriptionUr: "مصالحے دار آملیٹ، دو ٹوسٹ", price: rs(380), color: "#E0B84A", allergens: ["Egg", "Gluten"], station: "kitchen", popular: 4 },
        { key: "chanachaat", name: "Chana chaat", nameUr: "چنا چاٹ", description: "Chickpeas, tamarind chutney, onion", descriptionUr: "چنے، املی کی چٹنی، پیاز", price: rs(250), color: "#A86A3A", tags: ["Vegan"], allergens: [], station: "kitchen", popular: 3 },
        { key: "nihari", name: "Nihari with naan", nameUr: "نہاری اور نان", description: "Slow-cooked beef nihari, two naans", descriptionUr: "آہستہ پکی بیف نہاری، دو نان", price: rs(750), color: "#7A3A22", tags: ["Spicy"], allergens: ["Gluten"], station: "kitchen", popular: 5 },
      ],
    },
    {
      name: "Bun kebab & sandwiches",
      nameUr: "بن کباب اور سینڈوچ",
      items: [
        { key: "bunkebab", name: "Bun kebab", nameUr: "بن کباب", description: "Shami kebab with egg, green chutney, onion", descriptionUr: "انڈے والا شامی کباب، ہری چٹنی، پیاز", price: rs(350), color: "#9C6A3A", tags: ["Spicy"], allergens: ["Egg", "Gluten"], station: "kitchen", groups: [rollSpice], popular: 9 },
        { key: "doublebun", name: "Double bun kebab", nameUr: "ڈبل بن کباب", description: "Two shami kebabs, extra egg", descriptionUr: "دو شامی کباب، اضافی انڈا", price: rs(520), color: "#8A5A30", tags: ["Spicy"], allergens: ["Egg", "Gluten"], station: "kitchen", groups: [rollSpice], popular: 5 },
        { key: "club", name: "Chicken club sandwich", nameUr: "چکن کلب سینڈوچ", description: "Grilled chicken, egg, fries on the side", descriptionUr: "گرل چکن، انڈا، فرائز کے ساتھ", price: rs(750), color: "#C49A5E", allergens: ["Egg", "Gluten"], station: "kitchen", popular: 6 },
        { key: "chutneysandwich", name: "Chutney sandwich", nameUr: "چٹنی سینڈوچ", description: "Mint chutney and cucumber", descriptionUr: "پودینے کی چٹنی اور کھیرا", price: rs(220), color: "#7A8A4A", tags: ["Veg"], allergens: ["Gluten", "Dairy"], station: "kitchen", popular: 2 },
        { key: "shawarma", name: "Chicken shawarma", nameUr: "چکن شوارما", description: "Garlic sauce, pickles", descriptionUr: "لہسن کی چٹنی، اچار", price: rs(450), color: "#B0753A", allergens: ["Gluten", "Egg"], station: "kitchen", popular: 6 },
        { key: "shamiburger", name: "Anda shami burger", nameUr: "انڈا شامی برگر", description: "Shami patty, fried egg, cabbage", descriptionUr: "شامی ٹکی، فرائی انڈا، بند گوبھی", price: rs(400), color: "#8A4A2A", allergens: ["Egg", "Gluten"], station: "kitchen", popular: 4 },
      ],
    },
    {
      name: "Paratha rolls",
      nameUr: "پراٹھا رول",
      items: [
        { key: "tikkaroll", name: "Chicken tikka roll", nameUr: "چکن تکہ رول", description: "Tikka, mint mayo, onion", descriptionUr: "تکہ، پودینے والی مایونیز، پیاز", price: rs(480), color: "#B2532E", tags: ["Spicy"], allergens: ["Gluten", "Egg"], station: "kitchen", groups: [rollSpice, rollCheese], popular: 8 },
        { key: "bihariroll", name: "Beef bihari roll", nameUr: "بیف بہاری رول", description: "Bihari boti, garlic chutney", descriptionUr: "بہاری بوٹی، لہسن کی چٹنی", price: rs(550), color: "#7A3A22", tags: ["Spicy"], allergens: ["Gluten"], station: "kitchen", groups: [rollSpice, rollCheese], popular: 6 },
        { key: "malairoll", name: "Malai boti roll", nameUr: "ملائی بوٹی رول", description: "Creamy chicken boti", descriptionUr: "کریمی چکن بوٹی", price: rs(580), color: "#D9C09A", allergens: ["Gluten", "Dairy"], station: "kitchen", groups: [rollCheese], popular: 5 },
        { key: "seekhroll", name: "Seekh kebab roll", nameUr: "سیخ کباب رول", description: "Beef seekh, imli chutney", descriptionUr: "بیف سیخ، املی کی چٹنی", price: rs(520), color: "#6B3B2B", tags: ["Spicy"], allergens: ["Gluten"], station: "kitchen", groups: [rollSpice], popular: 4 },
        { key: "paneerroll", name: "Paneer tikka roll", nameUr: "پنیر تکہ رول", description: "Grilled paneer, peppers", descriptionUr: "گرل پنیر، شملہ مرچ", price: rs(450), color: "#C9A45A", tags: ["Veg"], allergens: ["Gluten", "Dairy"], station: "kitchen", groups: [rollSpice], popular: 3 },
      ],
    },
    {
      name: "Snacks",
      nameUr: "اسنیکس",
      items: [
        { key: "samosa", name: "Samosa (2 pieces)", nameUr: "سموسے (دو)", description: "Potato and peas", descriptionUr: "آلو اور مٹر", price: rs(120), color: "#C8903E", tags: ["Vegan"], allergens: ["Gluten"], station: "kitchen", popular: 7 },
        { key: "pakora", name: "Aloo pakora", nameUr: "آلو پکوڑے", description: "With imli chutney", descriptionUr: "املی کی چٹنی کے ساتھ", price: rs(200), color: "#B8782E", tags: ["Vegan"], allergens: [], station: "kitchen", popular: 5 },
        { key: "masalafries", name: "Masala fries", nameUr: "مصالحہ فرائز", description: "Chaat masala, chilli", descriptionUr: "چاٹ مصالحہ، لال مرچ", price: rs(300), color: "#D6A24E", tags: ["Vegan", "Spicy"], allergens: [], station: "kitchen", popular: 6 },
        { key: "dahibaray", name: "Dahi baray", nameUr: "دہی بڑے", description: "Lentil dumplings in spiced yoghurt", descriptionUr: "مصالحے دار دہی میں دال کے بڑے", price: rs(280), color: "#E0D2B8", tags: ["Veg"], allergens: ["Dairy"], station: "kitchen", popular: 3 },
        { key: "kcwings", name: "Chicken wings", nameUr: "چکن ونگز", description: "Six pieces, BBQ sauce", descriptionUr: "چھ پیس، باربی کیو ساس", price: rs(650), color: "#A8602F", allergens: [], station: "kitchen", popular: 4 },
        { key: "fruitchaat", name: "Fruit chaat", nameUr: "فروٹ چاٹ", description: "Seasonal fruit, chaat masala", descriptionUr: "موسمی پھل، چاٹ مصالحہ", price: rs(300), color: "#C2603F", tags: ["Vegan"], allergens: [], station: "kitchen", popular: 2 },
      ],
    },
    {
      name: "Sweets",
      nameUr: "میٹھا",
      items: [
        { key: "gulabjamun", name: "Gulab jamun (2 pieces)", nameUr: "گلاب جامن (دو)", description: "Warm, in syrup", descriptionUr: "گرم، شیرے میں", price: rs(200), color: "#7A3A22", tags: ["Veg"], allergens: ["Dairy", "Gluten"], station: "kitchen", popular: 4 },
        { key: "kheer", name: "Kheer", nameUr: "کھیر", description: "Rice pudding with cardamom", descriptionUr: "الائچی والی چاول کی کھیر", price: rs(250), color: "#E8D8B0", tags: ["Veg"], allergens: ["Dairy", "Nuts"], station: "kitchen", popular: 3 },
        { key: "gajar", name: "Gajar halwa", nameUr: "گاجر کا حلوہ", description: "Carrot halwa with khoya", descriptionUr: "کھوئے کے ساتھ گاجر کا حلوہ", price: rs(350), color: "#C2532E", tags: ["Veg"], allergens: ["Dairy", "Nuts"], station: "kitchen", popular: 3 },
        { key: "falooda", name: "Rabri falooda", nameUr: "ربڑی فالودہ", description: "Vermicelli, rabri, basil seeds", descriptionUr: "سویاں، ربڑی، تخم ملنگا", price: rs(450), color: "#D98A9A", tags: ["Veg"], allergens: ["Dairy", "Gluten"], station: "chai", popular: 4 },
        { key: "kulfi", name: "Pistachio kulfi", nameUr: "پستے والی قلفی", description: "Frozen, on a stick", descriptionUr: "جمی ہوئی، ڈنڈی پر", price: rs(220), color: "#B8C08A", tags: ["Veg"], allergens: ["Dairy", "Nuts"], station: "chai", popular: 3 },
      ],
    },
    {
      name: "Cold drinks",
      nameUr: "ٹھنڈے مشروبات",
      items: [
        { key: "lassi", name: "Sweet lassi", nameUr: "میٹھی لسی", description: "Thick yoghurt lassi", descriptionUr: "گاڑھی دہی کی لسی", price: rs(280), color: "#E8E0CC", tags: ["Veg"], allergens: ["Dairy"], station: "chai", popular: 5 },
        { key: "mintmarg", name: "Mint margarita", nameUr: "منٹ مارگریٹا", description: "Mint, lime, soda", descriptionUr: "پودینہ، لیموں، سوڈا", price: rs(350), color: "#8AB35A", tags: ["Vegan"], allergens: [], station: "chai", popular: 6 },
        { key: "limesoda", name: "Fresh lime soda", nameUr: "لیموں سوڈا", description: "Sweet or salted", descriptionUr: "میٹھا یا نمکین", price: rs(220), color: "#C8D08A", tags: ["Vegan"], allergens: [], station: "chai", popular: 4 },
        { key: "coldcoffee", name: "Cold coffee", nameUr: "کولڈ کافی", description: "With a scoop of ice cream", descriptionUr: "آئس کریم کے ساتھ", price: rs(450), color: "#6B4A32", tags: ["Veg"], allergens: ["Dairy"], station: "chai", popular: 5 },
        { key: "water", name: "Mineral water", nameUr: "منرل واٹر", description: "500 ml", descriptionUr: "500 ملی لیٹر", price: rs(100), color: "#8AA5A8", tags: ["Vegan"], allergens: [], station: "chai", popular: 4 },
      ],
    },
  ],
  specials: [
    { item: "bunkebab", title: "Bun kebab + karak chai deal", description: "Our classic bun kebab with a regular karak chai.", price: rs(450), days: [0, 1, 2, 3, 4, 5, 6], start: "16:00", end: "23:59", popup: true },
    { item: "halwapuri", title: "Sunday halwa puri", description: "Fresh puris every Sunday morning, served till noon.", price: rs(400), days: [0], start: "08:00", end: "12:00", popup: true },
    { item: "kashmiri", title: "Winter special: Kashmiri chai", description: "Pink chai with crushed pistachio, only in winter.", price: rs(300), days: [0, 1, 2, 3, 4, 5, 6], start: "08:00", end: "23:59", popup: false },
  ],
  owner: { name: "Ayesha Siddiqui", email: "ayesha@chaikhanasocial.pk" },
  managers: [{ name: "Bilal Ahmed", email: "bilal@chaikhanasocial.pk" }],
  staff: [
    { name: "Imran Khan", role: "kitchen", pin: "1111" },
    { name: "Sana Malik", role: "bar", pin: "3333" },
    { name: "Usman Ali", role: "floor", pin: "4444" },
  ],
  ordersPerDay: [35, 60],
};

export const SEED_VENUES = [LONDON, KARACHI];
export const DEFAULT_PASSWORD = "tabletap2026";
