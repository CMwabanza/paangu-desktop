'use strict';
// Which addresses stay inside the Paangu window, and which open in the normal browser. No Electron here, so it can be tested alone.
const HOME = 'https://paangu.co.ke/';
const OURS = new Set(['https://paangu.co.ke', 'https://www.paangu.co.ke', 'https://paangu.onrender.com']);

/** The address to open. Another one can be given for testing: only https, or this same computer. */
function startUrl(given) {
  try {
    const u = new URL(given);
    if (u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname))) return u.toString();
  } catch { /* use the normal address */ }
  return HOME;
}
/** Paangu's own pages. A blob: address (a PDF or receipt Paangu made) belongs to the page that made it. */
function isAllowed(url, start = HOME) {
  try { const o = new URL(url).origin; return OURS.has(o) || o === new URL(start).origin; } catch { return false; }
}
/** Links Windows may open: websites, email, phone, SMS and WhatsApp. Never file: or a program. */
function isExternal(url) {
  try { return ['https:', 'http:', 'mailto:', 'tel:', 'sms:', 'whatsapp:'].includes(new URL(url).protocol); } catch { return false; }
}
/** Last window place, only if it is still on a screen (a second monitor may be gone). */
function visibleBounds(st, areas) {
  const width = Number(st && st.width) || 1280, height = Number(st && st.height) || 800;
  if (!st || !Number.isFinite(st.x) || !Number.isFinite(st.y)) return { width, height };
  const seen = areas.some((a) => st.x + 80 < a.x + a.width && st.x + width - 80 > a.x && st.y >= a.y - 10 && st.y + 40 < a.y + a.height);
  return seen ? { x: st.x, y: st.y, width, height } : { width, height };
}
module.exports = { HOME, startUrl, isAllowed, isExternal, visibleBounds };
