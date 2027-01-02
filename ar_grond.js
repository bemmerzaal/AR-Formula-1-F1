// Volgt een gewone vloer zonder geprint vel. De bewegingssensor geeft de draaiing en wat "beneden" is,
// herkenbare puntjes in de vloer geven de verplaatsing. Alle maten in meters, met een geschatte ooghoogte.
// Stand: {q,t} van vloer naar camera. Vloer: x rechts, y van je af, z omhoog. Camera: x rechts, y omlaag, z vooruit.
import { refine, qmat, qmul, mquat } from './ar_zoek.js';
const plekC = (R, t) => [0, 1, 2].map(i => -(R[i] * t[0] + R[i + 3] * t[1] + R[i + 6] * t[2])), uitC = (R, C) => [0, 1, 2].map(i => -(R[i * 3] * C[0] + R[i * 3 + 1] * C[1] + R[i * 3 + 2] * C[2])); // plaats van de camera op de vloer, en terug
const inv = q => [-q[0], -q[1], -q[2], q[3]], NL = 4, HP = 4;
const mm = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]; return o; };
/* Sensorstand (graden) naar draaiing wereld -> camera, z omhoog */
export function sensor(alpha, beta, gamma, scherm = 0) {
  const d = Math.PI / 180, ca = Math.cos(alpha * d), sa = Math.sin(alpha * d), cb = Math.cos(beta * d), sb = Math.sin(beta * d), cg = Math.cos(gamma * d), sg = Math.sin(gamma * d), c = Math.cos(scherm * d), s = Math.sin(scherm * d);
  const T = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg, -cb * sa, cb * ca, sb, ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg]; // wereld -> toestel
  return mquat(mm([c, -s, 0, -s, -c, 0, 0, 0, -1], T));
}
export const kantel = graden => { const a = graden * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return mquat([1, 0, 0, 0, -s, -c, 0, c, -s]); }; // zonder sensor: aangenomen kijkhoek omlaag
/* Maquette midden in beeld op de vloer. Geeft null als je te vlak kijkt. */
export function plek(qs, hoogte = 1.4) {
  const R = qmat(qs), dn = -R[8]; if (dn < .17) return null; const ps = Math.atan2(-R[6], R[7]), c = Math.cos(ps / 2), s = Math.sin(ps / 2); // vooruit wordt +y
  return { q: qmul(qs, [0, 0, s, c]), t: [0, 0, hoogte / dn] };
}
class Pyr { // beeld in vier maten
  constructor(g, w, h) { const e = Float32Array.from(g), z = new Float32Array(e); for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) z[i] = (e[i] * 4 + (e[i - 1] + e[i + 1] + e[i - w] + e[i + w]) * 2 + e[i - w - 1] + e[i - w + 1] + e[i + w - 1] + e[i + w + 1]) / 16; /* ruis van de camera dempen */ this.L = [{ d: z, w, h }]; for (let l = 1; l < NL; l++) { const a = this.L[l - 1], W = a.w >> 1, H = a.h >> 1, d = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * 2 * a.w + x * 2; d[y * W + x] = (a.d[i] + a.d[i + 1] + a.d[i + a.w] + a.d[i + a.w + 1]) / 4; } this.L.push({ d, w: W, h: H }); } }
}
const bil = (L, x, y) => { if (x < 0 || y < 0 || x >= L.w - 1 || y >= L.h - 1) return NaN; const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * L.w + i, d = L.d; return (d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + L.w] * (1 - u) + d[k + L.w + 1] * u) * v; };

/* Alleen wat dicht bij de maquette ligt hoort zeker bij hetzelfde vlak: op een tafel is de vloer ernaast een ander vlak.
   Punten verder weg tellen pas mee als ze zich, terwijl je beweegt, als dit vlak gedragen. */
