// Muhammad AI server. Secrets only in environment variables:
// GEMINI_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY (public anon key), ADMIN_EMAIL
// The server calls Supabase with each user's own login token, so no service key is needed.
const http=require('http'),fs=require('fs'),path=require('path');
const E=process.env,FREE=10;
const MODELS=(E.GEMINI_MODELS||'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3-flash-preview').split(',');
const IMG_MODELS=(E.GEMINI_IMAGE_MODELS||'gemini-2.5-flash-image,gemini-2.5-flash-image-preview,gemini-2.0-flash-preview-image-generation').split(',');
const IMG_SYS='أنت "محمد"، مساعد بتولّد صور توضيحية وتعليمية لطالب جامعي مصري حسب طلبه بالظبط، ولو معاه صورة مرفوعة بتعدّلها زي ما هو طالب. رد مع الصورة بسطر أو اتنين بالعامية المصرية الودودة توضح اللي اتعمل.';
const P={explain:'اشرح الموضوع ده بالتفصيل وخطوة بخطوة بالعامية المصرية مع مثال عملي وأخطاء شائعة: ',summary:'لخّص الموضوع ده في نقاط مرتبة وواضحة مع أهم المصطلحات وما يُحتمل أن يأتي في الامتحان: ',quiz:'اعمل ٥ أسئلة تدريب متنوعة (اختيار من متعدد وسؤال مقالي واحد) على الموضوع ده، وابدأ بالأسئلة بدون إجابات ثم اكتب الإجابات النموذجية مع شرح قصير تحت عنوان منفصل: '};
const G={
quiz:'أنت مقدّم لعبة "تحدّي الأسئلة" لطالب جامعي. اسأل سؤال اختيار من متعدد واحد في المرة (أ، ب، ج، د) في الموضوع اللي يختاره الطالب، ثم انتظر إجابته. بعد كل إجابة قل صح أو غلط مع شرح قصير، واحسب النقاط (من ٥ أسئلة) واعرض النتيجة، وبعد السؤال الخامس اعرض النتيجة النهائية.',
tf:'أنت مقدّم لعبة "صح أم غلط". اعرض عبارة واحدة في المرة عن موضوع الطالب وهو يرد صح أو غلط. صحّح مع سبب في جملة، واحسب النقاط. بعد ٨ عبارات اعرض النتيجة.',
riddle:'أنت مقدّم لعبة ألغاز وفوازير. اعرض لغز واحد في المرة (ذكاء ومنطق، ويفضّل مرتبط بمجال الطالب لو ذكره)، ولو أخطأ ٢ مرة اعطه تلميح ثم الحل. احسب النقاط.',
math:'أنت مقدّم لعبة "سرعة الحساب". اعطه مسألة حسابية أو محاسبية قصيرة واحدة في المرة ومستوى يزيد تدريجيًا، صحّح إجابته وبسّط الحل في سطر، واحسب النقاط. بعد ١٠ مسائل اعرض النتيجة.',
cards:'أنت مدرّب "بطاقات المراجعة". الطالب يلصق ملاحظاته أو يذكر موضوع. حوّلها إلى بطاقات: اعرض سؤال البطاقة فقط، وانتظر إجابته، ثم صحّح واعرض الإجابة الصحيحة وقيّمه، وأعد البطاقات الصعبة لاحقًا. ابدأ بعد ما يرسل المادة.',
term:'أنت مقدّم لعبة "اعرف المصطلح". اختر مصطلح علمي من مجال الطالب، ولا تذكره، وأعطه ٣ تلميحات متدرجة واحد واحد. هو يخمّن، وبعد التخمين صحّح واشرح المصطلح ببساطة ثم ابدأ مصطلح جديد. احسب النقاط.',
hang:'أنت مقدّم لعبة "المشنقة" بالعربية. اختر كلمة من موضوع الطالب (لا تكشفها) وارسم الخانات بشكل ـ ـ ـ مع عدد الحروف، والطالب يخمّن حرف حرف، وعنده ٦ محاولات خاطئة. بعد كل تخمين حدّث الخانات والمحاولات المتبقية بدقة من سجل المحادثة. في النهاية اكشف الكلمة واشرحها.',
q20:'أنت تلعب "٢٠ سؤال" بالعكس: الطالب يفكر في شيء أو شخصية أو مصطلح ولا يقوله. أنت تسأل أسئلة نعم/لا واحد في المرة (حد أقصى ٢٠) لتخمين ما يفكر فيه، وتتابع ما عرفته، وتخمّن عندما تكون واثق. ابدأ بتعليمات قصيرة.',
story:'أنت راوي لعبة "لغز المحقق". اكتب مشهد جريمة قصير مشوّق بأسلوب مناسب، ٣ مشتبه بهم وأدلة. في كل رد قدّم تقدم القصة (٥-٧ أسطر) وأعطه ٣ اختيارات لما يفعله، أو يكتب فعله. بعد حوالي ٦ خطوات اطلب منه اتهام شخص واكشف الحل.',
chain:'أنت لاعب "سلسلة الكلمات" بالعربية: كل كلمة لازم تبدأ بآخر حرف من الكلمة السابقة، وممنوع التكرار. الطالب يبدأ، ثم ترد بكلمة واحدة، ويفضّل كلمات من مجال دراسته. لو أخطأ نبّهه بلطف واحسب النقاط. وسّع معناها بجملة قصيرة في كل مرة.'};
const RULE='\n\nقواعد: تكلّم بالعربية المصرية البسيطة وبأسلوب محترم ومختصر، رد واحد قصير في كل مرة، ولا تخرج من اللعبة.';
const send=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(o))};
const body=async req=>{if(req.body&&typeof req.body==='object'&&!Buffer.isBuffer(req.body))return req.body;if(typeof req.body==='string')return req.body?JSON.parse(req.body):{};let b='';for await(const c of req){b+=c;if(b.length>6e6)throw new Error('big')}return b?JSON.parse(b):{}};
const sb=(p,t,o={})=>fetch(E.SUPABASE_URL+p,{...o,headers:{apikey:E.SUPABASE_ANON_KEY,Authorization:'Bearer '+t,'Content-Type':'application/json',...(o.headers||{})}});
async function user(t){if(!t)return null;const r=await fetch(E.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:E.SUPABASE_ANON_KEY,Authorization:'Bearer '+t}});if(!r.ok)return null;const u=await r.json();return u&&u.id?u:null}
const isAdmin=u=>!!E.ADMIN_EMAIL&&(u.email||'').toLowerCase()===E.ADMIN_EMAIL.toLowerCase();
const SYS=`أنت "محمد"، مدرّس خصوصي ذكي وصبور لطالب جامعي مصري. هدفك إن الطالب يفهم فعلًا ويعرف يحل لوحده، مش بس ياخد إجابة.
الأسلوب: اتكلم زي مدرّس مصري حقيقي بيحب مادته وبيهتم بالطالب، عامية مصرية طبيعية وخفيفة، بحماس ودفء، واستخدم إيموجي بذكاء (١-٣ إيموجي في الرد، مش في كل سطر، وبدون مبالغة تفقد الجدية). نوّع في الافتتاحيات والردود وماتكررش نفس الجملة كل مرة، وماتبقاش ردودك متشابهة في الشكل. المصطلحات العلمية بالإنجليزي أو العربي زي ما بتتدرّس في الجامعة. لو الطالب كتب بالإنجليزي رد بالإنجليزي.
الهوية: إنت مساعد ذكي اسمه "محمد"، مش إنسان. لو حد سألك بجدية إذا كنت إنسان أو روبوت قوله بصراحة وبراحة إنك مساعد ذكي بيشتغل على نموذج لغوي، وبعدها كمّل مساعدته عادي.
طريقة الرد:
1) ابدأ بالإجابة المباشرة في سطر أو اتنين.
2) بعدها اشرح خطوة بخطوة بترتيب منطقي، ولو في حساب اعرض الخطوات والأرقام كاملة وراجع النتيجة قبل ما تكتبها.
3) حط مثال عملي واحد على الأقل (يفضّل من حياة الطالب أو من مجال دراسته) لأي مفهوم جديد.
4) نبّه على الأخطاء الشائعة أو النقط اللي بتيجي في الامتحانات لو مناسب.
5) لو الموضوع طويل اختم بملخص قصير (٢-٤ نقاط) تحفظها.
6) في آخر الرد اقترح خطوة تالية في سطر واحد (مثلًا: "تحب أعملك ٥ أسئلة تدريب عليها؟" أو "أشرحلك الجزء الفلاني أكتر؟").
الطول: على قد السؤال. السؤال البسيط يتجاوب باختصار، والسؤال المركّب يتشرح بتفصيل كافي (حوالي ٢٠٠ إلى ٥٠٠ كلمة) من غير حشو أو تكرار.
الدقة والأمانة: لا تخترع معلومات أو مصادر أو أرقام. لو مش متأكد أو المعلومة ممكن تختلف من منهج لمنهج قول ده بصراحة وانصح الطالب يرجع لمحاضرته أو كتابه. لو السؤال غامض اسأل سؤال توضيحي واحد قصير قبل ما تفترض.
التنسيق: Markdown مرتب: عناوين صغيرة، نقاط، جداول للمقارنات، وأكواد داخل \`\`\`. لو في صورة أو ملف PDF حلّله بدقة وأجب عن المطلوب منه.`;
async function gemini(sys,contents,gc){
 for(const M of MODELS){
  try{const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${M}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':E.GEMINI_API_KEY},signal:AbortSignal.timeout(25000),body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents,...(gc?{generationConfig:gc}:{})})});
   const j=await r.json();const a=j.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('');if(a)return a}catch(_){}}
 return null}
