// AR: de race als maquette, los op de grond of op een geprint vel. Op de grond: ar_grond.js volgt de vloer zelf.
// Werkwijze en herkenning komen uit Polderstad (ar_zoek.js, ar_vel.js).
// Beeld en stand komen altijd uit hetzelfde camerabeeld, zodat de maquette niet over het papier schuift.
import { Zoeker, Rust, qmat } from './ar_zoek.js'; import * as VEL from './ar_vel.js'; import { Grond, sensor, kantel, plek } from './ar_grond.js';
const KEY = 'interlagos:ar', ses = { get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } }, set: v => { try { v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch { } } };
const $ = s => document.querySelector(s), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LENS = 'interlagos:lens', G = new Grond(), Z = new Zoeker(), rust = new Rust(), st = { size: .5, yaw: 0, cam: false, seen: -9, pose: null, orbit: .5, ms: 12, px: 960, klok: 0, idle: 0, vond: 0, tip: 0 };
let R, T, el, video, stream, vt, small, sx, lastV = 0;
const MAXM = { duel: 400, bocht: 400, auto: 600 };
try { const k = +localStorage.getItem(LENS); if (k > .55 && k < 1.2) Z.k = G.k = k; } catch { } // brandpunt, eerder geleerd van het vel

/* ---------- Bewegingssensor ---------- */
const sens = { q: null, t: -9 }; let pm = null, pmS = '';
const pmKijk = async () => { try { pm ||= await window.claude?.use?.('permissions'); pmS = pm ? String(await pm.state('motion')) : ''; } catch { } };
const opStand = e => { if (e.beta === null || e.beta === undefined) return; sens.q = sensor(e.alpha || 0, e.beta, e.gamma || 0, screen.orientation?.angle ?? window.orientation ?? 0); sens.t = performance.now(); };
const sensNu = () => sens.q && performance.now() - sens.t < 500 ? sens.q : null;
async function sensorAan() { // moet vanuit een tik: iPhone vraagt dan om toestemming
  const vraag = window.DeviceOrientationEvent?.requestPermission || window.DeviceMotionEvent?.requestPermission, E = window.DeviceOrientationEvent?.requestPermission ? window.DeviceOrientationEvent : window.DeviceMotionEvent;
  if (pm && !/granted|unavailable|denied/.test(pmS)) { try { await pm.request(['motion', 'camera']); } catch { } } // na toestemming herlaadt de pagina zelf
  if (vraag) { try { await vraag.call(E); } catch { } } removeEventListener('deviceorientation', opStand); addEventListener('deviceorientation', opStand);
  for (let i = 0; i < 20 && !sensNu(); i++) await new Promise(r => setTimeout(r, 50)); return !!sensNu();
}

