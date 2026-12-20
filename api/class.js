'use strict';
/* Class mode — ForgeHacks December 2026
   One Vercel function, four endpoints, all additive:
     POST /api/class/create   teacher (needs a Supabase session token) uploads a lecture PDF, gets a 6-character code
     GET  /api/class/report   teacher reads per-question and per-concept results for their class
     POST /api/class/join     student, no account: code + display name
     POST /api/class/answer   student, no account: one answer, graded on the server
   Storage: five additive tables in the same Supabase project (classes, class_concepts, class_questions,
   class_joins, class_answers) plus two SECURITY DEFINER functions (class_join, class_answer) so students
   never get direct table access. Secrets stay in env vars: SUPABASE_URL, SUPABASE_ANON_KEY, GEMINI_API_KEY. */

const E = process.env;
const URLB = () => String(E.SUPABASE_URL || '').replace(/\/+$/, '');
const ANON = () => String(E.SUPABASE_ANON_KEY || '');
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.5-flash'];
const RL = new Map();

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

async function readBody(req) {
  let n = 0, parts = [];
  for await (const c of req) {
    n += c.length;
    if (n > 6.6e6) throw new Error('too big');
    parts.push(c);
  }
  const raw = Buffer.concat(parts).toString('utf8');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch (_) { return {}; }
}

function ipOf(req) {
  return String((req.headers['x-forwarded-for'] || '').split(',')[0] || '').trim() || 'x';
}

function rl(key, tag, max, winMs) {
  const k = tag + ':' + key, now = Date.now();
  const v = RL.get(k);
  if (!v || now - v.t > winMs) { RL.set(k, { t: now, n: 1 }); return 0; }
  v.n++;
  if (RL.size > 5000) { for (const kk of Array.from(RL.keys())) if (now - RL.get(kk).t > winMs) RL.delete(kk); }
  if (v.n > max) return Math.ceil((winMs - (now - v.t)) / 1000);
  return 0;
}

function bearer(req) {
  return String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
}

function sb(path, token, init) {
  const o = init || {};
  return fetch(URLB() + path, {
    ...o,
    headers: {
      apikey: ANON(),
      Authorization: 'Bearer ' + (token || ANON()),
      'Content-Type': 'application/json',
      ...(o.headers || {})
    },
    signal: AbortSignal.timeout(o.tmo || 12000)
  });
}

async function userFrom(t) {
  if (!t) return null;
  try {
    const r = await fetch(URLB() + '/auth/v1/user', {
      headers: { apikey: ANON(), Authorization: 'Bearer ' + t },
      signal: AbortSignal.timeout(6000)
    });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u : null;
  } catch (_) { return null; }
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function code6() {
  let s = '';
  const b = require('crypto').randomBytes(6);
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[b[i] % CODE_ALPHABET.length];
  return s;
}

/* ---------- quiz generation ---------- */

function stripJson(s) {
  let t = String(s || '').trim();
  t = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) t = t.slice(a, b + 1);
  try { return JSON.parse(t); } catch (_) { return null; }
}

function cleanQuiz(j) {
  if (!j || typeof j !== 'object') return null;
  const concepts = Array.isArray(j.concepts)
    ? j.concepts.map(x => String(x || '').trim()).filter(Boolean).slice(0, 12)
    : [];
  const qs = [];
  for (const q of (Array.isArray(j.questions) ? j.questions : [])) {
    const prompt = String((q && q.q) || '').trim();
    const choices = Array.isArray(q && q.choices) ? q.choices.map(c => String(c == null ? '' : c).trim()) : [];
    const ans = Number(q && q.answer);
    if (!prompt || choices.length !== 4 || choices.some(c => !c)) continue;
    if (!Number.isInteger(ans) || ans < 0 || ans > 3) continue;
    const concept = String((q && q.concept) || '').trim();
    qs.push({
      prompt: prompt.slice(0, 400),
      choices: choices.map(c => c.slice(0, 200)),
      correct_index: ans,
      why: String((q && q.why) || '').slice(0, 400),
      concept: concepts.includes(concept) ? concept : (concepts[0] || '')
    });
    if (qs.length >= 10) break;
  }
  if (qs.length < 4) return null;
  return {
    title: String(j.title || '').trim().slice(0, 120),
    summary: String(j.summary || '').trim().slice(0, 600),
    concepts: concepts.length ? concepts : Array.from(new Set(qs.map(q => q.concept).filter(Boolean))),
    questions: qs
  };
}

