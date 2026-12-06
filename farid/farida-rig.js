/*! FaridaRig 1.0 - realistic 2D talking-photo rig (WebGL, no dependencies, no build).
 *  One portrait photo is warped live in a fragment shader: mouth, eyes, brows, head turn, breathing.
 *  Mouth is driven from the audio that is actually playing (WebAudio analyser).
 *  Usage:  const f = new FaridaRig(containerEl, { portrait:'/farid/portrait.jpg', ttsUrl:'/api/tts?t=' });
 *          await f.init();  f.say('نص');  f.stop();
 *  Works as a plain <script> (window.FaridaRig) or as an ES module (import FaridaRig from './farida-rig.js').
 */
(function (root) {
'use strict';
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D tex;
uniform float rot,tx,ty,breath,open,rnd,wide,blinkL,blinkR,browL,browR,gx,gy,yaw,pitch,smile,lidw,squint,lift;
const vec2 res=vec2(880.,1191.);
vec3 T(vec2 p){return texture2D(tex,p/res).rgb;}
void main(){
 vec2 p=v*res; vec2 piv=vec2(440.,560.);
 float wh=1.-smoothstep(420.,560.,p.y);
 vec2 d=p-piv-vec2(tx,ty)*wh; float c=cos(rot*wh),s=sin(rot*wh);
 vec2 q=piv+vec2(c*d.x+s*d.y,-s*d.x+c*d.y);
 q.y+=breath*smoothstep(400.,520.,q.y)*(1.-smoothstep(900.,1100.,q.y));
 q.x+=breath*0.0;
 // fake 3D turn: features closer to camera shift more (nose most, hair edge least)
 float dep=exp(-pow((q.x-442.)/92.,2.)-pow((q.y-275.)/135.,2.));
 float ndep=exp(-pow((q.x-442.)/55.,2.)-pow((q.y-285.)/70.,2.));
 q.x-=yaw*(dep*9.+ndep*8.); q.y-=pitch*(dep*5.+ndep*4.);
 // jaw drop follows mouth opening, lower face moves slightly
 float jw=(1.-smoothstep(70.,125.,abs(q.x-442.)))*smoothstep(335.,360.,q.y)*(1.-smoothstep(395.,440.,q.y));
 q.y-=open*3.2*jw;
 // upper lip lift
 q.y+=open*2.2*exp(-pow((q.y-314.)/7.,2.))*(1.-smoothstep(10.,36.,abs(q.x-444.)));
 // smile: lip corners lift and spread, cheeks rise
 for(int i=0;i<2;i++){vec2 C=i==0?vec2(402.,321.):vec2(487.,321.);vec2 e=q-C;float w=exp(-dot(e,e)/180.);q.y+=(smile-.85)*3.*w;q.x+=(i==0?1.:-1.)*(smile-.85)*1.5*w;}
 // brows (independent left/right)
 float bl=smoothstep(340.,372.,q.x)*(1.-smoothstep(430.,455.,q.x)),br=smoothstep(455.,470.,q.x)*(1.-smoothstep(520.,545.,q.x));
 q.y+=(browL*bl+browR*br)*7.*exp(-pow((q.y-204.)/13.,2.));
 // eyes: widen (upper lid up) and cheek squint (lower lid up)
 float eyeb=exp(-pow((q.x-398.)/30.,2.))+exp(-pow((q.x-488.)/30.,2.));
 q.y+=lidw*2.6*exp(-pow((q.y-221.)/6.,2.))*eyeb;
 q.y+=squint*2.4*exp(-pow((q.y-244.)/7.,2.))*eyeb;
 for(int i=0;i<2;i++){vec2 E=i==0?vec2(398.,232.):vec2(488.,232.);vec2 e=q-E;float w=1.-smoothstep(.7,1.,length(vec2(e.x/15.,e.y/10.)));q.x-=gx*1.7*w;q.y-=gy*1.1*w;}
 // mouth width: round narrows, wide spreads
 float cx=444.,ys=330.;
 float vw=smoothstep(300.,320.,q.y)*(1.-smoothstep(372.,398.,q.y));
 float hz=1.-smoothstep(62.,98.,abs(q.x-cx));
 q.x=cx+(q.x-cx)/(1.+(wide*.05-rnd*.17)*hz*vw);
 // lip press / pucker: round pushes lips forward (lower lip lifts a touch)
 q.y+=rnd*1.4*exp(-pow((q.y-343.)/9.,2.))*(1.-smoothstep(16.,40.,abs(q.x-cx)));
 float D=open*15.;
 float adx=abs(q.x-cx);
 float lens=1.-smoothstep(16.,46.-rnd*10.,adx);
 float disp=q.y>ys?D*lens*(1.-smoothstep(ys+6.,388.,q.y)):0.;
 vec3 col;
 float sy=q.y-disp;
 if(disp>0.05&&sy<ys){
  float tg=(q.y-ys)/max(disp,.5);
  vec3 base=T(vec2(q.x,ys-1.));
  vec3 dark=vec3(.21,.075,.085);vec3 tongue=vec3(.52,.24,.24);
  vec3 gc=mix(base*.85,dark,smoothstep(0.,.5,tg));
  gc=mix(gc,tongue,smoothstep(.35,.95,tg)*.55);
  float a=smoothstep(.6,3.,disp)*smoothstep(1.,.8,tg)*smoothstep(0.,.08,tg+.02);
  col=mix(T(vec2(q.x,ys+disp)),gc,a);
 } else col=T(vec2(q.x,sy));
 // blink
 for(int i=0;i<2;i++){
  vec2 E=i==0?vec2(398.,232.):vec2(488.,232.);float b=i==0?blinkL:blinkR;
  vec2 e=q-E;float inE=1.-smoothstep(.72,1.,length(vec2(e.x/27.,e.y/14.)));
  float lid=E.y-12.+b*26.-(1.-pow(abs(e.x/27.),2.))*2.*b;
  vec3 skin=T(vec2(q.x,213.))*vec3(.97,.94,.93);
  float cover=inE*smoothstep(lid+1.2,lid-1.2,q.y)*smoothstep(.02,.2,b);
  col=mix(col,skin,cover);
  float ln=exp(-pow((q.y-lid)/1.4,2.))*inE*smoothstep(.1,.4,b);
  col=mix(col,vec3(.16,.09,.08),ln*.5);
 }
 // faint light shift with head turn
 col*=1.+yaw*(q.x-442.)/92.*0.012*exp(-pow((q.y-300.)/260.,2.));
 gl_FragColor=vec4(col,1.);
}`;

const W0 = 880, H0 = 1191;
class FaridaRig {
  constructor(container, opts = {}) {
    this.el = container; this.o = Object.assign({ portrait: 'portrait.jpg', ttsUrl: '/api/tts?t=', maxFps: 0, caption: true, onState: null, onCaption: null, fetchInit: null }, opts);
    this.speaking = false; this.v = {}; this.t = 0; this.last = performance.now(); this.energy = 0; this.token = 0;
    this.nextBlink = 1.5; this.nextGaze = 1; this.gz = [0, 0]; this.gzT = [0, 0]; this.micro = [0, 0]; this.side = 0; this.emp = 0; this.cool = 0; this.pe = 0; this.running = false; this.state = 'idle';
  }
  _emit(state) { this.state = state; try { this.o.onState && this.o.onState(state); } catch (e) {} try { this.el.dispatchEvent(new CustomEvent('farida-state', { detail: state, bubbles: true })); } catch (e) {} }
  async init() {
    if (this._init) return this._init;
    return this._init = new Promise((res, rej) => {
      const el = this.el; el.style.position = el.style.position || 'relative'; el.style.overflow = 'hidden';
      const cv = this.canvas = document.createElement('canvas'); cv.style.cssText = 'width:100%;height:100%;display:block;object-fit:cover';
      el.appendChild(cv);
      if (this.o.caption) { const c = this.cap = document.createElement('div'); c.setAttribute('dir', 'rtl'); c.style.cssText = 'position:absolute;left:10px;right:10px;bottom:8px;text-align:center;font:600 16px/1.5 system-ui,Tahoma,sans-serif;color:#fff;text-shadow:0 2px 8px #000;pointer-events:none;min-height:24px'; el.appendChild(c); }
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onerror = () => rej(new Error('portrait failed to load'));
      im.onload = () => {
        let gl = null; try { gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: false, powerPreference: 'low-power' }); } catch (e) {}
        if (!gl) { this._fallback(im); this._emit('idle'); return res(this); } // no WebGL: show the still photo, audio still plays
        try { this._gl(gl, im); } catch (e) { this._fallback(im); this._emit('idle'); return res(this); }
        this.resize(); this._ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => this.resize()) : null; this._ro && this._ro.observe(el);
        cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.running = false; });
        cv.addEventListener('webglcontextrestored', () => { try { this._gl(cv.getContext('webgl'), im); this.resize(); this._start(); } catch (e) { this._fallback(im); } });
        this._vis = () => (document.hidden || this._offscreen) ? (this.running = false) : this._start();
        document.addEventListener('visibilitychange', this._vis);
        if (typeof IntersectionObserver !== 'undefined') { this._io = new IntersectionObserver(en => { this._offscreen = !en[0].isIntersecting; this._vis(); }); this._io.observe(el); }
        this._start(); this._emit('idle'); res(this);
      };
      im.src = this.o.portrait;
    });
  }
  _fallback(im) { this.noGL = true; this.canvas.remove(); const i = im.cloneNode(); i.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block'; this.el.insertBefore(i, this.el.firstChild); }
  _gl(gl, im) {
    this.gl = gl; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = this.pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this._u = {}; const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  U(n) { return this._u[n] || (this._u[n] = this.gl.getUniformLocation(this.pr, n)); }
  resize() {
    if (!this.gl) return; const dpr = Math.min(2, window.devicePixelRatio || 1), weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 2;
    const w = Math.max(160, Math.min(weak ? 540 : 880, Math.round(this.canvas.clientWidth * dpr))) || 440; this.canvas.width = w; this.canvas.height = Math.round(w * H0 / W0); this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }
  _start() { if (this.running || !this.gl || this.noGL) return; this.running = true; this.last = performance.now(); this._lf = 0; requestAnimationFrame(this._loop = this._loop || this.loop.bind(this)); }
  _ctx() {
    if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C(); this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); this.an = this.ctx.createAnalyser(); this.an.fftSize = 1024; this.an.smoothingTimeConstant = 0.5; this.gain.connect(this.an); }
    if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx;
  }
  unlock() { try { this._ctx(); } catch (e) {} } // call once from a tap/click
  static split(text) {
    const parts = String(text).replace(/\s+/g, ' ').match(/[^.!؟?!،\n]+[.!؟?!]?/g) || [String(text)]; const out = []; let cur = '';
    for (const p of parts) { if ((cur + p).length < 90) cur += p; else { if (cur) out.push(cur); cur = p; } }
    if (cur.trim()) out.push(cur); return out.map(s => s.trim()).filter(Boolean);
  }
  async _decode(buf) { const c = this._ctx(); return await new Promise((res, rej) => { const p = c.decodeAudioData(buf.slice(0), res, rej); if (p && p.catch) p.catch(rej); }); }
  _play(audio, my) { return new Promise(res => { const s = this.ctx.createBufferSource(); s.buffer = audio; s.connect(this.gain); this.src = s; this.speaking = true; this._emit('speaking'); s.onended = () => res(); s.start(); }); }
  _cap(t) { if (this.cap) this.cap.textContent = t || ''; try { this.o.onCaption && this.o.onCaption(t || ''); } catch (e) {} }
  /** say(text, audioUrl?)  - with audioUrl: play that file/URL (any format the browser decodes) with the text as caption.
   *  without: fetch TTS from options.ttsUrl in sentence chunks. Call first from a user gesture. Resolves when finished or stopped. */
  async say(text, audioUrl) {
    const my = ++this.token; this._stopAudio(); this.token = my; this._ctx(); this._emit('loading');
    const done = () => { if (my === this.token) { this.speaking = false; this._emit('idle'); this._cap(''); } };
    try {
      if (audioUrl) { const r = await fetch(audioUrl, this.o.fetchInit || undefined); if (!r.ok) throw new Error('audio ' + r.status); const a = await this._decode(await r.arrayBuffer()); if (my !== this.token) return; this._cap(text || ''); await this._play(a, my); return done(); }
      const chunks = FaridaRig.split(text || ''); if (!chunks.length) return done();
      const get = i => fetch(this.o.ttsUrl + encodeURIComponent(chunks[i]), this.o.fetchInit || undefined).then(r => { if (!r.ok) throw new Error('tts ' + r.status); return r.arrayBuffer(); }).then(b => this._decode(b));
      let next = get(0);
      for (let i = 0; i < chunks.length; i++) { const a = await next; if (my !== this.token) return; if (i + 1 < chunks.length) next = get(i + 1); this._cap(chunks[i]); await this._play(a, my); if (my !== this.token) return; }
      done();
    } catch (e) { if (my === this.token) { this.speaking = false; this._emit('error'); this._cap(''); } }
  }
  /** sayBuffer(arrayBuffer, caption) - play an already fetched audio file (wav/mp3). */
  async sayBuffer(buf, caption) { const my = ++this.token; this._stopAudio(); this.token = my; this._ctx(); try { const a = await this._decode(buf); if (my !== this.token) return; this._cap(caption || ''); await this._play(a, my); if (my === this.token) { this.speaking = false; this._emit('idle'); this._cap(''); } } catch (e) { this._emit('error'); } }
  _stopAudio() { try { if (this.src) { this.src.onended = null; this.src.stop(); } } catch (e) {} this.src = null; this.speaking = false; }
  /** stop() - stop audio and mouth immediately, clear caption, state back to idle. */
  stop() { this.token++; this._stopAudio(); this._cap(''); this._emit('idle'); }
  destroy() { this.stop(); this.running = false; this._ro && this._ro.disconnect(); this._io && this._io.disconnect(); this._vis && document.removeEventListener('visibilitychange', this._vis); try { this.ctx && this.ctx.close(); } catch (e) {} this.el.innerHTML = ''; }
  analyse(an) { // same features as the 3D avatar
    const n = an.fftSize, td = this._td ||= new Float32Array(n), fd = this._fd ||= new Uint8Array(an.frequencyBinCount);
    an.getFloatTimeDomainData(td); an.getByteFrequencyData(fd);
    let s = 0; for (let i = 0; i < n; i++) s += td[i] * td[i]; const rms = Math.sqrt(s / n);
    const bw = an.context.sampleRate / n; let lo = 0, hi = 0, vlo = 0;
    for (let i = 1; i < fd.length; i++) { const f = i * bw, vv = fd[i]; if (f < 1000) lo += vv; else if (f < 5000) hi += vv; if (f < 500) vlo += vv; }
    const ratio = hi / (lo + hi + 1), low = vlo / (lo + 1);
    const pk = this._pk = Math.max(rms, (this._pk || 0.04) * 0.99, 0.04);
    const norm = Math.min(1, rms / pk);
    const o = Math.min(0.68, Math.max(0, (norm - 0.2) * 1.3)); this.energy = Math.min(1, norm * 0.85);
    const wide = Math.max(0, Math.min(1, (ratio - 0.3) * 2.6)) * o, round = Math.max(0, Math.min(1, (0.28 - ratio) * 3 + (low - 0.6) * 0.3)) * o;
    return { o_: o, wide, round };
  }
  loop(now) {
    if (!this.running) return;
    const cap = this.o.maxFps || ((navigator.hardwareConcurrency || 4) <= 4 ? 30 : 0);
    if (cap && now - (this._lf || 0) < 1000 / cap - 2) { requestAnimationFrame(this._loop); return; } this._lf = now;
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt; const t = this.t, v = this.v;
    let w = { o_: 0, wide: 0, round: 0 }; if (this.speaking && this.an) w = this.analyse(this.an); else this.energy *= 0.9;
    const E = this.energy, sp = this.speaking ? 1 : 0;
    const sm = (k, tg, att, rel) => { const r = tg > (v[k] || 0) ? att : rel; v[k] = (v[k] || 0) + (tg - (v[k] || 0)) * (1 - Math.pow(r, dt)); return v[k]; };
    // mouth: fast open, quicker close so lips meet between syllables
    const open = sm('open', Math.min(0.58, w.o_ * 0.8 * (1 - 0.35 * w.round)), 0.00005, 0.0009), rnd = sm('rnd', w.round, 0.0005, 0.002), wide = sm('wide', w.wide, 0.0005, 0.002);
    // gaze: mostly eye contact, short glances away, tiny micro-saccades
    this.nextGaze -= dt;
    if (this.nextGaze <= 0) { const away = Math.random() < (this.speaking ? 0.35 : 0.55); this.nextGaze = away ? 0.5 + Math.random() * 0.9 : 1.6 + Math.random() * 3; this.gzT = away ? [(Math.random() - 0.5) * 2, (Math.random() - 0.3) * 1.1] : [0, 0]; if (away && Math.abs(this.gzT[0]) > 0.6) this.nextBlink = Math.min(this.nextBlink, 0.08); }
    this.nextMicro = (this.nextMicro || 0) - dt; if (this.nextMicro <= 0) { this.nextMicro = 0.15 + Math.random() * 0.5; this.micro = [(Math.random() - 0.5) * 0.28, (Math.random() - 0.5) * 0.2]; }
    const fast = 1 - Math.pow(1e-4, dt);
    for (let i = 0; i < 2; i++) this.gz[i] += (this.gzT[i] + this.micro[i] - this.gz[i]) * fast;
    const gx = this.gz[0], gy = this.gz[1];
    // blink: fast close, slower open, sometimes doubled; eyes half-close a little when looking down
    this.nextBlink -= dt; if (this.nextBlink <= 0) { this.blinkT = 0; this.nextBlink = 2.4 + Math.random() * 3.6; if (Math.random() < 0.15) this.nextBlink = 0.32; }
    let bl = 0; if (this.blinkT !== undefined) { this.blinkT += dt; const dur = 0.22, p = this.blinkT / dur; bl = p < 0.38 ? Math.sin(p / 0.38 * Math.PI / 2) : Math.cos((p - 0.38) / 0.62 * Math.PI / 2); if (p >= 1) { this.blinkT = undefined; bl = 0; } }
    const lidBase = Math.max(0, -gy) * 0.22 + 0.04;
    // emphasis: brows, wide eyes, nod
    this.cool -= dt; if (this.speaking && E > 0.55 && this.pe < 0.45 && this.cool <= 0) { this.emp = 1; this.cool = 0.9 + Math.random() * 0.9; this.side = (Math.random() - 0.5) * 0.5; } this.pe = E; this.emp = Math.max(0, this.emp - dt * 1.4);
    const eb = this.emp * this.emp * (3 - 2 * this.emp), nod = Math.sin((1 - this.emp) * Math.PI) * (this.emp > 0 ? 1 : 0);
    const base = sm('brow', eb * 0.85 + E * 0.1 * sp + Math.sin(t * 0.5) * 0.04, 0.003, 0.01);
    const side = this.side || 0;
    // smile: relaxed smile at rest, smaller while talking, lifts back at pauses
    const smile = sm('smile', this.speaking ? 0.35 + 0.15 * (1 - Math.min(1, E * 2)) : 0.85 + Math.sin(t * 0.3) * 0.1, 0.01, 0.01);
    // head: layered slow drifts + speech coupling
    const n1 = Math.sin(t * 0.31) + 0.6 * Math.sin(t * 0.73 + 1.3) + 0.3 * Math.sin(t * 1.37 + 0.4), n2 = Math.sin(t * 0.23 + 2) + 0.6 * Math.sin(t * 0.59 + 0.2) + 0.3 * Math.sin(t * 1.11 + 2.1);
    const amp = 0.55 + 0.45 * sp;
    const yaw = sm('yaw', n1 * 0.42 * amp + gx * 0.22, 0.02, 0.02), pitch = sm('pitch', n2 * 0.3 * amp + nod * 0.9 + E * 0.2 * sp + gy * 0.25, 0.01, 0.02);
    this.set({ rot: (Math.sin(t * 0.43 + 1) * 0.006 + n1 * 0.0035) * amp + yaw * 0.004, tx: n2 * 1.1 * amp + yaw * 2, ty: nod * 2.6 + E * 1.2 * sp + pitch * 1.4,
      breath: (Math.sin(t * 1.3) * 0.5 + 0.5) * 2 + (E * 0.8), open, rnd, wide, blinkL: Math.max(bl, lidBase), blinkR: Math.max(bl, lidBase), browL: base + Math.max(0, side) * eb, browR: base + Math.max(0, -side) * eb,
      gx, gy, yaw, pitch, smile, lidw: eb * 0.8 + E * 0.15 * sp, squint: Math.max(0, smile - 0.5) * 0.3 + open * 0.2, lift: 0 });
    this.draw(); requestAnimationFrame(this._loop);
  }
  set(p) { const gl = this.gl; for (const k in p) gl.uniform1f(this.U(k), p[k]); }
  draw() { this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); }
}
FaridaRig.version = '1.0';
if (typeof module !== 'undefined' && module.exports) module.exports = FaridaRig;
root.FaridaRig = FaridaRig;
})(typeof window !== 'undefined' ? window : globalThis);
