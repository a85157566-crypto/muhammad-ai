// Farida 3D avatar: two looks (Rocketbox / Ara), the site's own TTS, a live fps readout.
// Everything is served from this folder; the only network call is the TTS endpoint.
// ?embed=1 hides the test chrome so the main site can drive it inside an iframe:
//   {type:'speak', text}  speak a line     {type:'stop'}  stop     {type:'look', i}  switch look
import { TalkingAvatar } from './lib/dist/index.js';

const box = document.getElementById('avatar');
const msg = document.getElementById('msg');
const fpsEl = document.getElementById('fps');
const whoEl = document.getElementById('who');
const goBtn = document.getElementById('go');
const swapBtn = document.getElementById('swap');
const txt = document.getElementById('txt');
const stEl = document.getElementById('st');

const QS = new URLSearchParams(location.search);
const EMBED = QS.get('embed') === '1';
if (EMBED) document.body.classList.add('embed');
const API = QS.get('api') || '/api/tts?t=';

const AVATARS = [
  { label: 'Rocketbox', url: './rocketbox.glb' },
  { label: 'Ara', url: './ara.glb' }
];
let idx = parseInt(QS.get('look') || '0', 10) === 1 ? 1 : 0;
// start the model download immediately, before the viewer initialises
try {
  const pre = document.createElement('link');
  pre.rel = 'preload'; pre.as = 'fetch'; pre.crossOrigin = 'anonymous'; pre.href = AVATARS[idx].url;
  document.head.appendChild(pre);
  const pre2 = document.createElement('link');
  pre2.rel = 'preload'; pre2.as = 'fetch'; pre2.crossOrigin = 'anonymous'; pre2.href = './lib/dist/viseme-model.bin';
  document.head.appendChild(pre2);
} catch (e) {}
let av = null;
let ready = false;
let pending = '';
let switching = false;

function st(t) { if (stEl) stEl.textContent = t; }

function show(text, sticky) {
  msg.textContent = text;
  msg.style.display = text ? 'block' : 'none';
  if (!sticky) setTimeout(() => { if (msg.textContent === text) msg.style.display = 'none'; }, 6000);
}

function mark() { if (swapBtn) swapBtn.textContent = 'الشكل ' + (idx === 0 ? '٢' : '١'); }

// Per-frame cost: the SDK asks for devicePixelRatio capped at 2, which on a 3x phone is 4x
// the pixels it needs. Cap it lower and keep the canvas matched to the element.
const MAX_PR = 1.5;
function tuneRenderer(a) {
  try {
    const r = a.renderer;
    if (!r) return;
    const orig = r.setPixelRatio.bind(r);
    r.setPixelRatio = (v) => orig(Math.min(Number(v) || 1, MAX_PR));
    orig(Math.min(window.devicePixelRatio || 1, MAX_PR));
    window.dispatchEvent(new Event('resize'));
  } catch (e) {}
  window.__app.renderer = a.renderer;
  window.__app.scene = a.scene;
  window.__app.camera = a.camera;
}

// gentle idle: a slow breath of the camera so she is never a frozen statue
let camBase = null, idleT0 = 0;
function idle() {
  const a = av, c = a && a.camera;
  if (!ready || !c) return;
  if (!camBase) { camBase = { x: c.position.x, y: c.position.y, z: c.position.z }; idleT0 = performance.now(); }
  const t = (performance.now() - idleT0) / 1000;
  c.position.y = camBase.y + Math.sin(t * 0.9) * 0.010 + Math.sin(t * 0.37) * 0.005;
  c.position.x = camBase.x + Math.sin(t * 0.53) * 0.005;
}

async function build(i) {
  goBtn.disabled = true;
  ready = false;
  switching = true;
  st('تحميل');
  camBase = null;
  msg.textContent = ''; msg.style.display = 'none';
  whoEl.textContent = AVATARS[i].label;
  try { if (av) { if (typeof av.stop === 'function') { try { av.stop(); } catch (e2) {} } av.dispose(); } } catch (e) {}
  av = new TalkingAvatar({
    container: box,
    avatarUrl: AVATARS[i].url,
    modelUrl: './lib/dist/viseme-model.bin',
    onError: (e) => { if (!switching) show('error: ' + (e && e.message)); }
  });
  try {
    await av.ready;
    tuneRenderer(av);
    ready = true;
    switching = false;
    st('جاهز');
    goBtn.disabled = false;
    if (pending) { const t = pending; pending = ''; txt.value = t; speak(); }
  } catch (e) {
    switching = false;
    st('خطأ');
    show('could not load ' + AVATARS[i].label + ': ' + (e && e.message), true);
  }
}

async function speak(arg) {
  if (!av || !ready) return;
  const text = String(arg || txt.value || '').trim();
  if (!text) return;
  goBtn.disabled = true;
  try {
    show('fetching voice…');
    const r = await fetch(API + encodeURIComponent(text));
    if (!r.ok) { show('TTS returned HTTP ' + r.status, true); return; }
    const blob = await r.blob();
    msg.style.display = 'none';
    await av.speak(blob);
  } catch (e) {
    const em = String((e && e.message) || e);
    if (!switching && !/AudioContext|closed/i.test(em)) show('speak failed: ' + em, true);
  } finally {
    goBtn.disabled = false;
  }
}

function setLook(i) {
  idx = Number(i) === 1 ? 1 : 0;
  mark();
  return build(idx);
}

function stop() {
  try { if (av && typeof av.stop === 'function') av.stop(); } catch (e) {}
}

// live fps, so the tester can report a number instead of an impression
let frames = 0, last = performance.now();
(function tick() {
  frames++;
  try { idle(); } catch (e) {}
  const now = performance.now();
  if (now - last >= 1000) {
    fpsEl.textContent = String(Math.round(frames * 1000 / (now - last)));
    frames = 0; last = now;
  }
  requestAnimationFrame(tick);
})();

window.addEventListener('message', (e) => {
  const d = e.data;
  if (!d || typeof d !== 'object') return;
  if (d.type === 'speak' && d.text) {
    if (ready) { txt.value = String(d.text); speak(); } else { pending = String(d.text); }
  } else if (d.type === 'stop') {
    stop();
  } else if (d.type === 'look') {
    setLook(d.i);
  }
});

goBtn.addEventListener('click', () => speak());
swapBtn.addEventListener('click', () => { setLook(idx ? 0 : 1); });
txt.addEventListener('keydown', (e) => { if (e.key === 'Enter') speak(); });

window.__app = { speak, setLook, stop, get look() { return idx; }, get ready() { return ready; } };

mark();
build(idx);
try { parent.postMessage({ type: 'farida3d-ready' }, '*'); } catch (e) {}
