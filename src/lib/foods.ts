// ALMAT reference food table.
// Values are per 100 g of the food as typically eaten (cooked where relevant).
// They are APPROXIMATE reference values compiled from typical USDA FoodData Central
// entries and East-African food-composition data (e.g. Tanzania Food Composition
// Tables, 2008). Mixed dishes vary a lot with recipe, oil and portion, so every value
// shown to users is labelled as an estimate. Replace / extend with a licensed
// database (see docs/ROADMAP.md) before relying on it clinically.

export type Nutrients = {
  kcal: number;
  protein: number; // g
  carbs: number; // g
  fat: number; // g
  satFat: number; // g
  fibre: number; // g
  sugar: number; // g
  sodium: number; // mg
};

export type Unit = "g" | "ml" | "piece" | "plate" | "bowl" | "cup" | "tbsp" | "handful";

export type Food = {
  id: string;
  name: string;
  sw?: string; // Kiswahili name
  region: "East Africa" | "International";
  per100: Nutrients;
  units: Partial<Record<Unit, number>>; // grams per one unit
  liquid?: boolean;
  tags?: string[];
  micros?: string; // notable vitamins/minerals (qualitative)
};

export const FOOD_SOURCE =
  "ALMAT reference table — approximate values based on USDA FDC & Tanzania Food Composition Tables";

const n = (
  kcal: number, protein: number, carbs: number, fat: number,
  satFat: number, fibre: number, sugar: number, sodium: number,
): Nutrients => ({ kcal, protein, carbs, fat, satFat, fibre, sugar, sodium });

