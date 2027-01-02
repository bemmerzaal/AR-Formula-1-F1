// Zoekt het geprinte vel in een camerabeeld en rekent uit waar de camera ten opzichte van het vel staat.
// Eigen herkenning zonder externe bibliotheek: zes zwarte blokken met elk een eigen patroon. Een deel van het vel in beeld is genoeg.
// Maten in meters. Oorsprong in het midden van het vel, x naar rechts, y naar de bovenkant, z omhoog uit het papier.
export const CODES = [11210, 12834, 60132, 15557, 5402, 54837];
const big = .076, small = .044;
export const BLOKKEN = [[-.054, .096, big], [.054, .096, big], [-.054, -.096, big], [.054, -.096, big], [-.07, 0, small], [.07, 0, small]].map(([x, y, s], id) => ({ id, x, y, s }));
const hoeken = b => { const h = b.s / 2; return [[b.x - h, b.y + h], [b.x + h, b.y + h], [b.x + h, b.y - h], [b.x - h, b.y - h]]; }; // met de klok mee vanaf linksboven
const pc = n => { let k = 0; while (n) { n &= n - 1; k++; } return k; };
const rot = c => { let o = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (c >> (15 - (y * 4 + x)) & 1) o |= 1 << (15 - (x * 4 + 3 - y)); return o; };

