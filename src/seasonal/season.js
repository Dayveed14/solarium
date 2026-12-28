// When the festive season is on. It switches itself on at the start of 1 December and off after 6 January,
// using the visitor's own calendar date, so nobody has to remember to turn it on or off.
export const SEASON = { start: { month: 12, day: 1 }, end: { month: 1, day: 6 } };

export function isFestive(date = new Date()) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (m === SEASON.start.month) return d >= SEASON.start.day; // all of December
  if (m === SEASON.end.month) return d <= SEASON.end.day; // 1 to 6 January
  return false;
}

// The visitor's off switch is remembered on their device. Storage can be blocked, so it never throws.
const KEY = 'tv.festive.off';
export const readOff = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const writeOff = (off) => { try { if (off) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* ignore */ } };
