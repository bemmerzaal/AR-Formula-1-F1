/* Red Bull Racing en Toro Rosso per jaar: vorm per reglementperiode en kleurstelling per seizoen.
   De andere teams staan in index.html.
   Kleuren en plaats van opschriften zijn nagetekend op foto's van Wikimedia Commons (zie README).
   Alles wordt hier in code getekend; er zitten geen bestanden van derden in.
   Maten in meters: x naar voren, y omhoog, z naar rechts. */
window.AUTOS = ({ T, V3, Build, loft }) => {
const { PI } = Math, C = '#121416', mix = (a, b, t) => a + (b - a) * t, klem = (x, a, b) => Math.min(b, Math.max(a, x));
/* ---------- Plek op de sticker ---------- */
/* twee zijaanzichten (1,15 hoog), een bovenaanzicht (2,0) en een strook met losse vlakken (1,1) */
const MAAT = { x0: 2.9, b: 6, h: 5.4 }, PLEK = { fR: [.5, 4.6], fL: [1.5, 4.6], aR: [2.5, 4.66], aL: [3.5, 4.66], vV: [4.55, 4.5], vA: [4.55, 4.86] };
/* ---------- Bouwstenen ---------- */
/* dun vel P(u,v), u en v van 0 tot 1. Kant A kijkt langs Pu x Pv, kant B andersom. uA/uB: plek op de sticker */
const vel = (P, nu, nv, uA, uB) => { const p = [], ix = [], uv = []; for (const k of [0, 1]) { const o = k * (nu + 1) * (nv + 1), f = k ? uB : uA; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = P(i / nu, j / nv); p.push(...q); uv.push(...(f ? [...f(q, i / nu, j / nv), 1] : [0, 0, f === 0 ? 0 : 2])); if (i < nu && j < nv) { const a = o + i * (nv + 1) + j, b = a + nv + 1; k ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uvL', new T.Float32BufferAttribute(uv, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
/* zijplaat: veelhoek als rijen van onder naar boven [y, xvoor, xachter, z] */
const plaat = (B, rijen, q, col, plek, mid, in2 = C) => { const n = rijen.length - 1, rij = v => { const s = klem(v * n, 0, n - 1e-6), i = s | 0, f = s - i; return rijen[i].map((a, k) => mix(a, rijen[i + 1][k], f)); };
  const P = (u, v) => { const r = rij(v); return [mix(r[2], r[1], u), r[0], q * r[3]]; }, bui = plek && (p => [(plek[0] + q * (p[0] - mid[0])) / MAAT.b, 1 - (plek[1] - (p[1] - mid[1])) / MAAT.h]);
  B.add(vel(P, 6, n * 3, q > 0 ? bui : undefined, q > 0 ? undefined : bui), col);
  /* rand, zodat de plaat dikte heeft */
  B.add(vel((u, v) => { const r = rij(v); return [mix(r[2], r[1], u), r[0], q * (r[3] - .014)]; }, 6, n * 3), in2); };
/* vleugeldeel: z van z0 tot z1, koorde c, hoek a, f(z) geeft [dx, dy, dhoek, schaal] */
const vleugel = (B, { x, y, c, a, z0, z1, f = () => [0, 0, 0, 1], col, dik = .1, bol = .1, boven, onder, n = 10 }) => { if (z0 > z1) [z0, z1] = [z1, z0]; const P = kant => (u, v) => { const z = mix(z0, z1, u), [dx, dy, da, s] = f(z), t = v, k = c * s, yy = (-bol * 4 * t * (1 - t) + kant * dik * 1.5 * Math.sqrt(t) * (1 - t)) * k, h = a + da, X = -t * k, co = Math.cos(h), si = Math.sin(h); return [x + dx + X * co - yy * si * -1, y + dy - X * si + yy * co, z]; };
  B.add(vel(P(1), n, 6, undefined, boven === null ? undefined : boven || (q => [(q[0] + MAAT.x0) / MAAT.b, 1 - (3.3 + q[2]) / MAAT.h])), col); B.add(vel(P(-1), n, 6, onder, undefined), col); };
/* laat een deel van een vorm onbedrukt, anders schijnen opschriften van de zijkast door op wat erachter zit */
const kaal = (g, test) => { const p = g.attributes.position, u = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) if (test(p.getX(i), p.getY(i))) u[i * 3 + 2] = 2; g.setAttribute('uvL', new T.BufferAttribute(u, 3)); return g; };
const buis = (B, pts, r, col, n = 24) => B.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => V3(...q))), n, r, 8), col);

/* ---------- Periodes ---------- */
const PERIODE = j => j < 2017 ? '14' : j < 2022 ? '17' : j < 2026 ? '22' : '26';
/* wielen: [voor x, achter x, straal, breedte voor, breedte achter, buitenkant voor, buitenkant achter, velgstraal] */
const WIELEN = { 14: [1.75, -1.75, .332, .3, .37, .9, .9, .19], 17: [1.82, -1.8, .335, .35, .43, 1, 1, .19], 22: [1.8, -1.8, .36, .35, .43, 1, 1, .245], 26: [1.7, -1.7, .355, .32, .41, .95, .95, .245] };
const ROMP = {
  14: [[2.5, .33, .07, .05], [2.36, .37, .12, .08], [2.1, .43, .145, .105], [1.75, .475, .16, .125], [1.2, .5, .205, .15], [.72, .5, .27, .18], [.25, .48, .32, .21], [-.3, .46, .33, .22], [-.9, .41, .24, .19], [-1.5, .35, .14, .14], [-2.1, .35, .07, .1], [-2.35, .35, .04, .06]],
  17: [[2.7, .27, .075, .045], [2.55, .31, .105, .065], [2.3, .37, .125, .09], [1.82, .46, .155, .12], [1.25, .5, .2, .145], [.75, .5, .265, .175], [.3, .48, .32, .205], [-.3, .46, .32, .22], [-.9, .39, .22, .18], [-1.5, .33, .12, .12], [-2.1, .33, .055, .08], [-2.35, .34, .035, .06]],
  22: [[2.66, .2, .1, .045], [2.5, .245, .135, .06], [2.25, .33, .15, .085], [1.8, .46, .165, .115], [1.25, .52, .2, .14], [.75, .52, .26, .17], [.3, .49, .31, .205], [-.3, .46, .31, .22], [-.9, .38, .22, .17], [-1.5, .32, .12, .11], [-2.1, .32, .055, .08], [-2.35, .33, .035, .06]],
  26: [[2.52, .2, .11, .05], [2.36, .245, .14, .062], [2.1, .34, .155, .09], [1.7, .46, .17, .115], [1.2, .51, .2, .14], [.72, .51, .26, .17], [.3, .49, .31, .205], [-.3, .46, .31, .22], [-.9, .38, .22, .17], [-1.45, .32, .12, .11], [-2, .33, .06, .1], [-2.25, .33, .035, .06]] };
