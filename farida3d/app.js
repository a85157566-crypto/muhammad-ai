// Phone test page: two candidate avatars, the site's own TTS, a live fps readout.
// Everything is served from this folder; the only network call is the TTS endpoint.
import { TalkingAvatar } from './lib/dist/index.js';

const box = document.getElementById('avatar');
const msg = document.getElementById('msg');
const fpsEl = document.getElementById('fps');
const whoEl = document.getElementById('who');
const goBtn = document.getElementById('go');
const swapBtn = document.getElementById('swap');
const txt = document.getElementById('txt');

// ?api=https://muhammad-ai.vercel.app/api/tts?t=  lets this page run from anywhere.
// Default: same origin, which is what the site will use.
const API = new URLSearchParams(location.search).get('api') || '/api/tts?t=';

const AVATARS = [
  { label: 'Rocketbox', url: './rocketbox.glb' },
  { label: 'Ara', url: './ara.glb' }
];
let idx = 0;
let av = null;
let ready = false;

function show(text, sticky) {
  msg.textContent = text;
  msg.style.display = text ? 'block' : 'none';
  if (!sticky) setTimeout(() => { if (msg.textContent === text) msg.style.display = 'none'; }, 6000);
}

async function build(i) {
  goBtn.disabled = true;
  ready = false;
  whoEl.textContent = AVATARS[i].label;
  try { if (av) av.dispose(); } catch (e) {}
  av = new TalkingAvatar({
    container: box,
    avatarUrl: AVATARS[i].url,
    modelUrl: './lib/dist/viseme-model.bin',
    onError: (e) => show('error: ' + (e && e.message))
  });
  try {
    await av.ready;
    ready = true;
    goBtn.disabled = false;
  } catch (e) {
    show('could not load ' + AVATARS[i].label + ': ' + (e && e.message), true);
  }
}

async function speak() {
  if (!av || !ready) return;
  const text = (txt.value || '').trim();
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
    show('speak failed: ' + (e && e.message), true);
  } finally {
    goBtn.disabled = false;
  }
}

// live fps, so the tester can report a number instead of an impression
let frames = 0, last = performance.now();
(function tick() {
  frames++;
  const now = performance.now();
  if (now - last >= 1000) {
    fpsEl.textContent = String(Math.round(frames * 1000 / (now - last)));
    frames = 0; last = now;
  }
  requestAnimationFrame(tick);
})();

goBtn.addEventListener('click', speak);
swapBtn.addEventListener('click', async () => {
  idx = (idx + 1) % AVATARS.length;
  swapBtn.textContent = 'الشكل ' + (idx === 0 ? '٢' : '١');
  await build(idx);
});
txt.addEventListener('keydown', (e) => { if (e.key === 'Enter') speak(); });

window.__app = { speak, get av() { return av; }, swap: () => swapBtn.click() };
build(0);