async function geminiJson(sys, parts) {
  for (const M of MODELS) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + M + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': String(E.GEMINI_API_KEY || '') },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sys }] },
          contents: [{ role: 'user', parts: parts }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 6000, responseMimeType: 'application/json' }
        })
      });
      if (!r.ok) continue;
      const j = await r.json();
      const cand = j && j.candidates && j.candidates[0];
      const txt = cand && cand.content && (cand.content.parts || []).map(p => p.text || '').join('');
      const out = stripJson(txt);
      if (out) return out;
    } catch (_) { }
  }
  return null;
}

const QUIZ_SYS = [
  'أنت مدرّس خبير بيحوّل محاضرة إلى كويز قصير لطلابه.',
  'المطلوب JSON بالشكل ده بالظبط:',
  '{"title":"عنوان قصير للمحاضرة","summary":"ملخص في سطرين","concepts":["مفهوم ١","مفهوم ٢"],',
  '"questions":[{"q":"السؤال","choices":["أ","ب","ج","د"],"answer":0,"why":"سبب الإجابة في جملة","concept":"اسم المفهوم"}]}',
  'القواعد:',
  '- من ٤ إلى ٨ مفاهيم أساسية، ومن ٦ إلى ١٠ أسئلة.',
  '- كل سؤال له ٤ اختيارات، واحد بس صح، و"answer" رقم الاختيار الصح من الصفر.',
  '- "concept" لازم يكون واحد من مفاهيم المصفوفة بالحرف.',
  '- الأسئلة تقيس الفهم مش الحفظ الحرفي، وتتوزع على المفاهيم.',
  '- "why" جملة قصيرة بالعامية المصرية تشرح ليه دي الإجابة الصح.',
  '- ممنوع أي نص بره الـJSON، وممنوع تختلق محتوى مش موجود في المحاضرة.'
].join('\n');

async function makeQuiz(file, text, hint) {
  const parts = [];
  parts.push({ text: (hint ? 'عنوان المحاضرة: ' + String(hint).slice(0, 120) + '\n\n' : '') + 'حوّل المحاضرة دي لكويز حسب الشكل المطلوب.' });
  if (file && file.data) parts.push({ inlineData: { mimeType: file.mime || 'application/pdf', data: file.data } });
  else if (text) parts.push({ text: String(text).slice(0, 120000) });
  const j = await geminiJson(QUIZ_SYS, parts);
  return cleanQuiz(j);
}

/* ---------- endpoints ---------- */

