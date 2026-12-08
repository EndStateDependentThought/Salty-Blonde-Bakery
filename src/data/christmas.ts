/** Christmas preorder menu and pickup instructions confirmed by the bakery on December 8, 2026. */
export const christmas2026 = {
  enabled: true,
  path: '/christmas-preorders/',
  requestPath: '/preorder/?holiday=christmas',
  orderType: 'Christmas 2026 pre-order',
  pickupDate: '2026-12-23',
  pickupDateLabel: 'Wednesday, December 23, 2026',
  pickupBy: '2:00 PM',
  pickupTimeMax: '14:00',
  // Promotion expires at the confirmed pickup deadline, not an earlier order cutoff.
  expiresAt: '2026-12-23T14:00:00-06:00',
  rolls: [
    { id: 'orange-cranberry', name: 'Orange Cranberry Cinnamon Roll', description: 'The Salty Blonde Favorite: orange and cranberry with cinnamon and orange-vanilla icing.' },
    { id: 'original', name: 'Original Cinnamon Roll', description: 'Our signature cinnamon roll.' },
    { id: 'caramel-pecan', name: 'Caramel Pecan Roll', description: 'Caramel and buttery pecans.' },
    { id: 'caramel-apple', name: 'Caramel Apple Cinnamon Roll', description: 'Tender spiced apples baked with brown sugar caramel.' },
    { id: 'sugar-cookie', name: 'Christmas Sugar Cookie Roll', description: 'Sugar cookie filling, cookie crumble, icing and festive sprinkles.' },
  ],
  cookies: [
    { id: 'chocolate-chip', name: 'Salted Brown Butter Chocolate Chip Cookie', description: 'Our classic chocolate chip cookie.' },
    { id: 'hyde-park', name: 'Hyde Park Cookie', description: 'Chocolate, homemade toffee and pretzel pieces.' },
    { id: 'gingerbread', name: 'Gingerbread Sugar Cookie', description: 'Gingerbread spices and a sugar coating.' },
    { id: 'nostalgia', name: 'Nostalgia Sugar Cookie', description: 'Sugar cookie with festive sprinkles.' },
    { id: 'blueberry', name: 'Blueberry Muffin Cookie', description: 'A blueberry favorite for the holiday cookie box.' },
  ],
} as const;

export function christmasIsOpen(now = Date.now()) {
  return christmas2026.enabled && now < Date.parse(christmas2026.expiresAt);
}
