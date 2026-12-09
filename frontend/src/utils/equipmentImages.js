/**
 * Equipment Image Resolver & Fallback Manager
 * Provides crisp, authentic product photography for all hardware.
 */

export const HARDWARE_IMAGE_MAP = {
  // Verified real hardware photos
  'PHN-001': '/equipment/PHN-001.jpg', // Apple iPhone 15 Pro (Black Titanium back & cameras)
  'PHN-002': '/equipment/PHN-002.jpg', // Samsung Galaxy S24 Ultra (Titanium Frame & S-Pen)
  'PHN-003': '/equipment/PHN-003.jpg', // Google Pixel 8 (Camera visor & glass back)
  'PHN-004': '/equipment/PHN-004.jpg', // OnePlus 12 (Emerald Green / Black camera dial)
  'PHN-005': '/equipment/PHN-005.jpg', // Xiaomi Redmi Note 13 Pro (200MP Triple Camera)
  'PHN-006': '/equipment/PHN-006.jpg', // Apple iPhone 15 Pro Max (Natural Titanium 5x Telephoto)
  'PHN-007': '/equipment/PHN-007.jpg', // Apple iPad Pro 12.9 M2 (Liquid Retina XDR Display)
};

export const CATEGORY_FALLBACK_IMAGES = {
  laptop: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
  smartphone: '/equipment/PHN-001.jpg',
  headphones: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
  camera: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
  gaming: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=800&q=80',
  projector: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80',
  audio: 'https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=800&q=80',
};

export function getEquipmentImage(item) {
  if (!item) return CATEGORY_FALLBACK_IMAGES.laptop;

  // Direct ID match from verified hardware map
  const itemId = item.id || '';
  if (HARDWARE_IMAGE_MAP[itemId]) {
    return HARDWARE_IMAGE_MAP[itemId];
  }

  // Name match for smartphones
  const name = (item.name || item.item_name || '').toLowerCase();
  if (name.includes('iphone 15 pro max') || name.includes('15 pro max')) {
    return '/equipment/PHN-006.jpg';
  }
  if (name.includes('iphone 15 pro') || name.includes('15 pro')) {
    return '/equipment/PHN-001.jpg';
  }
  if (name.includes('s24 ultra') || name.includes('galaxy s24')) {
    return '/equipment/PHN-002.jpg';
  }
  if (name.includes('pixel 8')) {
    return '/equipment/PHN-003.jpg';
  }
  if (name.includes('oneplus 12')) {
    return '/equipment/PHN-004.jpg';
  }
  if (name.includes('redmi note 13') || name.includes('redmi')) {
    return '/equipment/PHN-005.jpg';
  }
  if (name.includes('ipad pro')) {
    return '/equipment/PHN-007.jpg';
  }

  // Prevent any residual bad Unsplash image for iPhone 15 Pro Max
  if (item.image && typeof item.image === 'string' && item.image.includes('photo-1696446701796-da61225697cc')) {
    return '/equipment/PHN-006.jpg';
  }

  if (item.image && typeof item.image === 'string' && item.image.trim()) {
    return item.image;
  }

  const cat = (item.category || '').toLowerCase();
  return CATEGORY_FALLBACK_IMAGES[cat] || CATEGORY_FALLBACK_IMAGES.laptop;
}

export function handleImageFallback(e, category = 'laptop') {
  const cat = (category || '').toLowerCase();
  const fallback = CATEGORY_FALLBACK_IMAGES[cat] || CATEGORY_FALLBACK_IMAGES.laptop;
  if (e.target.src !== fallback) {
    e.target.src = fallback;
  }
}
