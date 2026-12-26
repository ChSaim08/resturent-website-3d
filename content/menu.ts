export type Diet = "vegan" | "vegetarian";

export type Dish = {
  id: string;
  name: string;
  urdu: string;
  detail: string;
  /** Pakistani rupees, illustrative. */
  price: number;
  diet?: Diet;
};

export type MenuSection = { title: string; dishes: Dish[] };

export const menu: MenuSection[] = [
  {
    title: "First bites",
    dishes: [
      { id: "papdi-chaat", name: "Papdi chaat", urdu: "پاپڑی چاٹ", detail: "Crisp wafers, yoghurt, tamarind, pomegranate", price: 690, diet: "vegetarian" },
      { id: "masala-corn", name: "Masala corn", urdu: "مسالہ بھٹہ", detail: "Charred on the coals, lime, chilli", price: 550, diet: "vegan" },
      { id: "dahi-bhalla", name: "Dahi bhalla", urdu: "دہی بھلے", detail: "Soft lentil dumplings, cold yoghurt, tamarind", price: 750, diet: "vegetarian" },
    ],
  },
  {
    title: "From the coals",
    dishes: [
      { id: "tikka-boti", name: "Chicken tikka boti", urdu: "چکن تکہ بوٹی", detail: "Overnight in yoghurt, red chilli and lemon", price: 1650 },
      { id: "seekh-kebab", name: "Seekh kebab", urdu: "سیخ کباب", detail: "Hand-minced chicken, coriander seed, lemon", price: 1750 },
      { id: "lamb-chops", name: "Lamb chops", urdu: "چانپ", detail: "Black pepper, lemon", price: 3400 },
      { id: "paneer-tikka", name: "Paneer tikka", urdu: "پنیر تکہ", detail: "Charred peppers, mint", price: 1550, diet: "vegetarian" },
    ],
  },
  {
    title: "The karahi",
    dishes: [
      { id: "chicken-karahi", name: "Chicken karahi", urdu: "چکن کڑاہی", detail: "Tomato, ginger, green chilli", price: 2400 },
      { id: "mutton-karahi", name: "Mutton karahi", urdu: "مٹن کڑاہی", detail: "Slow and dark, black pepper", price: 3600 },
      { id: "chana-bhatura", name: "Chana with bhatura", urdu: "چنے بھٹورے", detail: "Spiced chickpeas, puffed fried bread", price: 1250, diet: "vegetarian" },
      { id: "daal-tadka", name: "Daal tadka", urdu: "دال تڑکا", detail: "Yellow lentils, garlic and cumin in oil, no ghee", price: 1150, diet: "vegan" },
    ],
  },
  {
    title: "Rice and bread",
    dishes: [
      { id: "biryani", name: "Chicken biryani", urdu: "چکن بریانی", detail: "Sealed pot, raita", price: 1450 },
      { id: "naan", name: "Naan", urdu: "نان", detail: "Straight from the tandoor", price: 220, diet: "vegetarian" },
      { id: "roti", name: "Tandoori roti", urdu: "تندوری روٹی", detail: "Whole wheat", price: 90, diet: "vegan" },
    ],
  },
  {
    title: "To finish",
    dishes: [
      { id: "gulab-jamun", name: "Gulab jamun", urdu: "گلاب جامن", detail: "Warm, cardamom syrup", price: 550, diet: "vegetarian" },
      { id: "kulfi", name: "Pistachio kulfi", urdu: "پستہ قلفی", detail: "Slow-reduced milk", price: 650, diet: "vegetarian" },
      { id: "chai", name: "Doodh patti chai", urdu: "دودھ پتی چائے", detail: "Boiled in milk, never rushed", price: 350, diet: "vegetarian" },
    ],
  },
];

const byId = new Map(menu.flatMap((section) => section.dishes).map((dish) => [dish.id, dish]));

export function dish(id: string): Dish {
  const found = byId.get(id);
  if (!found) throw new Error(`No dish called "${id}" in content/menu.ts`);
  return found;
}

export const rupees = (price: number) => `Rs\u00a0${price.toLocaleString("en-US")}`;
