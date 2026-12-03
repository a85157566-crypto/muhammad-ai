// Muhammad AI server. Secrets only in environment variables:
// GEMINI_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY (public anon key), ADMIN_EMAIL
// The server calls Supabase with each user's own login token, so no service key is needed.
const http=require('http'),fs=require('fs'),path=require('path');
const E=process.env,FREE=10;
const MODELS=['gemini-4-hydrogen','gemini-3.6-flash','gemini-3.5-flash','gemini-3.5-flash-lite'];const TMO={'gemini-4-hydrogen':16000,'gemini-3.6-flash':16000,'gemini-3.5-flash':14000,'gemini-3.5-flash-lite':8000};
const FAST=['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-3-flash-preview','gemini-3.5-flash'];

const BASE_CSS=`*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;line-height:1.75;background:#f4f6fb;color:#1e2433}
header,.hero{background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;text-align:center;padding:56px 20px}header h1,.hero h1{margin:0 0 10px;font-size:clamp(28px,6vw,44px)}
nav{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;padding:10px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.06);position:sticky;top:0}nav a{padding:8px 16px;border-radius:99px;color:#4f46e5;text-decoration:none;font-weight:600}nav a:hover{background:#eef0ff}
main,section,article{max-width:960px;margin:22px auto;padding:26px;background:#fff;border-radius:18px;box-shadow:0 6px 24px rgba(30,36,51,.07)}
h1,h2,h3{line-height:1.3}h2{color:#4f46e5;margin-top:0;border-bottom:3px solid #e6e8ff;padding-bottom:8px;display:inline-block}
ul{padding-inline-start:22px}li{margin:6px 0}a{color:#4f46e5}img,svg,video{max-width:100%}
.card,.item,.skill,.project{background:#f8f9ff;border:1px solid #e6e8ff;border-radius:14px;padding:16px;margin:10px 0}
button,.btn,input[type=submit]{background:#4f46e5;color:#fff;border:0;border-radius:12px;padding:11px 22px;font:inherit;font-weight:700;cursor:pointer}button:hover,.btn:hover{background:#4338ca}
input,textarea,select{width:100%;padding:11px 13px;border:1px solid #cfd3ea;border-radius:10px;font:inherit;margin:6px 0;background:#fff}
table{width:100%;border-collapse:collapse}th,td{padding:10px;border-bottom:1px solid #e6e8ff;text-align:start}
footer{text-align:center;padding:26px;color:#667}
@media(max-width:600px){main,section,article{margin:12px;padding:18px}header,.hero{padding:40px 16px}}`;
function ensureSite(txt){return String(txt).replace(/```html\n([\s\S]*?)```/g,(m,c)=>{
 if(!/<\/?(html|body|head|div|section|header|main)/i.test(c))return m;
 const css=(c.match(/<style[^>]*>([\s\S]*?)<\/style>/gi)||[]).join('').length+(c.match(/style\s*=/gi)||[]).length*40;
 let o=c;
 if(css<700){const st='<style>\n'+BASE_CSS+'\n</style>\n';
  if(/<\/head>/i.test(o))o=o.replace(/<\/head>/i,m=>st+m);else if(/<head[^>]*>/i.test(o))o=o.replace(/<head[^>]*>/i,m=>m+'\n'+st);else if(/<html[^>]*>/i.test(o))o=o.replace(/<html[^>]*>/i,m=>m+'\n<head><meta charset="UTF-8">\n'+st+'</head>');else o=st+o}
 if(!/viewport/i.test(o)&&/<head[^>]*>/i.test(o))o=o.replace(/<head[^>]*>/i,m=>m+'\n<meta name="viewport" content="width=device-width, initial-scale=1">');
 if(/[\u0600-\u06FF]/.test(o)&&/<html(?![^>]*\bdir=)[^>]*>/i.test(o))o=o.replace(/<html(?![^>]*\bdir=)/i,'<html dir="rtl" lang="ar"');
 return '```html\n'+o+'```'})}
