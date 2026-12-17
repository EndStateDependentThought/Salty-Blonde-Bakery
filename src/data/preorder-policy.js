// Austin calendar dates. The pickup day for existing orders precedes the shop closure.
export const holidayBreak = {
  reserved: '2026-12-23',
  closedFrom: '2026-12-24',
  closedThrough: '2027-01-01',
  pickupResumes: '2027-01-06',
  pickupLabel: 'January 6',
  dates: 'December 24 through January 1',
  shortDates: 'Dec 24–Jan 1',
};

const austin = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function austinDate(now = Date.now()) {
  return austin.format(now);
}

function addDays(iso, days) {
  const date = new Date(iso + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function minimumPickup(now = Date.now()) {
  const earliest = addDays(austinDate(now), 2);
  return earliest >= holidayBreak.reserved && earliest < holidayBreak.pickupResumes
    ? holidayBreak.pickupResumes : earliest;
}

const closed = {
  code: 'HOLIDAY_CLOSED',
  message: 'Christmas and holiday pre-orders are closed. We’re still taking regular pre-orders for other occasions.',
};
const holidayName = /\b(?:christmas|x[ -]?mas|holidays?|new year(?:['’]?s)?|thanksgiving)\b/i;
const holidayOccasion = /\b(?:christmas|x[ -]?mas|holidays?(?!\s+inn\b)|new year(?:['’]?s)?|thanksgiving)\b/i;
const explicitRequest = /\b(?:christmas|x[ -]?mas|holidays?|new year(?:['’]?s)?|thanksgiving)(?:\s+2026)?\s+(?:pre[ -]?)?orders?\b/i;

export function preorderIssue({ pickupDate, orderType = '', holiday = '', occasion = '', orderDetails = '', notes = '' }) {
  if (holidayName.test(orderType) || holidayName.test(holiday) ||
      /\b(?:christmas|thanksgiving)\s+2026\b/i.test(occasion)) return closed;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(pickupDate) ||
      !Number.isFinite(Date.parse(pickupDate)) || addDays(pickupDate, 0) !== pickupDate) {
    return { code: 'INVALID_DATE', message: 'Please choose a valid pickup date.' };
  }
  if (pickupDate === holidayBreak.reserved) {
    return { code: 'PICKUP_RESERVED', message: 'December 23 is reserved for existing orders. Please choose another date.' };
  }
  if (pickupDate >= holidayBreak.closedFrom && pickupDate < holidayBreak.pickupResumes) {
    return { code: 'BAKERY_CLOSED', message: 'No pickups during our holiday break. Regular pre-order pickups resume ' + holidayBreak.pickupLabel + '.' };
  }
  // Keep product names (e.g. Christmas Sugar Cookie Roll) and unrelated events eligible.
  if (pickupDate >= '2026-12-01' && pickupDate < holidayBreak.pickupResumes &&
      (holidayOccasion.test(occasion) || explicitRequest.test(orderDetails) || explicitRequest.test(notes))) return closed;
  return null;
}
