/** Thanksgiving 2026 offer, transcribed from the bakery's published November flyer. */
export const thanksgiving2026 = {
  enabled: false,
  path: '/thanksgiving-preorders/',
  requestPath: '/preorder/?holiday=thanksgiving',
  pickupDate: '2026-11-25',
  pickupDateLabel: 'Wednesday, November 25, 2026',
  pickupBy: '2:00 PM',
  // Used only to retire promotional calls to action once pickup has passed.
  expiresAt: '2026-11-25T14:00:00-06:00',
  rolls: [
    { name: 'Original', price: 25, description: 'Our signature cinnamon rolls.' },
    { name: 'Caramel Pecan', price: 32, description: 'Rich caramel and buttery pecans.' },
    { name: 'Pumpkin', price: 32, description: 'Pumpkin and cozy fall spices.' },
    { name: 'Apple Pie', price: 32, description: 'Tender cinnamon-spiced apples.' },
    { name: 'Sweet Potato Casserole', price: 32, description: 'Roasted sweet potato, brown sugar, marshmallow icing, and homemade candied pecans.' },
  ],
  cookieFlavors: ['Chocolate Chip', 'Pumpkin Pie', 'Blueberry Muffin', 'Pecan Pie'],
  cookiePacks: [
    { count: 6, price: 23.50 },
    { count: 12, price: 47.00 },
  ],
} as const;