const KAP = {
  14: [[-.35, .84, .1, .13, 0, 2.3], [-.44, .825, .13, .17, 0, 2.3], [-.8, .76, .13, .21, 0, 2.2], [-1.25, .67, .085, .22, 0, 2], [-1.7, .57, .045, .18, 0, 2], [-2.05, .48, .02, .11, 0, 2]],
  17: [[-.35, .84, .095, .13, 0, 2.3], [-.44, .825, .12, .165, 0, 2.3], [-.8, .765, .115, .205, 0, 2.2], [-1.25, .685, .07, .23, 0, 2], [-1.7, .61, .032, .22, 0, 2], [-2.02, .53, .014, .2, 0, 2]],
  22: [[-.35, .85, .095, .12, 0, 2.3], [-.44, .835, .12, .155, 0, 2.3], [-.8, .775, .125, .2, 0, 2.2], [-1.25, .69, .085, .235, 0, 2], [-1.7, .6, .035, .24, 0, 2], [-2.02, .52, .014, .23, 0, 2]],
  26: [[-.35, .84, .1, .115, 0, 2.3], [-.44, .825, .125, .15, 0, 2.3], [-.8, .77, .125, .19, 0, 2.2], [-1.2, .69, .085, .22, 0, 2], [-1.6, .6, .035, .225, 0, 2], [-1.9, .52, .014, .2, 0, 2]] };
/* zijkasten: [x, hoogte, halve breedte, halve hoogte, zijwaarts, hoekigheid] */
const KAST = {
  14: [[.42, .43, .13, .15, .48, 4], [.3, .425, .17, .18, .49, 4], [-.2, .41, .19, .19, .475, 3.4], [-.75, .36, .17, .17, .41, 3], [-1.3, .28, .11, .12, .27, 2.6], [-1.75, .22, .05, .07, .16, 2.2]],
  17: [[.36, .47, .15, .13, .5, 4.5], [.24, .425, .2, .19, .51, 4.5], [-.25, .375, .215, .235, .495, 4.2], [-.8, .34, .185, .2, .42, 3.6], [-1.3, .28, .12, .14, .28, 3], [-1.8, .23, .05, .07, .16, 2.2]],
  22: [[.44, .56, .17, .055, .5, 4], [.3, .52, .22, .11, .5, 3.6], [-.2, .47, .24, .16, .49, 3.2], [-.8, .39, .235, .14, .46, 2.8], [-1.3, .29, .18, .1, .38, 2.5], [-1.8, .19, .09, .05, .26, 2.2]],
  26: [[.4, .55, .15, .065, .45, 4], [.28, .5, .2, .12, .46, 3.6], [-.2, .45, .215, .165, .45, 3.2], [-.8, .375, .2, .145, .41, 2.8], [-1.25, .29, .15, .105, .33, 2.5], [-1.7, .2, .07, .06, .22, 2.2]] };

const voorvleugel = (e, L, b, d, q) => { const K = { 14: { B: .82, zi: .24, n: 4, x: 2.64, dx: .085, c: .1, y: .075, op: .062, sp: .02 }, 17: { B: L.jaar > 2018 ? .985 : .89, zi: .2, n: 5, x: 2.72, dx: .088, c: .098, y: .075, op: .046, sp: .013 }, 22: { B: .96, zi: .1, n: 4, x: 2.64, dx: .112, c: .125, y: .095, op: .052, sp: .02 }, 26: { B: .9, zi: .11, n: 3, x: 2.52, dx: .13, c: .14, y: .095, op: .05, sp: .02 } }[e], B = K.B;
  for (let i = 0; i < K.n; i++) { const f = z => { const t = klem((Math.abs(z) - K.zi) / (B - K.zi), 0, 1), lift = e == '17' && L.jaar > 2018 ? Math.sin(PI * Math.min(1, t * 1.15 + .1)) * .9 + .1 : e == '14' ? .35 + .65 * t : e == '22' ? .45 + .9 * t * t : .55 + .45 * Math.sin(PI * t); return [-.13 * t ** 1.5, i * K.op * lift + (e == '22' ? .1 * t ** 7 : 0), i * .16 * lift, 1]; };
    vleugel(b, { x: K.x - i * K.dx, y: K.y + i * K.sp, c: K.c, a: .06 + i * .1, z0: q * (i ? K.zi + (e == '14' ? .06 : 0) : e == '14' || e == '17' ? 0 : K.zi), z1: q * B, f, col: L.vleugel(i), dik: .06, bol: .08, boven: i ? 0 : null }); }
  /* eindplaat */
  const X = K.x - .1;
  if (e == '14') { plaat(b, [[.05, X + .1, X - .36, B], [.17, X + .07, X - .38, B], [.28, X - .1, X - .38, B]], q, L.vplaat, PLEK[q > 0 ? 'fR' : 'fL'], [X - .16, .17]); d.box(.24, .01, .2, X - .22, .3, q * .7, C, -.2); d.box(.02, .13, .2, X - .3, .24, q * .62, C); }
  if (e == '17') { plaat(b, [[.05, X + .06, X - .46, B], [.16, X + .03, X - .47, B + .012], [.27, X - .1, X - .47, B + .02]], q, L.vplaat, PLEK[q > 0 ? 'fR' : 'fL'], [X - .24, .16]); d.box(.5, .012, .05, X - .2, .05, q * (B + .02), C); if (L.jaar < 2019) { d.box(.26, .01, .22, X - .2, .3, q * .76, C, -.24); for (const z of [.55, .66, .77]) d.box(.2, .07, .008, X - .22, .33, q * z, C, -.2); } }
  if (e == '22') plaat(b, [[.07, X + .08, X - .44, B - .05], [.12, X + .04, X - .46, B], [.24, X - .05, X - .47, B + .022], [.39, X - .24, X - .46, B + .03]], q, L.vplaat, PLEK[q > 0 ? 'fR' : 'fL'], [X - .27, .2]);
  if (e == '26') { plaat(b, [[.06, X + .06, X - .42, B - .02], [.14, X + .02, X - .44, B], [.27, X - .14, X - .43, B + .02]], q, L.vplaat, PLEK[q > 0 ? 'fR' : 'fL'], [X - .22, .165]); d.box(.44, .012, .13, X - .24, .06, q * (B + .03), C, -.03); d.box(.3, .012, .1, X - .28, .2, q * (B + .05), L.vplaat, -.1); }
  for (const [x, z] of e == '14' ? [[X - .02, .1]] : e == '17' ? [[X, .085]] : []) d.box(.28, .17, .014, x, .19, q * z, C); };

