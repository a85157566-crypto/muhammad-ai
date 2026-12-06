import http from 'http'; import fs from 'fs'; import path from 'path';
const root = '/downloads/avatar/farida3d';
const T = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript;charset=utf-8', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg' };
http.createServer(async (q, r) => {
  if (q.url.startsWith('/api/tts')) {
    try {
      const x = await fetch('https://muhammad-ai.vercel.app' + q.url);
      r.writeHead(x.status, { 'content-type': x.headers.get('content-type') || 'audio/mpeg', 'access-control-allow-origin': '*' });
      r.end(Buffer.from(await x.arrayBuffer()));
    } catch (e) { r.writeHead(502); r.end(String(e)); }
    return;
  }
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('nope'); return; }
  r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  fs.createReadStream(f).pipe(r);
}).listen(8124, () => console.log('phone page on 8124'));