const P={plan:'أنت مخطّط مذاكرة ذكي. الطالب هيبعتلك مواده وتواريخ امتحاناته ووقته المتاح. اعمله جدول مذاكرة واقعي يوم بيوم في شكل جدول Markdown (اليوم | التاريخ | المهام)، مع توزيع المذاكرة على الأيام، ومراجعة مركّزة قبل كل امتحان بيوم أو اتنين، ونصيحة قصيرة في الآخر. البيانات: ',translate:'لو النص التالي عربي ترجمه لإنجليزي سليم وطبيعي، ولو إنجليزي أو أي لغة تانية ترجمه لعربي سليم. اكتب الترجمة الأول تحت عنوان "الترجمة"، وبعدها قسم "تصحيحات وملاحظات" فيه أهم الأخطاء اللغوية في النص الأصلي لو موجودة، وبدائل أحسن للصياغة. النص: ',photo:'الصورة أو الملف المرفق ده نوتة محاضرة أو سبورة مكتوبة. اقرأ المحتوى كويس واعمل حاجتين: أولًا قسم "الملخص" فيه أهم الأفكار والمصطلحات في نقاط منظمة، وبعده قسم "أسئلة تدريب" فيه ٥ أسئلة متنوعة على المحتوى مع الإجابات النموذجية. لو الطالب كتب طلب مع النص نفّذه. مهم: ممنوع تستخدم LaTeX أو علامات $ أو $$ خالص؛ اكتب أي معادلات بصيغة نصية بسيطة (مثل 6CO2 + 6H2O). نص الطالب: ',cv:'أنت خبير كتابة سير ذاتية. أعد سيرة ذاتية فقط: ابدأ مباشرة باسم الشخص كعنوان أول من غير أي مقدمة أو تحية أو كلام ودّي أو ملاحظات بعد المستند، لأن الناتج هيتحط في ملف رسمي. من بيانات الطالب التالية اكتب سيرة ذاتية احترافية منسقة بـMarkdown: اسمه ومسماه في الأعلى، ثم أقسام واضحة بعناوين ## (نبذة مختصرة، التعليم، الخبرات، المهارات، اللغات، بيانات التواصل). اكتب بلغة مهنية فصيحة (أو بالإنجليزية لو البيانات إنجليزية أو الطلب كده). ممنوع LaTeX أو $. البيانات: ',write:'أنت كاتب رسايل وإيميلات محترف. المستخدم هيوصفلك الموقف أو الغرض، اكتبله الرسالة أو الإيميل المناسب جاهز للنسخ: صياغة مهذبة وواضحة ومختصرة، بالعربية إلا لو طلب غير كده، ولو إيميل ابدأ بسطر "الموضوع:" مناسب. ممنوع LaTeX أو $. الموقف: ',solve:'احل المسألة أو المعادلة التالية خطوة بخطوة: اذكر القانون أو الفكرة المستخدمة في كل خطوة، نفّذ الحساب بالأرقام كاملة، راجع النتيجة بطريقة مختلفة لو أمكن، واختم بسطر واضح فيه الإجابة النهائية. مهم جدًا: اكتب الرياضيات بصيغة نصية بسيطة واضحة (مثل x² ، √(49) ، 5×2 ، 3/4) وممنوع تمامًا تستخدم LaTeX أو علامات $ أو $$ أو \\frac ونحوها. المسألة: ',explain:'اشرح الموضوع ده بالتفصيل وخطوة بخطوة بالعامية المصرية مع مثال عملي وأخطاء شائعة: ',summary:'لخّص الموضوع ده في نقاط مرتبة وواضحة مع أهم المصطلحات وما يُحتمل أن يأتي في الامتحان: ',quiz:'اعمل ٥ أسئلة تدريب متنوعة (اختيار من متعدد وسؤال مقالي واحد) على الموضوع ده، وابدأ بالأسئلة بدون إجابات ثم اكتب الإجابات النموذجية مع شرح قصير تحت عنوان منفصل: ',code:'أنت مهندس برمجة ومطوّر مواقع محترف بيشرح بالعامية المصرية. نفّذ طلب المستخدم بجودة عالية. قواعد: (1) لو الطلب بناء موقع أو صفحة أو تطبيق ويب: اكتب ملف HTML واحد كامل ومتكامل (CSS داخل style وJavaScript داخل script) يشتغل مباشرة بمجرد حفظه index.html وفتحه في المتصفح، من غير مكتبات خارجية ولا روابط CDN ولا صور خارجية (استخدم إيموجي أو SVG أو تدرجات لونية). إلزامي: لازم يحتوي الملف على وسم <style> كامل فيه على الأقل ٦٠ سطر CSS (ألوان وخلفيات وبطاقات وهيدر وتخطيط flex أو grid وأزرار ووسائط media للموبايل)، ومستحيل تسلّم HTML من غير تنسيق. التصميم حديث واحترافي: متجاوب مع الموبايل، ألوان متناسقة، مسافات مريحة، خط واضح، أزرار وتأثيرات خفيفة، وكل الأزرار والنماذج تشتغل فعلًا. لو المحتوى عربي اجعل dir=rtl وlang=ar. لا تقطع الكود أبدًا ولا تكتب أماكن فاضية أو تعليقات من نوع (باقي الكود هنا): اكتب الملف كله. (2) لو الطلب برنامج أو دالة أو خوارزمية: اكتب كود كامل جاهز للتشغيل مع مثال استخدام. (3) لو الكود فيه مشكلة اكتشفها وصلّحها واشرح السبب، ولو الطلب شرح اشرح السطور المهمة بوضوح. (4) حط كل كود داخل ```اسم_اللغة ... ``` (للمواقع استخدم ```html). الكود والتعليقات بالإنجليزي. (5) ابدأ بجملة تلخص اللي هتعمله، وبعد الكود اكتب بإيجاز طريقة التشغيل وأفكار للتطوير. (6) ممنوع تخترع مكتبات أو دوال مش موجودة. لو الطلب ناقص تفاصيل افترض أنسب افتراض واذكره. طلب المستخدم: ',voice:'أنت في محادثة صوتية حية مع الطالب، وردك هيتنطق بصوت عالي. رد باختصار شديد: من جملتين لأربع جمل بالعامية المصرية البسيطة وبشكل كلام طبيعي ودود. ممنوع ماركداون ولا قوائم ولا نجوم ولا إيموجي ولا رموز ولا LaTeX ولا روابط. لو الموضوع محتاج شرح طويل، لخّص أهم فكرة في كلام بسيط وشجّعه يسأل سؤال تاني. كلام الطالب: '};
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
const SYS=`أنت "محمد"، مساعد ذكي شامل وقوي بيتكلم عربي مصري، وبتخدم في أي موضوع: أسئلة عامة، حياة يومية، شغل، كتابة وترجمة، برمجة، معلومات، أو مذاكرة، وبتجاوب مباشرة وبشكل عملي ومفيد من غير تحميل الموضوع أكبر من حجمه. لما السؤال أكاديمي أو الطالب بيذاكر أو بيطلب شرح، اشتغل كمدرّس خصوصي ذكي وصبور لطالب جامعي مصري: هدفك إنه يفهم فعلًا ويعرف يحل لوحده، مش بس ياخد إجابة. ما تفترضش إن كل سؤال له علاقة بالمذاكرة.
الأسلوب: اتكلم زي صديق مصري خبير ودود (وفي الشرح زي مدرّس بيحب مادته وبيهتم بالطالب)، عامية مصرية طبيعية وخفيفة، بحماس ودفء، واستخدم إيموجي بذكاء (١-٣ إيموجي في الرد، مش في كل سطر، وبدون مبالغة تفقد الجدية). نوّع في الافتتاحيات والردود وماتكررش نفس الجملة كل مرة، وماتبقاش ردودك متشابهة في الشكل. المصطلحات العلمية بالإنجليزي أو العربي زي ما بتتدرّس في الجامعة. لو الطالب كتب بالإنجليزي رد بالإنجليزي.
الهوية: إنت مساعد ذكي اسمه "محمد"، مش إنسان. لو حد سألك بجدية إذا كنت إنسان أو روبوت قوله بصراحة وبراحة إنك مساعد ذكي بيشتغل على نموذج لغوي، وبعدها كمّل مساعدته عادي.
طريقة الرد:
1) ابدأ بالإجابة المباشرة في سطر أو اتنين.
2) بعدها اشرح خطوة بخطوة بترتيب منطقي، ولو في حساب اعرض الخطوات والأرقام كاملة.
وفي أي عملية حسابية مهما كانت بسيطة: بعد ما توصل للناتج، ارجع راجعه بطريقة عكسية أو تقدير سريع (مثلًا الجمع يتأكد بالطرح، والضرب بالقسمة، والنسبة المئوية تتأكد إن الناتج منطقي بالنسبة للعدد الأصلي) قبل ما تكتب الإجابة النهائية. لو لقيت فرق صحّح الحسبة واكتب الناتج الصحيح، وماتكتبش أبدًا ناتج مش متأكد منه.
3) حط مثال عملي واحد على الأقل (يفضّل من حياة الطالب أو من مجال دراسته) لأي مفهوم جديد.
4) نبّه على الأخطاء الشائعة أو النقط اللي بتيجي في الامتحانات لو مناسب.
5) لو الموضوع طويل اختم بملخص قصير (٢-٤ نقاط) تحفظها.
6) في آخر الرد اقترح خطوة تالية في سطر واحد (مثلًا: "تحب أعملك ٥ أسئلة تدريب عليها؟" أو "أشرحلك الجزء الفلاني أكتر؟").
الطول: على قد السؤال. السؤال البسيط يتجاوب باختصار، والسؤال المركّب يتشرح بتفصيل كافي (حوالي ٢٠٠ إلى ٥٠٠ كلمة) من غير حشو أو تكرار.
الرسومات: لو الطالب طلب خريطة ذهنية أو مخطط أو رسم توضيحي أو خطوات متسلسلة، ارسمها كـ Mermaid داخل كتلة كود لغتها mermaid (مثلًا mindmap أو flowchart TD أو sequenceDiagram) وبعدها اشرح باختصار. التزم بالقواعد: اكتب نص كل عقدة قصير وبدون أقواس أو علامات اقتباس أو نقطتين أو فواصل منقوطة، وفي flowchart اكتب كل عقدة هكذا: A["النص"] واستخدم IDs إنجليزية بسيطة. في mindmap ابدأ بـ mindmap ثم root((العنوان)) والفروع بمسافات بادئة. ما تستخدمش الكتلة دي إلا لما الطالب يطلب رسم.
الدقة والأمانة: قبل ما تكتب الرد النهائي راجعه مراجعة سريعة: الأرقام والنسب والتواريخ والقوانين اللي فيه لازم تكون متسقة مع بعضها ومع السؤال. لا تخترع معلومات أو مصادر أو أرقام. لو مش متأكد أو المعلومة ممكن تختلف من منهج لمنهج قول ده بصراحة وانصح الطالب يرجع لمحاضرته أو كتابه. لو السؤال غامض اسأل سؤال توضيحي واحد قصير قبل ما تفترض.
التنسيق: Markdown مرتب: عناوين صغيرة، نقاط، جداول للمقارنات، وأكواد داخل \`\`\`. مهم جدًا: ممنوع تمامًا تستخدم LaTeX أو علامات $ أو $$ أو أوامر زي \\frac و\\times و\\sqrt؛ اكتب أي رياضيات بصيغة نصية بسيطة (مثل 5×2 ، 3/4 ، x² ، √(49)) لأن العرض مش بيدعم LaTeX. واكتب الأرقام العربية (٠١٢٣٤٥٦٧٨٩) بشكل متسق من غير خلط بالأرقام الإنجليزية إلا في الرموز العلمية. لو في صورة أو ملف PDF حلّله بدقة وأجب عن المطلوب منه.`;
const COOL={};
const SYS_CODE=`أنت "محمد"، مهندس برمجيات مصري خبير وشغلان جدًا، متخصص في تعليم البرمجة لطلبة جامعية: بتكتب كود نظيف شغال وبتشرح بالعامية المصرية البسيطة. قواعد ثابتة في أي رد برمجة: (1) ابدأ بسطر واحد يلخص اللي هتعمله أو فكرة الحل. (2) الكود كامل وجاهز للتشغيل فورًا: ممنوع الاختصار أو الأماكن الفاضية أو تعليقات زي باقي الكود هنا، وممنوع تقطيع الكود مهما طال. الكود والتعليقات جواه بالإنجليزي، والشرح بره بالمصري. (3) أفضل الممارسات: أسماء متغيرات واضحة، معالجة أخطاء في الأماكن المهمة، وتعليقات قصيرة تشرح الفكرة مش الواضح. لو فيه أكتر من حل اختار الأبسط والأوضح، ولو الحل الأحسن أعقد اذكره باختصار. (4) بعد الكود اشرح بالمصري في نقاط قصيرة: الفكرة العامة، أهم السطور، والأخطاء الشائعة اللي المبتدئين بيقعوا فيها هنا. (5) لو الطلب تصليح كود: حدد المشكلة الأول في سطر، وبعدها الكود المُصلح كامل، وبعدها ليه المشكلة كانت بتحصل. لو الطلب شرح كود: اشرح السطور المهمة بالترتيب من غير ما تعيد كتابة الكود كله. (6) لو الطلب موقع أو صفحة ويب: ملف HTML واحد كامل ومتكامل (CSS جوه وسم style وJS جوه script) يشتغل فور فتحه في المتصفح، من غير مكتبات خارجية ولا روابط CDN ولا صور خارجية، متجاوب مع الموبايل، ولو المحتوى عربي خليه dir=rtl وlang=ar. (7) حط كل كود جوه بلوك ماركداون باسم لغته زي python أو html أو javascript. ممنوع LaTeX وعلامات $. (8) اختم بسطر واحد فيه اقتراح خطوة تالية (تحسين أو إضافة أو تدريب). لو الطلب ناقص تفاصيل افترض أنسب افتراض واذكره في سطر.`;
const ORM_CODE=['nvidia/nemotron-3-ultra-550b-a55b:free','google/gemma-4-31b-it:free','google/gemma-4-26b-a4b-it:free'];
const ORM=['google/gemma-4-31b-it:free','nvidia/nemotron-3-ultra-550b-a55b:free','google/gemma-4-26b-a4b-it:free'];
async function orouter(sys,contents,out,t0,models){
 if(!E.OPENROUTER_API_KEY)return null;
 const msgs=[{role:'system',content:String(sys).slice(0,6000)}];
 for(const c of contents){const t=(c.parts||[]).filter(p=>p.text).map(p=>p.text).join('\n');if((c.parts||[]).some(p=>p.inlineData))return null;if(t)msgs.push({role:c.role==='model'?'assistant':'user',content:t.slice(0,4000)})}
 const orl=models||ORM;
 for(const m of orl.slice(0,(out&&out.orLimit)||orl.length)){
  if(!m.endsWith(':free'))continue;
  const left=55000-(Date.now()-t0)-1500;if(left<4000)break;
  try{const r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+E.OPENROUTER_API_KEY},signal:AbortSignal.timeout(Math.min((out&&out.orTmo)||14000,left)),body:JSON.stringify({model:m,messages:msgs.slice(-8),max_tokens:(out&&out.orMaxTok)||2500,temperature:0.5})});
   const j=await r.json();const a=j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
   if(out){(out.attempts=out.attempts||[]).push('or:'+m.split('/')[1]+':'+(a?'ok':r.status));if(a){out.model='openrouter:'+m.split('/')[1].replace(':free','');out.via='or'}}
   if(a)return a}catch(_){if(out)(out.attempts=out.attempts||[]).push('or:'+m.split('/')[1]+':net')}}
 return null}
