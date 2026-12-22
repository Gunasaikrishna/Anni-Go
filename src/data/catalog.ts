import { Product, Store } from '../types';

/**
 * SAMPLE DATA — replace with API responses:
 *   GET /stores?category=food&lat=..&lng=..   -> Store[]
 *   GET /stores/:id/products                     -> Product[]
 */

export const STORES: Store[] = [
  // ---------------- FOOD ----------------
  {
    id: 's1', vendorId: 'VEN1001', name: 'Spice Route Biryani', category: 'food',
    tags: ['Biryani', 'Hyderabadi', 'Mughlai'], rating: 4.5, ratingCount: 2300, etaMins: 28,
    distanceKm: 1.8, area: 'Madhapur', address: 'Plot 12, Ayyappa Society, Madhapur',
    emoji: '🍛', color: '#FDE8D7', offer: '20% OFF up to ₹80', isOpen: true, priceForTwo: 400,
  },
  {
    id: 's2', vendorId: 'VEN1004', name: 'Dosa Junction', category: 'food',
    tags: ['South Indian', 'Breakfast'], rating: 4.3, ratingCount: 1450, etaMins: 22,
    distanceKm: 1.2, area: 'Kondapur', address: 'Botanical Garden Rd, Kondapur',
    emoji: '🥞', color: '#FFF1C9', offer: 'Free delivery', isOpen: true, priceForTwo: 250, pureVeg: true,
  },
  {
    id: 's3', vendorId: 'VEN1005', name: 'Pizza Piazza', category: 'food',
    tags: ['Pizza', 'Italian', 'Fast Food'], rating: 4.1, ratingCount: 980, etaMins: 32,
    distanceKm: 2.6, area: 'Gachibowli', address: 'DLF Road, Gachibowli',
    emoji: '🍕', color: '#FDE2E1', offer: 'Buy 1 Get 1', isOpen: true, priceForTwo: 500,
  },
  {
    id: 's4', vendorId: 'VEN1006', name: 'Burger Barn', category: 'food',
    tags: ['Burgers', 'Shakes', 'American'], rating: 4.2, ratingCount: 760, etaMins: 25,
    distanceKm: 2.1, area: 'Hitech City', address: 'Cyber Towers Lane, Hitech City',
    emoji: '🍔', color: '#FCEBD5', offer: '₹100 OFF above ₹399', isOpen: true, priceForTwo: 350,
  },
  {
    id: 's5', vendorId: 'VEN1007', name: 'Chai & Chaat Co.', category: 'food',
    tags: ['Street Food', 'Tea', 'Snacks'], rating: 4.6, ratingCount: 3100, etaMins: 18,
    distanceKm: 0.9, area: 'Madhapur', address: 'Image Gardens Rd, Madhapur',
    emoji: '🫖', color: '#E8F3E2', isOpen: true, priceForTwo: 150, pureVeg: true,
  },
  {
    id: 's6', vendorId: 'VEN1008', name: 'Dragon Wok', category: 'food',
    tags: ['Chinese', 'Asian'], rating: 3.9, ratingCount: 410, etaMins: 35,
    distanceKm: 3.4, area: 'Kukatpally', address: 'KPHB Phase 3, Kukatpally',
    emoji: '🍜', color: '#FFE3D3', offer: '15% OFF', isOpen: false, priceForTwo: 450,
  },

  // ---------------- GROCERY ----------------
  {
    id: 'g1', vendorId: 'VEN1002', name: 'FreshMart Supermarket', category: 'grocery',
    tags: ['Fruits & Veg', 'Staples', 'Dairy'], rating: 4.4, ratingCount: 1800, etaMins: 15,
    distanceKm: 0.7, area: 'Madhapur', address: '100 Ft Road, Madhapur',
    emoji: '🛒', color: '#DFF3E6', offer: 'Flat ₹50 OFF on ₹499', isOpen: true,
  },
  {
    id: 'g2', vendorId: 'VEN1009', name: 'Green Basket Organics', category: 'grocery',
    tags: ['Organic', 'Fruits & Veg'], rating: 4.7, ratingCount: 620, etaMins: 20,
    distanceKm: 1.5, area: 'Kondapur', address: 'Raghavendra Colony, Kondapur',
    emoji: '🥬', color: '#E6F6DA', isOpen: true,
  },
  {
    id: 'g3', vendorId: 'VEN1010', name: 'Daily Needs Kirana', category: 'grocery',
    tags: ['Staples', 'Household', 'Snacks'], rating: 4.2, ratingCount: 940, etaMins: 12,
    distanceKm: 0.5, area: 'Madhapur', address: 'Kavuri Hills, Madhapur',
    emoji: '🏪', color: '#FFF2D9', offer: 'Free delivery', isOpen: true,
  },
  {
    id: 'g4', vendorId: 'VEN1011', name: 'Milk & More Dairy', category: 'grocery',
    tags: ['Dairy', 'Bakery'], rating: 4.5, ratingCount: 530, etaMins: 14,
    distanceKm: 1.1, area: 'Hitech City', address: 'Mindspace Rd, Hitech City',
    emoji: '🥛', color: '#EAF2FB', isOpen: true,
  },

  // ---------------- FASHION ----------------
  {
    id: 'f1', vendorId: 'VEN1003', name: 'Trendz Fashion Hub', category: 'fashion',
    tags: ['Men', 'Women', 'Casual'], rating: 4.3, ratingCount: 870, etaMins: 45,
    distanceKm: 2.2, area: 'Ameerpet', address: 'Main Road, Ameerpet',
    emoji: '👗', color: '#FBE4EF', offer: 'Upto 40% OFF', isOpen: true,
  },
  {
    id: 'f2', vendorId: 'VEN1012', name: 'Ethnic Threads', category: 'fashion',
    tags: ['Ethnic', 'Sarees', 'Kurtas'], rating: 4.6, ratingCount: 690, etaMins: 50,
    distanceKm: 3.1, area: 'Banjara Hills', address: 'Road No. 1, Banjara Hills',
    emoji: '🥻', color: '#FDE9DA', offer: 'Festive Sale 30% OFF', isOpen: true,
  },
  {
    id: 'f3', vendorId: 'VEN1013', name: 'Sole Street', category: 'fashion',
    tags: ['Footwear', 'Sneakers'], rating: 4.1, ratingCount: 410, etaMins: 40,
    distanceKm: 1.9, area: 'Jubilee Hills', address: 'Road No. 36, Jubilee Hills',
    emoji: '👟', color: '#E5EEFB', isOpen: true,
  },
  {
    id: 'f4', vendorId: 'VEN1014', name: 'Kids Kloset', category: 'fashion',
    tags: ['Kids', 'Toys'], rating: 4.4, ratingCount: 260, etaMins: 45,
    distanceKm: 2.7, area: 'Kondapur', address: 'Sarath City Mall, Kondapur',
    emoji: '🧸', color: '#FFF0D6', offer: 'Flat 25% OFF', isOpen: true,
  },
];