const achtervleugel = (e, L, b, d) => { const W = (plek, om) => (p, u, v) => [(plek[0] + (om ? .5 - u : u - .5) * .96) / MAAT.b, 1 - (plek[1] + (.5 - v) * .3) / MAAT.h];
  const [s, y0, h0, x0] = { 14: [.375, .86, .1, -2.2], 17: [.475, .74, .1, -2.14], 22: [.48, .8, .1, -2.1], 26: [.47, .79, .09, -2] }[e], tip = z => { const t = Math.abs(z) / s; return e == '22' ? [0, -.13 * t ** 9, 0, 1] : e == '14' ? [0, 0, 0, 1] : [0, 0, -.06 * (1 - t * t), 1]; };
  /* het hoofdblad draagt op de bovenkant de tekst vV, de klep draagt achterop vA */
  vleugel(b, { x: x0, y: y0, c: .27, a: .12, z0: -s, z1: s, f: tip, col: L.ablad, dik: .09, bol: .14, n: 24 });
  vleugel(b, { x: x0 - .2, y: y0 + .055, c: .2, a: e == '26' ? .5 : .78, z0: -s, z1: s, f: tip, col: L.aklep, dik: .06, bol: .1, n: 24, boven: W(PLEK.vV, 1), onder: W(PLEK.vA, 0) });
  if (e == '26') vleugel(b, { x: x0 - .36, y: y0 + .15, c: .14, a: 1, z0: -s, z1: s, col: L.aklep, dik: .05, n: 16 });
  const top = { 14: .985, 17: .9, 22: .93, 26: .95 }[e];
  for (const q of [-1, 1]) { const pk = PLEK[q > 0 ? 'aR' : 'aL'];
    if (e == '14') plaat(b, [[.4, x0 - .08, x0 - .3, s], [.62, x0 + .02, x0 - .42, s], [.82, x0 + .07, x0 - .43, s], [top, x0 + .05, x0 - .43, s]], q, L.aplaat, pk, [x0 - .18, .74]);
    if (e == '17') plaat(b, [[.34, x0 - .02, x0 - .3, s - .04], [.52, x0 + .02, x0 - .4, s - .02], [.56, x0 + .1, x0 - .46, s], [.74, x0 + .1, x0 - .5, s + .012], [top, x0 - .02, x0 - .53, s + .025]], q, L.aplaat, pk, [x0 - .2, .68]);
    if (e == '22') plaat(b, [[.24, x0 - .1, x0 - .32, s - .02], [.5, x0 + .02, x0 - .38, s], [.68, x0 + .08, x0 - .42, s + .01], [.8, x0 + .06, x0 - .44, s + .004], [.87, x0 - .02, x0 - .44, s - .012], [.91, x0 - .14, x0 - .43, s - .045]], q, L.aplaat, pk, [x0 - .18, .66]);
    if (e == '26') plaat(b, [[.34, x0 - .1, x0 - .34, s - .03], [.6, x0 + .04, x0 - .44, s], [.8, x0 + .05, x0 - .48, s + .01], [top, x0 - .06, x0 - .5, s + .015]], q, L.aplaat, pk, [x0 - .2, .7]);
    d.box(.12, e == '14' ? .5 : .42, .016, x0 - .04, e == '14' ? .64 : .56, q * (e == '14' ? .05 : .07), C, .12); }
  if (e == '22') for (const [x, y, a] of [[x0 - .1, .4, .3], [x0 - .22, .46, .6]]) vleugel(d, { x, y, c: .16, a, z0: -s + .02, z1: s - .02, f: z => [0, -.1 * (1 - Math.min(1, Math.abs(z) / .2)) ** 2, 0, 1], col: C, n: 14 });
  if (e == '14') vleugel(d, { x: x0 - .05, y: .36, c: .2, a: .3, z0: -s, z1: s, col: C });
  if (L.jaar == 2017) { b.add(vel((u, v) => [mix(-1.1, -2.05, u), mix(.7 - .16 * u, .945 - .03 * u, v), 0], 8, 4, 0, 0), L.kap); d.box(.1, .012, .7, -1.96, .78, 0, C, -.1); }
  if (L.jaar == 2018) d.box(.07, .012, .66, -1.95, .68, 0, C, -.1);
  if (e != '14') { const f = L.jaar == 2017 ? 0 : 1; if (f) b.add(vel((u, v) => [mix(-1.35, -2.04, u), mix(.62, .875 - .14 * u, v), 0], 6, 3, 0, 0), L.kap); } };