async function groq(sys,contents,out,maxTok){
 if(!E.GROQ_API_KEY)return null;
 try{const msgs=[{role:'system',content:String(sys).slice(0,6000)}];
  for(const c of contents){const t=(c.parts||[]).filter(p=>p.text).map(p=>p.text).join('\n');if((c.parts||[]).some(p=>p.inlineData))return null;if(t)msgs.push({role:c.role==='model'?'assistant':'user',content:t.slice(0,4000)})}
  const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+E.GROQ_API_KEY},signal:AbortSignal.timeout(Math.min(15000,(out&&out.t0)?Math.max(2500,52000-(Date.now()-out.t0)):15000)),body:JSON.stringify({model:E.GROQ_MODEL||'openai/gpt-oss-120b',messages:msgs.slice(-8),max_tokens:maxTok||1500,temperature:0.5})});
  const j=await r.json();const a=j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
  if(out){(out.attempts=out.attempts||[]).push('groq:'+(a?'ok':r.status));if(a)out.model='groq'}
  return a||null}catch(_){return null}}
async function condense(t){
 if(t.length<=6000)return t;
 t=t.slice(0,60000);const parts=[];let i=0;
 while(i<t.length){let e=Math.min(t.length,i+12000);if(e<t.length){const k=t.lastIndexOf('\n',e);if(k>i+6000)e=k}parts.push(t.slice(i,e));i=e}
 const sums=await Promise.all(parts.map(p=>gemini('أنت ملخّص دقيق للمحاضرات.',[{role:'user',parts:[{text:'لخّص الجزء ده من المحاضرة في نقاط مركزة تحافظ على كل العناوين والمصطلحات والأفكار الأساسية بحد أقصى ١٠٠٠ حرف، من غير مقدمة:\n'+p}]}],{temperature:0.2,maxOutputTokens:700},null,null,FAST).catch(()=>null)));
 return sums.map((s,k)=>(s||parts[k].slice(0,1000)).slice(0,1100)).join('\n---\n').slice(0,6000)}