/* ---------- Kleine wiskunde ---------- */
function solve(A, b, n) { // Gauss met pivot, A is rij voor rij
  for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r * n + i]) > Math.abs(A[p * n + i])) p = r; if (Math.abs(A[p * n + i]) < 1e-14) return null; if (p !== i) { for (let c = 0; c < n; c++) { const t = A[i * n + c]; A[i * n + c] = A[p * n + c]; A[p * n + c] = t; } const t = b[i]; b[i] = b[p]; b[p] = t; }
    for (let r = i + 1; r < n; r++) { const f = A[r * n + i] / A[i * n + i]; if (!f) continue; for (let c = i; c < n; c++) A[r * n + c] -= f * A[i * n + c]; b[r] -= f * b[i]; } }
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i * n + c] * b[c]; b[i] = s / A[i * n + i]; } return b;
}
function homog(P, Q) { // kleinste kwadraten, P vlak -> Q beeld, h33 = 1
  const A = new Float64Array(64), b = new Float64Array(8), r = new Float64Array(8); const add = v => { for (let i = 0; i < 8; i++) { for (let j = 0; j < 8; j++) A[i * 8 + j] += r[i] * r[j]; b[i] += r[i] * v; } };
  for (let i = 0; i < P.length; i++) { const [x, y] = P[i], [u, v] = Q[i]; r.set([x, y, 1, 0, 0, 0, -u * x, -u * y]); add(u); r.set([0, 0, 0, x, y, 1, -v * x, -v * y]); add(v); }
  return solve(A, b, 8);
}
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qnorm = q => { const l = Math.hypot(...q) || 1; return q.map(v => v / l); };
export const qmat = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
export function mquat(m) { const [a, b, c, d, e, f, g, h, i] = m, t = a + e + i; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return qnorm([(h - f) / s, (c - g) / s, (d - b) / s, s / 4]); } if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; return qnorm([s / 4, (b + d) / s, (c + g) / s, (h - f) / s]); } if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; return qnorm([(b + d) / s, s / 4, (f + h) / s, (c - g) / s]); } const s = Math.sqrt(1 + i - a - e) * 2; return qnorm([(c + g) / s, (f + h) / s, s / 4, (d - b) / s]); }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
function fromH(h) { // stand uit de homografie (beeld al gedeeld door de brandpuntsafstand)
  let c1 = [h[0], h[3], h[6]], c2 = [h[1], h[4], h[7]], t = [h[2], h[5], 1]; const l = 2 / (Math.hypot(...c1) + Math.hypot(...c2)); t = t.map(v => v * l); c1 = unit(c1); c2 = unit(c2); const m = unit(c1.map((v, i) => v + c2[i])), n = unit(cross(c1, c2)), o = cross(n, m), k = Math.SQRT1_2; c1 = m.map((v, i) => (v - o[i]) * k); c2 = m.map((v, i) => (v + o[i]) * k);
  return { q: mquat([c1[0], c2[0], n[0], c1[1], c2[1], n[1], c1[2], c2[2], n[2]]), t };
}
export function refine(p, P, Q, it = 12) { // Levenberg-Marquardt op de projectiefout
  let { q, t } = p, lam = 1e-3; const err = (q, t) => { const R = qmat(q); let e = 0; for (let i = 0; i < P.length; i++) { const [x, y] = P[i], Z = R[6] * x + R[7] * y + t[2]; if (Z < 1e-3) return 1e9; e += ((R[0] * x + R[1] * y + t[0]) / Z - Q[i][0]) ** 2 + ((R[3] * x + R[4] * y + t[1]) / Z - Q[i][1]) ** 2; } return e; }; let e = err(q, t);
  for (let k = 0; k < it; k++) { const R = qmat(q), A = new Float64Array(36), b = new Float64Array(6), J = new Float64Array(6); const add = r => { for (let i = 0; i < 6; i++) { for (let j = 0; j < 6; j++) A[i * 6 + j] += J[i] * J[j]; b[i] -= J[i] * r; } };
    for (let i = 0; i < P.length; i++) { const [x, y] = P[i], a = R[0] * x + R[1] * y, c = R[3] * x + R[4] * y, d = R[6] * x + R[7] * y, X = a + t[0], Y = c + t[1], Z = d + t[2], u = X / Z, v = Y / Z, z = 1 / Z; J.set([-u * z * c, z * d + u * z * a, -z * c, z, 0, -u * z]); add(u - Q[i][0]); J.set([-z * d - v * z * c, v * z * a, z * a, 0, z, -v * z]); add(v - Q[i][1]); }
    let ok = false; for (let tr = 0; tr < 5; tr++) { const M = A.slice(), g = b.slice(); for (let i = 0; i < 6; i++) M[i * 7] *= 1 + lam; const s = solve(M, g, 6); if (!s) break; const nq = qnorm(qmul([s[0] / 2, s[1] / 2, s[2] / 2, 1], q)), nt = [t[0] + s[3], t[1] + s[4], t[2] + s[5]], ne = err(nq, nt); if (ne < e) { ok = e - ne > e * 1e-5; q = nq; t = nt; e = ne; lam *= .2; break; } lam *= 8; } if (!ok) break; }
  return { q, t, e };
}
const mirror = p => { // tweede mogelijke stand van een plat vlak: normaal gespiegeld in de kijkrichting
  const R = qmat(p.q), n = [R[2], R[5], R[8]], v = unit(p.t), d = n[0] * v[0] + n[1] * v[1] + n[2] * v[2], m = n.map((a, i) => 2 * d * v[i] - a), c = cross(n, m), w = 1 + n[0] * m[0] + n[1] * m[1] + n[2] * m[2]; return { q: qnorm(qmul([...c, w], p.q)), t: p.t }; };