const KERN = .7, BEWEZEN = 4;
export class Grond {
  constructor() { this.k = .79; this.reset(); }
  reset() { this.pose = null; this.kf = []; this.pt = []; this.n = 0; this.goed = 0; this.t = 0; this.v = null; this.wr = 0; this.recht = false; this.wp = null; this.wn = 0; this.kt = -9; this.qs = null; this.w3 = null; this.zk = 0; this.alles = false; this.nood = false; this.naast = 0; }
  telt(p) { return this.alles || this.nood || !p.ver || p.ok >= BEWEZEN; }
  cam(w, h) { this.w = w; this.h = h; this.S = Math.max(w, h) * this.k; this.cx = (w - 1) / 2; this.cy = (h - 1) / 2; }
  naar(R, t, X, Y) { const z = R[6] * X + R[7] * Y + t[2]; return z < .05 ? null : [(R[0] * X + R[1] * Y + t[0]) / z * this.S + this.cx, (R[3] * X + R[4] * Y + t[1]) / z * this.S + this.cy, z]; }
  vloer(R, t, u, v) { const a = (u - this.cx) / this.S, b = (v - this.cy) / this.S, dz = R[2] * a + R[5] * b + R[8], oz = -(R[2] * t[0] + R[5] * t[1] + R[8] * t[2]); if (dz > -.06) return null; const s = -oz / dz, x = a * s - t[0], y = b * s - t[1], z = s - t[2]; return [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z]; }
  zetNeer(pose, g, w, h, qs) { const k = this.k; this.reset(); this.k = k; this.cam(w, h); this.pose = { q: [...pose.q], t: [...pose.t] }; this.qs = qs; this.hoog = Math.abs(qmat(pose.q)[8] * pose.t[2]); this.sleutel(new Pyr(g, w, h), []); }
  hoeken(P) { // best herkenbare punt per vakje
    const { d, w, h } = P.L[0], n = w * h, xx = new Float32Array(n), xy = new Float32Array(n), yy = new Float32Array(n), C = 20, out = [], r = 3;
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) { const a = (d[i + 1] - d[i - 1]) / 2, b = (d[i + w] - d[i - w]) / 2; xx[i] = a * a; xy[i] = a * b; yy[i] = b * b; }
    const box = s => { const t = new Float32Array(n); for (let y = 0; y < h; y++) { let q = 0; for (let x = 0; x < w; x++) { q += s[y * w + x] - (x > 2 * r ? s[y * w + x - 2 * r - 1] : 0); if (x >= r) t[y * w + x - r] = q; } } const o = new Float32Array(n); for (let x = 0; x < w; x++) { let q = 0; for (let y = 0; y < h; y++) { q += t[y * w + x] - (y > 2 * r ? t[(y - 2 * r - 1) * w + x] : 0); if (y >= r) o[(y - r) * w + x] = q; } } return o; }, A = box(xx), B = box(xy), D = box(yy), m = 12;
    for (let cy = m; cy < h - m; cy += C) for (let cx = m; cx < w - m; cx += C) { let b = 0, bx = 0, by = 0; for (let y = cy; y < Math.min(cy + C, h - m); y++) for (let x = cx; x < Math.min(cx + C, w - m); x++) { const i = y * w + x, e = (A[i] + D[i]) / 2 - Math.sqrt(((A[i] - D[i]) / 2) ** 2 + B[i] * B[i]); if (e > b) { b = e; bx = x; by = y; } } if (b > 25) out.push([bx, by, b]); }
    return out.sort((a, b) => b[2] - a[2]);
  }
  sleutel(P, zicht) { // nieuw ijkbeeld met nieuwe punten erbij
    const R = qmat(this.pose.q), t = [...this.pose.t], K = { P, R, t, q: [...this.pose.q] }; this.kf.push(K); this.kt = this.t; let n = 0, n2 = 0;
    for (const [x, y] of this.hoeken(P)) { if (zicht.some(z => (z[0] - x) ** 2 + (z[1] - y) ** 2 < 196)) continue; const p = this.vloer(R, t, x, y); if (!p) continue; const c = this.naar(R, t, ...p); if (!c || c[2] > this.hoog * 5) continue; const ver = Math.hypot(p[0], p[1]) > this.hoog * KERN; if (ver ? n2 > 60 : n > 90) continue; ver ? n2++ : n++; this.pt.push({ X: p[0], Y: p[1], K, x, y, g: 0, b: 0, ver, ok: 0 }); }
    if (this.kf.length > 30) { const o = this.kf.splice(1, 1)[0]; this.pt = this.pt.filter(p => p.K !== o); }
    this.alles = this.pt.filter(p => !p.ver).length < 14; // kale plek: dan maar alles gebruiken
  }
  zoek(p, P, R, t, u, v, top) { // vervormt het ijkstukje naar de verwachte kijkhoek en schuift het op zijn plek
    const K = p.K, D = (du, dv) => { const f = this.vloer(R, t, u + du, v + dv); return f && this.naar(K.R, K.t, f[0], f[1]); }, e = 6, a = D(e, 0), b = D(0, e), c0 = D(0, 0); if (!a || !b || !c0) return null;
    const A = [(a[0] - c0[0]) / e, (b[0] - c0[0]) / e, (a[1] - c0[1]) / e, (b[1] - c0[1]) / e], det = A[0] * A[3] - A[1] * A[2]; if (!(det > .06 && det < 16)) return null;
    let x = u, y = v, ncc = 0; const N = HP * 2 + 1, M = N + 2, T = new Float32Array(M * M), gx = new Float32Array(N * N), gy = new Float32Array(N * N), I = new Float32Array(N * N);
    for (let l = top; l >= 0; l--) {
      const s = 1 << l, kl = Math.max(0, Math.min(NL - 1, Math.round(Math.log2(Math.sqrt(det) * s)))), ks = 1 << kl, KL = K.P.L[kl], CL = P.L[l]; let bad = false;
      for (let j = 0; j < M && !bad; j++) for (let i = 0; i < M; i++) { const dx = (i - HP - 1) * s, dy = (j - HP - 1) * s, q = bil(KL, (p.x + A[0] * dx + A[1] * dy + .5) / ks - .5, (p.y + A[2] * dx + A[3] * dy + .5) / ks - .5); if (q !== q) { bad = true; break; } T[j * M + i] = q; } if (bad) { if (l) continue; return null; }
      let mT = 0, a11 = 0, a12 = 0, a22 = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j + 1) * M + i + 1, o = j * N + i; mT += T[k]; gx[o] = (T[k + 1] - T[k - 1]) / 2; gy[o] = (T[k + M] - T[k - M]) / 2; a11 += gx[o] * gx[o]; a12 += gx[o] * gy[o]; a22 += gy[o] * gy[o]; } mT /= N * N; let vT = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) vT += (T[(j + 1) * M + i + 1] - mT) ** 2; const dt = a11 * a22 - a12 * a12; if (dt < 50) { if (l) continue; return null; }
      let X = (x + .5) / s - .5, Y = (y + .5) / s - .5; for (let it = 0; it < 9; it++) { let mI = 0; for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const q = bil(CL, X + i - HP, Y + j - HP); if (q !== q) return null; I[o] = q; mI += q; } mI /= N * N; let vI = 0, cc = 0; for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const d = I[o] - mI; vI += d * d; cc += d * (T[(j + 1) * M + i + 1] - mT); } ncc = cc / Math.sqrt(vI * vT + 1e-6); const gain = Math.min(3, Math.max(.33, Math.sqrt(vT / (vI + 1e-6)))); let b1 = 0, b2 = 0; for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) { const r = (T[(j + 1) * M + i + 1] - mT) - (I[o] - mI) * gain; b1 += r * gx[o]; b2 += r * gy[o]; } const dx = (a22 * b1 - a12 * b2) / dt, dy = (a11 * b2 - a12 * b1) / dt; if (Math.hypot(dx, dy) > 4) break; X += dx; Y += dy; if (dx * dx + dy * dy < 6e-4) break; }
      if (l && ncc < .35) continue; x = (X + .5) * s - .5; y = (Y + .5) * s - .5;
    }
    return ncc > .8 && Math.hypot(x - u, y - v) < (top > 2 ? 60 : 34) ? [x, y] : null;
  }
  lijkt(R, t) { let b = null, e = 9; for (const K of this.kf) { const q = this.verschil(R, t, K); if (q < e) { e = q; b = K; } } return b; }
  verschil(R, t, K) { const o = K.R, c = R[2] * o[2] + R[5] * o[5] + R[8] * o[8], tr = [0, 1, 2].map(i => -(R[i] * t[0] + R[i + 3] * t[1] + R[i + 6] * t[2]) + (o[i] * K.t[0] + o[i + 3] * K.t[1] + o[i + 6] * K.t[2])); return Math.hypot(...tr) / this.hoog + (1 - c) * .3 + (1 - (R[6] * o[6] + R[7] * o[7] + R[8] * o[8])) * .8; }
  /* Kwijt: schuif het ijkbeeld als geheel over de vloer tot het past */
  herken(P, v, K0) {
    const R = qmat(v.q), K = K0 || this.lijkt(R, v.t); if (!K) return []; const pt = l => { const o = [], L = P.L[l], s = 1 << l; for (let y = 14; y < this.h - 14; y += 20) for (let x = 14; x < this.w - 14; x += 20) { const f = this.vloer(R, v.t, x, y); if (f && Math.hypot(...f) < this.hoog * (this.alles ? 3 : KERN * 1.3)) o.push([f[0], f[1], bil(L, (x + .5) / s - .5, (y + .5) / s - .5)]); } return o; };
    const score = (Q, l, a, b) => { const L = K.P.L[l], s = 1 << l; let n = 0, A = 0, B = 0, AA = 0, BB = 0, AB = 0; for (const [X, Y, i] of Q) { const c = this.naar(K.R, K.t, X - a, Y - b); if (!c) continue; const j = bil(L, (c[0] + .5) / s - .5, (c[1] + .5) / s - .5); if (j !== j) continue; n++; A += i; B += j; AA += i * i; BB += j * j; AB += i * j; } return n < Q.length * .3 || n < 30 ? -1 : (AB - A * B / n) / Math.sqrt((AA - A * A / n) * (BB - B * B / n) + 1e-6); };
    const H = this.hoog, beste = (Q, l, c, st, n) => { const o = []; for (const [x, y] of c) for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) o.push([x + i * st, y + j * st, score(Q, l, x + i * st, y + j * st)]); o.sort((a, b) => b[2] - a[2]); const u = []; for (const q of o) { if (!u.some(z => Math.hypot(z[0] - q[0], z[1] - q[1]) < st * 1.6)) u.push(q); if (u.length > 4) break; } return u; };
    return beste(pt(2), 2, beste(pt(3), 3, [[0, 0]], H * .05, 9), H * .016, 2).slice(0, 4).filter(q => q[2] > .3).map(([a, b]) => ({ q: v.q, t: v.t.map((z, i) => z + R[i * 3] * a + R[i * 3 + 1] * b) }));
  }
  /* Zonder sensor: welke kijkhoek past het best bij wat je ziet terwijl je beweegt? */
  waterpas(M) {
    const K = this.kf[0], L = M.filter(m => m[0].K === K); if (L.length < 14 || this.verschil(qmat(this.pose.q), this.pose.t, K) < .16) return; const W = []; for (let a = -24; a <= 24; a += 4) for (let b = -12; b <= 12; b += 6) W.push([a, b]); this.wp ||= new Float64Array(W.length); const Q = L.map(m => [(m[1][0] - this.cx) / this.S, (m[1][1] - this.cy) / this.S]), D = Math.PI / 360;
    const ref = ([a, b]) => { const q = qmul([Math.sin(a * D), 0, Math.sin(b * D), 1], K.q), l = Math.hypot(...q); return q.map(v => v / l); }, pas = h => { const q = ref(h), R = qmat(q), P = L.map(m => this.vloer(R, K.t, m[0].x, m[0].y)); if (P.some(p => !p)) return null; const dq = qmul(this.pose.q, inv(K.q)); return refine({ q: qmul(dq, q), t: this.pose.t }, P, Q, 7); };
    W.forEach((h, i) => { const r = pas(h); this.wp[i] += r ? Math.min(4, r.e / L.length * this.S * this.S) : 4; }); this.wn = (this.wn || 0) + 1; if (this.wn < 8) return; let b = 0; for (let i = 1; i < W.length; i++) if (this.wp[i] < this.wp[b]) b = i; const nul = W.findIndex(h => !h[0] && !h[1]), beter = this.wp[b] < this.wp[nul] * .8; this.wp = null; this.wn = 0;
    if (!beter) { if (++this.wr > 2) this.recht = true; return; } const r = pas(W[b]); return r && { q: r.q, t: r.t };
  }
  /* Nieuw camerabeeld. g: grijswaarden, qs: sensorstand of null. Geeft de stand terug. */
  beeld(g, w, h, qs, dt) {
    if (!this.pose) return null; if (w !== this.w || h !== this.h) { const p = this.pose, k = this.k; this.reset(); this.k = k; this.zetNeer(p, g, w, h, qs); return this.pose; } this.t += dt;
    const P = new Pyr(g, w, h); const o = this.pose, Ro = qmat(o.q), Co = plekC(Ro, o.t), stand = (q, f) => ({ q, t: uitC(qmat(q), Co.map((a, i) => a + (this.v ? this.v[i] * f : 0))) });
    // verwachte stand: draaiing van de sensor (anders uit de vorige beelden), plaats uit de loopsnelheid
    const qv = this.w3 && this.goed ? qmul(this.w3, o.q) : o.q, q0 = qs && this.qs ? qmul(qmul(qs, inv(this.qs)), o.q) : qv, v = stand(q0, this.goed ? .9 : 0); this.qs = qs;
    const pass = (v, top, max) => { const R = qmat(v.q), C = []; for (const p of this.pt) { const c = this.naar(R, v.t, p.X, p.Y); p.z = null; if (!c || c[0] < 12 || c[1] < 12 || c[0] > w - 13 || c[1] > h - 13) continue; p.z = c; C.push(p); } C.sort((a, b) => this.telt(b) - this.telt(a) || (b.g - b.b * 2) - (a.g - a.b * 2)); const M = [], nu = C.slice(0, max); for (const p of nu) { const m = this.zoek(p, P, R, v.t, p.z[0], p.z[1], top); if (m) M.push([p, m]); else if (this.goed) p.b++; } M.tot = nu.filter(p => this.telt(p)).length; return M; };
    const los = (v, M) => { const T = M.filter(m => this.telt(m[0])); let L = T, r = v; for (let it = 0; it < 4; it++) { if (L.length < 7) return null; r = refine(r, L.map(m => [m[0].X, m[0].Y]), L.map(m => [(m[1][0] - this.cx) / this.S, (m[1][1] - this.cy) / this.S]), 8); const R = qmat(r.q), e = M.map(([p, m]) => { const c = this.naar(R, r.t, p.X, p.Y); return c ? Math.hypot(c[0] - m[0], c[1] - m[1]) : 99; }), et = e.filter((_, i) => this.telt(M[i][0])), md = et.sort((a, b) => a - b)[et.length >> 1], lim = Math.max(1.1, Math.min(6, md * 2.6)), N = M.filter((m, i) => e[i] < lim && this.telt(m[0])); r.e2 = e; r.lim = lim; if (N.length === L.length && it) { L = N; break; } L = N; } return L.length < 7 || L.length < T.length * .35 ? null : { q: r.q, t: r.t, L, M, e: r.e2, lim: r.lim }; };
    // een sprong die niet bij de sensor of de ooghoogte past is een verkeerde vondst
    const kan = q => { const z = plekC(qmat(q.q), q.t)[2] / this.hoog, d = Math.abs(q.q.reduce((a, b, i) => a + b * q0[i], 0)); return z > .2 && z < 1.8 && (!qs || 2 * Math.acos(Math.min(1, d)) < .16); };
    let s = null, M; const fijn = (c, top, max) => { M = pass(c, top, max); let q = los(c, M); if (q) { M = pass(q, 1, 130); q = los(q, M) || q; } return q; }, sterk = q => q && kan(q) && q.L.length >= Math.max(12, q.M.tot * .35) && q.lim < 4;
    if (this.goed || this.zk < 1.5 || this.t < .2) { // ook net na het kwijtraken eerst dichtbij zoeken; de sensor loopt soms achter op het beeld
      s = fijn(v, qs ? 2 : 3, 50); if (!sterk(s)) for (const c of qs ? [stand(qv, .9), v, stand(q0, 0)] : [stand(o.q, 0)]) { const q = fijn(c, 3, 70); if (q && (!s || q.L.length > s.L.length)) s = q; if (sterk(s)) break; }
      if (!sterk(s) && this.goed && this.naast < 12) { this.nood = true; for (const c of [v, stand(qv, .9)]) { const q = fijn(c, 3, 90); if (q && (!s || q.L.length > s.L.length)) s = q; if (sterk(s)) break; } this.nood = false; } // te weinig houvast dichtbij, en de omgeving bleek tot nu toe hetzelfde vlak
      if (s && !(sterk(s) || this.goed && kan(s) && s.L.length >= Math.max(9, s.M.tot * .2) && s.lim < 3)) s = null; }
    if (!s) { let b = null; const pak = (c, n = 14, deel = .45) => { let m = pass(c, 2, 60), q = los(c, m); if (!q || q.L.length < 12) return; const tot = m.tot; m = pass(q, 1, 130); q = los(q, m); if (q && kan(q) && q.lim < 4 && q.L.length > Math.max(n, m.tot * deel, tot * .4) && (!b || q.L.length > b.L.length)) b = q; };
      for (const c of this.herken(P, v)) pak(c);
      if (!b && !this.goed && this.kf.length) { // om de beurt vanaf de plaats van elk eerder ijkbeeld proberen
        const Rv = qmat(v.q); if (this.zk > .3 && -Rv[8] > .25) { const s = this.hoog / -Rv[8], c = { q: v.q, t: uitC(Rv, [-Rv[6] * s, -Rv[7] * s, this.hoog]) }; for (const q of this.herken(P, c)) pak(q, 20, .5); } // wie de baan zoekt, kijkt meestal naar het midden ervan
        const K = this.kf[this.beurt = ((this.beurt || 0) + 1) % this.kf.length], c = { q: v.q, t: uitC(qmat(v.q), plekC(K.R, K.t)) }; if (!b) for (const q of this.herken(P, c, K)) pak(q, 24, .6); } s = b; }
    if (s && Math.hypot(...plekC(qmat(s.q), s.t).map((a, i) => a - Co[i])) < this.hoog * Math.min(9, .25 + this.zk * 1.2)) { // hoe langer kwijt, hoe verder je gelopen kunt zijn
      const nuC = plekC(qmat(s.q), s.t); s.M.forEach(([p], i) => { s.e[i] < s.lim ? p.g++ : p.b += 2; if (!p.ver) return; p.K.C ||= plekC(p.K.R, p.K.t); const d = Math.hypot(...nuC.map((a, j) => a - p.K.C[j])) / this.hoog; if (s.e[i] > 3.5) { if (d > .15) this.naast++; p.ok = 0; p.b += 3; } else if (d > .15 && s.e[i] < 1.6) p.ok++; });
      const Cn = plekC(qmat(s.q), s.t); this.v = this.goed ? Cn.map((a, i) => a - Co[i]) : null; this.w3 = this.goed ? qmul(s.q, inv(o.q)) : null; this.zk = 0; this.pose = { q: s.q, t: s.t }; this.n = s.L.length; this.goed++; this.pt = this.pt.filter(p => p.b < p.g * .6 + 14);
      // nieuw ijkbeeld als er weinig punten over zijn of de kijkhoek flink anders is
      if (this.t - this.kt > .25 && this.n >= 9) { const R = qmat(s.q), best = this.verschil(R, s.t, this.lijkt(R, s.t)); if (best > .22 || (this.n < 28 && best > .05)) this.sleutel(P, s.M.map(m => m[1])); }
      if (!qs && !this.recht && !(this.goed % 4)) { const q = this.waterpas(s.M.filter((_, i) => s.e[i] < s.lim)); if (q) { const wr = this.wr; this.zetNeer(q, g, w, h, null); this.wr = wr; } }
    } else { this.goed = 0; this.n = 0; this.zk += dt; this.v = null; this.w3 = null; this.pose = stand(q0, 0); } // kwijt: blijf staan, loop niet door
    return this.pose;
  }
}