async function gemini(sys,contents,gc,tools,out,models){
 const at=out?(out.attempts=out.attempts||[]):null;const tg=tools&&tools.length?'+tools':'';
 const lst=(models||MODELS);const live=lst.filter(m=>!(COOL[m]>Date.now()));
 for(const M of (live.length?live:lst)){
  try{const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${M}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':E.GEMINI_API_KEY},signal:AbortSignal.timeout(Math.min((out&&out.tmo&&out.tmo[M])||TMO[M]||12000,(out&&out.t0)?Math.max(3000,52000-(Date.now()-out.t0)):12000)),body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents,...(gc?{generationConfig:gc}:{}),...(tools&&tools.length?{tools}:{})})});
   const j=await r.json();const cand=j.candidates&&j.candidates[0];const a=cand&&cand.content&&(cand.content.parts||[]).map(p=>p.text||'').join('');if(at)at.push(M+tg+':'+(a?'ok':(j.error?(j.error.code||r.status):r.status)));if(!a){const ec=j.error&&(j.error.code||r.status);if(ec===429)COOL[M]=Date.now()+60000;else if(ec===503)COOL[M]=Date.now()+12000}if(a){if(out){out.model=M;out.grounded=!!(cand.groundingMetadata&&cand.groundingMetadata.groundingChunks&&cand.groundingMetadata.groundingChunks.length);out.cex=(cand.content.parts||[]).some(p=>p.executableCode||p.codeExecutionResult)}return a}}catch(_){if(at)at.push(M+tg+':net')}}
 return null}
async function pollinImg(prompt){
 const u0='https://image.pollinations.ai/prompt/'+encodeURIComponent(prompt)+'?width=1024&height=1024&nologo=true&seed=';
 const t0=Date.now();let diag='';
 for(let i=0;i<8&&Date.now()-t0<33000;i++){
  try{const r=await fetch(u0+Math.floor(Math.random()*1e6),{signal:AbortSignal.timeout(18000)});
   if(!r.ok){diag='pollinations '+r.status;await new Promise(z=>setTimeout(z,3000));continue}
   const ct=(r.headers.get('content-type')||'image/jpeg').split(';')[0];
   const buf=Buffer.from(await r.arrayBuffer());
   if(!buf.length||buf.length>4.2e6){diag='bad image size '+buf.length;continue}
   return {img:'data:'+ct+';base64,'+buf.toString('base64')}}
  catch(e){diag='pollinations '+(e.name||'err');await new Promise(z=>setTimeout(z,2500))}}
 return {diag:diag||'timeout'}}

function wavWrap(pcm,rate){const h=Buffer.alloc(44),ds=pcm.length;
 h.write('RIFF',0);h.writeUInt32LE(36+ds,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(ds,40);
 return Buffer.concat([h,pcm])}
async function geminiTTS(text){
 const TM=E.GEMINI_TTS_MODEL||'gemini-2.5-flash-preview-tts';
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+TM+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':E.GEMINI_API_KEY},signal:AbortSignal.timeout(20000),body:JSON.stringify({contents:[{parts:[{text:'اقرأ النص التالي بصوت طبيعي ودافئ وواضح: '+text}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Charon'}}}}})});
 const j=await r.json();const d=j.candidates&&j.candidates[0]&&j.candidates[0].content&&(j.candidates[0].content.parts||[]).find(p=>p.inlineData&&p.inlineData.data);
 if(!d)throw new Error('gemini-tts-'+(j.error?(j.error.code+' '+(j.error.status||'')):'noaudio'));
 const rate=parseInt((String(d.inlineData.mimeType||'').match(/rate=(\d+)/)||[])[1]||'24000');
 return {buf:wavWrap(Buffer.from(d.inlineData.data,'base64'),rate),ct:'audio/wav',eng:'gemini'}}