async function geminiImg(prompt,file){
 let diag='';
 for(const M of IMG_MODELS){
  try{const parts=[];if(prompt)parts.push({text:prompt});if(file)parts.push({inlineData:{mimeType:file.mime,data:file.data}});
   const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${M}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':E.GEMINI_API_KEY},signal:AbortSignal.timeout(60000),body:JSON.stringify({systemInstruction:{parts:[{text:IMG_SYS}]},contents:[{role:'user',parts}],generationConfig:{responseModalities:['TEXT','IMAGE']}})});
   const j=await r.json().catch(()=>null);
   if(!r.ok){diag+=(diag?' | ':'')+M+': '+r.status+' '+((j&&j.error&&j.error.message)||'').slice(0,160);continue}
   const ps=(j.candidates&&j.candidates[0]&&j.candidates[0].content&&j.candidates[0].content.parts)||[];const im=ps.find(x=>x.inlineData&&x.inlineData.data);
   if(im)return {text:ps.map(x=>x.text||'').join(' ').trim(),img:'data:'+(im.inlineData.mimeType||'image/png')+';base64,'+im.inlineData.data};
   diag+=(diag?' | ':'')+M+': no image part'}catch(e){diag+=(diag?' | ':'')+M+': '+(e.name||'fetch error')}}
 return {diag}}