/* ---------- Beeldverwerking ---------- */
export class Zoeker {
  constructor() { this.w = 0; this.k = .79; this.kE = null; this.kN = 0; this.last = null; }
  size(w, h) { this.w = w; this.h = h; const n = w * h; this.g = new Uint8Array(n); this.b = new Uint8Array(n); this.I = new Uint32Array((w + 1) * (h + 1)); this.px = new Int16Array(20000); }
  // data: RGBA. Geeft [{id, c:[[x,y]*4]}]
  blokken(data, w, h) {
    if (w !== this.w || h !== this.h) this.size(w, h); const { g, b, I, px } = this, n = w * h, W1 = w + 1; for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (data[j] * 77 + data[j + 1] * 151 + data[j + 2] * 28) >> 8;
    for (let y = 0, i = 0; y < h; y++) { let s = 0, o = (y + 1) * W1; for (let x = 0; x < w; x++, i++) { s += g[i]; I[o + x + 1] = I[o - W1 + x + 1] + s; } }
    const r = Math.max(8, Math.round(Math.max(w, h) / 22)); // venster groter dan de rand van een blok, zodat de rand een gesloten zwarte ring wordt
    for (let y = 0, i = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1), a = y0 * W1, c = y1 * W1; for (let x = 0; x < w; x++, i++) { const x0 = x > r ? x - r : 0, x1 = x + r + 1 < w ? x + r + 1 : w, A = (x1 - x0) * (y1 - y0); b[i] = g[i] * A < (I[c + x1] - I[c + x0] - I[a + x1] + I[a + x0]) * .9 - A * 3 ? 1 : 0; } }
    for (let x = 0; x < w; x++) b[x] = b[n - 1 - x] = 0; for (let y = 0; y < h; y++) b[y * w] = b[y * w + w - 1] = 0;
    const D = [1, w + 1, w, w - 1, -1, -w - 1, -w, -w + 1], DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], out = [], cap = px.length / 2;
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
      if (b[i] !== 1 || b[i - 1]) continue; // alleen het begin van een nieuwe buitenrand of gat
      let p = i, X = x, Y = y, d = 7, m = 0, x0 = X, x1 = X, y0 = Y, y1 = Y, first = -1; for (;;) { if (m < cap) { px[m * 2] = X; px[m * 2 + 1] = Y; } m++; b[p] = 2; let k = 0; d = (d + 6) & 7; for (; k < 8; k++, d = (d + 1) & 7) if (b[p + D[d]]) break; if (k === 8) break; if (p === i && m > 1 && d === first) break; if (first < 0) first = d; p += D[d]; X += DX[d]; Y += DY[d]; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (m > cap) break; }
      if (m < 36 || m >= cap || Math.max(x1 - x0, y1 - y0) < 11 || x0 < 2 || y0 < 2 || x1 > w - 3 || y1 > h - 3) continue; const c = this.quad(m); if (c) { const q = this.lees(this.fijn(c)); if (q && !out.some(o => o.id === q.id)) out.push(q); } }
    return out;
  }
  quad(m) { const P = this.px, far = (x, y) => { let b = -1, k = 0; for (let i = 0; i < m; i++) { const d = (P[i * 2] - x) ** 2 + (P[i * 2 + 1] - y) ** 2; if (d > b) { b = d; k = i; } } return k; }; let a = far(P[0], P[1]), c = far(P[a * 2], P[a * 2 + 1]); const at = i => [P[i * 2], P[i * 2 + 1]]; const A = at(a), C = at(c); let bp = 0, bn = 0, b = -1, d = -1; const dx = C[0] - A[0], dy = C[1] - A[1], L = Math.hypot(dx, dy);
    for (let i = 0; i < m; i++) { const s = ((P[i * 2] - A[0]) * dy - (P[i * 2 + 1] - A[1]) * dx) / L; if (s > bp) { bp = s; b = i; } else if (s < bn) { bn = s; d = i; } } if (b < 0 || d < 0 || bp < L * .08 || bn > -L * .08) return null;
    // hoeken bijschaven: verste punt van elke diagonaal
    const B = at(b), E = at(d); let q = [A, B, C, E]; { const dd = [E[0] - B[0], E[1] - B[1]], l = Math.hypot(...dd); let p1 = 0, n1 = 0, i1 = -1, i2 = -1; for (let i = 0; i < m; i++) { const s = ((P[i * 2] - B[0]) * dd[1] - (P[i * 2 + 1] - B[1]) * dd[0]) / l; if (s > p1) { p1 = s; i1 = i; } else if (s < n1) { n1 = s; i2 = i; } } if (i1 < 0 || i2 < 0) return null; const s = ((A[0] - B[0]) * dd[1] - (A[1] - B[1]) * dd[0]); q = s > 0 ? [at(i1), B, at(i2), E] : [at(i2), B, at(i1), E]; }
    let ar = 0; for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4]; ar += u[0] * v[1] - v[0] * u[1]; } if (ar < 0) { q = [q[0], q[3], q[2], q[1]]; ar = -ar; } if (ar < 160) return null; for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4], w = q[(i + 2) % 4]; if ((v[0] - u[0]) * (w[1] - v[1]) - (v[1] - u[1]) * (w[0] - v[0]) <= 0 || Math.hypot(v[0] - u[0], v[1] - u[1]) < 7) return null; }
    const tol = Math.max(1.6, Math.sqrt(ar / 2) * .05); let bad = 0; for (let i = 0; i < m; i++) { let e = 1e9; for (let j = 0; j < 4; j++) { const u = q[j], v = q[(j + 1) % 4], l = Math.hypot(v[0] - u[0], v[1] - u[1]); e = Math.min(e, Math.abs((P[i * 2] - u[0]) * (v[1] - u[1]) - (P[i * 2 + 1] - u[1]) * (v[0] - u[0])) / l); } if (e > tol) bad++; } return bad > m * .06 ? null : q; }
  s(x, y) { const { g, w, h } = this; x -= .0; if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) return 255; const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i; return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + w] * (1 - u) + g[k + w + 1] * u) * v; }
  fijn(q) { // zijden als lijn door de sterkste helderheidssprong: hoeken op een fractie van een beeldpunt
    const L = []; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l, n = Math.min(24, Math.max(6, l / 2 | 0)), pts = [], R = Math.min(3.5, l * .14); for (let k = 0; k < n; k++) { const t = .1 + .8 * (k + .5) / n, x = a[0] + dx * t, y = a[1] + dy * t; let sw = 0, so = 0, pv = this.s(x - nx * R, y - ny * R); for (let o = -R + .5; o <= R + .01; o += .5) { const v = this.s(x + nx * o, y + ny * o), e = v - pv; pv = v; if (e > 4) { const w = e * e; sw += w; so += w * (o - .25); } } if (sw > 60) { const o = so / sw; pts.push([x + nx * o, y + ny * o]); } } if (pts.length < 4) return q;
      const fit = p => { let mx = 0, my = 0; for (const [x, y] of p) { mx += x; my += y; } mx /= p.length; my /= p.length; let xx = 0, xy = 0, yy = 0; for (const [x, y] of p) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; } const t = .5 * Math.atan2(2 * xy, xx - yy); return [mx, my, Math.cos(t), Math.sin(t)]; }; let f = fit(pts); const d = pts.map(p => Math.abs((p[0] - f[0]) * f[3] - (p[1] - f[1]) * f[2])), md = [...d].sort((a, b) => a - b)[d.length >> 1], k = pts.filter((_, i) => d[i] <= Math.max(.3, md * 2.5)); if (k.length >= 4) f = fit(k); L.push(f); }
    const o = []; for (let i = 0; i < 4; i++) { const a = L[(i + 3) % 4], b = L[i], k = a[2] * b[3] - a[3] * b[2]; if (Math.abs(k) < .05) return q; const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / k, x = a[0] + a[2] * t, y = a[1] + a[3] * t; if (Math.hypot(x - q[i][0], y - q[i][1]) > 5) return q; o.push([x, y]); } return o; }
  lees(q) { const H = homog([[0, 0], [6, 0], [6, 6], [0, 6]], q); if (!H) return null; const v = []; let lo = 255, hi = 0; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { let s = 0; for (const [a, b] of [[.5, .5], [.3, .3], [.7, .3], [.3, .7], [.7, .7]]) { const X = x + a, Y = y + b, z = H[6] * X + H[7] * Y + 1; s += this.s((H[0] * X + H[1] * Y + H[2]) / z, (H[3] * X + H[4] * Y + H[5]) / z); } s /= 5; v.push(s); lo = Math.min(lo, s); hi = Math.max(hi, s); } if (hi - lo < 30) return null; const m = (lo + hi) / 2; let c = 0, edge = 0; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const w = v[y * 6 + x] > m; if (x % 5 && y % 5) c = c << 1 | (w ? 1 : 0); else if (w) edge++; } if (edge > 1) return null;
    let best = 3, id = -1, r = 0; for (let k = 0, z = c; k < 4; k++, z = rot(z)) for (let i = 0; i < CODES.length; i++) { const d = pc(z ^ CODES[i]) + edge; if (d < best) { best = d; id = i; r = k; } } if (best > 1) return null; return { id, c: [0, 1, 2, 3].map(i => q[(i + 4 - r) % 4]) }; }

  /* Stand van de camera uit alle blokken samen. k = brandpuntsafstand gedeeld door de lange zijde van het beeld. */
  stand(B) {
    if (!B.length) return null; const S = Math.max(this.w, this.h), cx = (this.w - 1) / 2, cy = (this.h - 1) / 2; let P, U; const set = () => { P = []; U = []; for (const b of B) { P.push(...hoeken(BLOKKEN[b.id])); U.push(...b.c.map(([x, y]) => [(x - cx) / S, (y - cy) / S])); } }; set();
    const fit = (k, start) => { const Q = U.map(([x, y]) => [x / k, y / k]); let best = null; const tryP = p => { if (!p || !p.t.every(Number.isFinite) || p.t[2] <= 0) return; const r = refine(p, P, Q), R = qmat(r.q); if (r.t[2] < .02 || R[2] * r.t[0] + R[5] * r.t[1] + R[8] * r.t[2] >= 0) return; r.px = Math.sqrt(r.e / P.length) * k * S; if (start) { const a = Math.abs(r.q.reduce((s, v, i) => s + v * start.q[i], 0)); r.sc = r.px + (1 - Math.min(a, 1)) * 6; } else r.sc = r.px; if (!best || r.sc < best.sc) best = r; };
      const h = homog(P, Q); if (h) { const p = fromH(h); tryP(p); if (best) tryP(mirror(best)); } if (start) tryP(start); return best; };
    let r = fit(this.k, this.last); if (r && r.px > 2.5 && B.length > 1) { // een verkeerd gelezen blok weggooien
      let w = null; const all = B; for (let i = 0; i < all.length; i++) { B = all.filter((_, j) => j !== i); set(); const q = fit(this.k, this.last); if (q && (!w || q.px < w.px)) w = q; } B = all; set(); if (w && w.px < r.px * .5) r = w; }
    if (!r || r.px > 4) return null; if (B.length >= 4 && r.px < 2) this.ijk(P, U, r); this.last = { q: r.q, t: r.t }; return { q: r.q, t: r.t, px: r.px, n: B.length };
  }
  ijk(P, U, r) { // brandpuntsafstand van deze telefoon leren uit schuine beelden
    const R = qmat(r.q), tilt = Math.abs(R[8]); if (tilt > .88 || tilt < .2) return; const K = Zoeker.K; this.kE ||= new Float64Array(K.length); let i = 0; const S = Math.max(this.w, this.h); for (const k of K) { const Q = U.map(([x, y]) => [x / k, y / k]), s = refine({ q: r.q, t: [r.t[0], r.t[1], r.t[2] * k / this.k] }, P, Q, 10); this.kE[i] = this.kE[i] * .985 + s.e * k * k * S * S; i++; }
    if (++this.kN < 20) return; let b = 0; for (i = 1; i < K.length; i++) if (this.kE[i] < this.kE[b]) b = i; let k = K[b]; if (b && b < K.length - 1) { const [a, c, d] = [this.kE[b - 1], this.kE[b], this.kE[b + 1]], u = .5 * (a - d) / (a - 2 * c + d); k += u * (K[1] - K[0]); } const n = this.k + (k - this.k) * .06; if (this.last) this.last.t[2] *= n / this.k; this.k = n;
  }
}
Zoeker.K = Array.from({ length: 9 }, (_, i) => .62 + i * .06);

/* Rustig beeld: kleine trillingen wegfilteren, echte bewegingen meteen volgen */
export class Rust {
  constructor() { this.p = null; }
  put(p, dt, vlot = 1) { if (!this.p) return this.p = { q: [...p.q], t: [...p.t] }; const o = this.p; let d = o.q.reduce((s, v, i) => s + v * p.q[i], 0); const sg = d < 0 ? -1 : 1, ang = 2 * Math.acos(Math.min(1, Math.abs(d))), mv = Math.hypot(...p.t.map((v, i) => v - o.t[i])) / p.t[2], e = Math.max(ang / .02, mv / .012) * vlot, a = Math.min(1, .22 + .78 * Math.min(1, e * e)) ** (.033 / Math.max(dt, .012)); o.q = qnorm(o.q.map((v, i) => v + (p.q[i] * sg - v) * a)); o.t = o.t.map((v, i) => v + (p.t[i] - v) * a); return o; }
}
