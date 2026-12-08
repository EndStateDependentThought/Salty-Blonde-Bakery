import { christmas2026, christmasIsOpen } from './christmas';

export const seasonalFeature = {
  active: christmasIsOpen(),
  eyebrow: 'Christmas at Salty Blonde',
  title: 'A little Christmas magic.',
  description: 'Sugar cookie crumble, orange and cranberry, warm gingerbread and festive sprinkles. Our Christmas bakes are made from scratch in Hyde Park, Austin — for holiday mornings, cookie boxes and sharing with your favorite people.',
  note: `Christmas pickup: ${christmas2026.pickupDateLabel}, by ${christmas2026.pickupBy}. Request flavors and quantities; the bakery will confirm availability, pricing and pickup time.`,
  items: [
    { name: christmas2026.rolls.find(item => item.id === 'sugar-cookie')!.name, kind: 'Christmas cinnamon roll', imageId: 'christmasSugarCookieRoll' },
    { name: christmas2026.rolls.find(item => item.id === 'orange-cranberry')!.name, kind: 'Orange + cranberry roll', imageId: 'saltyBlondeFavorite' },
    { name: christmas2026.cookies.find(item => item.id === 'nostalgia')!.name, kind: 'Christmas sugar cookie', imageId: 'nostalgiaSugarCookie' },
    { name: christmas2026.cookies.find(item => item.id === 'gingerbread')!.name, kind: 'Gingerbread cookie', imageId: 'gingerbreadSugarCookie' },
  ],
} as const;