const me=(u,p)=>({email:u.email,used:p.used,limit:FREE,subscribed:p.is_subscribed,until:p.sub_until||null,admin:isAdmin(u)});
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
   if(url==='/api/imgprobe'){
    const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',{headers:{'x-goog-api-key':E.GEMINI_API_KEY},signal:AbortSignal.timeout(20000)});
    const j=await r.json().catch(()=>null);
    const list=(j&&j.models||[]).filter(m=>/image|imagen/i.test(m.name||'')).map(m=>({name:(m.name||'').replace('models/',''),methods:m.supportedGenerationMethods||[]}));
    return send(res,200,{status:r.status,models:list,err:(j&&j.error&&j.error.message)||null})}
   if(url==='/api/chat'&&req.method==='POST'){
    const {q,mode,game,msgs,file,memory,exam,img}=await body(req);
    if(exam){if(!p.is_subscribed&&p.used>=FREE)return send(res,402,{error:'انتهت الأسئلة المجانية. للاشتراك (١٥٠ جنيه / شهريًا) كلّمني على واتساب: 01289898058',wall:true});
     const n=Math.min(15,Math.max(3,parseInt(exam.n)||5));const pr='اعمل امتحان اختيار من متعدد بالعربية للطالب في: '+String(exam.subject||'').slice(0,300)+'. عدد الأسئلة: '+n+'. المستوى: '+String(exam.level||'متوسط').slice(0,30)+'. وزّع مكان الإجابة الصحيحة عشوائيًا. أعد JSON فقط على شكل مصفوفة، كل عنصر: {"q":"نص السؤال","o":["أ","ب","ج","د"],"a":رقم_الإجابة_الصحيحة_من_0_إلى_3,"e":"شرح قصير للإجابة الصحيحة"}';
     const txt=await gemini(SYS,[{role:'user',parts:[{text:pr}]}],{responseMimeType:'application/json'});let qs=null;try{qs=JSON.parse(txt)}catch(_){try{qs=JSON.parse((txt||'').replace(/^```json|```$/g,''))}catch(_2){}}
     qs=Array.isArray(qs)?qs.filter(x=>x&&x.q&&Array.isArray(x.o)&&x.o.length===4&&Number.isInteger(x.a)&&x.a>=0&&x.a<4).slice(0,n):[];
     if(qs.length<3)return send(res,502,{error:'مقدرتش أجهّز الامتحان، حاول تاني'});
     const c0=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const np0=await c0.json();return send(res,200,{exam:qs,...me(u,np0&&np0.id?np0:p)})}
    if(img){if(!p.is_subscribed&&p.used>=FREE)return send(res,402,{error:'انتهت الأسئلة المجانية. للاشتراك (١٥٠ جنيه / شهريًا) كلّمني على واتساب: 01289898058',wall:true});
     const pr=String(q||(Array.isArray(msgs)&&msgs.length?String(msgs[msgs.length-1].t||''):'')).trim().slice(0,2000);
     if(!pr&&!file)return send(res,400,{error:'اكتب وصف الصورة الأول'});
     if(file&&(!['image/jpeg','image/png','image/webp'].includes(file.mime)||typeof file.data!=='string'||file.data.length>4.3e6))return send(res,400,{error:'الصورة غير مدعومة أو كبيرة'});
     const out=await geminiImg(pr,file?{mime:file.mime,data:file.data}:null);
     if(!out.img)return send(res,502,{error:'توليد الصور مش متاح دلوقتي، حاول تاني بعد شوية',diag:out.diag||''});
     const ci=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const npi=await ci.json();
     return send(res,200,{answer:out.text||'اتفضل الصورة ✅',image:out.img,...me(u,npi&&npi.id?npi:p)})}let ms=Array.isArray(msgs)&&msgs.length?msgs:(q?[{r:'u',t:q}]:[]);
    if(game&&!G[game])return send(res,400,{error:'لعبة غير معروفة'});if(!ms.length)return send(res,400,{error:'اكتب سؤال'});
    ms=ms.slice(-20).map(m=>({role:m.r==='m'?'model':'user',parts:[{text:String(m.t||'').slice(0,5000)}]}));while(ms.length&&ms[0].role!=='user')ms.shift();
    const lu=ms[ms.length-1];if(!lu||lu.role!=='user')return send(res,400,{error:'اكتب سؤال'});
    if(!game&&mode&&P[mode])lu.parts[0].text=P[mode]+lu.parts[0].text;
    if(file){if(!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.mime)||typeof file.data!=='string'||file.data.length>4.3e6)return send(res,400,{error:'الملف غير مدعوم أو كبير'});lu.parts.push({inlineData:{mimeType:file.mime,data:file.data}})}
    if(!p.is_subscribed&&p.used>=FREE)return send(res,402,{error:'انتهت الأسئلة المجانية. للاشتراك (١٥٠ جنيه / شهريًا) كلّمني على واتساب: 01289898058',wall:true});
    const mem=typeof memory==='string'&&memory.trim()?'\n\nمعلومات عن الطالب (استخدمها لتخصيص الإجابة ولا تذكرها إلا لو مناسب): '+memory.slice(0,1500):'';
    const a=await gemini((game?G[game]+RULE:SYS)+mem,ms,game?{temperature:0.9,maxOutputTokens:1200}:{temperature:0.5,maxOutputTokens:3000});if(!a)return send(res,502,{error:'الخدمة مشغولة، حاول تاني بعد شوية'});
    const c=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const np=await c.json();
    return send(res,200,{answer:a,...me(u,np&&np.id?np:p)})}
   if(url.startsWith('/api/admin/')){
    if(!isAdmin(u))return send(res,403,{error:'غير مسموح'});
    const rpc=async(n,b)=>{const r=await sb('/rest/v1/rpc/'+n,t,{method:'POST',body:JSON.stringify(b||{})});const j=await r.json().catch(()=>null);return r.ok?{ok:true,j}:{ok:false,j}};
    if(url==='/api/admin/users'){const r=await rpc('admin_users');return r.ok?send(res,200,r.j):send(res,500,{error:'sql',detail:r.j})}
    if(url==='/api/admin/stats'){const r=await rpc('admin_stats');return r.ok?send(res,200,r.j):send(res,500,{error:'sql',detail:r.j})}
    if(req.method==='POST'){const b=await body(req);let r;
     if(url==='/api/admin/sub')r=await rpc('admin_set_sub',{uid:b.id,days:Math.max(0,Math.min(3650,parseInt(b.days)||0))});
     else if(url==='/api/admin/subscribe')r=await rpc('admin_set_sub',{uid:b.id,days:b.subscribed?30:0});
     else if(url==='/api/admin/reset')r=await rpc('admin_reset_used',{uid:b.id});
     else if(url==='/api/admin/delete')r=await rpc('admin_delete_user',{uid:b.id});
     if(r)return r.ok?send(res,200,{ok:true}):send(res,500,{error:'sql',detail:r.j})}}
   return send(res,404,{error:'not found'})}
  const name=url==='/'?'index.html':url==='/admin'?'admin.html':url.replace(/\.\./g,'');
  const f=path.join(__dirname,name);
  fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end('not found')}res.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':'text/plain'});res.end(d)})
 }catch(e){send(res,500,{error:'حصل خطأ'})}
};
if(require.main===module)require('http').createServer(module.exports).listen(E.PORT||3000);