async function handleCreate(req, res) {
  const u = await userFrom(bearer(req));
  if (!u) return send(res, 401, { error: 'سجّل الدخول الأول' });
  const w = rl(ipOf(req), 'cc', 6, 60000);
  if (w) { res.setHeader('Retry-After', String(w)); return send(res, 429, { error: 'استنى ' + w + ' ثانية وجرّب تاني' }); }

  const b = await readBody(req).catch(() => ({}));
  const file = b && b.file && typeof b.file.data === 'string' && b.file.data.length > 100 ? b.file : null;
  const text = b && typeof b.text === 'string' ? b.text.trim() : '';
  if (!file && text.length < 200) return send(res, 400, { error: 'ارفع محاضرة PDF أو الصق نصها (٢٠٠ حرف على الأقل)' });
  if (file && file.data.length > 4.2e6) return send(res, 400, { error: 'الملف كبير، أقصى حجم حوالي ٣ ميجا' });

  const quiz = await makeQuiz(file, text, b && b.title);
  if (!quiz) return send(res, 502, { error: 'مقدرتش أجهّز كويز من المحاضرة دي، جرّب ملف تاني أو الصق النص' });

  const title = String((b && b.title) || quiz.title || 'محاضرة').slice(0, 120);
  let cls = null, code = '';
  for (let i = 0; i < 5 && !cls; i++) {
    code = code6();
    const r = await sb('/rest/v1/classes', bearer(req), {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ code: code, teacher_id: u.id, title: title, summary: quiz.summary })
    });
    if (r.ok) { const j = await r.json(); cls = Array.isArray(j) ? j[0] : j; break; }
    if (r.status !== 409) return send(res, 502, { error: 'مقدرتش أحفظ الفصل، جرّب تاني' });
  }
  if (!cls || !cls.id) return send(res, 502, { error: 'مقدرتش أحفظ الفصل، جرّب تاني' });

  const names = quiz.concepts.length ? quiz.concepts : ['عام'];
  const cr = await sb('/rest/v1/class_concepts', bearer(req), {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(names.map((n, i) => ({ class_id: cls.id, name: n, ord: i })))
  });
  if (!cr.ok) return send(res, 502, { error: 'مقدرتش أحفظ المفاهيم، جرّب تاني' });
  const crows = await cr.json();
  const byName = new Map();
  for (const c of (Array.isArray(crows) ? crows : [])) byName.set(String(c.name), c.id);

  const qr = await sb('/rest/v1/class_questions', bearer(req), {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(quiz.questions.map((q, i) => ({
      class_id: cls.id,
      concept_id: byName.get(q.concept) || null,
      prompt: q.prompt,
      choices: q.choices,
      correct_index: q.correct_index,
      why: q.why,
      ord: i
    })))
  });
  if (!qr.ok) return send(res, 502, { error: 'مقدرتش أحفظ الأسئلة، جرّب تاني' });

  return send(res, 200, {
    ok: true,
    code: code,
    class_id: cls.id,
    title: title,
    summary: quiz.summary,
    concepts: names.length,
    questions: quiz.questions.length,
    join_path: '/join?c=' + code
  });
}

