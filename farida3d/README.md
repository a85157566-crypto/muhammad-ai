# فريدة 3D - phone test page

A single static folder. Two candidate avatars, the site's own TTS, a live fps readout, and nothing else.

  index.html      the page (phone first, full screen)
  app.js          wiring: avatar swap, TTS fetch, fps counter
  rocketbox.glb   the Rocketbox woman from the SDK package, 804 KB (default, lightest)
  ara.glb         the Ara 3D Gen build, 6.5 MB
  lib/dist/       @interviewflowai/talking-avatar 0.3.0 + viseme-model.bin (1 MB)
  vendor/         three.js r186 + the four loaders it needs, minified (323 KB gzip)
  serve2.mjs      local test server (serves this folder, proxies /api/tts)

## Deploying it for a phone test

Put the folder on the site at a path, e.g. /farida3d/, and open https://<site>/farida3d/ on the phone.
Nothing to build. It needs:

- the same origin as /api/tts, because the page calls it directly; or
- any host at all, with the endpoint passed in: /farida3d/?api=https://muhammad-ai.vercel.app/api/tts?t=
  (that only works if that endpoint sends CORS headers).

Total first load is about 8 MB with the Rocketbox avatar (2 MB of that is code and the lip-sync model, the
rest is the avatar), and about 14 MB if you tap across to the Ara one. Both are cached afterwards.

## What the tester should look at

1. The fps number in the top right. It is measured on the device, so it is the honest answer to "is it smooth
   here". Anything at or above 25 is fine; below 15 will read as a stutter.
2. Whether the mouth looks right while she talks.
3. Which of the two faces is better, using the "الشكل ٢" button to swap.

The button fetches the site's own voice, so it needs the network and a tap (browsers block sound before one).

## Known issues

- The Ara avatar is 6.5 MB and has 13 materials, so it is the heavier one to draw. On a slow connection it
  takes a moment before she appears.
- Ara at low detail frames the character's hips instead of the face with this SDK; medium detail is correct.
  The shipped ara.glb is medium.
- The Rocketbox avatar's hair and jacket are the stock ones. Recolouring them in the texture atlas was tried
  and looked bad (two-tone hair, blotchy jacket), so it is not in here.

## Served on the site

This folder is live at https://muhammad-ai.vercel.app/farida3d/ , served as static files by the
`farida3d/**` entry in vercel.json. The page calls the site's own `/api/tts`, so it must stay on the same origin.