export const FOODS: Food[] = [
  // ——— East African / Tanzanian ———
  { id: "ugali", name: "Ugali (maize)", sw: "Ugali", region: "East Africa", per100: n(112, 2.5, 24.5, 0.6, 0.1, 1.3, 0.3, 2), units: { plate: 350, piece: 120, handful: 60 }, tags: ["vegan"], micros: "Some B vitamins, iron (if fortified flour)" },
  { id: "wali", name: "Wali (boiled white rice)", sw: "Wali", region: "East Africa", per100: n(130, 2.7, 28.2, 0.3, 0.1, 0.4, 0.1, 1), units: { plate: 250, bowl: 200, cup: 160 }, tags: ["vegan"] },
  { id: "pilau", name: "Pilau (spiced rice with meat)", sw: "Pilau", region: "East Africa", per100: n(185, 5.5, 25, 6.8, 2, 0.9, 0.5, 320), units: { plate: 300, bowl: 220, cup: 170 } },
  { id: "chapati", name: "Chapati", sw: "Chapati", region: "East Africa", per100: n(305, 7.5, 45, 10.5, 2.5, 3, 1.5, 360), units: { piece: 80 }, tags: ["vegetarian"] },
  { id: "mandazi", name: "Mandazi", sw: "Maandazi", region: "East Africa", per100: n(380, 6, 48, 18, 5, 1.5, 11, 220), units: { piece: 45 }, tags: ["vegetarian"] },
  { id: "nyama-choma", name: "Nyama choma (grilled meat)", sw: "Nyama choma", region: "East Africa", per100: n(225, 27, 0, 13, 5.3, 0, 0, 320), units: { plate: 250, piece: 40, handful: 80 }, micros: "Iron, zinc, vitamin B12" },
  { id: "chips-mayai", name: "Chips mayai (fries omelette)", sw: "Chipsi mayai", region: "East Africa", per100: n(225, 7.5, 17, 14.5, 3, 1.6, 0.6, 260), units: { plate: 350 } },
  { id: "maharage", name: "Maharage (bean stew)", sw: "Maharage", region: "East Africa", per100: n(140, 7.2, 17, 5, 2.8, 6, 1, 280), units: { bowl: 250, cup: 200, tbsp: 15 }, tags: ["vegan"], micros: "Folate, iron, potassium" },
  { id: "matoke", name: "Matoke (green banana stew)", sw: "Ndizi za kupika", region: "East Africa", per100: n(110, 1.3, 25, 1.5, 0.5, 2, 3, 120), units: { plate: 300, bowl: 250 }, tags: ["vegan"], micros: "Potassium, vitamin B6" },
  { id: "mchicha", name: "Mchicha (amaranth greens)", sw: "Mchicha", region: "East Africa", per100: n(60, 3, 4.5, 3.5, 0.6, 2.5, 0.5, 90), units: { bowl: 150, cup: 120, handful: 40 }, tags: ["vegan"], micros: "Vitamin A, vitamin C, calcium, iron" },
  { id: "sukuma", name: "Sukuma wiki (collard greens)", sw: "Sukuma wiki", region: "East Africa", per100: n(55, 2.7, 5.5, 3, 0.5, 3, 0.5, 60), units: { bowl: 150, cup: 120 }, tags: ["vegan"], micros: "Vitamin K, vitamin A, calcium" },
  { id: "supu-nyama", name: "Beef soup (supu ya nyama)", sw: "Supu ya nyama", region: "East Africa", per100: n(70, 8, 2, 3.5, 1.4, 0.3, 0.5, 300), units: { bowl: 350, cup: 250 }, liquid: true },
  { id: "mishkaki", name: "Mishkaki (beef skewers)", sw: "Mishkaki", region: "East Africa", per100: n(205, 25, 3, 10, 4, 0.3, 1.5, 380), units: { piece: 70 } },
  { id: "ndizi-nyama", name: "Ndizi nyama (plantain & meat)", sw: "Ndizi nyama", region: "East Africa", per100: n(130, 7, 15, 5, 1.8, 1.5, 3, 210), units: { plate: 350, bowl: 280 } },
  { id: "wali-maharage", name: "Rice and beans", sw: "Wali maharage", region: "East Africa", per100: n(140, 5, 25, 2.5, 1, 3, 0.5, 150), units: { plate: 350, bowl: 250 }, tags: ["vegan"] },
  { id: "uji", name: "Uji (millet porridge, sweetened)", sw: "Uji", region: "East Africa", per100: n(75, 1.8, 15, 0.8, 0.2, 1, 6, 10), units: { cup: 250, bowl: 300 }, liquid: true, tags: ["vegetarian"] },
  { id: "chai", name: "Chai with milk & sugar", sw: "Chai ya maziwa", region: "East Africa", per100: n(50, 1.5, 7.5, 1.5, 1, 0, 7.5, 20), units: { cup: 250 }, liquid: true },
  { id: "samosa", name: "Samosa (beef)", sw: "Sambusa", region: "East Africa", per100: n(260, 9, 25, 14, 4, 2, 1.5, 420), units: { piece: 60 } },
  { id: "kachumbari", name: "Kachumbari (tomato-onion salad)", sw: "Kachumbari", region: "East Africa", per100: n(25, 1, 5, 0.2, 0, 1.4, 3, 150), units: { bowl: 120, tbsp: 15 }, tags: ["vegan"], micros: "Vitamin C" },
  { id: "cassava", name: "Cassava, boiled", sw: "Muhogo", region: "East Africa", per100: n(160, 1.4, 38, 0.3, 0.1, 1.8, 1.7, 14), units: { piece: 150, plate: 300 }, tags: ["vegan"] },
  { id: "sweet-potato", name: "Sweet potato, boiled", sw: "Viazi vitamu", region: "East Africa", per100: n(86, 1.6, 20, 0.1, 0, 3, 4.2, 36), units: { piece: 150 }, tags: ["vegan"], micros: "Vitamin A (orange varieties)" },
  { id: "tilapia", name: "Tilapia, grilled/fried", sw: "Samaki sato", region: "East Africa", per100: n(160, 26, 0, 6, 1.5, 0, 0, 80), units: { piece: 250, plate: 300 }, micros: "Vitamin B12, selenium" },
  { id: "dagaa", name: "Dagaa (small dried fish, cooked)", sw: "Dagaa", region: "East Africa", per100: n(220, 30, 2, 10, 3, 0, 0.5, 450), units: { bowl: 150, handful: 40 }, micros: "Calcium, omega-3" },
  { id: "mango", name: "Mango", sw: "Embe", region: "East Africa", per100: n(60, 0.8, 15, 0.4, 0.1, 1.6, 13.7, 1), units: { piece: 200, cup: 165 }, tags: ["vegan"], micros: "Vitamin C, vitamin A" },
  { id: "banana", name: "Banana (sweet)", sw: "Ndizi mbivu", region: "East Africa", per100: n(89, 1.1, 22.8, 0.3, 0.1, 2.6, 12.2, 1), units: { piece: 118 }, tags: ["vegan"], micros: "Potassium, vitamin B6" },
  { id: "pawpaw", name: "Pawpaw (papaya)", sw: "Papai", region: "East Africa", per100: n(43, 0.5, 10.8, 0.3, 0.1, 1.7, 7.8, 8), units: { cup: 145, piece: 300 }, tags: ["vegan"], micros: "Vitamin C" },
  { id: "pineapple", name: "Pineapple", sw: "Nanasi", region: "East Africa", per100: n(50, 0.5, 13.1, 0.1, 0, 1.4, 9.9, 1), units: { cup: 165 }, tags: ["vegan"] },
  { id: "watermelon", name: "Watermelon", sw: "Tikiti maji", region: "East Africa", per100: n(30, 0.6, 7.6, 0.2, 0, 0.4, 6.2, 1), units: { cup: 152, piece: 280 }, tags: ["vegan"] },
  { id: "avocado", name: "Avocado", sw: "Parachichi", region: "East Africa", per100: n(160, 2, 8.5, 14.7, 2.1, 6.7, 0.7, 7), units: { piece: 150 }, tags: ["vegan"], micros: "Potassium, folate, vitamin E" },
  { id: "orange", name: "Orange", sw: "Chungwa", region: "East Africa", per100: n(47, 0.9, 11.8, 0.1, 0, 2.4, 9.4, 0), units: { piece: 130 }, tags: ["vegan"], micros: "Vitamin C" },
  // ——— International ———
  { id: "egg", name: "Egg, boiled", region: "International", per100: n(155, 12.6, 1.1, 10.6, 3.3, 0, 1.1, 124), units: { piece: 50 }, tags: ["vegetarian"] },
  { id: "chicken-breast", name: "Chicken breast, cooked", region: "International", per100: n(165, 31, 0, 3.6, 1, 0, 0, 74), units: { piece: 170, plate: 200 } },
  { id: "white-bread", name: "White bread", region: "International", per100: n(265, 9, 49, 3.2, 0.7, 2.7, 5, 490), units: { piece: 30 }, tags: ["vegan"] },
  { id: "oats", name: "Oatmeal, cooked with water", region: "International", per100: n(71, 2.5, 12, 1.5, 0.3, 1.7, 0.3, 4), units: { bowl: 240, cup: 240 }, tags: ["vegan"] },
  { id: "peanuts", name: "Peanuts, roasted", sw: "Karanga", region: "International", per100: n(585, 24, 21, 49.7, 6.9, 8, 4.2, 6), units: { handful: 30, tbsp: 9 }, tags: ["vegan"] },
  { id: "yogurt", name: "Plain yogurt", region: "International", per100: n(61, 3.5, 4.7, 3.3, 2.1, 0, 4.7, 46), units: { cup: 245 }, tags: ["vegetarian"] },
  { id: "milk", name: "Milk, whole", sw: "Maziwa", region: "International", per100: n(61, 3.2, 4.8, 3.3, 1.9, 0, 5, 43), units: { cup: 250 }, liquid: true, tags: ["vegetarian"] },
  { id: "pasta", name: "Pasta, cooked", region: "International", per100: n(158, 5.8, 31, 0.9, 0.2, 1.8, 0.6, 1), units: { plate: 250, cup: 140 }, tags: ["vegan"] },
  { id: "lentils", name: "Lentils, cooked", region: "International", per100: n(116, 9, 20, 0.4, 0.1, 7.9, 1.8, 2), units: { cup: 200, bowl: 250 }, tags: ["vegan"] },
  { id: "tofu", name: "Tofu, firm", region: "International", per100: n(144, 15.7, 2.8, 8.7, 1.3, 2.3, 0.6, 14), units: { piece: 85 }, tags: ["vegan"] },
  { id: "apple", name: "Apple", region: "International", per100: n(52, 0.3, 13.8, 0.2, 0, 2.4, 10.4, 1), units: { piece: 180 }, tags: ["vegan"] },
  { id: "potato-fries", name: "French fries", region: "International", per100: n(312, 3.4, 41, 15, 2.3, 3.8, 0.3, 210), units: { plate: 150 }, tags: ["vegan"] },
  { id: "beef-burger", name: "Beef burger with bun", region: "International", per100: n(254, 13, 24, 11.5, 4.5, 1.3, 4.5, 420), units: { piece: 220 } },
  { id: "pizza", name: "Pizza, cheese", region: "International", per100: n(266, 11, 33, 10, 4.5, 2.3, 3.6, 600), units: { piece: 110 } },
  { id: "salad", name: "Green salad (no dressing)", region: "International", per100: n(17, 1.2, 3.3, 0.2, 0, 1.8, 1.5, 25), units: { bowl: 150 }, tags: ["vegan"] },
  { id: "olive-oil", name: "Cooking oil", region: "International", per100: n(884, 0, 0, 100, 14, 0, 0, 0), units: { tbsp: 13.5 }, liquid: true, tags: ["vegan"] },
  { id: "sugar", name: "Sugar", region: "International", per100: n(387, 0, 100, 0, 0, 0, 100, 0), units: { tbsp: 12.5 }, tags: ["vegan"] },
  { id: "soda", name: "Cola soft drink", region: "International", per100: n(42, 0, 10.6, 0, 0, 0, 10.6, 4), units: { cup: 250, piece: 330 }, liquid: true, tags: ["vegan"] },
  { id: "orange-juice", name: "Orange juice", region: "International", per100: n(45, 0.7, 10.4, 0.2, 0, 0.2, 8.4, 1), units: { cup: 250 }, liquid: true, tags: ["vegan"] },
  { id: "coffee-black", name: "Black coffee", region: "International", per100: n(1, 0.1, 0, 0, 0, 0, 0, 2), units: { cup: 240 }, liquid: true, tags: ["vegan"] },
];

export const UNIT_LABEL: Record<Unit, string> = {
  g: "g", ml: "ml", piece: "piece", plate: "plate", bowl: "bowl", cup: "cup", tbsp: "tbsp", handful: "handful",
};

export function findFood(id: string): Food | undefined {
  return FOODS.find((f) => f.id === id);
}

export function searchFoods(q: string): Food[] {
  const s = q.trim().toLowerCase();
  if (!s) return FOODS.slice(0, 12);
  return FOODS.filter(
    (f) => f.name.toLowerCase().includes(s) || (f.sw ?? "").toLowerCase().includes(s) || f.id.includes(s),
  );
}