const bouw = (L, b, d) => { const e = L.vorm = PERIODE(L.jaar), [xf, xr, R, , , zf, zr] = WIELEN[e], W = WIELEN[e], iF = zf - W[3] - .02, iR = zr - W[4] - .02;
  b.add(kaal(loft(ROMP[e], 32), x => x < .38), L.romp); b.add(kaal(loft(KAP[e], 24), (x, y) => e >= '22' && x > -1.35 && y < .655), L.kap);
  /* neuspunt: het duimpje van 2014-2016 en de punt van 2017-2021 */
  if (e == '14') b.add(loft([[2.72, .24, .035, .03], [2.6, .265, .045, .038], [2.4, .33, .055, .05], [2.2, .38, .06, .05]], 16, 3), L.neuspunt || L.romp);
  if (e == '17') b.add(loft([[2.84, .215, .035, .028], [2.7, .24, .05, .04], [2.5, .3, .07, .05]], 16, 3), L.neuspunt || L.romp);
  d.add(new T.CircleGeometry(.1, 20), '#050607', new T.Matrix4().makeTranslation(-.344, .845, 0).multiply(new T.Matrix4().makeRotationY(PI / 2)).multiply(new T.Matrix4().makeScale(.86, 1.15, 1)));
  for (const q of [-1, 1]) {
    b.add(loft(KAST[e].map(s => [s[0], s[1], s[2], s[3], q * s[4], s[5]]), 28), L.kast);
    { const s = KAST[e][0]; d.box(.02, s[3] * 1.5, s[2] * 1.55, s[0] + .004, s[1], q * s[4], '#050607'); }
    /* schouders naast de cockpit */
    b.add(loft([[.42, .69, .02, .02, q * .27, 2], [.15, .71, .05, .065, q * .27, 2.4], [-.3, .74, .07, .1, q * .19, 2.4], [-.55, .75, .05, .1, q * .1, 2.2]], 14), L.romp);
    if (e >= '22') b.add(loft([[-.1, .62, .03, .03, q * .28, 2.2], [-.6, .62, .09, .085, q * .22, 2.4], [-1.2, .54, .075, .085, q * .17, 2.3], [-1.75, .45, .035, .05, q * .12, 2]], 16), L.kap);
    /* spiegel */
    b.box(.06, .065, .17, .62, .78, q * .5, L.spiegel, 0, q * .12); d.rod([.6, .75, q * .45], [.54, .63, q * .27], .011, C); if (e != '14') d.rod([.6, .75, q * .54], [.42, .58, q * .55], .01, C);
    /* luchtgeleiders */
    if (e == '14') { d.box(.5, .28, .014, .78, .27, q * .5, C, 0, q * .16); d.box(.3, .22, .014, 1.1, .24, q * .34, C, 0, q * .2); }
    if (e == '17') { for (const [x, z, h, l] of [[1.22, .3, .2, .3], [1.02, .4, .24, .3], [.84, .52, .28, .26], [.68, .62, .3, .22], [.56, .7, .32, .16]]) d.box(l, h, .012, x, .08 + h / 2, q * z, C, 0, q * .24); d.box(.34, .012, .2, .6, .4, q * .62, C, .1); for (let i = 0; i < 5; i++) d.box(.05, .09, .008, .74 - i * .085, .1, q * (.68 + i * .012), C, .3, q * .3); }
    if (e == '22') { for (const [i, z] of [.32, .44, .56, .68].entries()) d.box(.4 - i * .05, .2 - i * .02, .012, .9 - i * .05, .17, q * z, C, 0, q * (.12 + i * .05)); d.add(vel((u, v) => [mix(.95, .2, u), mix(.27 - .1 * u, .1, v ** .6), q * mix(.3, .76, v)], 8, 8), C); d.box(.9, .05, .014, -.35, .12, q * .775, C); for (let i = 0; i < 4; i++) d.box(.14, .012, .03, -.55 - i * .2, .13, q * .79, C, .2); }
    if (e == '26') { for (const [x, y, l] of [[.95, .32, .34], [.93, .22, .42], [.9, .12, .46]]) d.box(l, .07, .014, x, y, q * .6, C, .06, q * -.1); for (const x of [1.1, .78]) d.box(.014, .28, .014, x, .22, q * .6, C); d.box(.7, .04, .014, -.4, .12, q * .71, C); }
    /* ophanging */
    for (const [y0, y1, x1] of [[.48, .47, -.3], [.48, .46, .3], [.22, .37, -.35], [.22, .37, .3], [.3, .42, .12]]) d.rod([xf, y0, q * iF], [xf + x1, y1, q * .15], .014, C);
    d.rod([xf, e == '22' ? .46 : .24, q * iF], [xf - .1, e == '22' ? .36 : .52, q * .17], .015, C);
    for (const [y0, y1, x1] of [[.5, .44, .35], [.5, .44, -.2], [.2, .27, .4], [.2, .27, -.25], [.3, .33, -.1]]) d.rod([xr, y0, q * iR], [xr + x1, y1, q * .1], .015, C);
    /* remkoeling */
    d.box(.3, .3, .05, xf, R, q * iF, C); d.box(.34, .36, .06, xr, R, q * iR, C);
    voorvleugel(e, L, b, d, q); }
  /* vloer, diffuser */
  const vw = { 14: .69, 17: .79, 22: .79, 26: .72 }[e], fl = new T.Shape([[.72, -.3], [.45, -vw], [-1.05, -vw], [-1.3, -.56], [-2.1, -.52], [-2.1, .52], [-1.3, .56], [-1.05, vw], [.45, vw], [.72, .3]].map(q => new T.Vector2(...q)));
  d.add(new T.ExtrudeGeometry(fl, { depth: .03, bevelEnabled: false }), C, new T.Matrix4().makeTranslation(0, .09, 0).multiply(new T.Matrix4().makeRotationX(PI / 2)));
  for (let i = -3; i <= 3; i++) d.box(.42, .15, .01, -2.12, .17, i * .16, C); d.box(.5, .012, 1, -2.1, .215, 0, C, -.28);
  d.rod([-1.9, .36, 0], [-2.36, .42, 0], .045, '#2b2d30');
  achtervleugel(e, L, b, d);
  /* cockpit, helm, stuur, airboxcamera */
  d.add(new T.CylinderGeometry(1, 1, .02, 28), '#08090a', new T.Matrix4().makeTranslation(.16, .684, 0).multiply(new T.Matrix4().makeScale(.44, 1, .21)));
  b.add(new T.SphereGeometry(.135, 26, 20), L.helm, new T.Matrix4().makeTranslation(-.04, .8, 0).multiply(new T.Matrix4().makeScale(1.12, 1, .95)));
  d.add(new T.SphereGeometry(.137, 18, 8, -.95, 1.9, 1.15, .45), '#101317', new T.Matrix4().makeTranslation(-.035, .8, 0).multiply(new T.Matrix4().makeRotationY(PI)).multiply(new T.Matrix4().makeScale(1.13, 1, .97)));
  d.box(.03, .11, .2, .34, .71, 0, '#1b1e21', -.4); for (const q of [-1, 1]) d.rod([.02, .66, q * .13], [.32, .72, q * .1], .035, L.pak);
  d.box(.17, .035, .26, -.5, 1.05, 0, L.tcam); d.box(.06, .09, .04, -.5, 1.01, 0, C); d.rod([1.2, .64, 0], [1.2, .9, 0], .005, C);
  if (L.jaar > 2017) { buis(d, [[-.42, .82, -.27], [-.1, .915, -.3], [.28, .94, -.235], [.47, .935, -.1], [.52, .93, 0], [.47, .935, .1], [.28, .94, .235], [-.1, .915, .3], [-.42, .82, .27]], .029, L.halo, 40); buis(d, [[.52, .93, 0], [.58, .86, 0], [.72, .66, 0]], .02, L.halo, 8); }
};

