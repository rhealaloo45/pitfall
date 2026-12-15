/* Mumbai's own clock (IST, UTC+5:30), whatever the visitor's time zone: the desk keeps Mumbai hours.
   For checking how it looks at another time: ?mumbai=21:30 sets the clock, ?rain=1 or ?rain=0 forces the monsoon. */
const q = new URLSearchParams(location.search);
const fixed = /^(\d{1,2}):(\d{2})$/.exec(q.get('mumbai') || '');
const rainQ = q.get('rain');

export function mumbai(d = new Date()) {
  // a Date whose local fields read Mumbai's wall clock
  const ist = new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
  if (fixed) ist.setHours(+fixed[1], +fixed[2]);
  const h = ist.getHours(), m = ist.getMinutes(), mins = h * 60 + m, month = ist.getMonth();
  return {
    h, m,
    time: `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`,
    clock: `${h % 12 || 12}:${String(m).padStart(2, '0')}`,
    date: ist.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
    short: ist.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
    dark: mins < 6 * 60 + 40 || mins > 18 * 60 + 40,   // roughly Mumbai's sunrise and sunset, all year
    sky: mins < 6 * 60 + 20 || mins > 19 * 60 ? 'night' : mins < 7 * 60 + 20 || mins > 17 * 60 + 50 ? 'sunset' : 'day',
    monsoon: rainQ ? rainQ === '1' : month >= 5 && month <= 8,   // June to September
  };
}
