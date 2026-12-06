import { christmas2026, christmasIsOpen } from './christmas';

export const seasonalFeature = {
  active: christmasIsOpen(),
  eyebrow: 'Christmas at Salty Blonde',
  title: 'A little Christmas magic.',
  description: 'Sugar cookie crumble, orange and cranberry, warm gingerbread and festive sprinkles. Our Christmas bakes are made from scratch in Hyde Park, Austin — for holiday mornings, cookie boxes and sharing with your favorite people.',
  note: 'Seasonal flavors rotate. Request your preferred items and pickup date; the bakery will confirm availability, pricing and timing.',
  items: [
    { name: christmas2026.rolls[0].name, kind: 'Christmas cinnamon roll', imageId: 'christmasSugarCookieRoll' },
    { name: christmas2026.rolls[1].name, kind: 'Orange + cranberry roll', imageId: 'saltyBlondeFavorite' },
    { name: christmas2026.cookies[0].name, kind: 'Christmas sugar cookie', imageId: 'nostalgiaSugarCookie' },
    { name: christmas2026.cookies[1].name, kind: 'Gingerbread cookie', imageId: 'gingerbreadSugarCookie' },
  ],
} as const;