/* ---------- Tekenen ---------- */
const LET = { st: '"Saira Condensed","Arial Narrow",sans-serif', rb: 'Jost,Futura,"Trebuchet MS",sans-serif', or: 'Michroma,"Arial Black",sans-serif', ho: '"Roboto Slab",Rockwell,Georgia,serif', sa: 'Arial,Helvetica,sans-serif' }, DIK = { st: 700, rb: 800, or: 400, ho: 900, sa: 700 };
/* tekenaar in automaten: (cx, cy) is waar x=0, y=0 ligt op de sticker, q=-1 spiegelt de plek maar niet de letters */
const pen = (g, k, cx, cy, q) => { const X = x => (cx + q * x) * k, Y = y => (cy - y) * k, S = { q, g, k, X, Y,
  /* tekst op hoogte h; br dwingt een breedte af */
  t(t, x, y, h, col, o = {}) { const f = o.f || 'st'; g.save(); g.translate(X(x), Y(y)); if (o.r) g.rotate(-o.r * q); if (o.draai) g.rotate(o.draai); g.font = `${o.i ? 'italic ' : ''}${DIK[f]} ${h * k * 1.38}px ${LET[f]}`; const w = o.br ? o.br * k / g.measureText(t).width : o.w || 1; g.transform(w, 0, o.sl || 0, 1, 0, 0); if (o.rand) { g.lineJoin = 'round'; g.strokeStyle = o.rand; g.lineWidth = h * k * (o.rd || .2); g.strokeText(t, 0, 0); } g.fillStyle = col; g.fillText(t, 0, 0); if (o.vet) { g.strokeStyle = col; g.lineWidth = h * k * o.vet; g.strokeText(t, 0, 0); } g.restore(); },
  pad(pts) { g.beginPath(); pts.forEach((p, i) => p.length == 2 ? (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))) : g.bezierCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3]), X(p[4]), Y(p[5]))); },
  f(col, pts) { S.pad(pts); g.closePath(); g.fillStyle = col; g.fill(); },
  l(col, lw, pts) { S.pad(pts); g.lineWidth = lw * k; g.strokeStyle = col; g.stroke(); },
  r(col, x0, y0, x1, y1) { S.f(col, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); },
  o(col, x, y, rx, ry = rx, rand, lw) { g.beginPath(); g.ellipse(X(x), Y(y), rx * k, ry * k, 0, 0, 7); if (col) { g.fillStyle = col; g.fill(); } if (rand) { g.strokeStyle = rand; g.lineWidth = lw * k; g.stroke(); } },
  verloop(pts, a, b, kl) { const v = g.createLinearGradient(X(a[0]), Y(a[1]), X(b[0]), Y(b[1])); kl.forEach(([p, c]) => v.addColorStop(p, c)); S.f(v, pts); },
  vlag(x, y, cols) { cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(X(x) - .035 * k, Y(y) + (i * .0145 - .022) * k, .07 * k, .0147 * k); }); } }; return S; };
