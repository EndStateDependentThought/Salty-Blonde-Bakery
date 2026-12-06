/** December 6, 2026 Uber Eats menu snapshot. Direct holiday prices and pickup slots are not yet confirmed. */
export const christmas2026 = {
  enabled: true,
  path: '/christmas-preorders/',
  requestPath: '/preorder/?holiday=christmas',
  orderType: 'Christmas 2026 pre-order',
  // Website promotion sunset only; NOT a promised pickup date or ordering deadline.
  expiresAt: '2026-12-26T00:00:00-06:00',
  rolls: [
    { name: 'Christmas Sugar Cookie Roll', description: 'Vanilla-almond sugar cookie filling, cookie crumble, icing and festive sprinkles.', allergens: 'Contains wheat, milk, egg and almond.' },
    { name: 'The Salty Blonde Favorite', description: 'Orange-scented brown sugar, cinnamon, orange-soaked cranberries and orange-vanilla icing.', allergens: 'Contains wheat, milk and egg.' },
    { name: 'Caramel Apple Cinnamon Roll', description: 'Tender spiced apples baked with brown sugar caramel.', allergens: 'Contains wheat, milk and egg.' },
    { name: 'Apple Pie Crumble Roll', description: 'Cinnamon-spiced apples, brown sugar crumble and vanilla glaze.', allergens: 'Contains wheat, milk and egg.' },
  ],
  cookies: [
    { name: 'Nostalgia Sugar Cookie', description: 'Vanilla bean sugar cookie with festive sprinkles and a tender center.', allergens: 'Contains wheat, milk and egg.' },
    { name: 'Gingerbread Sugar Cookie', description: 'Molasses, ginger, cinnamon and cloves, finished with a sugar coating.', allergens: 'Contains wheat, milk and egg.' },
    { name: 'Brown Butter Pecan Pie Cookie', description: 'Brown butter cookie with a sticky toasted-pecan pie topping.', allergens: 'Contains wheat, milk, egg and pecans.' },
    { name: 'Brown Butter Brown Sugar Cookie', description: 'Caramelized brown butter and brown sugar with a touch of flaky salt.', allergens: 'Contains wheat, milk and egg.' },
  ],
} as const;

export function christmasIsOpen(now = Date.now()) {
  return christmas2026.enabled && now < Date.parse(christmas2026.expiresAt);
}
