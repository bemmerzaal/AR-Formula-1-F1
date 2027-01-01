// Het printbare vel: zes herkenningsblokken, QR-code en korte uitleg. Als SVG voor het scherm en als PDF om te printen.
import { BLOKKEN, CODES } from './ar_zoek.js';
export const ADRES = 'https://claude.ai/artifact/EGSWQmihhA8jUbywtpzESa';
// ?step= staat in https://claude.ai/.well-known/apple-app-site-association als uitzondering: iOS geeft zo'n link niet aan de Claude-app maar aan de browser. Daar werkt de camera wel.
export const LINK = ADRES + '?step=ar#ar', NAAM = 'Buitenom op Interlagos';
const W = 21, H = 29.7;
// Alles in centimeters vanaf linksboven. rects: zwarte vlakken, wit: witte vlakken eroverheen
async function teken() {
  const naam = NAAM;
  const { default: qrcode } = await import('https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.mjs');
  const zwart = [], wit = []; for (const b of BLOKKEN) { const s = b.s * 100, c = s / 6, x = W / 2 + b.x * 100 - s / 2, y = H / 2 - b.y * 100 - s / 2; zwart.push([x, y, s, s]); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (CODES[b.id] >> (15 - (j * 4 + i)) & 1) wit.push([x + (i + 1) * c, y + (j + 1) * c, c, c]); }
  const q = qrcode(0, 'M'); q.addData(LINK); q.make(); const n = q.getModuleCount(), m = 5.4 / n, x0 = W / 2 - 2.7, y0 = H / 2 - 2.7; for (let j = 0; j < n; j++) for (let i = 0; i < n;) { if (!q.isDark(j, i)) { i++; continue; } let k = i; while (k < n && q.isDark(j, k)) k++; zwart.push([x0 + i * m, y0 + j * m, (k - i) * m, m]); i = k; }
  const kort = naam.length > 26 ? naam.slice(0, 25) + '.' : naam;
  return { zwart, wit, tekst: [[H / 2 - 4.35, .8, 1, kort], [H / 2 - 3.5, .38, 0, 'Scan de code en richt je camera op dit vel'], [H / 2 + 3.75, .38, 0, 'Leg het vel plat neer, op een plek met genoeg licht'], [H / 2 + 4.35, .38, 0, 'Vraagt je browser om in te loggen? Gebruik je Claude-account']] };
}
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), f = v => +v.toFixed(4);
export async function svg() { const naam = NAAM, t = await teken(), p = a => a.map(([x, y, w, h]) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`).join(''); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Printvel met QR-code voor ${esc(naam)}"><path fill="#fff" d="M0 0h${W}v${H}H0z"/><path d="${p(t.zwart)}" shape-rendering="geometricPrecision"/><path fill="#fff" d="${p(t.wit)}"/>${t.tekst.map(([y, s, b, v]) => `<text x="${W / 2}" y="${f(y)}" font-size="${s}" font-family="Arial,Helvetica,sans-serif" font-weight="${b ? 700 : 400}" text-anchor="middle">${esc(v)}</text>`).join('')}</svg>`; }
export async function pdf() {
  const t = await teken(), K = 72 / 2.54, x2 = document.createElement('canvas').getContext('2d'), n = v => (v * K).toFixed(3), re = a => a.map(([x, y, w, h]) => `${n(x)} ${n(H - y - h)} ${n(w)} ${n(h)} re`).join('\n');
  const L = s => [...s].map(c => { const k = c.charCodeAt(0); return k > 255 || c.length > 1 ? '?' : '()\\'.includes(c) ? '\\' + c : c; }).join(''); let s = `0 g\n${re(t.zwart)}\nf\n1 g\n${re(t.wit)}\nf\n0 g\n`; for (const [y, z, b, v] of t.tekst) { x2.font = `${b ? 700 : 400} 100px Arial, Helvetica, sans-serif`; const w = x2.measureText(v).width / 100 * z; s += `BT /F${b ? 2 : 1} ${n(z)} Tf ${n((W - w) / 2)} ${n(H - y)} Td (${L(v)}) Tj ET\n`; }
  const font = b => `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica${b ? '-Bold' : ''} /Encoding /WinAnsiEncoding >>`, O = ['<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(W)} ${n(H)}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`, font(0), font(1)];
  let o = '%PDF-1.4\n'; const at = O.map((v, i) => { const p = o.length; o += `${i + 1} 0 obj\n${v}\nendobj\n`; return p; }), xr = o.length; o += `xref\n0 7\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
  return Uint8Array.from(o, c => c.charCodeAt(0));
}