/* springende stier, zelf getekend: neus op 0, staart op 1, hoogte 0..1 */
const STIER = [[0.0, 0.348], [0.051, 0.371], [0.08, 0.393], [0.084, 0.337], [0.063, 0.281], [0.034, 0.247], [0.076, 0.252], [0.11, 0.303], [0.127, 0.247], [0.139, 0.202], [0.181, 0.191], [0.219, 0.157], [0.245, 0.191], [0.27, 0.247], [0.283, 0.124], [0.308, 0.108], [0.346, 0.067], [0.405, 0.011], [0.443, 0.045], [0.46, 0.112], [0.485, 0.146], [0.492, 0.225], [0.473, 0.265], [0.439, 0.258], [0.422, 0.191], [0.401, 0.108], [0.363, 0.124], [0.348, 0.18], [0.371, 0.247], [0.414, 0.31], [0.473, 0.308], [0.54, 0.285], [0.582, 0.337], [0.591, 0.247], [0.624, 0.157], [0.675, 0.124], [0.743, 0.153], [0.81, 0.094], [0.861, 0.101], [0.895, 0.056], [0.954, 0.049], [0.996, 0.094], [0.983, 0.202], [0.954, 0.247], [0.937, 0.297], [0.903, 0.333], [0.878, 0.292], [0.869, 0.258], [0.844, 0.326], [0.819, 0.387], [0.768, 0.4], [0.759, 0.49], [0.81, 0.461], [0.861, 0.494], [0.878, 0.607], [0.869, 0.719], [0.903, 0.753], [0.913, 0.894], [0.861, 0.881], [0.806, 0.865], [0.789, 0.798], [0.806, 0.719], [0.835, 0.652], [0.823, 0.584], [0.785, 0.566], [0.734, 0.652], [0.675, 0.753], [0.616, 0.809], [0.557, 0.899], [0.489, 0.944], [0.414, 0.998], [0.304, 0.998], [0.179, 0.978], [0.143, 0.843], [0.11, 0.663], [0.08, 0.483], [0.063, 0.393], [0.025, 0.364]];
const SPIER = [[[0.291, 0.894], [0.268, 0.843], [0.268, 0.787], [0.27, 0.724]], [[0.28, 0.618], [0.291, 0.472], [0.333, 0.449], [0.338, 0.382]], [[0.338, 0.382], [0.316, 0.315], [0.3, 0.247], [0.302, 0.175]], [[0.235, 0.465], [0.253, 0.404], [0.278, 0.393], [0.308, 0.427]], [[0.422, 0.461], [0.439, 0.393], [0.426, 0.337], [0.397, 0.281]], [[0.584, 0.521], [0.616, 0.27], [0.675, 0.236], [0.835, 0.175]], [[0.127, 0.438], [0.127, 0.517], [0.16, 0.539], [0.173, 0.591]], [[0.873, 0.292], [0.895, 0.236], [0.911, 0.202], [0.941, 0.169]], [[0.173, 0.591], [0.181, 0.562], [0.184, 0.528], [0.184, 0.494]]];
/* x0, y0 is de plek van de neus onderaan; kan laat de rug naar achteren aflopen */
const stier = (S, x0, y0, l, h, rood, rand, lw = .03, kan = 0) => { const { g, k } = S, pt = ([u, v]) => [S.X(x0 - u * l), S.Y(y0 + v * h - u * kan)], P = STIER.map(pt), n = P.length; g.beginPath(); g.moveTo((P[0][0] + P[n - 1][0]) / 2, (P[0][1] + P[n - 1][1]) / 2); P.forEach((p, i) => { const r = P[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + r[0]) / 2, (p[1] + r[1]) / 2); }); g.closePath(); g.lineJoin = 'round'; if (rand) { g.strokeStyle = rand; g.lineWidth = lw * 2 * k; g.stroke(); } g.fillStyle = rood; g.fill();
  if (rand) { g.lineCap = 'round'; g.strokeStyle = rand; g.lineWidth = h * .028 * k; for (const q of SPIER) { const [a, b, c, d] = q.map(pt); g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...c, ...d); g.stroke(); } } };
const TEAM = {};

