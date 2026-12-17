import { christmas2026 } from './christmas';
import { austinDate, holidayBreak } from './preorder-policy.js';

export const seasonalFeature = {
  active: austinDate() < holidayBreak.closedFrom,
  eyebrow: 'Christmas at Salty Blonde',
  title: 'Thank you, Austin!',
  description: 'Christmas pre-orders are closed. From our family to yours, thank you for making room at your holiday table for our rolls and cookies.',
  note: 'Our bakery will be closed ' + holidayBreak.dates + '.',
  items: [
    { name: christmas2026.rolls.find(item => item.id === 'sugar-cookie')!.name, kind: 'Christmas cinnamon roll', imageId: 'christmasSugarCookieRoll' },
    { name: christmas2026.rolls.find(item => item.id === 'orange-cranberry')!.name, kind: 'Orange + cranberry roll', imageId: 'saltyBlondeFavorite' },
    { name: christmas2026.cookies.find(item => item.id === 'nostalgia')!.name, kind: 'Christmas sugar cookie', imageId: 'nostalgiaSugarCookie' },
    { name: christmas2026.cookies.find(item => item.id === 'gingerbread')!.name, kind: 'Gingerbread cookie', imageId: 'gingerbreadSugarCookie' },
  ],
} as const;
