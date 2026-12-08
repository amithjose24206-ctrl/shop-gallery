/**
 * Product Catalog & Pricing Utilities
 * ====================================
 * Defines the store inventory for the Virtual Shopping Gallery across two aisles:
 *   1. "Audio & Wearables"     (rackIndex: 0)
 *   2. "Smart Home & Accessories" (rackIndex: 1)
 *
 * Each rack has 3 shelf levels (shelfLevel: 0 = bottom, 1 = middle, 2 = top),
 * with horizontal positions specified by `offsetX` relative to the rack center.
 */

/**
 * Currency formatter configured for US Dollars (USD).
 * @type {Intl.NumberFormat}
 */
const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/**
 * Formats a numeric price into a USD currency string (e.g., 89.99 -> "$89.99").
 *
 * @param {number} amount - The price value in USD.
 * @returns {string} The formatted currency string.
 */
export function formatPrice(amount) {
  return usdFormatter.format(amount);
}

/**
 * @typedef {Object} RackPlacement
 * @property {number} rackIndex - Index of the display rack (0 = Audio & Wearables, 1 = Smart Home & Accessories).
 * @property {number} shelfLevel - Vertical shelf tier (0 = bottom, 1 = middle, 2 = top).
 * @property {number} offsetX - Horizontal offset along the shelf in world units.
 */

/**
 * @typedef {Object} Product
 * @property {string} id - Unique product identifier (e.g., 'p1').
 * @property {string} name - Display name of the product.
 * @property {string} category - Aisle / category name.
 * @property {string} description - Concise, informative product description.
 * @property {number} price - Unit price in USD.
 * @property {string} modelPath - Relative path to the .glb 3D model under public/.
 * @property {string} thumbnail - Relative path to the product thumbnail image under public/.
 * @property {RackPlacement} rackPlacement - Coordinates for placing the item on a 3-tier shelf.
 * @property {number} fallbackColor - Hexadecimal color used for placeholder geometry if the .glb asset is absent.
 */

/**
 * Store product catalog (6 tech & lifestyle items across 2 aisles).
 * @type {Product[]}
 */
export const products = [
  // =========================================================================
  // Aisle 1: Audio & Wearables (rackIndex: 0)
  // =========================================================================
  {
    id: 'p1',
    name: 'Wireless Headphones',
    category: 'Audio & Wearables',
    description:
      'Over-ear active noise-canceling headphones with 40-hour battery life, plush memory-foam earcups, and spatial audio support.',
    price: 89.99,
    modelPath: 'assets/models/headphones.glb',
    thumbnail: 'assets/textures/headphones_thumb.png',
    rackPlacement: { rackIndex: 0, shelfLevel: 2, offsetX: -0.9 },
    fallbackColor: 0x2c3e50,
  },
  {
    id: 'p2',
    name: 'Smart Watch',
    category: 'Audio & Wearables',
    description:
      'AMOLED fitness and health smartwatch featuring continuous heart-rate tracking, built-in GPS, and 7-day battery endurance.',
    price: 129.5,
    modelPath: 'assets/models/smartwatch.glb',
    thumbnail: 'assets/textures/smartwatch_thumb.png',
    rackPlacement: { rackIndex: 0, shelfLevel: 1, offsetX: 0.0 },
    fallbackColor: 0x1abc9c,
  },
  {
    id: 'p3',
    name: 'Studio Earbuds Pro',
    category: 'Audio & Wearables',
    description:
      'True wireless in-ear monitors with adaptive transparency mode, dual-driver acoustics, and a pocket-sized wireless charging case.',
    price: 64.99,
    modelPath: 'assets/models/earbuds.glb',
    thumbnail: 'assets/textures/earbuds_thumb.png',
    rackPlacement: { rackIndex: 0, shelfLevel: 0, offsetX: 0.9 },
    fallbackColor: 0x34495e,
  },

  // =========================================================================
  // Aisle 2: Smart Home & Accessories (rackIndex: 1)
  // =========================================================================
  {
    id: 'p4',
    name: 'Smart Ambient Speaker',
    category: 'Smart Home & Accessories',
    description:
      '360-degree room-filling smart speaker with far-field voice assistant, woven acoustic fabric, and multi-room Wi-Fi sync.',
    price: 99.0,
    modelPath: 'assets/models/speaker.glb',
    thumbnail: 'assets/textures/speaker_thumb.png',
    rackPlacement: { rackIndex: 1, shelfLevel: 2, offsetX: -0.9 },
    fallbackColor: 0x7f8c8d,
  },
  {
    id: 'p5',
    name: 'Minimalist Desk Lamp',
    category: 'Smart Home & Accessories',
    description:
      'Dimmable LED architectural desk lamp with stepless color-temperature tuning (2700K–6500K) and an integrated Qi charging base.',
    price: 54.99,
    modelPath: 'assets/models/desk_lamp.glb',
    thumbnail: 'assets/textures/desk_lamp_thumb.png',
    rackPlacement: { rackIndex: 1, shelfLevel: 1, offsetX: 0.0 },
    fallbackColor: 0xe67e22,
  },
  {
    id: 'p6',
    name: 'MagSafe Power Dock',
    category: 'Smart Home & Accessories',
    description:
      '3-in-1 anodized aluminum magnetic charging stand delivering fast 15W wireless power for phone, watch, and earbuds simultaneously.',
    price: 74.5,
    modelPath: 'assets/models/power_dock.glb',
    thumbnail: 'assets/textures/power_dock_thumb.png',
    rackPlacement: { rackIndex: 1, shelfLevel: 0, offsetX: 0.9 },
    fallbackColor: 0x2980b9,
  },
];