const P = (
  id: string, storeId: string, section: string, name: string, vendorPrice: number,
  emoji: string, extra: Partial<Product> = {},
): Product => ({ id, storeId, section, name, vendorPrice, emoji, inStock: true, ...extra });

export const PRODUCTS: Product[] = [
  // Spice Route Biryani
  P('p101', 's1', 'Biryani', 'Chicken Dum Biryani', 220, '🍗', { veg: false, bestseller: true, description: 'Slow-cooked basmati, tender chicken, salan & raita' }),
  P('p102', 's1', 'Biryani', 'Mutton Biryani', 320, '🍖', { veg: false, description: 'Hyderabadi style with succulent mutton pieces' }),
  P('p103', 's1', 'Biryani', 'Veg Dum Biryani', 170, '🥗', { veg: true, description: 'Fragrant rice with seasonal vegetables' }),
  P('p104', 's1', 'Biryani', 'Paneer Biryani', 190, '🧀', { veg: true, bestseller: true }),
  P('p105', 's1', 'Starters', 'Chicken 65', 180, '🍤', { veg: false, description: 'Crispy spicy fried chicken' }),
  P('p106', 's1', 'Starters', 'Apollo Fish', 240, '🐟', { veg: false }),
  P('p107', 's1', 'Desserts', 'Double Ka Meetha', 90, '🍮', { veg: true }),
  P('p108', 's1', 'Beverages', 'Lime Soda', 50, '🍋', { veg: true }),

  // Dosa Junction
  P('p201', 's2', 'Dosas', 'Masala Dosa', 80, '🥞', { veg: true, bestseller: true, description: 'Crisp dosa with potato masala, chutneys & sambar' }),
  P('p202', 's2', 'Dosas', 'Ghee Roast Dosa', 110, '🧈', { veg: true }),
  P('p203', 's2', 'Dosas', 'Onion Uttapam', 95, '🧅', { veg: true }),
  P('p204', 's2', 'Tiffins', 'Idli (3 pcs)', 60, '⚪', { veg: true, bestseller: true }),
  P('p205', 's2', 'Tiffins', 'Medu Vada (2 pcs)', 65, '🍩', { veg: true }),
  P('p206', 's2', 'Tiffins', 'Pongal', 85, '🍚', { veg: true }),
  P('p207', 's2', 'Beverages', 'Filter Coffee', 40, '☕', { veg: true }),

  // Pizza Piazza
  P('p301', 's3', 'Pizzas', 'Margherita', 199, '🍕', { veg: true, bestseller: true }),
  P('p302', 's3', 'Pizzas', 'Farmhouse', 289, '🫑', { veg: true }),
  P('p303', 's3', 'Pizzas', 'Chicken Tikka Pizza', 349, '🍗', { veg: false, bestseller: true }),
  P('p304', 's3', 'Sides', 'Garlic Bread', 119, '🥖', { veg: true }),
  P('p305', 's3', 'Sides', 'Pasta Alfredo', 229, '🍝', { veg: true }),
  P('p306', 's3', 'Desserts', 'Choco Lava Cake', 99, '🍫', { veg: true }),

  // Burger Barn
  P('p401', 's4', 'Burgers', 'Classic Veg Burger', 129, '🍔', { veg: true }),
  P('p402', 's4', 'Burgers', 'Crispy Chicken Burger', 169, '🍔', { veg: false, bestseller: true }),
  P('p403', 's4', 'Burgers', 'Double Patty Smash', 239, '🍔', { veg: false }),
  P('p404', 's4', 'Sides', 'Peri Peri Fries', 99, '🍟', { veg: true, bestseller: true }),
  P('p405', 's4', 'Shakes', 'Oreo Shake', 139, '🥤', { veg: true }),

  // Chai & Chaat
  P('p501', 's5', 'Chaat', 'Pani Puri', 50, '🫧', { veg: true, bestseller: true }),
  P('p502', 's5', 'Chaat', 'Samosa Chaat', 70, '🥟', { veg: true }),
  P('p503', 's5', 'Chaat', 'Dahi Puri', 65, '🥣', { veg: true }),
  P('p504', 's5', 'Chai', 'Irani Chai', 25, '🫖', { veg: true, bestseller: true }),
  P('p505', 's5', 'Chai', 'Osmania Biscuits (6)', 40, '🍪', { veg: true }),

  // Dragon Wok
  P('p601', 's6', 'Noodles', 'Hakka Noodles', 160, '🍜', { veg: true }),
  P('p602', 's6', 'Noodles', 'Chicken Schezwan Noodles', 190, '🍜', { veg: false }),
  P('p603', 's6', 'Starters', 'Veg Manchurian', 150, '🥦', { veg: true }),

  // FreshMart
  P('p701', 'g1', 'Fruits & Vegetables', 'Tomato', 32, '🍅', { unit: '1 kg', mrp: 40, bestseller: true }),
  P('p702', 'g1', 'Fruits & Vegetables', 'Onion', 38, '🧅', { unit: '1 kg', mrp: 45 }),
  P('p703', 'g1', 'Fruits & Vegetables', 'Banana Robusta', 55, '🍌', { unit: '1 dozen', mrp: 65 }),
  P('p704', 'g1', 'Fruits & Vegetables', 'Apple Shimla', 160, '🍎', { unit: '1 kg', mrp: 190 }),
  P('p705', 'g1', 'Dairy & Eggs', 'Toned Milk', 29, '🥛', { unit: '500 ml', mrp: 30, bestseller: true }),
  P('p706', 'g1', 'Dairy & Eggs', 'Farm Eggs', 84, '🥚', { unit: '12 pcs', mrp: 96 }),
  P('p707', 'g1', 'Dairy & Eggs', 'Paneer Fresh', 95, '🧀', { unit: '200 g', mrp: 110 }),
  P('p708', 'g1', 'Staples', 'Sona Masoori Rice', 299, '🍚', { unit: '5 kg', mrp: 350 }),
  P('p709', 'g1', 'Staples', 'Toor Dal', 165, '🫘', { unit: '1 kg', mrp: 190 }),
  P('p710', 'g1', 'Staples', 'Sunflower Oil', 155, '🫙', { unit: '1 L', mrp: 180 }),
  P('p711', 'g1', 'Snacks', 'Potato Chips', 20, '🥔', { unit: '52 g', mrp: 20 }),
  P('p712', 'g1', 'Household', 'Dishwash Liquid', 99, '🧴', { unit: '500 ml', mrp: 115, inStock: false }),

  // Green Basket
  P('p801', 'g2', 'Organic Veg', 'Organic Spinach', 35, '🥬', { unit: '250 g', mrp: 45 }),
  P('p802', 'g2', 'Organic Veg', 'Organic Carrot', 60, '🥕', { unit: '500 g', mrp: 70 }),
  P('p803', 'g2', 'Organic Fruits', 'Avocado', 149, '🥑', { unit: '2 pcs', mrp: 180 }),
  P('p804', 'g2', 'Organic Fruits', 'Pomegranate', 120, '🍎', { unit: '500 g', mrp: 140 }),
  P('p805', 'g2', 'Millets', 'Foxtail Millet', 110, '🌾', { unit: '1 kg', mrp: 130 }),

  // Daily Needs
  P('p901', 'g3', 'Staples', 'Wheat Atta', 245, '🌾', { unit: '5 kg', mrp: 280 }),
  P('p902', 'g3', 'Staples', 'Sugar', 48, '🧂', { unit: '1 kg', mrp: 52 }),
  P('p903', 'g3', 'Household', 'Detergent Powder', 120, '🧺', { unit: '1 kg', mrp: 135 }),
  P('p904', 'g3', 'Snacks', 'Namkeen Mixture', 45, '🥨', { unit: '200 g', mrp: 50 }),
  P('p905', 'g3', 'Beverages', 'Tea Powder', 140, '🍵', { unit: '500 g', mrp: 160 }),

  // Milk & More
  P('p1001', 'g4', 'Dairy', 'Full Cream Milk', 34, '🥛', { unit: '500 ml', mrp: 35 }),
  P('p1002', 'g4', 'Dairy', 'Curd', 45, '🥣', { unit: '400 g', mrp: 50 }),
  P('p1003', 'g4', 'Bakery', 'Brown Bread', 45, '🍞', { unit: '400 g', mrp: 50 }),
  P('p1004', 'g4', 'Bakery', 'Butter', 56, '🧈', { unit: '100 g', mrp: 58 }),

  // Trendz
  P('p1101', 'f1', 'Men', 'Cotton Casual Shirt', 699, '👔', { mrp: 1199, sizes: ['S', 'M', 'L', 'XL'], bestseller: true }),
  P('p1102', 'f1', 'Men', 'Slim Fit Jeans', 999, '👖', { mrp: 1799, sizes: ['30', '32', '34', '36'] }),
  P('p1103', 'f1', 'Women', 'Floral Summer Dress', 899, '👗', { mrp: 1499, sizes: ['XS', 'S', 'M', 'L'], bestseller: true }),
  P('p1104', 'f1', 'Women', 'Printed Top', 449, '👚', { mrp: 799, sizes: ['S', 'M', 'L'] }),
  P('p1105', 'f1', 'Accessories', 'Leather Belt', 349, '🪢', { mrp: 599 }),
  P('p1106', 'f1', 'Accessories', 'Sunglasses', 499, '🕶️', { mrp: 999 }),

  // Ethnic Threads
  P('p1201', 'f2', 'Sarees', 'Pochampally Silk Saree', 2499, '🥻', { mrp: 3999, bestseller: true }),
  P('p1202', 'f2', 'Sarees', 'Cotton Handloom Saree', 1199, '🥻', { mrp: 1799 }),
  P('p1203', 'f2', 'Kurtas', 'Men Festive Kurta', 899, '👘', { mrp: 1499, sizes: ['M', 'L', 'XL'] }),
  P('p1204', 'f2', 'Kurtas', 'Women Anarkali Kurti', 1099, '👗', { mrp: 1899, sizes: ['S', 'M', 'L', 'XL'] }),

  // Sole Street
  P('p1301', 'f3', 'Sneakers', 'Running Sneakers', 1499, '👟', { mrp: 2499, sizes: ['7', '8', '9', '10'], bestseller: true }),
  P('p1302', 'f3', 'Casual', 'Canvas Slip-ons', 799, '👞', { mrp: 1299, sizes: ['6', '7', '8', '9'] }),
  P('p1303', 'f3', 'Sandals', 'Comfort Sandals', 599, '🩴', { mrp: 899, sizes: ['6', '7', '8', '9', '10'] }),

  // Kids Kloset
  P('p1401', 'f4', 'Kids Wear', 'Dino T-Shirt', 349, '👕', { mrp: 499, sizes: ['2-3Y', '4-5Y', '6-7Y'] }),
  P('p1402', 'f4', 'Kids Wear', 'Party Frock', 799, '👗', { mrp: 1199, sizes: ['2-3Y', '4-5Y', '6-7Y'] }),
  P('p1403', 'f4', 'Toys', 'Teddy Bear', 499, '🧸', { mrp: 699 }),
];

