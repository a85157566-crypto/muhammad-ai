// Muhammad AI server. Secrets only in environment variables:
// GEMINI_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY (public anon key), ADMIN_EMAIL
// The server calls Supabase with each user's own login token, so no service key is needed.
const http=require('http'),fs=require('fs'),path=require('path');
const E=process.env,FREE=10;
const MODELS=(E.GEMINI_MODELS||'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3-flash-preview').split(',');
const P={explain:'اشرح بالعربية ببساطة مع مثال: ',summary:'لخّص بالعربية في نقاط: ',quiz:'اعمل ٥ أسئلة تدريب بالعربية مع الإجابات عن: '};
const send=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(o))};
const body=async req=>{if(req.body&&typeof req.body==='object'&&!Buffer.isBuffer(req.body))return req.body;if(typeof req.body==='string')return req.body?JSON.parse(req.body):{};let b='';for await(const c of req){b+=c;if(b.length>9000)throw new Error('big')}return b?JSON.parse(b):{}};
const sb=(p,t,o={})=>fetch(E.SUPABASE_URL+p,{...o,headers:{apikey:E.SUPABASE_ANON_KEY,Authorization:'Bearer '+t,'Content-Type':'application/json',...(o.headers||{})}});
async function user(t){if(!t)return null;const r=await fetch(E.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:E.SUPABASE_ANON_KEY,Authorization:'Bearer '+t}});if(!r.ok)return null;const u=await r.json();return u&&u.id?u:null}
const isAdmin=u=>!!E.ADMIN_EMAIL&&(u.email||'').toLowerCase()===E.ADMIN_EMAIL.toLowerCase();
async function gemini(q,mode){
 for(const M of MODELS){
  try{const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${M}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':E.GEMINI_API_KEY},signal:AbortSignal.timeout(18000),body:JSON.stringify({contents:[{parts:[{text:(P[mode]||P.explain)+String(q).slice(0,6000)}]}]})});
   const j=await r.json();const a=j.candidates?.[0]?.content?.parts?.[0]?.text;if(a)return a}catch(_){}}
 return null}
const me=(u,p)=>({email:u.email,used:p.used,limit:FREE,subscribed:p.is_subscribed,admin:isAdmin(u)});
module.exports=async(req,res)=>{
 try{
  const url=req.url.split('?')[0];
  if(url==='/api/config')return send(res,200,{url:E.SUPABASE_URL,anon:E.SUPABASE_ANON_KEY});
  if(url.startsWith('/api/')){
   const t=(req.headers.authorization||'').replace(/^Bearer /,'');const u=await user(t);
   if(!u)return send(res,401,{error:'سجّل الدخول الأول'});
   const g=await sb('/rest/v1/rpc/get_me',t,{method:'POST',body:'{}'});const p=await g.json();
   if(!p||p.id===undefined)return send(res,500,{error:'حصل خطأ'});
   if(url==='/api/me')return send(res,200,me(u,p));
   if(url==='/api/chat'&&req.method==='POST'){
    const {q,mode}=await body(req);if(!q)return send(res,400,{error:'اكتب سؤال'});
    if(!p.is_subscribed&&p.used>=FREE)return send(res,402,{error:'انتهت الأسئلة المجانية. للاشتراك (١٥٠ جنيه / شهريًا) كلّمني على واتساب: 01289898058',wall:true});
    const a=await gemini(q,mode);if(!a)return send(res,502,{error:'الخدمة مشغولة، حاول تاني بعد شوية'});
    const c=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const np=await c.json();
    return send(res,200,{answer:a,...me(u,np&&np.id?np:p)})}
   if(url.startsWith('/api/admin/')){
    if(!isAdmin(u))return send(res,403,{error:'غير مسموح'});
    if(url==='/api/admin/users'){const r=await sb('/rest/v1/profiles?select=id,email,used,is_subscribed,created_at&order=created_at.desc&limit=500',t);return send(res,200,await r.json())}
    if(url==='/api/admin/subscribe'&&req.method==='POST'){const {id,subscribed}=await body(req);
     await sb('/rest/v1/rpc/set_subscription',t,{method:'POST',body:JSON.stringify({uid:id,sub:!!subscribed})});return send(res,200,{ok:true})}}
   return send(res,404,{error:'not found'})}
  const name=url==='/'?'index.html':url==='/admin'?'admin.html':url.replace(/\.\./g,'');
  const f=path.join(__dirname,name);
  fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end('not found')}res.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':'text/plain'});res.end(d)})
 }catch(e){send(res,500,{error:'حصل خطأ'})}
};
if(require.main===module)require('http').createServer(module.exports).listen(E.PORT||3000);