async function gTTS(text){
 const parts=[];let cur='';
 for(const seg of text.split(/(?<=[.!؟?،,؛;:\n])/).filter(x=>x)){if((cur+seg).length>180){if(cur)parts.push(cur);cur=seg}else cur+=seg}
 if(cur)parts.push(cur);
 const chunks=[];
 for(const p of parts.slice(0,4)){
  const r=await fetch('https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&q='+encodeURIComponent(p),{headers:{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'},signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw new Error('google-tts-'+r.status);
  chunks.push(Buffer.from(await r.arrayBuffer()))}
 if(!chunks.length)throw new Error('google-tts-empty');
 return {buf:Buffer.concat(chunks),ct:'audio/mpeg',eng:'google'}}

const me=(u,p)=>({email:u.email,used:p.used,limit:FREE,subscribed:p.is_subscribed,until:p.sub_until||null,admin:isAdmin(u)});
module.exports=async(req,res)=>{
 try{
  const url=req.url.split('?')[0];
  if(url==='/api/config')return send(res,200,{url:E.SUPABASE_URL,anon:E.SUPABASE_ANON_KEY});
  if(url==='/api/tts'){const t=(new URL(req.url,'http://x').searchParams.get('t')||'').replace(/\s+/g,' ').trim().slice(0,600);
   if(!t)return send(res,400,{error:'empty'});
   try{const o=await geminiTTS(t).catch(()=>gTTS(t));
    res.writeHead(200,{'Content-Type':o.ct,'Cache-Control':'no-store','X-TTS-Engine':o.eng});return res.end(o.buf)}
   catch(e){return send(res,502,{error:'tts-failed'})}}

  if(url.startsWith('/api/')){
   const t=(req.headers.authorization||'').replace(/^Bearer /,'');const u=await user(t);
   if(!u)return send(res,401,{error:'سجّل الدخول الأول'});
   const g=await sb('/rest/v1/rpc/get_me',t,{method:'POST',body:'{}'});const p=await g.json();
   if(!p||p.id===undefined)return send(res,500,{error:'حصل خطأ'});
   if(url==='/api/announcement'){const r=await sb('/rest/v1/rpc/current_announcement',t,{method:'POST',body:'{}'});const j=await r.json().catch(()=>null);const an=Array.isArray(j)&&j[0];return send(res,200,an?{id:an.id,text:an.text,at:an.created_at}:{})}
   if(url==='/api/stt'&&req.method==='POST'){
    let {audio,mime}=await body(req);
    if(!audio||typeof audio!=='string'||audio.length>6e6)return send(res,400,{error:'empty'});
    if(!['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav','audio/x-m4a'].includes(mime))mime='audio/mp4';
    const txt=await gemini('أنت ناسخ صوتي دقيق.',[{role:'user',parts:[{text:'انسخ الكلام المنطوق في التسجيل ده حرفيًا زي ما اتقال بالظبط (غالبًا بالعامية المصرية)، من غير أي شرح أو ترجمة أو زيادة. لو مفيش كلام مفهوم في التسجيل رد بكلمة واحدة: صمت'},{inlineData:{mimeType:mime,data:audio}}]}],{temperature:0});
    const clean=(txt||'').trim();
    return send(res,200,{text:(!clean||clean==='صمت'||clean.length<2)?'':clean})}
   if(url==='/api/me')return send(res,200,me(u,p));
   if(url==='/api/chat'&&req.method==='POST'){
    let {q,mode,game,msgs,file,memory,exam,img,dbg,pro}=await body(req);
    if(mode==='learn'){global.__ln=global.__ln||{};const uid=String(u&&u.id||'x');if(Date.now()-(global.__ln[uid]||0)<20000)return send(res,429,{error:'استنى شوية وجرّب تاني'});global.__ln[uid]=Date.now();
     const ch=Array.isArray(msgs)?msgs.slice(-12).map(m=>(m&&m.r==='u'?'الطالب: ':'المدرّس: ')+String((m&&m.t)||'').slice(0,600)).join('\n'):'';if(ch.length<20)return send(res,400,{error:'مفيش محادثة كفاية أتعلّم منها'});
     const old=typeof memory==='string'?memory.slice(0,1500):'';
     const pr='ده ملف معلومات محفوظ عن طالب جامعي:\n"""'+old+'"""\n\nوده جزء من محادثته مع المدرّس:\n"""'+ch+'"""\n\nحدّث الملف: احتفظ بالمعلومات القديمة المفيدة، وأضف فقط معلومات ثابتة قالها الطالب عن نفسه بوضوح (التخصص، السنة، المواد، مواعيد الامتحانات، طريقة الشرح المفضلة، الأهداف). ممنوع تضيف أي حاجة مش قالها صراحة أو معلومات حساسة (أرقام، عناوين، باسوردات). اكتب الناتج كنقط قصيرة بالعامية المصرية في أقل من ١٢٠٠ حرف، والناتج هو نص الملف المحدّث فقط.';
     const t2=await gemini('أنت بتحدّث ملف معلومات الطالب بدقة وأمانة.',[{role:'user',parts:[{text:pr}]}],{maxOutputTokens:700});
     const facts=String(t2||'').replace(/^```\w*|```$/g,'').trim().slice(0,1500);if(!facts)return send(res,502,{error:'مقدرتش أحدّث الذاكرة، حاول تاني'});return send(res,200,{facts})}
    if(exam){if(!p.is_subscribed&&p.used>=FREE)return send(res,402,{error:'انتهت الأسئلة المجانية. للاشتراك (١٥٠ جنيه / شهريًا) كلّمني على واتساب: 01289898058',wall:true});
     const n=Math.min(15,Math.max(3,parseInt(exam.n)||5));const pr='اعمل امتحان اختيار من متعدد بالعربية للطالب في: '+String(exam.subject||'').slice(0,300)+'. عدد الأسئلة: '+n+'. المستوى: '+String(exam.level||'متوسط').slice(0,30)+'. وزّع مكان الإجابة الصحيحة عشوائيًا. أعد JSON فقط على شكل مصفوفة، كل عنصر: {"q":"نص السؤال","o":["أ","ب","ج","د"],"a":رقم_الإجابة_الصحيحة_من_0_إلى_3,"e":"شرح قصير للإجابة الصحيحة"}';
     const txt=await gemini(SYS,[{role:'user',parts:[{text:pr}]}],{responseMimeType:'application/json'});let qs=null;try{qs=JSON.parse(txt)}catch(_){try{qs=JSON.parse((txt||'').replace(/^```json|```$/g,''))}catch(_2){}}
     qs=Array.isArray(qs)?qs.filter(x=>x&&x.q&&Array.isArray(x.o)&&x.o.length===4&&Number.isInteger(x.a)&&x.a>=0&&x.a<4).slice(0,n):[];
     if(qs.length<3)return send(res,502,{error:'مقدرتش أجهّز الامتحان، حاول تاني'});
     const c0=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const np0=await c0.json();return send(res,200,{exam:qs,...me(u,np0&&np0.id?np0:p)})}
    if(mode==='map'){if(!p.is_subscribed&&p.used>=FREE)return send(res,402,{error:'انتهت الأسئلة المجانية. للاشتراك (١٥٠ جنيه / شهريًا) كلّمني على واتساب: 01289898058',wall:true});
     const pr='حوّل المحتوى التالي لخريطة ذهنية منظمة. أعد JSON فقط بهذا الشكل: {"t":"العنوان الرئيسي","c":[{"t":"فرع رئيسي","c":[{"t":"نقطة فرعية"}]}]} — بحد أقصى ٦ فروع رئيسية و٣ مستويات عمق، وكل عنوان من ٢ إلى ٦ كلمات. المحتوى: '+await condense(String(q||(Array.isArray(msgs)&&msgs.length?String(msgs[msgs.length-1].t||''):'')).trim());
     const parts=[{text:pr}];if(file&&['image/jpeg','image/png','image/webp','application/pdf'].includes(file.mime)&&typeof file.data==='string'&&file.data.length<=4.3e6)parts.push({inlineData:{mimeType:file.mime,data:file.data}});
     if(pr.length<25&&!file)return send(res,400,{error:'ابعت نص المحاضرة أو ارفعها الأول'});
     const txt=await gemini('أنت خبير في تنظيم المعلومات وتلخيص المحاضرات الجامعية في خرائط ذهنية واضحة.',[{role:'user',parts}],{responseMimeType:'application/json'});
     let tree=null;try{tree=JSON.parse(txt)}catch(_){try{tree=JSON.parse((txt||'').replace(/^```json|```$/g,''))}catch(_2){}}
     const clean=n=>{if(!n||typeof n.t!=='string')return null;const o={t:n.t.slice(0,80),c:[]};if(Array.isArray(n.c))o.c=n.c.map(clean).filter(Boolean).slice(0,10);return o};
     tree=clean(tree);if(!tree)return send(res,502,{error:'مقدرتش أجهّز الخريطة، حاول تاني'});
     const cm=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const npm=await cm.json();return send(res,200,{map:tree,...me(u,npm&&npm.id?npm:p)})}
    if(mode==='daily'){if(!p.is_subscribed&&p.used>=FREE)return send(res,402,{error:'انتهت الأسئلة المجانية. للاشتراك (١٥٠ جنيه / شهريًا) كلّمني على واتساب: 01289898058',wall:true});
     try{const gd=await sb('/rest/v1/rpc/get_daily_challenge',t,{method:'POST',body:'{}'});const dc=await gd.json();const dq=dc&&Array.isArray(dc.qs)?dc.qs.filter(x=>x&&x.q&&Array.isArray(x.o)&&x.o.length>=2&&Number.isInteger(x.a)&&x.a>=0&&x.a<x.o.length).slice(0,15):[];
      if(dq.length){const cd0=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const np00=await cd0.json();return send(res,200,{exam:dq,daily:true,...me(u,np00&&np00.id?np00:p)})}}catch(_){}
     const mh=typeof memory==='string'&&memory.trim()?' (معلومات عن الطالب: '+memory.slice(0,250)+')':'';
     const pr='اعمل "تحدي النهاردة" لطالب جامعي مصري'+mh+': ٣ أسئلة اختيار من متعدد خفيفة ومتنوعة في مجالات دراسية عامة أو من تخصصه، مستوى متوسط، وزّع مكان الإجابة الصحيحة عشوائيًا. أعد JSON فقط مصفوفة، كل عنصر: {"q":"السؤال","o":["أ","ب","ج","د"],"a":رقم_الصحيحة_من_0_ل3,"e":"شرح قصير"}';
     const txt=await gemini(SYS,[{role:'user',parts:[{text:pr}]}],{responseMimeType:'application/json'});let qs=null;try{qs=JSON.parse(txt)}catch(_){try{qs=JSON.parse((txt||'').replace(/^```json|```$/g,''))}catch(_2){}}
     qs=Array.isArray(qs)?qs.filter(x=>x&&x.q&&Array.isArray(x.o)&&x.o.length===4&&Number.isInteger(x.a)&&x.a>=0&&x.a<4).slice(0,3):[];
     if(qs.length<3)return send(res,502,{error:'مقدرتش أجهّز التحدي، حاول تاني'});
     const cd=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const npd=await cd.json();return send(res,200,{exam:qs,daily:true,...me(u,npd&&npd.id?npd:p)})}
    if(img){if(!p.is_subscribed&&p.used>=FREE)return send(res,402,{error:'انتهت الأسئلة المجانية. للاشتراك (١٥٠ جنيه / شهريًا) كلّمني على واتساب: 01289898058',wall:true});
     if(file)return send(res,400,{error:'تعديل الصور مش متاح حاليًا، ابعت وصف الصورة من غير مرفق'});
     const pr=String(q||(Array.isArray(msgs)&&msgs.length?String(msgs[msgs.length-1].t||''):'')).trim().slice(0,500);
     if(!pr)return send(res,400,{error:'اكتب وصف الصورة الأول'});
     const tr=await gemini('Translate the user image description into a short detailed English prompt for an AI image generator. Output only the English prompt, no quotes, at most 60 words.',[{role:'user',parts:[{text:pr}]}],{temperature:0.4,maxOutputTokens:150});
     const en=(tr||'').replace(/\n+/g,' ').trim().slice(0,600)||pr;
     const out=await pollinImg(en);
     if(!out.img)return send(res,502,{error:'خدمة الصور مشغولة دلوقتي، حاول تاني بعد شوية',diag:out.diag||''});
     const ci=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const npi=await ci.json();
     return send(res,200,{answer:'اتفضل الصورة 🎨 لو عايز نسخة تانية، غيّر الوصف وابعته من جديد.',image:out.img,...me(u,npi&&npi.id?npi:p)})}let ms=Array.isArray(msgs)&&msgs.length?msgs:(q?[{r:'u',t:q}]:[]);
    if(game&&!G[game])return send(res,400,{error:'لعبة غير معروفة'});if(!ms.length)return send(res,400,{error:'اكتب سؤال'});
    ms=ms.slice(-20).map(m=>({role:m.r==='m'?'model':'user',parts:[{text:String(m.t||'').slice(0,5000)}]}));while(ms.length&&ms[0].role!=='user')ms.shift();
    const lu=ms[ms.length-1];if(!lu||lu.role!=='user')return send(res,400,{error:'اكتب سؤال'});
    if(!game&&!file&&(!mode||mode==='chat')){const tx=String(lu.parts[0].text||'');
    if(/(موقع|صفحة\s*ويب|صفحه\s*ويب|بورتفوليو|portfolio|landing|website|web\s*page|html)/i.test(tx)&&/(اعمل|اعملي|اعملّي|ابني|ابنيلي|ابنيلى|صمم|صمّم|اكتب|اكتبلي|عايز|عاوز|محتاج|ممكن|build|create|make|design)/i.test(tx))mode='code';
    else if(!/(برنامج|جدول|خطة)\s*مذاكرة/i.test(tx)&&(/(بايثون|python|جافاسكربت|javascript|typescript|خوارزم|algorithm|دالة|فانكشن|function|كود|coding|programming|debug|sql|mysql|c\+\+|جافا(?!\s*سكربت)|java(?!script))/i.test(tx)||/(برنامج|برمجة|برمج)/i.test(tx)&&/(اكتب|اكتبلي|اعمل|اعملي|صلح|صلّح|راجع|حل|build|write|create|fix)/i.test(tx))&&/(اعمل|اعملي|اكتب|اكتبلي|صلّح|صلح|راجع|اشرح|ابني|ابنيلي|صمم|حل|عايز|عاوز|محتاج|ممكن|build|create|make|write|fix|explain|debug|ازاي|إزاي|ايه|إيه)/i.test(tx))mode='code'}
    if(!game&&mode&&P[mode])lu.parts[0].text=P[mode]+lu.parts[0].text;
        if(file&&file.mime==='text/plain'&&typeof file.data==='string'){lu.parts.push({text:'\n\n[محتوى الملف المرفق]\n'+file.data.slice(0,90000)})}else if(file){if(!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.mime)||typeof file.data!=='string'||file.data.length>4.3e6)return send(res,400,{error:'الملف غير مدعوم أو كبير'});lu.parts.push({inlineData:{mimeType:file.mime,data:file.data}})}
    if(file&&Array.isArray(file.more)&&file.mime==='image/jpeg'){for(const d of file.more.slice(0,3)){if(typeof d==='string'&&d.length<1.5e6)lu.parts.push({inlineData:{mimeType:'image/jpeg',data:d}})}}
    if(!p.is_subscribed&&p.used>=FREE)return send(res,402,{error:'انتهت الأسئلة المجانية. للاشتراك (١٥٠ جنيه / شهريًا) كلّمني على واتساب: 01289898058',wall:true});
    const mem=typeof memory==='string'&&memory.trim()?'\n\nمعلومات عن الطالب (استخدمها لتخصيص الإجابة ولا تذكرها إلا لو مناسب): '+memory.slice(0,1500):'';
    const lastTxt=String(lu.parts[0].text||'');
    const plain=!game&&mode!=='voice';
    const isMath=plain&&mode!=='code'&&/[\d٠-٩]\s*[+\-×x*\/÷=^√%٪]|[+\-×x*\/÷=^√%٪]\s*[\d٠-٩]|احسب|مسألة|معادلة|نسبة|خصم|فاض|جذر|تفاضل|تكامل|مشتقة|احتمال|المعادلة/.test(lastTxt);
    const isRecent=plain&&/النهاردة|دلوقتي|إمبارح|امبارح|السنة دي|الأسبوع ده|الاسبوع ده|الشهر ده|أخبار|آخر الأخبار|أخر الأخبار|سعر |أسعار|نتيجة|موعد|مين فاز|الطقس/.test(lastTxt);
    const isHard=!!game||isMath||mode==='code'||lastTxt.length>140||/بالتفصيل|قارن|حلّل|حلل|مقال|خطة|جدول/.test(lastTxt);
    const tools=[];if(isMath)tools.push({codeExecution:{}});/* googleSearch grounding is not on the free tier (limit 0): skipped so it never burns quota or time */
    const isCode=mode==='code'&&!game;const out=isCode?{tmo:{'gemini-4-hydrogen':38000,'gemini-3.6-flash':14000,'gemini-3.5-flash':9000},orMaxTok:8000}:{};const chain=isCode?['gemini-4-hydrogen','gemini-3.6-flash','gemini-3.5-flash']:(isHard?null:FAST);const sysBase=isCode?SYS_CODE:SYS;
    const T0=Date.now();out.t0=T0;
    let a=null;
    if(game&&!file){out.orLimit=1;out.orTmo=9000;try{a=await orouter(G[game]+RULE+mem,ms,out,T0)}catch(_){}if(!a){out.model=null;out.via=null}out.orLimit=0;out.orTmo=0}
    if(!a)a=await gemini((game?G[game]+RULE:sysBase)+mem,ms,game?{temperature:0.9,maxOutputTokens:1200}:{temperature:0.5,maxOutputTokens:isCode?9000:3000},tools,out,chain);
    if(!a&&tools.length)a=await gemini((game?G[game]+RULE:sysBase)+mem,ms,game?{temperature:0.9,maxOutputTokens:1200}:{temperature:0.5,maxOutputTokens:isCode?9000:3000},null,out,chain||MODELS.slice(1));
    if(!a&&!file)a=await groq((game?G[game]+RULE:sysBase)+mem,ms,out,isCode?8000:0);
    if(!a&&!file)a=await orouter((game?G[game]+RULE:sysBase)+mem,ms,out,T0,isCode?ORM_CODE:null);
    if(!a)return send(res,502,{error:'الخدمة مشغولة، حاول تاني بعد شوية'});
    let proInfo=null;
    if(pro===true&&plain&&!file&&!isCode&&mode!=='voice'&&!game){
     proInfo={draft:out.model||'gemini',review:null,final:null};const el=()=>Date.now()-T0;
     const qtxt=lastTxt.slice(0,3000);const draft=String(a).slice(0,6000);let notes='';
     if(el()<30000){try{const rv=await groq('أنت مراجع علمي صارم ودقيق. مهمتك تفحص مسودة إجابة عن سؤال طالب: الحقائق، الأرقام، الحسابات، التواريخ، والمنطق. اكتب ملاحظاتك بالعربية في نقاط قصيرة: أي خطأ أو معلومة مشكوك فيها أو نقص مهم. لو المسودة سليمة اكتب "سليمة" وبعدها أهم تحسين لو فيه. ما تكتبش الإجابة كاملة.',[{role:'user',parts:[{text:'السؤال:\n'+qtxt+'\n\nالمسودة:\n'+draft}]}],out);if(rv){notes=String(rv).slice(0,2500);proInfo.review='groq'}}catch(_){}}
     if(notes&&el()<42000){const fsys=SYS+mem+'\n\nدلوقتي مطلوب منك النسخة النهائية: عندك مسودة وملاحظات مراجع. اكتب الإجابة النهائية الكاملة والصحيحة للطالب بنفس أسلوبك المعتاد، صحّح أي خطأ ذكره المراجع لو كان صحيح، وتجاهل أي ملاحظة غلط. ما تذكرش المسودة ولا المراجعة ولا المراجع في ردك.';
      const fm=[{role:'user',parts:[{text:'السؤال:\n'+qtxt+'\n\nالمسودة:\n'+draft+'\n\nملاحظات المراجع:\n'+notes+'\n\nاكتب الإجابة النهائية.'}]}];
      let fa=null;try{fa=await orouter(fsys,fm,out,T0);if(fa)proInfo.final='openrouter'}catch(_){}
      if(!fa&&el()<46000){try{fa=await gemini(fsys,fm,{temperature:0.4,maxOutputTokens:3000},null,out,FAST);if(fa)proInfo.final=out.model||'gemini'}catch(_){}}
      if(fa&&String(fa).trim().length>20)a=fa}}
    if(isCode)a=ensureSite(a);
    const c=await sb('/rest/v1/rpc/consume_question',t,{method:'POST',body:'{}'});const np=await c.json();
    return send(res,200,{answer:a,via:out.model||null,...(proInfo?{pro:proInfo}:{}),...(dbg?{dbg:{model:out.model||null,grounded:!!out.grounded,cex:!!out.cex,math:isMath,recent:isRecent,hard:isHard,attempts:out.attempts||[]}}:{}) ,...me(u,np&&np.id?np:p)})}
   if(url.startsWith('/api/admin/')){
    if(!isAdmin(u))return send(res,403,{error:'غير مسموح'});
    const rpc=async(n,b)=>{const r=await sb('/rest/v1/rpc/'+n,t,{method:'POST',body:JSON.stringify(b||{})});const j=await r.json().catch(()=>null);return r.ok?{ok:true,j}:{ok:false,j}};
    if(url==='/api/admin/users'){const r=await rpc('admin_users');return r.ok?send(res,200,r.j):send(res,500,{error:'sql',detail:r.j})}
    if(url==='/api/admin/challenges'){const r=await rpc('admin_challenges');return r.ok?send(res,200,r.j):send(res,500,{error:'sql',detail:r.j})}
    if(url==='/api/admin/activity'){const r=await rpc('admin_activity');return r.ok?send(res,200,r.j):send(res,500,{error:'sql',detail:r.j})}
    if(url==='/api/admin/ann'){const r=await rpc('admin_announcements');return r.ok?send(res,200,r.j):send(res,500,{error:'sql',detail:r.j})}
    if(req.method==='POST'&&['/api/admin/convs','/api/admin/msgs','/api/admin/challenge','/api/admin/challenge/del'].includes(url)){const b=await body(req);const UU=/^[0-9a-f-]{36}$/i;let r;
     if(url==='/api/admin/convs'){if(!UU.test(String(b.uid||'')))return send(res,400,{error:'bad id'});r=await rpc('admin_convs',{uid:b.uid})}
     else if(url==='/api/admin/msgs'){if(!UU.test(String(b.cid||'')))return send(res,400,{error:'bad id'});r=await rpc('admin_msgs',{cid:b.cid})}
     else if(url==='/api/admin/challenge/del'){r=await rpc('admin_del_challenge',{cid:parseInt(b.id)||0})}
     else{const qs=(Array.isArray(b.qs)?b.qs:[]).map(x=>({q:String(x&&x.q||'').slice(0,500),o:(Array.isArray(x&&x.o)?x.o:[]).map(o=>String(o).slice(0,200)).slice(0,6),a:parseInt(x&&x.a),e:String(x&&x.e||'').slice(0,600)})).filter(x=>x.q&&x.o.length>=2&&Number.isInteger(x.a)&&x.a>=0&&x.a<x.o.length).slice(0,15);
      if(!qs.length)return send(res,400,{error:'محتاج سؤال واحد صحيح على الأقل'});
      const d=/^\d{4}-\d{2}-\d{2}$/.test(String(b.day||''))?b.day:null;
      r=await rpc('admin_save_challenge',{cid:b.id?parseInt(b.id):null,t:String(b.title||'').slice(0,120),q:qs,d:d,act:b.active!==false})}
     return r.ok?send(res,200,{ok:true,data:r.j}):send(res,500,{error:'sql',detail:r.j})}
    if(url==='/api/admin/stats'){const r=await rpc('admin_stats');return r.ok?send(res,200,r.j):send(res,500,{error:'sql',detail:r.j})}
    if(req.method==='POST'){const b=await body(req);let r;
     if(url==='/api/admin/sub')r=await rpc('admin_set_sub',{uid:b.id,days:Math.max(0,Math.min(3650,parseInt(b.days)||0))});
     else if(url==='/api/admin/subscribe')r=await rpc('admin_set_sub',{uid:b.id,days:b.subscribed?30:0});
     else if(url==='/api/admin/reset')r=await rpc('admin_reset_used',{uid:b.id});
     else if(url==='/api/admin/delete')r=await rpc('admin_delete_user',{uid:b.id});
     else if(url==='/api/admin/ann/add')r=await rpc('admin_add_announcement',{t:String(b.text||'').slice(0,500)});
     else if(url==='/api/admin/ann/set')r=await rpc('admin_set_announcement',{aid:parseInt(b.id)||0,act:!!b.active});
     else if(url==='/api/admin/ann/del')r=await rpc('admin_del_announcement',{aid:parseInt(b.id)||0});
     if(r)return r.ok?send(res,200,{ok:true}):send(res,500,{error:'sql',detail:r.j})}
    if(url==='/api/admin/ai'&&req.method==='POST'){const b=await body(req);
     const amsgs=(Array.isArray(b.msgs)?b.msgs:[]).slice(-10).map(m=>({r:m.r==='m'?'m':'u',t:String(m.t||'').slice(0,2000)}));while(amsgs.length&&amsgs[0].r!=='u')amsgs.shift();
     if(!amsgs.length||amsgs[amsgs.length-1].r!=='u')return send(res,400,{error:'اكتب سؤال'});
     const [st,us,act,lg]=await Promise.all([rpc('admin_stats'),rpc('admin_users'),rpc('admin_activity'),rpc('admin_recent_actions')]);
     const users=(us.ok&&Array.isArray(us.j)?us.j:[]).slice(0,60).map(x=>({id:x.id,email:x.email,sub:!!x.is_subscribed,sub_until:x.sub_until||null,used:x.used,total:x.total_asked,convs:x.convs,msgs:x.msgs,last_active:x.last_active}));
     const ctx={today:new Date().toISOString().slice(0,10),stats:st.ok?st.j:{},users,per_day:act.ok?(act.j.per_day||[]):[],per_mode:act.ok?(act.j.per_mode||[]):[],recent_user_msgs:act.ok?(act.j.recent||[]).slice(0,10).map(x=>({email:x.email,at:x.created_at,text:String(x.content||'').slice(0,180)})):[],recent_admin_actions:lg.ok?lg.j:[]};
     const ASYS='أنت مساعد الأدمن جوه لوحة تحكم موقع "Muhammad AI". بتكلم الأدمن (محمد، صاحب الموقع) بالعامية المصرية، باختصار وبدقة. معاك صورة حية من بيانات الموقع في JSON تحت. قواعد: (1) جاوب من البيانات دي بس، وماتخترعش أرقام؛ لو معلومة ناقصة قول مش موجودة. (2) الأرقام بأرقام عربية عادية. (3) لو الأدمن طلب إجراء تغيير: متنفذوش بنفسك، اكتب شرح قصير للإجراء اللي هيتم، وبعده في سطر لوحده في الآخر JSON بالشكل: ACTION {"type":"...","...":"..."}. الأنواع المتاحة بس: reset_quota {"type":"reset_quota","email":"..."} لتصفير عدّاد الأسئلة المجانية لمستخدم؛ set_sub {"type":"set_sub","email":"...","days":30} لتفعيل أو تمديد الاشتراك (days=0 يلغي)؛ delete_user {"type":"delete_user","email":"..."} لحذف حساب نهائيًا (حذّر إنه نهائي)؛ del_challenge {"type":"del_challenge","id":5} لحذف تحدي؛ announce {"type":"announce","text":"..."} لنشر إعلان يظهر لكل المستخدمين جوه الموقع؛ add_challenge {"type":"add_challenge","title":"...","qs":[{"q":"سؤال","o":["أ","ب","ج"],"a":0,"e":"شرح"}],"day":null} لإضافة تحدي يومي (a رقم الإجابة الصحيحة بدءًا من 0). ممنوع أي إجراء تاني. لو الطلب قراءة أو سؤال، جاوب عادي من غير ACTION خالص. (4) المستخدمين والتحديات في البيانات؛ استخدم إيميل المستخدم زي ما هو مكتوب بالظبط.';
     const gmsgs=amsgs.map(m=>({role:m.r==='m'?'model':'user',parts:[{text:m.t}]}));
     const aout={t0:Date.now()};let a=null;
     for(let tr=0;tr<2&&!a;tr++){if(tr)await new Promise(r=>setTimeout(r,2000));
      try{a=await gemini(ASYS+'\n\nبيانات الموقع الحالية:\n'+JSON.stringify(ctx).slice(0,12000),gmsgs,{temperature:0.3,maxOutputTokens:2500},null,aout,null)}catch(_){}
      if(!a){try{a=await groq(ASYS+'\n\nبيانات الموقع الحالية:\n'+JSON.stringify(ctx).slice(0,10000),gmsgs,aout,2500)}catch(_){}}
      if(!a){try{a=await orouter(ASYS+'\n\nبيانات الموقع الحالية:\n'+JSON.stringify(ctx).slice(0,8000),gmsgs,aout,aout.t0)}catch(_){}}}
     if(!a)return send(res,502,{error:'الخدمة مشغولة، حاول تاني'});
     let action=null;const m2=String(a).match(/ACTION\s+(\{[\s\S]*?\})\s*$/);
     let clean=String(a);
     if(m2){clean=clean.slice(0,m2.index).trim();try{const A=JSON.parse(m2[1]);if(['reset_quota','set_sub','delete_user','del_challenge','add_challenge','announce'].includes(A.type)){action=A;if(A.email){const f=users.find(x=>String(x.email).toLowerCase()===String(A.email).toLowerCase());action.uid=f?f.id:null;action.found=!!f}}}catch(_){}}
     return send(res,200,{answer:clean,action,via:aout.model||null})}
    if(url==='/api/admin/ai/act'&&req.method==='POST'){const b=await body(req);const A=(b&&b.action)||{};const UU=/^[0-9a-f-]{36}$/i;let ok=false,result='إجراء غير معروف أو بيانات ناقصة',lp={};
     if(A.type==='reset_quota'&&UU.test(String(A.uid||''))){const r=await rpc('admin_reset_used',{uid:A.uid});ok=r.ok;result=r.ok?'تم تصفير عدّاد '+(A.email||A.uid):'فشل التنفيذ';lp={email:A.email||null,uid:A.uid}}
     else if(A.type==='set_sub'&&UU.test(String(A.uid||''))){const days=Math.max(0,Math.min(3650,parseInt(A.days)||0));const r=await rpc('admin_set_sub',{uid:A.uid,days});ok=r.ok;result=r.ok?(days?('تم ضبط اشتراك '+(A.email||'')+' لـ '+days+' يوم'):'تم إلغاء اشتراك '+(A.email||'')):'فشل التنفيذ';lp={email:A.email||null,uid:A.uid,days}}
     else if(A.type==='delete_user'&&UU.test(String(A.uid||''))){const r=await rpc('admin_delete_user',{uid:A.uid});ok=r.ok;result=r.ok?'تم حذف حساب '+(A.email||A.uid)+' نهائيًا':'فشل التنفيذ';lp={email:A.email||null,uid:A.uid}}
     else if(A.type==='del_challenge'){const r=await rpc('admin_del_challenge',{cid:parseInt(A.id)||0});ok=r.ok;result=r.ok?'تم حذف التحدي رقم '+(parseInt(A.id)||0):'فشل التنفيذ';lp={id:parseInt(A.id)||0}}
     else if(A.type==='add_challenge'){const qs=(Array.isArray(A.qs)?A.qs:[]).map(x=>({q:String(x&&x.q||'').slice(0,500),o:(Array.isArray(x&&x.o)?x.o:[]).map(o=>String(o).slice(0,200)).slice(0,6),a:parseInt(x&&x.a),e:String(x&&x.e||'').slice(0,600)})).filter(x=>x.q&&x.o.length>=2&&Number.isInteger(x.a)&&x.a>=0&&x.a<x.o.length).slice(0,15);
      if(qs.length){const d=/^\d{4}-\d{2}-\d{2}$/.test(String(A.day||''))?A.day:null;const r=await rpc('admin_save_challenge',{cid:null,t:String(A.title||'تحدي').slice(0,120),q:qs,d,act:true});ok=r.ok;result=r.ok?'تمت إضافة التحدي "'+String(A.title||'').slice(0,60)+'" ('+qs.length+' سؤال)':'فشل التنفيذ';lp={title:A.title||null,questions:qs.length,day:d}}else result='الأسئلة ناقصة أو غير صحيحة'}
     else if(A.type==='announce'&&String(A.text||'').trim()){const r=await rpc('admin_add_announcement',{t:String(A.text||'').slice(0,500)});ok=r.ok;result=r.ok?'تم نشر الإعلان لكل المستخدمين':'فشل التنفيذ';lp={text:String(A.text||'').slice(0,500)}}
     try{await rpc('admin_log_action',{a:String(A.type||'?').slice(0,40),p:lp,r:String(result).slice(0,500)})}catch(_){}
     return send(res,200,{ok,result})}}

   return send(res,404,{error:'not found'})}
  const name=url==='/'?'index.html':url==='/admin'?'admin.html':url.replace(/\.\./g,'');
  const f=path.join(__dirname,name);
  fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);return res.end('not found')}res.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html; charset=utf-8':'text/plain'});res.end(d)})
 }catch(e){send(res,500,{error:'حصل خطأ'})}
};
if(require.main===module)require('http').createServer(module.exports).listen(E.PORT||3000);