/* ---------- Red Bull Racing en Toro Rosso ---------- */
const GEEL = '#fbb416', ROOD = '#e3202b', WIT = '#f4f4f1';
TEAM.rb = (j, no, n) => { const mat = j > 2015 && j < 2026, N = j == 2014 ? '#191a4c' : j == 2026 ? '#0a1749' : '#12162a', hoog = j > 2021, kapTop = j > 2021 ? .99 : .985, tcam = n == 2 ? '#dff02a' : '#16181b', e = PERIODE(j), xn = { 14: 2.02, 17: 2.12, 22: 2.1, 26: 1.95 }[e];
  return { metal: mat ? .1 : .5, mat, romp: N, kap: N, kast: N, neuspunt: GEEL, spiegel: j == 2016 ? N : N, vplaat: j < 2017 ? ROOD : '#14172a', vleugel: i => j == 2026 || hoog ? '#14172a' : '#15182a', ablad: '#14172a', aklep: '#14172a', aplaat: j < 2017 ? ROOD : '#14172a', halo: '#15171f', pak: '#1a2148', tcam, velg: '#8b9197', dop: j > 2021 ? '#14161a' : 0, naaf: j > 2021 ? '#d9cf3a' : 0,
    zij(S) {
      if (j == 2026) { /* ruitjespatroon in de glanslak */ for (let x = -2; x < 2; x += .07) for (let y = .3; y < .95; y += .07) S.r('rgba(50,84,200,.14)', x, y, x + .034, y + .034); S.verloop([[.5, .2], [-1.9, .16], [-1.9, .36], [-.9, .34], [.5, .42]], [0, .44], [0, .22], [[0, 'rgba(12,13,18,0)'], [1, '#0e0f14']]); }
      if (j == 2014) S.verloop([[2, .3], [-1.9, .2], [-1.9, .4], [.3, .5], [2, .46]], [0, .5], [0, .25], [[0, 'rgba(74,36,140,0)'], [1, 'rgba(84,38,150,.85)']]);
      /* gele luchtinlaat die overloopt in de stier */
      S.f(GEEL, [[-.33, 1.02], [-.33, .72], [-.5, .7], [-.62, .7], [-.82, .7], [-.95, .8], [-.95, 1.02]]);
      const l = { 14: 1.34, 17: 1.3, 22: 1.28, 26: 1.2 }[e]; stier(S, -.46, .64, l, kapTop - .64, ROOD, GEEL, .013);
      /* neus */
      S.f(GEEL, [[3.1, .1], [3.1, .6], [xn + .1, .6], [xn - .12, .5], [xn - .02, .42], [xn - .02, .1]]); stier(S, xn + .3, e > '17' ? .28 : .33, .44, .17, ROOD, GEEL, .012, -.35);
      /* rode lijn langs het chassis */
      if (j < 2026) S.l(ROOD, .016, [[xn - .2, .56], [1.2, .6, .9, .605, .62, .605]]);
      const o = { f: 'rb', rand: 0 };
      if (j < 2022) { const y = .405; S.t('Red\u2009Bull', -.36, y - .035, .2, ROOD, { ...o, br: 1.02, vet: .03, ...(j == 2014 ? { rand: WIT, rd: .16 } : {}) }); if (j > 2016) S.l(ROOD, .018, [[.2, .575], [-.1, .56, -.4, .555, -.72, .58]]); }
      else { S.t('ORACLE', -.34, j == 2026 ? .435 : .445, .11, WIT, { f: 'or', br: .92, vet: .09, r: -.03 }); S.t('Red\u2009Bull', -1.08, j == 2026 ? .565 : .575, j == 2026 ? .11 : .1, ROOD, { ...o, br: j == 2026 ? .44 : .42, r: -.06, vet: .03, ...(j == 2026 ? { rand: WIT, rd: .22 } : {}) }); }
      /* startnummer achter op de motorkap */
      if (j > 2016) S.t(no, e == '26' ? -1.72 : -1.83, j == 2017 ? .83 : .715, j == 2017 ? .15 : .13, ROOD, { f: 'rb', vet: .07, ...(j == 2026 ? { rand: WIT, rd: .35 } : {}) });
      else S.t(no, .33, .48, .07, ROOD, { f: 'rb' });
      /* partners per seizoen */
      const m = { 2014: ['RENAULT', -1.42, .58], 2016: ['TAG Heuer', -1.42, .615], 2017: ['TAG Heuer', -1.42, .615], 2018: ['TAG Heuer', -1.42, .615], 2019: ['HONDA', -1.47, .6], 2021: ['HONDA', -1.47, .6], 2025: ['HONDA', -1.64, .6], 2026: ['Ford', -1.66, .53] }[j];
      if (m[0] == 'HONDA') S.t('HONDA', m[1], m[2], .07, WIT, { f: 'ho', br: .42, vet: .04 }); else if (m[0] == 'Ford') { S.o('#1747a6', m[1], m[2], .09, .038, WIT, .007); S.t('Ford', m[1], m[2], .04, WIT, { f: 'ho', i: 1 }); } else S.t(m[0], m[1], m[2], .062, WIT, { f: 'sa', br: .38 });
      const romp = { 2014: ['INFINITI', 1.05, .5, 'or'], 2018: ['ASTON MARTIN', .98, .545, 'sa'], 2019: ['ASTON MARTIN', .98, .545, 'sa'], 2021: ['ORACLE', .98, .54, 'or'], 2025: ['1Password', 1, .56, 'sa'], 2026: ['CARLYLE', .98, .555, 'ho'] }[j]; if (romp) S.t(romp[0], romp[1], romp[2], .05, WIT, { f: romp[3], br: romp[0] == 'ORACLE' ? .5 : .42 });
      S.t({ 2016: 'exness', 2019: 'citrix', 2021: 'citrix', 2025: 'ROKT', 2026: 'ROKT' }[j] || '', -.02, .715, .045, WIT, { f: 'sa' });
      if (j < 2026) { S.o('#f08a1c', .82, .27, .11, .04, '#c8102e', .007); S.t('RAUCH', .82, .27, .04, '#8d1420', { f: 'sa' }); }
      S.t(j > 2021 ? 'SIEMENS' : j == 2016 ? 'AT&T' : 'SIEMENS', -1.06, .33, .026, WIT, { f: 'sa' }); S.t('HEXAGON', -1.3, .32, .022, WIT, { f: 'sa' }); },
    boven(U) { U.r(GEEL, xn + .02, -.15, 3.1, .15); U.f(ROOD, [[xn + .24, -.17], [xn + .3, 0], [xn + .24, .17], [xn - .12, .17], [xn - .04, 0], [xn - .12, -.17]]); U.r(GEEL, -.66, -.1, -.33, .1); U.f(ROOD, [[-.58, -.1], [-.54, 0], [-.58, .1], [-1, .07], [-1.3, .03], [-1.3, -.03], [-1, -.07]]);
      U.t(no, xn - .32, 0, .12, j == 2026 ? ROOD : j < 2017 ? WIT : ROOD, { f: 'rb', vet: .06, draai: -PI / 2, ...(j == 2026 ? { rand: WIT, rd: .3 } : {}) }); U.t({ 2016: 'Hisense', 2019: 'citrix', 2021: 'TAG Heuer', 2025: 'VISA', 2026: 'VISA' }[j] || 'PIRELLI', xn - .55, 0, .045, WIT, { f: 'sa', draai: -PI / 2 });
      for (const q of [-1, 1]) { if (j > 2021) { U.t('VISA', e == '26' ? 2.27 : 2.3, q * .5, .09, WIT, { f: 'sa', i: 1, draai: -PI / 2, br: .3 }); U.r(ROOD, e == '26' ? 2.06 : 2.1, q * .28, e == '26' ? 2.09 : 2.14, q * .8); }
        else for (let i = 0; i < 5; i++) { const z = .34 + i * .11; U.f(ROOD, [[2.24, q * z], [2.24, q * (z + .07)], [2.38, q * (z + .11)], [2.5, q * (z + .06)], [2.5, q * (z + .01)], [2.37, q * (z + .05)]]); } } },
    vplaatT(E) { const a = { 2014: 'TOTAL', 2016: 'TOTAL', 2017: 'Mobil 1', 2018: 'Mobil 1', 2019: 'Mobil 1', 2021: 'Mobil 1', 2025: 'Esso', 2026: 'Mobil 1' }[j]; if (a == 'Esso') { E.o(WIT, -.06, -.02, .1, .065); E.t('Esso', -.06, -.02, .06, '#1b2350', { f: 'sa' }); } else E.t(a, -.02, -.02, .08, WIT, { f: 'sa', br: .32 }); },
    aplaatT(E) { if (j < 2017) { E.r('#14172a', -.4, .09, .4, .4); E.t('AT&T', -.04, .15, .05, WIT, { f: 'sa' }); E.t('TOTAL', -.02, 0, .08, WIT, { f: 'sa', br: .34 }); } else if (j < 2022) { E.f(ROOD, [[.36, .04], [-.36, .07], [-.34, -.1], [.14, -.11]]); E.t('ESSO', -.06, -.022, .085, WIT, { f: 'ho', br: .3 }); E.t('AT&T', -.1, .13, .045, WIT, { f: 'sa' }); } else { E.t('Mobil 1', -.04, .05, .08, WIT, { f: 'sa', br: .34 }); E.t('Heineken', -.06, -.08, .035, '#b9c2c9', { f: 'ho' }); } },
    vleugelT(E, k) { const a = { 2014: ['INFINITI', WIT, 'or'], 2016: ['Red\u2009Bull', ROOD, 'rb'], 2017: ['Red\u2009Bull', ROOD, 'rb'], 2018: ['ASTON MARTIN', WIT, 'sa'], 2019: ['ASTON MARTIN', WIT, 'sa'], 2021: ['HONDA', WIT, 'ho'], 2025: ['ORACLE', WIT, 'or'], 2026: ['ORACLE', WIT, 'or'] }[j]; E.t(a[0], 0, 0, .11, a[1], { f: a[2], br: .66, vet: .03 }); } }; };
