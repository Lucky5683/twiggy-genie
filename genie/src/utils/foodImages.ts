const CUISINE_IMAGES: Record<string, string> = {
  'South Indian':
    'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=600&q=80',
  'North Indian':
    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80',
  Biryani:
    'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
  Chinese:
    'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80',
  Desserts:
    'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80',
  Healthy:
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
  'Street Food':
    'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80',
  Seafood:
    'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=600&q=80',
}

// Dish-specific verified food photography mapped to the 46 base dish families in the dataset
const DISH_SPECIFIC_IMAGES: [RegExp, string][] = [
  [/chocolate brownie/i, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80'],
  [/gulab jamun/i, 'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=600&q=80'],
  [/rasmalai/i, 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80'],
  [/fruit custard/i, 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=600&q=80'],
  [/peanut chikki/i, 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?auto=format&fit=crop&w=600&q=80'],
  [/masala dosa/i, 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=600&q=80'],
  [/idli sambar|medu vada/i, 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&q=80'],
  [/rava upma|lemon rice|millet khichdi/i, 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=600&q=80'],
  [/veg thali/i, 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80'],
  [/biryani/i, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80'],
  [/jeera rice/i, 'https://images.unsplash.com/photo-1516714435131-44d6b64dc6a2?auto=format&fit=crop&w=600&q=80'],
  [/paneer butter masala|kadai paneer/i, 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80'],
  [/butter chicken|chettinad chicken|rogan josh/i, 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=80'],
  [/dal makhani/i, 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80'],
  [/aloo paratha|chole bhature/i, 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=600&q=80'],
  [/hakka noodles/i, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80'],
  [/fried rice/i, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80'],
  [/manchurian|chilli paneer|kung pao/i, 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=600&q=80'],
  [/prawn curry|crab masala/i, 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=600&q=80'],
  [/fish fry/i, 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=600&q=80'],
  [/pani puri|bhel puri|sprouts chaat/i, 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=600&q=80'],
  [/pav bhaji|vada pav|dabeli/i, 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=600&q=80'],
  [/kathi roll/i, 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80'],
  [/quinoa salad|paneer tikka salad|grilled chicken bowl/i, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80'],
]

export function getCategoryFallbackImage(label = 'Twiggy Genie'): string {
  const safeLabel = label.replace(/[<>&"']/g, '')
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#FAF8F5"/><circle cx="300" cy="175" r="64" fill="#FED7AA"/><text x="300" y="295" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="600" fill="#9A3412">${safeLabel}</text></svg>`,
    )
  )
}

export const FALLBACK_FOOD_IMAGE = getCategoryFallbackImage('Twiggy Genie')

export function getRestaurantImage(_id: string, cuisine: string): string {
  return CUISINE_IMAGES[cuisine] || CUISINE_IMAGES['North Indian']
}

export function getDishImage(_id: string, name: string, cuisine?: string | null): string {
  for (const [pattern, url] of DISH_SPECIFIC_IMAGES) {
    if (pattern.test(name)) return url
  }
  return (cuisine && CUISINE_IMAGES[cuisine]) || getCategoryFallbackImage(cuisine || 'Fresh Dish')
}