/* ---------- Openen en sluiten ---------- */
function klaar() {
  R = window.RACE; T = R.T; const A = R.AR; A.step = stap; el = document.createElement('div'); el.id = 'ar'; el.hidden = true; document.body.append(el); el.addEventListener('click', klik);
  el.addEventListener('input', e => { st.idle = st.klok; if (e.target.id === 'ar_g') { st.size = +e.target.value / 100; maat(); } }); vinger(R.ren.domElement);
  $('#arknop').onclick = vel; addEventListener('race-wissel', () => { if (!R.AR.on || !el) return; if (el.className === 'start') begin(); else if (el.className === 'spel') { const g = st.size; bediening(); st.size = g; maat(); } }); addEventListener('hashchange', () => { if (/^#ar$/.test(location.hash) && !R.AR.on) open(); });
  if (/^#ar$/.test(location.hash) || ses.get()) open(); window.ARTEST = { st, Z, G, sens };
}
function open() { ses.set(1); try { history.replaceState(null, '', '#ar'); } catch { } document.body.classList.add('ar'); el.hidden = false; R.arZet(true); R.setPlay(true); pmKijk(); begin(); }
function dicht() { stop(); ses.set(0); try { history.replaceState(null, '', location.pathname + location.search); } catch { } el.hidden = true; el.innerHTML = ''; document.body.classList.remove('ar'); requestAnimationFrame(() => R.arZet(false)); }

/* ---------- Camera ---------- */
const vol = { kan: () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), aan: () => !!(document.fullscreenElement || document.webkitFullscreenElement), zet: async v => { try { const d = document, e = d.documentElement; if (v && !vol.aan()) await (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : e.webkitRequestFullscreen()); else if (!v && vol.aan()) await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen()); } catch { } knop(); } };
const mobiel = matchMedia('(pointer: coarse)').matches;
async function start(grond) {
  st.grond = grond; st.neer = false; G.reset(); if (grond) { wacht('Bewegingssensor wordt gestart'); st.sensor = await sensorAan(); if (!st.maatG) { st.maatG = true; st.size = Math.max(st.size, 1.2); } }
  if (mobiel && vol.kan()) vol.zet(true);
  if (!navigator.mediaDevices?.getUserMedia) return geen(); wacht('Camera wordt gestart');
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }); }
  catch (e) { console.warn('camera', e?.name); setTimeout(() => geen(e?.name), e?.name === 'NotAllowedError' ? 1200 : 0); return; } // na toestemming herlaadt de pagina zelf
  video = document.createElement('video'); video.playsInline = video.muted = true; video.setAttribute('playsinline', ''); video.srcObject = stream; stream.getVideoTracks()[0].addEventListener('ended', () => { stop(); begin('De camera is gestopt.'); });
  try { await video.play(); } catch { stop(); return begin('De camera startte niet. Probeer het nog een keer.'); }
  while (!video.videoWidth) await new Promise(r => setTimeout(r, 30));
  vt = new T.Texture(video); vt.minFilter = vt.magFilter = T.LinearFilter; vt.generateMipmaps = false; vt.isVideoTexture = true; vt.update = () => { }; small = document.createElement('canvas'); sx = small.getContext('2d', { willReadFrequently: true });
  R.uni.tV.value = vt; st.cam = true; st.pose = null; st.seen = -9; st.tip = st.klok; st.vond = 0; rust.p = null; Z.last = null; bediening();
}
function stop() { if (vol.aan()) vol.zet(false); stream?.getTracks().forEach(t => t.stop()); stream = null; R.uni.vr.value.z = 0; R.uni.tV.value = null; if (vt) { vt.dispose(); vt = null; } if (video) { video.srcObject = null; video = null; } st.cam = false; removeEventListener('deviceorientation', opStand); sens.q = null; }
const grijs = (d, n) => { const g = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 151 + d[j + 2] * 28) >> 8; return g; };
function kijkGrond() { // zwevend voorbeeld tot je tikt, daarna vast op de vloer
  const nieuw = video && video.readyState >= 2 && video.currentTime !== lastV; if (!nieuw && st.neer) return; const qs = sensNu(), dt = clamp(st.klok - (st.tk || 0), .01, .2);
  if (nieuw) { lastV = video.currentTime; st.tk = st.klok; vt.needsUpdate = true; }
  if (!st.neer) { const p = plek(qs || kantel(45)); if (p) { st.pose = p; st.seen = st.klok; } st.vlak = !p; if (!st.zet || !p || !nieuw) return; }
  const vw = video.videoWidth, vh = video.videoHeight, k = Math.min(1, 480 / Math.max(vw, vh)), w = Math.round(vw * k), h = Math.round(vh * k); if (small.width !== w || small.height !== h) { small.width = w; small.height = h; } sx.drawImage(video, 0, 0, w, h); const g = grijs(sx.getImageData(0, 0, w, h).data, w * h);
  if (st.zet) { st.zet = false; st.neer = true; st.vond = st.klok; st.kwijt = 0; rust.p = null; G.zetNeer(st.pose, g, w, h, qs); st.kaal = G.alles; return; }
  const t = performance.now(), p = G.beeld(g, w, h, qs, dt); st.ms = lerp(st.ms, performance.now() - t, .1); st.kwijt = G.goed ? 0 : st.kwijt + dt; st.pose = rust.put(p, dt, 4); st.seen = st.klok; // vlot: anders sleept het model een paar pixels achter je aan
}
function kijk() { // verwerkt een nieuw camerabeeld
  if (!video || video.readyState < 2 || video.currentTime === lastV) return; const dt = clamp(st.klok - (st.tk || 0), .01, .2); lastV = video.currentTime; st.tk = st.klok; const vw = video.videoWidth, vh = video.videoHeight, k = Math.min(1, st.px / Math.max(vw, vh)), w = Math.round(vw * k), h = Math.round(vh * k); if (small.width !== w || small.height !== h) { small.width = w; small.height = h; Z.last = null; }
  const t = performance.now(); vt.needsUpdate = true; sx.drawImage(video, 0, 0, w, h); const B = Z.blokken(sx.getImageData(0, 0, w, h).data, w, h), p = Z.stand(B); st.ms = lerp(st.ms, performance.now() - t, .1); if (st.ms > 26 && st.px > 640) { st.px -= 160; st.ms = 14; }
  st.n = B.length; if (p) { if (st.klok - st.seen > .5) rust.p = null; st.pose = rust.put(p, dt); st.seen = st.klok; if (Z.kN > 90 && !(Z.kN % 60)) { G.k = Z.k; try { localStorage.setItem(LENS, Z.k.toFixed(4)); } catch { } } } else if (st.klok - st.seen > .5) Z.last = null;
}
let m4, X, Y, Q, O, sc;
function zet(p, f) { // stand ten opzichte van het vel -> camera bij de race. f = brandpunt / schermhoogte
  m4 ||= new T.Matrix4(); X ||= new T.Vector3(); Y ||= new T.Vector3(); Q ||= new T.Vector3(); O ||= new T.Vector3(); sc ||= new T.Vector3();
  const c = R.cam, g = R.AR.reg, M = g.M / st.size, r = qmat(p.q), t = p.t, a0 = st.yaw - g.yaw, cy = Math.cos(a0), sy = Math.sin(a0), w = (v, a, b, h) => v.set(a * cy + b * sy, h, -(b * cy - a * sy)); // vel: x rechts, y boven, z omhoog
  w(X, r[0], r[1], r[2]); w(Y, -r[3], -r[4], -r[5]); w(Q, -r[6], -r[7], -r[8]); const C = [0, 1, 2].map(i => -(r[i] * t[0] + r[i + 3] * t[1] + r[i + 6] * t[2])); w(O, C[0], C[1], C[2]).multiplyScalar(M); O.x += g.x; O.y += g.base; O.z += g.z; m4.makeBasis(X, Y, Q).setPosition(O); m4.decompose(c.position, c.quaternion, sc);
  const rad = Math.hypot(g.L, g.B) / 2, D = Math.hypot(c.position.x - g.x, c.position.y, c.position.z - g.z), nr = clamp((D - rad * 1.15) * .6, M * .02, 1e5); c.fov = 2 * Math.atan(.5 / f) * 180 / Math.PI; c.aspect = R.W / R.H; c.near = nr; c.far = Math.max(D + rad * 2.6, nr * 4); c.updateProjectionMatrix();
}
function rond() { // zonder camera: rustig rondje om de maquette
  const a = st.orbit, e = .5, asp = R.W / R.H, d = st.size * (asp < 1 ? .8 / asp + .3 : 1.45), ce = Math.cos(e), se = Math.sin(e), P = [Math.sin(a) * ce * d, -Math.cos(a) * ce * d, se * d], z = P.map(v => -v / d), x = [Math.cos(a), Math.sin(a), 0], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], N = [...x, ...y, ...z]; const t = [0, 1, 2].map(i => -(N[i * 3] * P[0] + N[i * 3 + 1] * P[1] + N[i * 3 + 2] * P[2]));
  const w4 = Math.sqrt(Math.max(1e-6, 1 + N[0] + N[4] + N[8])) / 2; let q; if (w4 > .02) q = [(N[7] - N[5]) / 4 / w4, (N[2] - N[6]) / 4 / w4, (N[3] - N[1]) / 4 / w4, w4]; else { const s = Math.sqrt(1 + N[0] - N[4] - N[8]) / 2; q = [s, (N[1] + N[3]) / 4 / s, (N[2] + N[6]) / 4 / s, (N[7] - N[5]) / 4 / s]; } return { q, t };
}