TEAM.str = (j, no, n) => { const N = '#14235a', G = '#c59a4b', R = '#cf1f2c'; return { metal: .5, romp: N, kap: N, kast: N, neuspunt: N, spiegel: N, vplaat: '#14182c', vleugel: i => '#141a38', ablad: '#16181f', aklep: '#16181f', aplaat: '#d3222c', halo: N, pak: '#16285f', tcam: n == 2 ? '#dff02a' : '#16181b', velg: '#a5793a',
  zij(S) { /* goud en rood op de flank, stier op de motorkap */
    stier(S, -.44, .6, 1.36, .38, R, WIT, .007); S.t('Red\u2009Bull', -.34, .385, .185, R, { f: 'rb', br: .9, rand: WIT, rd: .14, vet: .03 });
    S.l(R, .022, [[2.2, .47], [1.6, .6, .9, .62, .45, .48]]); S.l(G, .03, [[2.2, .44], [1.6, .57, .9, .585, .48, .45]]); S.l('#f0cf7a', .006, [[2.2, .455], [1.6, .585, .9, .6, .48, .466]]);
    S.f(G, [[2.56, .5], [2.56, .2], [2.2, .28], [2.06, .4], [2.14, .52]]); S.t('RENAULT', -1.3, .575, .055, WIT, { f: 'sa', br: .36 }); S.t(no, .34, .49, .07, R, { f: 'rb', vet: .05 }); S.t('SIEMENS', -1.1, .34, .022, WIT, { f: 'sa' }); S.t('CEPSA', 1.55, .5, .04, WIT, { f: 'sa' }); },
  boven(U) { U.f(G, [[2.58, -.2], [2.58, .2], [2.2, .2], [2.1, 0], [2.2, -.2]]); U.t('CEPSA', 1.98, 0, .055, WIT, { f: 'sa', draai: -PI / 2 }); U.t('NOVA', 1.8, 0, .04, WIT, { f: 'sa', draai: -PI / 2 }); U.t(no, 1.55, 0, .1, R, { f: 'rb', rand: WIT, draai: -PI / 2 }); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const z = .36 + i * .12; U.f(i % 2 ? WIT : R, [[2.24, q * z], [2.24, q * (z + .05)], [2.46, q * (z + .09)], [2.46, q * (z + .03)]]); } },
  vplaatT(E) { E.t('SAPINDA', 0, -.02, .07, WIT, { f: 'sa', br: .34 }); }, aplaatT(E) { E.t('CEPSA', -.02, .1, .09, WIT, { f: 'sa', br: .36 }); E.r('#16181f', -.4, -.4, .4, -.14); }, vleugelT(E, k) { E.r(k ? '#16181f' : R, -.6, -.2, .6, .2); E.t('CEPSA', 0, 0, .12, WIT, { f: 'sa', br: .5 }); } }; };

/* ---------- Kleurstelling en sticker ---------- */
const verf = (t, jaar, no, wie, vlag, helm, n) => { if (!TEAM[t]) throw Error('Onbekend team: ' + t); const L = TEAM[t](jaar, no, n); L.jaar = jaar; L.no = no; L.wie = wie; L.vlag = vlag; const h = helm || ['#4d7a3a', '#f4f4ee']; L.helm = (x, y) => h[2] && y > .79 && y < .83 ? h[2] : y > .855 ? h[0] : h[1]; return L; };
const sticker = (L, breed) => { const k = breed / MAAT.b, c = document.createElement('canvas'); c.width = breed; c.height = Math.round(MAAT.h * k); const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const kader = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x * k, y * k, w * k, h * k); g.clip(); f(); g.restore(); };
  for (const q of [1, -1]) kader(0, q > 0 ? 0 : 1.15, MAAT.b, 1.15, () => { const S = pen(g, k, q > 0 ? MAAT.x0 : MAAT.b - MAAT.x0, (q > 0 ? 0 : 1.15) + 1.125, q); L.zij(S);
    S.t(L.wie, .2, .7, .032, WIT); if (L.vlag) S.vlag(.34, .7, L.vlag); });
  kader(0, 2.3, MAAT.b, 2, () => L.boven(pen(g, k, MAAT.x0, 3.3, 1)));
  for (const q of [1, -1]) { const f = PLEK[q > 0 ? 'fR' : 'fL'], a = PLEK[q > 0 ? 'aR' : 'aL']; kader(f[0] - .49, f[1] - .29, .98, .58, () => L.vplaatT(pen(g, k, ...f, q))); kader(a[0] - .49, a[1] - .35, .98, .72, () => L.aplaatT(pen(g, k, ...a, q))); }
  kader(4.02, 4.33, 1.06, .34, () => L.vleugelT(pen(g, k, ...PLEK.vV, 1), 0)); kader(4.02, 4.69, 1.06, .34, () => L.vleugelT(pen(g, k, ...PLEK.vA, 1), 1)); return c; };
return { bouw, verf, sticker, WIELEN };
};
