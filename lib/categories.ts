type Category = { id: string; label: string; words: string[] };

/** The words suggest a category while the description is being typed. */
export const CATEGORIES: Category[] = [
  {
    id: 'groceries',
    label: 'Groceries',
    words: [
      'grocery',
      'groceries',
      'vegetables',
      'sabzi',
      'fruits',
      'milk',
      'blinkit',
      'zepto',
      'instamart',
      'bigbasket',
      'dmart',
      'kirana',
    ],
  },
  {
    id: 'eating-out',
    label: 'Eating out',
    words: [
      'breakfast',
      'lunch',
      'dinner',
      'food',
      'restaurant',
      'cafe',
      'coffee',
      'chai',
      'tea',
      'snacks',
      'pizza',
      'biryani',
      'swiggy',
      'zomato',
      'maggi',
      'ice cream',
    ],
  },
  { id: 'drinks', label: 'Drinks', words: ['beer', 'drinks', 'alcohol', 'wine', 'whisky', 'bar', 'pub'] },
  { id: 'rent', label: 'Rent', words: ['rent', 'deposit', 'maintenance', 'society'] },
  {
    id: 'utilities',
    label: 'Electricity, water & gas',
    words: ['electricity', 'light bill', 'water', 'gas', 'cylinder', 'lpg'],
  },
  {
    id: 'internet',
    label: 'Internet & phone',
    words: ['wifi', 'wi-fi', 'internet', 'broadband', 'recharge', 'jio', 'airtel', 'sim'],
  },
  {
    id: 'household',
    label: 'Household supplies',
    words: ['cleaning', 'detergent', 'toiletries', 'soap', 'supplies'],
  },
  { id: 'help', label: 'House help', words: ['maid', 'cook', 'cleaner', 'laundry', 'dhobi'] },
  {
    id: 'furniture',
    label: 'Furniture & repairs',
    words: ['furniture', 'repair', 'plumber', 'electrician', 'mattress', 'fridge', 'ikea'],
  },
  { id: 'taxi', label: 'Taxi & auto', words: ['uber', 'ola', 'rapido', 'taxi', 'cab', 'auto', 'rickshaw'] },
  { id: 'fuel', label: 'Fuel', words: ['petrol', 'diesel', 'fuel', 'cng'] },
  {
    id: 'travel',
    label: 'Flights, trains & buses',
    words: ['flight', 'flights', 'train', 'bus', 'metro', 'ferry', 'tickets', 'irctc', 'indigo'],
  },
  {
    id: 'vehicle',
    label: 'Rentals, tolls & parking',
    words: ['parking', 'toll', 'fastag', 'scooty', 'scooter', 'bike', 'car rental', 'rental'],
  },
  {
    id: 'stay',
    label: 'Hotels & stays',
    words: ['hotel', 'hostel', 'airbnb', 'stay', 'villa', 'resort', 'homestay', 'room'],
  },
  {
    id: 'fun',
    label: 'Movies & activities',
    words: ['movie', 'movies', 'concert', 'entry', 'museum', 'trek', 'scuba', 'rafting', 'netflix', 'party'],
  },
  { id: 'sports', label: 'Sports', words: ['turf', 'cricket', 'football', 'badminton', 'gym', 'court'] },
  {
    id: 'shopping',
    label: 'Shopping',
    words: ['shopping', 'clothes', 'amazon', 'flipkart', 'myntra', 'souvenir'],
  },
  { id: 'health', label: 'Health', words: ['medicine', 'medicines', 'doctor', 'pharmacy', 'hospital'] },
  { id: 'gifts', label: 'Gifts', words: ['gift', 'gifts', 'birthday', 'cake', 'flowers', 'donation'] },
  { id: 'other', label: 'Other', words: [] },
];

export const CATEGORY_IDS = CATEGORIES.map((category) => category.id);

export function categoryLabel(id: string): string {
  return CATEGORIES.find((category) => category.id === id)?.label ?? 'Other';
}

export function suggestCategory(description: string): string | null {
  const text = ` ${description.toLowerCase().replaceAll(/[^a-z-]+/g, ' ')} `;
  return CATEGORIES.find((category) => category.words.some((word) => text.includes(` ${word} `)))?.id ?? null;
}
