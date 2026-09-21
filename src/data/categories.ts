import { CategoryItem } from '../types';

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'all', label: 'All Feeds' },
  { id: 'foodies', label: 'Shopping & Foodies' },
  { id: 'shops', label: 'Let Shops' },
  { id: 'property', label: 'Rent Homes' },
  { id: 'barbers', label: 'Barbers & Stylists' },
  { id: 'services', label: 'Services' },
  { id: 'solutions', label: 'Solutions' },
];

/**
 * Normalizes and matches or creates a category
 */
export function resolveCategory(
  input: string,
  existingCategories: CategoryItem[]
): { categoryId: string; category: CategoryItem; updatedCategories: CategoryItem[]; isNew: boolean } {
  const trimmed = input.trim();
  const fallbackCat = existingCategories.find((c) => c.id === 'foodies') || existingCategories.find((c) => c.id === 'shops') || existingCategories[0];
  if (!trimmed) {
    return { categoryId: fallbackCat.id, category: fallbackCat, updatedCategories: existingCategories, isNew: false };
  }

  const lowerInput = trimmed.toLowerCase();

  // 1. Check direct match on ID or Label
  const directMatch = existingCategories.find(
    (c) => c.id.toLowerCase() === lowerInput || c.label.toLowerCase() === lowerInput
  );
  if (directMatch) {
    return { categoryId: directMatch.id, category: directMatch, updatedCategories: existingCategories, isNew: false };
  }

  // 2. Check partial/stem match (e.g., "barber" -> "barbers", "food" -> "foodies")
  const aliasMap: Record<string, string> = {
    food: 'foodies',
    foodies: 'foodies',
    foodstuff: 'foodies',
    foodstuffs: 'foodies',
    eatable: 'foodies',
    eatables: 'foodies',
    grocery: 'foodies',
    groceries: 'foodies',
    snack: 'foodies',
    snacks: 'foodies',
    shopping: 'foodies',
    consumable: 'foodies',
    consumables: 'foodies',
    drinks: 'foodies',
    catering: 'foodies',
    bakery: 'foodies',
    fruits: 'foodies',
    fruit: 'foodies',
    market: 'foodies',
    barber: 'barbers',
    barbershop: 'barbers',
    hair: 'barbers',
    haircut: 'barbers',
    stylist: 'barbers',
    shop: 'shops',
    store: 'shops',
    retail: 'shops',
    apartment: 'property',
    house: 'property',
    flat: 'property',
    home: 'property',
    rent: 'property',
    realestate: 'property',
    service: 'services',
    solution: 'solutions',
    tool: 'solutions',
    equipment: 'solutions',
  };

  if (aliasMap[lowerInput]) {
    const targetId = aliasMap[lowerInput];
    const exists = existingCategories.find((c) => c.id === targetId);
    if (exists) {
      return { categoryId: targetId, category: exists, updatedCategories: existingCategories, isNew: false };
    }
  }

  // Also check if existing label contains input or vice-versa
  const substringMatch = existingCategories.find(
    (c) => c.id !== 'all' && (c.label.toLowerCase().includes(lowerInput) || lowerInput.includes(c.label.toLowerCase()))
  );
  if (substringMatch) {
    return { categoryId: substringMatch.id, category: substringMatch, updatedCategories: existingCategories, isNew: false };
  }

  // 3. It is genuinely new! Generate a clean unique ID and capitalized label
  const cleanId = `cat-${trimmed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || Date.now()}`;

  // Capitalize each word nicely
  const capitalizedLabel = trimmed
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

  const newCategory: CategoryItem = {
    id: cleanId,
    label: capitalizedLabel,
    isCustom: true,
  };

  return {
    categoryId: cleanId,
    category: newCategory,
    updatedCategories: [...existingCategories, newCategory],
    isNew: true,
  };
}
