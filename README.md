# Muhammad AI — Egyptian Arabic AI study tutor

**Live:** https://muhammad-ai.vercel.app

An Arabic-first AI tutor for school and university students in Egypt. The interface, the tutor's voice and the study tools are written in Egyptian Arabic, because that is how students here actually study. A student asks in their own words and the assistant teaches step by step, the way a private tutor would: one idea at a time, an Egyptian example for each idea, a quick check at the end, and a practical tip.

![Chat](screenshot-chat.png)
![Study tools](screenshot-tools.png)
![Lana, the 3D tutor](screenshot-lana.png)

## What it does

- **Chat tutor in Egyptian Arabic.** Explains lessons, solves step by step, asks the student's level first, never says "wrong" outright, and adapts.
- **14 study tools**, including a tutor that teaches from a PDF the student uploads, a study path, a mistake corrector, mock exams, mind maps, a study planner, spaced-repetition review, and a translation/correction tool.
- **10 review games** so revision is not only reading.
- **Lana**, a 3D tutor that explains answers out loud with an Egyptian Arabic voice.
- **Voice conversation** and read-aloud, server-side speech so it works on iPhone Safari.
- **Files and images**: lecture PDFs up to 25 MB with follow-up questions, photos of notes or questions, up to 4 images per message.
- **Accounts**: Google sign-in or email/password, saved conversations, 15 free questions a day, an admin panel for the owner.

## How it works

| Layer | What it is |
| --- | --- |
| Frontend | Vanilla JS single-page app (`index.html`, `assets.js`), RTL Arabic UI, installable PWA (`manifest.json`, `sw.js`) |
| Backend | Node.js / Express (`server.js`) deployed on Vercel: streaming answers, PDF text extraction, file handling, TTS proxy |
| AI | Multi-provider router across Groq, Cloudflare Workers AI, OpenRouter and Google Gemini, with automatic failover. Provider order and timeouts are recalculated every 5 minutes from live success rate and latency. |
| Data | Supabase: authentication, conversations, per-user daily counters |
| Voice | Free Egyptian Arabic neural TTS, generated server side |
| Search | Live web search with cited sources, run inside the chat |

Every AI provider used is a free tier. There are no paid APIs in the stack.

## Repository layout

```
index.html      main app shell (Arabic RTL UI)
assets.js       client app logic
server.js       Node backend: AI routing, streaming, files, TTS
admin.html      owner admin panel
privacy.html    privacy policy
terms.html      terms of service
farida3d/       Lana, the 3D talking tutor
manifest.json   PWA manifest
sw.js           service worker
```

## Running locally

You need Node.js 18+, a Supabase project, and free API keys for at least one AI provider. `server.js` reads its configuration from environment variables: the AI provider keys, the Supabase URL and keys, and the admin account email. Nothing is hard-coded in the repo.

```
npm install
npm start
```


## Class mode (built during ForgeHacks December 2026)

Class mode is the one part of this project written during the ForgeHacks December 2026 build window (opened 20 December 2026, 19:00 Cairo). Everything else in the repository existed before the event; the boundary is recorded in [BASELINE-2026-12-16.md](BASELINE-2026-12-16.md) and in the dated screenshots under `docs/`.

- A signed-in teacher uploads a lecture PDF (or pastes its text) at `/class` and gets a 6-character class code.
- Students open `/join`, enter the code and a display name, and answer a quiz generated from that lecture. No account needed.
- The teacher sees per-question and per-concept accuracy, and a re-teach button for the weakest concept.
- Code: `class.html`, `join.html`, `api/class.js` (commits ff485db and de153b9, both authored 20 December 2026 at 19:28 Cairo).
- Storage: five additive tables in the same Supabase project (`classes`, `class_concepts`, `class_questions`, `class_joins`, `class_answers`) plus two `SECURITY DEFINER` functions (`class_join`, `class_answer`) so students never get direct table access and correct answers stay on the server until an answer is submitted.

## Status and limitations

- Development started on 30 November 2026 and continues; this repository is the code that runs the live site.
- The stack is free tiers only, so provider quotas can slow answers down or push them to a fallback model.
- The UI is Arabic only, and there is no native mobile app (it installs as a PWA instead).
- The newest tools are less finished than the chat: the mistake corrector and the QR quiz are the least complete.
- There is no automated test suite. Verification is manual, plus a small self-test tool that runs fixed questions and reports pass/fail and latency.

## License

MIT, see [LICENSE](LICENSE).

## Built by

Mohamed, a first-year Management Information Systems student in Alexandria, Egypt, with AI-assisted development.