async function handleReport(req, res) {
  const t = bearer(req);
  const u = await userFrom(t);
  if (!u) return send(res, 401, { error: 'سجّل الدخول الأول' });
  const code = String(new URL(req.url, 'http://x').searchParams.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (code.length !== 6) return send(res, 400, { error: 'الكود لازم ٦ حروف' });

  const cr = await sb('/rest/v1/classes?code=eq.' + encodeURIComponent(code) + '&select=id,code,title,summary,created_at,expires_at', t);
  if (!cr.ok) return send(res, 502, { error: 'مقدرتش أقرا الفصل' });
  const rows = await cr.json();
  const cls = Array.isArray(rows) ? rows[0] : null;
  if (!cls) return send(res, 404, { error: 'مفيش فصل بالكود ده في حسابك' });

  const [q1, c1, j1, a1] = await Promise.all([
    sb('/rest/v1/class_questions?class_id=eq.' + cls.id + '&select=id,prompt,choices,correct_index,why,concept_id,ord&order=ord', t),
    sb('/rest/v1/class_concepts?class_id=eq.' + cls.id + '&select=id,name,ord&order=ord', t),
    sb('/rest/v1/class_joins?class_id=eq.' + cls.id + '&select=id,display_name,joined_at&order=joined_at', t),
    sb('/rest/v1/class_answers?class_id=eq.' + cls.id + '&select=join_id,question_id,choice_index,correct', t)
  ]);
  const qs = q1.ok ? await q1.json() : [];
  const cs = c1.ok ? await c1.json() : [];
  const js = j1.ok ? await j1.json() : [];
  const as = a1.ok ? await a1.json() : [];

  const perQ = new Map(), perC = new Map();
  for (const a of (Array.isArray(as) ? as : [])) {
    const q = perQ.get(a.question_id) || { answered: 0, correct: 0 };
    q.answered++; if (a.correct) q.correct++;
    perQ.set(a.question_id, q);
  }
  const qOut = (Array.isArray(qs) ? qs : []).map(q => {
    const s = perQ.get(q.id) || { answered: 0, correct: 0 };
    const c = perC.get(q.concept_id) || { answered: 0, correct: 0 };
    c.answered += s.answered; c.correct += s.correct;
    perC.set(q.concept_id, c);
    return {
      id: q.id, prompt: q.prompt, choices: q.choices, answer: q.correct_index, why: q.why,
      concept_id: q.concept_id, answered: s.answered, correct: s.correct,
      pct: s.answered ? Math.round(100 * s.correct / s.answered) : null
    };
  });
  const cOut = (Array.isArray(cs) ? cs : []).map(c => {
    const s = perC.get(c.id) || { answered: 0, correct: 0 };
    return { id: c.id, name: c.name, answered: s.answered, correct: s.correct, pct: s.answered ? Math.round(100 * s.correct / s.answered) : null };
  });
  const scored = cOut.filter(c => c.pct !== null);
  scored.sort((a, b) => a.pct - b.pct);
  const weakest = scored.length ? scored[0] : null;
  const totals = { students: (Array.isArray(js) ? js.length : 0), answers: (Array.isArray(as) ? as.length : 0) };

  return send(res, 200, {
    ok: true,
    code: cls.code, title: cls.title, summary: cls.summary,
    created_at: cls.created_at, expires_at: cls.expires_at,
    totals: totals,
    questions: qOut,
    concepts: cOut,
    weakest: weakest,
    students: (Array.isArray(js) ? js : []).map(j => ({ name: j.display_name, at: j.joined_at }))
  });
}

async function handleJoin(req, res) {
  const w = rl(ipOf(req), 'cj', 20, 60000);
  if (w) return send(res, 429, { error: 'استنى ' + w + ' ثانية وجرّب تاني' });
  const b = await readBody(req).catch(() => ({}));
  const code = String((b && b.code) || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const name = String((b && b.name) || '').trim().slice(0, 40);
  if (code.length !== 6) return send(res, 400, { error: 'الكود لازم ٦ حروف' });
  if (name.length < 2) return send(res, 400, { error: 'اكتب اسمك (حرفين على الأقل)' });
  const r = await sb('/rest/v1/rpc/class_join', null, {
    method: 'POST',
    body: JSON.stringify({ p_code: code, p_name: name })
  });
  if (!r.ok) return send(res, 502, { error: 'مقدرتش أدخل الفصل، جرّب تاني' });
  const j = await r.json();
  if (!j || !j.ok) {
    const map = { code: 'مفيش فصل بالكود ده، أو انتهت مدته', full: 'الفصل كامل (٦٠ طالب)' };
    return send(res, 404, { error: map[(j && j.err) || 'code'] || 'مقدرتش أدخل الفصل' });
  }
  return send(res, 200, j);
}

async function handleAnswer(req, res) {
  const w = rl(ipOf(req), 'ca', 150, 60000);
  if (w) return send(res, 429, { error: 'استنى ' + w + ' ثانية' });
  const b = await readBody(req).catch(() => ({}));
  const join = String((b && b.join) || '').trim();
  const q = String((b && b.q) || '').trim();
  const choice = Number(b && b.choice);
  if (!/^[0-9a-f-]{36}$/i.test(join) || !/^[0-9a-f-]{36}$/i.test(q) || !Number.isInteger(choice) || choice < 0 || choice > 3)
    return send(res, 400, { error: 'طلب غلط' });
  const r = await sb('/rest/v1/rpc/class_answer', null, {
    method: 'POST',
    body: JSON.stringify({ p_join: join, p_q: q, p_choice: choice })
  });
  if (!r.ok) return send(res, 502, { error: 'مقدرتش أسجل الإجابة، جرّب تاني' });
  const j = await r.json();
  if (!j || !j.ok) return send(res, 400, { error: 'مقدرتش أسجل الإجابة' });
  return send(res, 200, j);
}

module.exports = async (req, res) => {
  try {
    const url = String(req.url || '').split('?')[0];
    if (url === '/api/class/create') {
      if (req.method !== 'POST') return send(res, 405, { error: 'method' });
      return await handleCreate(req, res);
    }
    if (url === '/api/class/report') return await handleReport(req, res);
    if (url === '/api/class/join') {
      if (req.method !== 'POST') return send(res, 405, { error: 'method' });
      return await handleJoin(req, res);
    }
    if (url === '/api/class/answer') {
      if (req.method !== 'POST') return send(res, 405, { error: 'method' });
      return await handleAnswer(req, res);
    }
    return send(res, 404, { error: 'not found' });
  } catch (e) {
    return send(res, 500, { error: 'حصل خطأ، جرّب تاني' });
  }
};
