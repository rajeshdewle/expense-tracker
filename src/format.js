export const CURRENCY = '₹';

export function money(value) {
  const n = Number(value) || 0;
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${sign}${CURRENCY}${abs}`;
}

const pad = (n) => String(n).padStart(2, '0');

// Local date -> 'YYYY-MM-DD'
export function toYMD(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// 'YYYY-MM-DD' -> local Date at noon (avoids timezone shifts)
export function fromYMD(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function monthLabel(year, month) {
  return `${MONTHS[month]} ${year}`;
}

export function monthRange(year, month) {
  const last = new Date(year, month + 1, 0).getDate();
  return {
    from: `${year}-${pad(month + 1)}-01`,
    to: `${year}-${pad(month + 1)}-${pad(last)}`,
  };
}

export function dayLabel(ymd) {
  const d = fromYMD(ymd);
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()].slice(0, 3)}, ${DAYS[d.getDay()]}`;
}