/* ---------- Elk beeld ---------- */
function stap(dt) {
  st.klok += dt; let zie = true;
  if (st.cam) { st.grond ? kijkGrond() : kijk(); zie = !!st.pose && st.klok - st.seen < .45; const vw = video.videoWidth, vh = video.videoHeight, k = Math.max(R.W / vw, R.H / vh); R.uni.vr.value.set(R.W / (vw * k), R.H / (vh * k), 1); if (st.pose) zet(st.pose, (st.grond ? G.k : Z.k) * Math.max(vw, vh) * k / R.H); else zet(rond(), 1.3); }
  else { R.uni.vr.value.z = 0; if (!st.vast) st.orbit += dt * .1; zet(rond(), R.W < R.H ? 1.25 : 1.35); }
  R.AR.zie = zie; R.uni.ar.value = zie ? 1 : 2; hint(zie); // 2: alleen het camerabeeld
}

/* ---------- Bediening ---------- */
const cm = v => v < 1 ? Math.round(v * 100) + ' cm' : v.toFixed(1).replace('.', ',') + ' m';
const BAND = () => document.querySelector('#load .band').outerHTML;
const wacht = t => { el.className = 'midden'; el.innerHTML = `<div class="arbord laadt">${BAND()}<h2>${esc(t)}</h2></div>`; };
function begin(fout = '') {
  el.className = 'start'; el.innerHTML = `<div class="arbord"><h2>De inhaalactie in AR</h2><p>Zet het duel los op de grond, of gebruik het geprinte vel. Loop er daarna gewoon omheen.</p></div><div class="arlijf">${fout ? `<p class="fout" role="alert">${esc(fout)}</p>` : ''}<button class="knop actie" data-a="kies"><span>${esc(R.D.sub)}</span><b>Wijzig</b></button><button class="knop hoofd" data-a="grond">Op de grond zetten</button><div class="knoppen"><button class="knop" data-a="start">Op het vel zetten</button><button class="knop" data-a="vrij">Zonder camera bekijken</button><button class="knop" data-a="vel">Vel tonen</button><button class="knop" data-a="uit">Terug</button></div></div>`;
}
function geen(naam) {
  begin(); const d = document.createElement('div'); d.className = 'fout'; d.setAttribute('role', 'alert'); d.innerHTML = naam === 'NotFoundError' ? '<p><b>Er is geen camera gevonden.</b> Open deze pagina op je telefoon, of bekijk de maquette zonder camera.</p>' : `<p><b>De camera is hier niet beschikbaar.</b> In de Claude-app kan dit niet. Kopieer de link en plak hem in de adresbalk van Safari of Chrome. Zit je daar al? Sta de camera dan toe bij de website-instellingen van claude.ai.</p><button class="knop" data-a="link">Link kopiëren</button><input readonly aria-label="Link naar de AR-modus" value="${esc(VEL.LINK)}">`; el.querySelector('.arlijf').prepend(d);
}
function bediening() {
  el.className = 'spel'; el.innerHTML = `<p id="ar_h" role="status"></p><button id="ar_k" data-a="open" aria-label="Knoppen tonen" aria-controls="ar_b" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/></svg></button><div class="arbalk" id="ar_b" hidden><label class="schuif"${st.cam ? '' : ' hidden'}><span>Grootte</span><output id="ar_o"></output><input id="ar_g" type="range" min="20" max="250" step="1" aria-label="Grootte van de maquette"></label><button class="knop actie" data-a="kies"><span>${esc(R.D.plek)} ${R.D.jaar}</span><b>Andere actie</b></button><div class="knoppen">${[['duel', 'Duel'], ['auto', 'Auto van ' + R.D.hero], ['bocht', 'Hele bocht']].map(([k, n]) => `<button class="knop" data-a="deel" data-k="${k}">${n}</button>`).join('')}</div><div class="knoppen">${st.cam && st.grond ? '<button class="knop" data-a="plaats">Verplaatsen</button>' : ''}<button class="knop" data-a="speel"></button><button class="knop" data-a="traag">Slow motion</button><button class="knop" data-a="weer">Opnieuw</button>${vol.kan() ? '<button class="knop" data-a="vol">Volledig scherm</button>' : ''}<button class="knop" data-a="dicht">Verbergen</button><button class="knop" data-a="stop">Stoppen</button></div></div>`; toon(false); maat(); knop();
}
const maat = () => { const o = $('#ar_o'), g = $('#ar_g'); if (!o) return; o.textContent = cm(st.size); g.max = MAXM[R.AR.deel]; g.value = Math.round(st.size * 100); };
const zetK = (q, v) => { const b = el.querySelector(q); if (b) { b.classList.toggle('aan', v); b.setAttribute('aria-pressed', v); } };
const knop = () => { if (!el) return; for (const b of el.querySelectorAll('[data-a=deel]')) { b.classList.toggle('aan', b.dataset.k === R.AR.deel); b.setAttribute('aria-pressed', b.dataset.k === R.AR.deel); } const p = el.querySelector('[data-a=speel]'); if (p) p.textContent = R.speelt ? 'Pauze' : 'Afspelen'; zetK('[data-a=traag]', R.snel() < 1); const v = el.querySelector('[data-a=vol]'); if (v) v.textContent = vol.aan() ? 'Scherm verkleinen' : 'Volledig scherm'; };
// De knoppen staan standaard weg. Een tik op de maquette of op het kleine icoon haalt ze op, na even niets doen gaan ze vanzelf weer weg.
function toon(v) { const b = $('#ar_b'), k = $('#ar_k'); if (!b) return; const f = b.contains(document.activeElement); st.open = v; st.idle = st.klok; b.hidden = !v; k.hidden = v; k.setAttribute('aria-expanded', v); if (!v && f) k.focus({ preventScroll: true }); }
function hint(zie) { const h = $('#ar_h'); if (!h) return; if (zie) st.vond ||= st.klok; if (st.open && st.klok - st.idle > 8) toon(false); const t = st.cam && st.grond && !st.neer ? (st.vlak ? 'Richt je camera naar de vloer' : 'Tik om hem hier neer te zetten') : st.cam && st.grond && st.kwijt > .7 ? (st.kaal ? 'Deze plek heeft weinig tekening. Leg er een krant of kleed onder' : 'Plek kwijt. Richt erop en beweeg rustig') : st.cam && st.grond && st.kaal && st.klok - st.vond < 7 && !st.open ? 'Weinig houvast hier. Leg er een krant of kleed onder' : zie ? (st.klok - st.vond < 6 && !st.open ? (st.cam ? 'Tik voor de knoppen. Draai met een vinger, vergroot met twee' : 'Tik voor de knoppen, sleep om te draaien') : '') : st.klok - Math.max(st.seen, st.tip) > 6 ? 'Vel niet gevonden. Ga dichterbij, of zorg voor meer licht' : 'Richt je camera op het vel'; if (h.textContent !== t) h.textContent = t; }
async function klik(e) {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; st.idle = st.klok;
  if (a === 'start') start(false); else if (a === 'grond') start(true); else if (a === 'plaats') { st.neer = false; st.kwijt = 0; rust.p = null; toon(false); } else if (a === 'vrij') { stop(); st.vond = 0; bediening(); } else if (a === 'stop') { stop(); st.vast = false; begin(); } else if (a === 'uit') dicht(); else if (a === 'vel') vel(); else if (a === 'kies') R.kiezer();
  else if (a === 'open') { toon(true); $('#ar_b button').focus({ preventScroll: true }); } else if (a === 'dicht') toon(false); else if (a === 'vol') vol.zet(!vol.aan());
  else if (a === 'deel') { R.AR.deel = b.dataset.k; st.size = Math.min(st.size, MAXM[R.AR.deel] / 100); maat(); knop(); } else if (a === 'speel') { R.setPlay(!R.speelt); knop(); } else if (a === 'traag') { R.snel(R.snel() < 1 ? 1 : .2); knop(); } else if (a === 'weer') { R.opnieuw(); knop(); }
  else if (a === 'link') { const i = el.querySelector('input[readonly]'); try { await navigator.clipboard.writeText(i.value); b.textContent = 'Gekopieerd'; } catch { i.select(); b.textContent = 'Kopieer de link hieronder'; } }
}
function vinger(c) {
  const P = new Map(); let d0 = 0, s0 = 0, tik = null; const D = () => { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  c.addEventListener('pointerdown', e => { if (!R.AR.on) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { c.setPointerCapture(e.pointerId); } catch { } tik = P.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; if (P.size === 2) { d0 = D(); s0 = st.size; } st.vast = true; });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!R.AR.on || !p) return; if (tik) { if (Math.hypot(e.clientX - tik.x, e.clientY - tik.y) < 10) return; tik = null; } const dx = e.clientX - p.x; p.x = e.clientX; p.y = e.clientY; if (P.size === 1) { if (st.cam) st.yaw += dx * .008; else st.orbit -= dx * .008; } else if (P.size === 2 && st.cam) { st.size = clamp(s0 * D() / d0, .2, MAXM[R.AR.deel] / 100); maat(); } });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, e => { P.delete(e.pointerId); if (k === 'pointerup' && R.AR.on && tik && performance.now() - tik.t < 400 && el.className === 'spel') { if (st.cam && st.grond && !st.neer) { if (!st.vlak) st.zet = true; } else toon(!st.open); } tik = null; });
}
for (const k of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(k, () => { if (R?.AR.on) knop(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) video?.play().catch(() => { }); });

/* ---------- Het vel ---------- */
async function vel() {
  const o = document.createElement('div'); o.className = 'arvenster'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'AR-modus');
  o.innerHTML = `<div><div><h2>De inhaalactie in AR</h2><p>Zonder vel kan ook: zet het duel los op de grond. Met het geprinte vel ligt hij het stevigst.</p></div><button class="knop hoofd" data-v="hier">Op dit toestel starten</button><div class="arvel"><div id="ar_v"></div><div><ol><li>Met vel: print dit op A4, of zet het groot op een ander scherm.</li><li>Leg het vel plat neer en scan de QR-code met je telefoon.</li><li>De code opent je browser.</li></ol><div class="knoppen"><button class="knop" data-v="pdf">Vel downloaden</button><button class="knop" data-v="scherm">Op scherm tonen</button></div><p id="ar_m" role="status"></p></div></div><button class="knop" data-v="x">Sluiten</button></div>`;
  document.body.append(o); const weg = () => { o.remove(); removeEventListener('keydown', esc2); }, esc2 = e => { if (e.key === 'Escape') weg(); }; addEventListener('keydown', esc2); o.querySelector('button').focus({ preventScroll: true });
  o.addEventListener('click', async e => {
    if (e.target === o) return weg(); const v = e.target.closest('[data-v]')?.dataset.v, s = o.querySelector('#ar_m'); if (!v) return; if (v === 'x') return weg(); if (v === 'hier') { weg(); return R.AR.on ? begin() : open(); }
    if (v === 'pdf') { try { const d = await window.claude?.use?.('downloads'); const filename = 'Interlagos AR-vel.pdf', data = await VEL.pdf(); if (d) await d.save({ filename, data }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/pdf' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } s.textContent = 'Het vel is opgeslagen. Print het op 100%.'; } catch (x) { s.textContent = x?.code === 'declined' ? '' : 'Downloaden lukt hier niet. Zet het vel op je scherm en maak er een schermafdruk van.'; } }
    if (v === 'scherm') { const q = document.createElement('button'); q.id = 'arscherm'; q.setAttribute('aria-label', 'Vel sluiten'); q.innerHTML = await VEL.svg(); q.onclick = () => q.remove(); document.body.append(q); q.focus(); } });
  const t = o.querySelector('#ar_v'); try { t.innerHTML = await VEL.svg(); } catch { t.textContent = 'Het vel kon niet worden gemaakt. Controleer je internetverbinding.'; }
}
if (window.RACE) klaar(); else addEventListener('race-klaar', klaar, { once: true });