export const CATEGORY_META = {
  food: { label: 'Food', subtitle: 'Restaurants near you', icon: 'silverware-fork-knife', emoji: '🍔', color: '#FDE8D7' },
  grocery: { label: 'Grocery', subtitle: 'Delivered in minutes', icon: 'basket-outline', emoji: '🥦', color: '#DFF3E6' },
  fashion: { label: 'Fashion', subtitle: 'Styles from local stores', icon: 'hanger', emoji: '👗', color: '#FBE4EF' },
} as const;

export const FOOD_CUISINES = [
  { key: 'Biryani', emoji: '🍛' },
  { key: 'Pizza', emoji: '🍕' },
  { key: 'Burgers', emoji: '🍔' },
  { key: 'South Indian', emoji: '🥞' },
  { key: 'Chinese', emoji: '🍜' },
  { key: 'Street Food', emoji: '🫖' },
];

export const GROCERY_SHELVES = [
  { key: 'Fruits & Veg', emoji: '🍎' },
  { key: 'Dairy', emoji: '🥛' },
  { key: 'Staples', emoji: '🌾' },
  { key: 'Snacks', emoji: '🥨' },
  { key: 'Household', emoji: '🧴' },
  { key: 'Organic', emoji: '🥬' },
];

export const FASHION_SEGMENTS = [
  { key: 'Men', emoji: '👔' },
  { key: 'Women', emoji: '👗' },
  { key: 'Ethnic', emoji: '🥻' },
  { key: 'Footwear', emoji: '👟' },
  { key: 'Kids', emoji: '🧸' },
];

export const BANNERS = [
  { id: 'b1', title: 'Flat 50% OFF', subtitle: 'on your first 3 food orders', emoji: '🎉', bg: '#0D4F3C', fg: '#FFFFFF', accent: '#FFB020' },
  { id: 'b2', title: 'Groceries in 15 min', subtitle: 'Fresh from shops near you', emoji: '🛵', bg: '#FFB020', fg: '#0D4F3C', accent: '#0D4F3C' },
  { id: 'b3', title: 'Festive Fashion', subtitle: 'Up to 40% OFF local brands', emoji: '🛍️', bg: '#7C3AED', fg: '#FFFFFF', accent: '#FFB020' },
];
