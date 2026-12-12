/* ارفع ملفك: الطالب يرفع PDF بتاعه ويدخل المدرّس والمسار. ملف مستقل، بيحمّل قبل سكربت الصفحة وبيسجّل نفسه بعد ما الصفحة تجهز. */
(function(){
'use strict';
/* ارفع ملفك: الطالب يرفع PDF بتاعه ويدخل المدرّس والمسار — ملف مستقل، بيحمّل بعد سكربت الصفحة */
var PMAX=5,PSK='mph_psubj';
function pSubjCustom(){try{var a=JSON.parse(localStorage.getItem(PSK)||'[]');return Array.isArray(a)?a.filter(function(x){return x&&x[0]&&x[2]}):[]}catch(_){return[]}}
function pSubjSave(a){try{localStorage.setItem(PSK,JSON.stringify(a))}catch(_){}}
function pSubjAll(){return PSUBJ.concat(pSubjCustom())}
function pSubjFind(k){var a=pSubjAll();for(var i=0;i<a.length;i++)if(a[i][0]===k)return a[i];return null}
function pIsCustom(k){var a=pSubjCustom();for(var i=0;i<a.length;i++)if(a[i][0]===k)return true;return false}
function pSubjAdd(key,name){var a=pSubjCustom().filter(function(x){return x[0]!==key});a.unshift([key,'📄',name]);pSubjSave(a)}
function pSubjDel(key){pSubjSave(pSubjCustom().filter(function(x){return x[0]!==key}));try{var db=pLoad();delete db[key];pSaveDB()}catch(_){}}
function pSaveDB(){try{localStorage.setItem('mph_path',JSON.stringify(pLoad()));return 1}catch(_){return 0}}
function pName(k){var s=pSubjFind(k);return s?s[2]:k}
function pIco(k){var s=pSubjFind(k);return s?s[1]:'📘'}
function pOverall(){var tot=0,dn=0,sub=0;pSubjAll().forEach(function(s){var p=pGet(s[0]);if(p){sub++;tot+=p.sessions.length;dn+=pDone(p)}});return {tot:tot,dn:dn,sub:sub,pc:tot?Math.round(dn*100/tot):0}}
function PMIN(){var m=0;pSubjAll().forEach(function(s){var p=pGet(s[0]);if(p)m+=pLeft(p)});return m}
function pTxt(k,i){var pl=pGet(k);if(!pl)return '';var s=pl.sessions[i];if(!s)return '';if(s.x)return s.x;var r=pPg(s.p),arr=(PGTX[k]||[]),out=[];if(!r.length)return '';for(var p=r[0];p<=r[1];p++){if(arr[p-1])out.push(arr[p-1])}return out.join('\n').replace(/[ \t]+/g,' ').trim()}
var ppInstitute=false;
function pTutCard(){view('tutor')}
function ppTutorPanel(){
  var old=document.getElementById('ptcard');if(old)old.remove();
  var panel=$('panel');panel.innerHTML='<div class="ptitle">المدرّس</div>';var d=document.createElement('section');d.id='ptcard';d.className='pcard';
  var mine=pSubjCustom().filter(function(x){return !!pGet(x[0])});
  var os=mine.map(function(x){return '<option value="'+x[0]+'">'+x[1]+' '+EH(x[2])+'</option>'}).join('');
  var head=
   '<div style="color:var(--mut);font-size:13px;margin:6px 0 10px">'+(mine.length?'اختار ملفك والسيشن، والمدرّس هيشرح من صفحاته بالعامية ويسألك سؤال بعد كل جزء.':'المدرّس بيشرح من ملفك انت. ارفع ملف PDF من مسار المذاكرة، وهو يقراه ويقسّمه سيشنز، وبعدها تشرح منه هنا.')+'</div>';
  if(!mine.length){
    d.innerHTML=head+'<div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="ptup" style="flex:1">ارفع ملفك (PDF)</button><button class="x" id="ptx">إغلاق</button></div>';
    panel.append(d);
    d.querySelector('#ptx').onclick=function(){view('tools')};
    d.querySelector('#ptup').onclick=function(){try{view('path')}catch(_){}var u=document.getElementById('pup');if(u)u.click()};
    return;
  }
  d.innerHTML=head+
   '<select id="ptk" style="width:100%;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:inherit;font:inherit;margin-bottom:8px">'+os+'</select>'+
   '<select id="pti" style="width:100%;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:inherit;font:inherit"></select>'+
   '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="ptgo" style="flex:1">يلا نبدأ</button><button class="x" id="ptx">إغلاق</button></div>';
  panel.append(d);
  function fill(){var k=d.querySelector('#ptk').value;var pl=pGet(k);var s=d.querySelector('#pti');s.innerHTML=pl?pl.sessions.map(function(x,i){return '<option value="'+i+'">'+(i+1)+'. '+x.t+' · ص '+x.p+'</option>'}).join(''):''}
  d.querySelector('#ptk').onchange=fill;fill();
  d.querySelector('#ptx').onclick=function(){view('tools')};
  d.querySelector('#ptgo').onclick=function(){var k=d.querySelector('#ptk').value;var i=+d.querySelector('#pti').value||0;if(k)pTutor(k,i)};
}
function pRender(){
 var subjects=ppInstitute?PSUBJ:pSubjCustom(),tot=0,dn=0,min=0;
 subjects.forEach(function(s){var p=pGet(s[0]);if(p){tot+=p.sessions.length;dn+=pDone(p);min+=pLeft(p)}});
 var o={tot:tot,dn:dn,pc:tot?Math.round(dn*100/tot):0};
 var h='<div class="ptitle">'+(ppInstitute?'مسار معهد أبو قير':'مسار المذاكرة')+'</div>';
 h+='<div class="pcard"><div class="prow"><b>'+ (ppInstitute?'تقدّمك في مواد المعهد':'تقدّمك في ملفاتك') +'</b><span>'+ar(o.dn)+' من '+ar(o.tot)+' سيشن · '+ar(o.pc)+'٪</span></div>'+pBar(o.pc)
  +'<div class="psub">'+(o.dn?'فاضل '+ar(o.tot-o.dn)+' سيشن · حوالي '+ar(min)+' دقيقة':'التقدّم بيتحسب بالسيشنات اللي تعدّي أسئلتها بس')+'</div></div>';
 subjects.forEach(function(s){var p=pGet(s[0]);
  if(p){var n=p.sessions.length,d=pDone(p),pc=Math.round(d*100/n);
   h+='<button class="pcard psubj" data-p="'+s[0]+'"><span class="pico">'+s[1]+'</span><span class="pbody"><b dir="auto">'+EH(s[2])+'</b>'
    +'<small class="psub">'+ar(n)+' سيشن · '+(p.pages?ar(p.pages)+' صفحة · ':'')+ar(pc)+'٪</small>'+pBar(pc)+'</span></button>';
  }else if(PADM&&!pIsCustom(s[0])){
   h+='<button class="pcard psubj pwait" data-u="'+s[0]+'"><span class="pico">'+s[1]+'</span><span class="pbody"><b>'+s[2]+'</b>'
    +'<small class="psub">مستني ملف الـPDF بتاعك</small><span class="pup">ارفع الملف وأنا أقسّمه سيشنز</span></span></button>';
  }});
 if(!ppInstitute)h+='<button class="pcard psubj" id="pup"><span class="pico">➕</span><span class="pbody"><b>ارفع ملفك (PDF)</b>'
  +'<small class="psub">محاضرة أو ملزمة عندك: تتقسّم سيشنز وتدخل المدرّس والمسار</small><span class="pup">من تليفونك</span></span></button>';
 h+='<input type="file" id="pfile" accept="application/pdf,.pdf" hidden>';
 h+='<div class="pnote" id="pmsg">'+(ppInstitute?'':'الملف بيتقرا على تليفونك ومش بيتخزن على السيرفر، والمسار بيتحفظ على نفس التليفون.')+'</div>';
 $('panel').innerHTML=h;
 document.querySelectorAll('#bnav button').forEach(function(b){b.classList.toggle('on',b.dataset.v==='tools')});
 $('panel').querySelectorAll('[data-p]').forEach(function(b){b.onclick=function(){pOpen(b.getAttribute('data-p'))}});
 $('panel').querySelectorAll('[data-u]').forEach(function(b){b.onclick=function(){pAsk(b.getAttribute('data-u'))}});
 var f=$('pfile');if(f)f.onchange=function(e){var fl=e.target.files[0];e.target.value='';if(fl)pMake(ppInstitute?pPK:'',fl)};
 var up=$('pup');if(up)up.onclick=function(){pAskNew()};
 if(!PADM)pAdmin();
}
function pAskNew(){if(pSubjCustom().length>=PMAX){pMsg('وصلت للحد الأقصى '+ar(PMAX)+' ملفات. امسح ملف قديم الأول من جوه المادة.');return}var f=$('pfile');if(!f)return;if(/iPhone|iPad|iPod/.test(navigator.userAgent)){pMsg('من الآيفون: اختار الملف من تطبيق «الملفات» مش من الصور.')}f.click()}
async function pMake(k,file){
 var isNew=!k;
 if(isNew&&pSubjCustom().length>=PMAX){pMsg('وصلت للحد الأقصى '+ar(PMAX)+' ملفات. امسح ملف قديم الأول من جوه المادة.');return}
 if(!isNew&&!pIsCustom(k)&&!PADM){pMsg('المواد الأساسية بتترفع من عند صاحب الموقع بس. ارفع ملفك انت من «ارفع ملفك».');return}
 if(file&&file.size>25e6){pMsg('الملف أكبر من ٢٥ ميجا. قسّمه أو صغّره وجرّب تاني.');return}
 pMsg('⏳ بقرأ الملف...');
 var res;
 try{res=await pPages(file,function(i,n){pMsg('⏳ بقرأ صفحة '+ar(i)+' من '+ar(n)+'...')})}
 catch(_){pMsg('مقدرتش أقرا الملف ده. لو ممسوح صور، صدّره PDF نصّي وجرّب تاني.');return}
 var sess=pBuild(res.pages);
 if(!sess.length){pMsg('الملف مقروء بس مفيش فيه أسئلة أو نص كفاية أقسمه. جرّب ملف تاني.');return}
 var left=6200;
 sess.forEach(function(s){var r=pPg(s.p),out=[];
  if(r.length)for(var p=r[0];p<=r[1];p++){var pg=res.pages[p-1];if(pg&&pg.text)out.push(pg.text)}
  s.x=out.join('\n').replace(/[ \t]+/g,' ').trim();
  if(s.x.length>left)s.x=s.x.slice(0,Math.max(0,left));left-=s.x.length});
 var key=isNew?('u'+Date.now().toString(36)):k;
 var nm=isNew?(String(file.name||'ملفي').replace(/\.pdf$/i,'').replace(/\s+/g,' ').trim().slice(0,40)||'ملفي'):pName(k);
 pPend={k:key,file:file.name,pages:res.total,sessions:sess,name:nm,isNew:isNew};
 var h='<div class="pcard"><div class="prow"><b>📄 '+EH(nm)+'</b><span>'+ar(sess.length)+' سيشن</span></div>'
  +'<div class="psub">لقيت '+ar(sess.length)+' سيشن في '+ar(res.total)+' صفحة. على كام يوم تحب أقسمهم؟</div>'
  +'<div class="pchips">'+[3,5,7,10].map(function(d){return '<button class="pchip" data-d="'+d+'">'+ar(d)+' أيام</button>'}).join('')+'</div></div>';
 pMsg(h);
 $('pmsg').querySelectorAll('[data-d]').forEach(function(b){b.onclick=function(){pCommit(+b.getAttribute('data-d'))}});
}
function pCommit(days){
 if(!pPend)return;
 var db=pLoad(),k=pPend.k;
 db[k]={sessions:pPend.sessions,days:days,file:pPend.file,pages:pPend.pages,at:Date.now()};
 if(pPend.isNew&&!pIsCustom(k))pSubjAdd(k,pPend.name);
 if(!pSaveDB()){delete pLoad()[k];if(pPend.isNew)pSubjDel(k);pMsg('مساحة التخزين على التليفون اتملت. امسح ملف قديم من جوه مادة وجرّب تاني.');return}
 pPend=null;pOpen(k);
}
function pOpen(k){
 ppInstitute=!pIsCustom(k);
 var p=pGet(k);if(!p){pRender();return}
 var n=p.sessions.length,dn=pDone(p),pc=Math.round(dn*100/n),td=pToday(p);
 var h='<button class="pback" id="pbk">‹ كل المواد</button><div class="ptitle">'+pIco(k)+' '+EH(pName(k))+'</div>';
 h+='<div class="pcard"><div class="prow"><b>'+ar(dn)+' من '+ar(n)+'</b><span>'+ar(pc)+'٪</span></div>'+pBar(pc)
  +'<div class="psub">مبني على ملفك: '+EH(p.file||'PDF')+(p.pages?' · '+ar(p.pages)+' صفحة':'')+'</div>'
  +'<div class="pnote">كل سيشن ليه أسئلته الثابتة، واللي بيتحسب لما تعدّي ٣ منها على الأقل. دوس على أي سيشن: أشرحه لك في الشات، وبعد الشرح امتحنك على أسئلته. الأسئلة ثابتة مش بتتغير لو أعدت، ولو الصفحات مش فيها مادة كفاية هقولك.</div></div>';
 var days=p.days||4,groups=[];
 for(var d=0;d<days;d++)groups.push([]);
 p.sessions.forEach(function(s,i){groups[pDayOf(p,i)].push([s,i])});
 for(var d=0;d<days;d++){var g=groups[d];if(!g.length)continue;
  var left=g.filter(function(y){return !y[0].done}).length;
  h+='<div class="pday"><span>يوم '+ar(d+1)+(d===td?' · النهاردة':'')+'</span><span>'+ar(left)+' فاضل</span></div>';
  if(d===td&&left){var mm=0;g.forEach(function(y){if(!y[0].done)mm+=y[0].m||10});
   h+='<div class="ptoday">هدف النهاردة: '+ar(left)+' سيشن · حوالي '+ar(mm)+' دقيقة</div>'}
  g.forEach(function(y){var s=y[0],i=y[1];
   h+='<div class="psess'+(s.done?' done':'')+'" data-s="'+i+'"><span class="ptick"'+(s.done?'':' style="color:#2dd4bf;font-size:9px"')+'>'+(s.done?'✓':'▶')+'</span><span><b dir="auto">'+EH(s.t)+'</b>'
    +'<small>ص '+pAr2(s.p)+(s.n?' · '+s.n:'')+(pQB(k,i)?' · '+ar(pQB(k,i).length)+' أسئلة':'')+' · ~'+ar(s.m||10)+' دقيقة</small></span></div>'});
 }
 if(PADM||pIsCustom(k))h+='<button class="pback" id="pnew" style="margin-top:14px">↻ ارفع ملف تاني للمادة دي</button>';
 if(pIsCustom(k))h+='<button class="pback" id="pdel" style="margin-top:8px;color:#f87171">🗑 امسح المادة دي من التليفون</button>';
 h+='<input type="file" id="pfile" accept="application/pdf,.pdf" hidden>';
 h+='<div class="pnote" id="pmsg"></div>';
 $('panel').innerHTML=h;
 document.querySelectorAll('#bnav button').forEach(function(b){b.classList.toggle('on',b.dataset.v==='tools')});
 $('pbk').onclick=function(){pRender()};
 var f=$('pfile');if(f)f.onchange=function(e){var fl=e.target.files[0];e.target.value='';if(fl)pMake(k,fl)};
 var pn=$('pnew');if(pn)pn.onclick=function(){if(pIsCustom(k)){$('pfile').click()}else{pAsk(k)}};
 var pd=$('pdel');if(pd)pd.onclick=function(){if(confirm('تمسح «'+pName(k)+'» وكل تقدّمها من التليفون ده؟')){pSubjDel(k);pRender()}};
 $('panel').querySelectorAll('[data-s]').forEach(function(b){b.onclick=function(){pChat(k,+b.getAttribute('data-s'))}});
}


/* محادثاتي: عناوين نضيفة — نشيل الوسم بين القوسين والإيموجي، نقص عند كلمة، ونرقّم المتكرر */
function tClean(t){
 var raw=String(t==null?'':t).replace(/\s+/g,' ').trim();
 var trunc=raw.length>=40;
 var s=raw.replace(/^\[[^\]]{0,24}\]\s*/,'').replace(/^[^\p{L}\p{N}]+/u,'').replace(/[\s.،,؛;:…·-]+$/,'');
 var lim=38;
 if(s.length>lim){s=s.slice(0,lim);var k=s.lastIndexOf(' ');if(k>14)s=s.slice(0,k)}
 if(trunc){var k2=s.lastIndexOf(' ');if(k2>14)s=s.slice(0,k2);s=s.replace(/[\s.،,؛;:…·-]+$/,'');if(s)s=s+'…'}
 return s||'محادثة'}
var tMO=null;
function tFix(){
 var box=document.getElementById('convs');if(!box)return 0;
 if(tMO)tMO.disconnect();
 try{var seen={},items=box.querySelectorAll('.ci');
  for(var i=0;i<items.length;i++){var sp=items[i].firstChild;if(!sp||sp.nodeType!==1)continue;
   if(sp.getAttribute('data-o')===null)sp.setAttribute('data-o',sp.textContent||'');
   var b=tClean(sp.getAttribute('data-o')),n=(seen[b]=(seen[b]||0)+1);
   var lab=n>1?(b+' · '+(typeof ar==='function'?ar(n):String(n))):b;
   if(sp.textContent!==lab)sp.textContent=lab}
 }catch(_){}
 if(tMO)tMO.observe(box,{childList:true,subtree:true});
 return 1}
function tStart(){
 if(tFix()){try{tMO=new MutationObserver(tFix);tMO.observe(document.getElementById('convs'),{childList:true,subtree:true})}catch(_){}return}
 var n=0,t=setInterval(function(){n++;if(tFix()||n>40){clearInterval(t);if(n<=40){try{tMO=new MutationObserver(tFix);tMO.observe(document.getElementById('convs'),{childList:true,subtree:true})}catch(_){}}}},500)}

var API={PMAX:PMAX,PSK:PSK,pSubjCustom:pSubjCustom,pSubjSave:pSubjSave,pSubjAll:pSubjAll,pSubjFind:pSubjFind,pIsCustom:pIsCustom,pSubjAdd:pSubjAdd,pSubjDel:pSubjDel,pSaveDB:pSaveDB,pName:pName,pIco:pIco,pOverall:pOverall,PMIN:PMIN,pTxt:pTxt,pTutCard:pTutCard,pRender:pRender,pAskNew:pAskNew,pMake:pMake,pCommit:pCommit,pOpen:pOpen};
function ppHomeState(){
 var oldBubble=window.bubble;
 if(typeof oldBubble!=='function'||oldBubble.ppHomeState)return;
 window.bubble=function(){
  var hero=document.querySelector('#list .dhome');
  var row=hero&&hero.closest('.row');if(row)row.remove();
  return oldBubble.apply(this,arguments);
 };
 window.bubble.ppHomeState=true;
 var btn=document.getElementById('newc');
 if(btn&&typeof btn.onclick==='function'){
  var oldNew=btn.onclick;
  btn.onclick=function(){
   if(typeof view==='function')view('chat');
   var result=oldNew.apply(this,arguments);
   document.querySelectorAll('#convs .ci.on').forEach(function(row){row.classList.remove('on')});
   return result;
  };
 }
}
function ppPlanLabels(){
 var plan=null;
 var original=window.cnt;
 var tutCount=window.pTutCnt;
 var render=window.renderPanel;
 if(typeof original!=='function'||typeof tutCount!=='function'||typeof render!=='function')return;
 window.cnt=function(m){
  var result=original.apply(this,arguments);
  if(m&&typeof m.subscribed==='boolean')plan=m;
  if(plan&&plan.subscribed&&plan.until){
   var end=new Date(plan.until),badge=document.getElementById('cnt');
   if(badge&&!isNaN(end.getTime()))badge.textContent='اشتراك فعّال ✓ حتى '+end.toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'});
  }
  return result;
 };
 window.pTutCnt=function(){
  if(!(plan&&(plan.subscribed||plan.admin)))return tutCount.apply(this,arguments);
  document.querySelectorAll('#panel .tc').forEach(function(card){
   var title=card.querySelector('b');if(!title||title.textContent!=='المدرّس')return;
   var label=card.querySelector('.tcnt')||document.createElement('span');
   label.className='tcnt';label.style.cssText='display:block;font-size:11px;margin-top:5px;opacity:.85';
   label.textContent=plan.subscribed?'متاح مع اشتراكك من غير حد يومي':'متاح من غير حد يومي';card.appendChild(label);
  });
 };
 window.renderPanel=function(v){
  var result=render.apply(this,arguments);
  if(v==='games'){var title=document.querySelector('#panel .ptitle');if(title)title.textContent='ألعاب ذكية';}
  return result;
 };
 var gameHint=document.querySelector('#gdlg > div');
 if(gameHint&&gameHint.textContent.indexOf('كل رد في اللعبة')>=0)gameHint.remove();
}
function ppPolish(){
 var nav=document.getElementById('bnav'),panel=document.getElementById('panel');if(!nav||!panel)return;
 var st=document.createElement('style');st.id='pp-polish';
 st.textContent='body:not(.light) #bnav button.on{background:#174743!important;color:#effffc!important;box-shadow:inset 0 0 0 1px #52b7ab!important} .acts button,.acts button[data-copy],.acts button[data-re],body.light .acts button[data-copy],body.light .acts button[data-re]{border:1px solid var(--line);background:var(--card);color:var(--txt);font-weight:600} #fr #frx{min-width:64px;min-height:48px;touch-action:manipulation} #panel{padding-bottom:var(--pp-nav-space,72px)!important} #panel .pp-balanced{grid-template-columns:repeat(2,minmax(0,1fr))}@media(min-width:760px){#panel .pp-balanced{grid-template-columns:repeat(5,minmax(0,1fr))}}';
 document.head.appendChild(st);
 function size(){panel.style.setProperty('--pp-nav-space',Math.ceil(nav.getBoundingClientRect().height)+'px')}
 size();if(typeof ResizeObserver==='function')new ResizeObserver(size).observe(nav);
 var render=window.renderPanel;
 if(typeof render==='function')window.renderPanel=function(v){
  var result=render.apply(this,arguments),grid=panel.querySelector('.tgrid');
  if(grid&&(v==='games'||v==='me')&&grid.children.length===10)grid.classList.add('pp-balanced');
  return result;
 };
}
function ppQuizControls(){
 var old=window.suggests;if(typeof old!=='function')return;
 window.suggests=function(answer){
  if(typeof game==='undefined'||game!=='quiz')return old.apply(this,arguments);
  var choices=Object.create(null);
  String(answer||'').split(/\r?\n/).forEach(function(line){
   var m=line.replace(/\*\*/g,'').match(/^\s*(?:[-*•]\s+)?([أابجد])\s*[).:：\-–]\s*(.+?)\s*$/);
   if(!m)return;
   var key=m[1]==='ا'?'أ':m[1];choices[key]=key+') '+m[2];
  });
  var letters=['أ','ب','ج','د'];
  if(letters.every(function(key){return choices[key]}))return letters.map(function(key){return choices[key]});
  if(/النتيجة النهائية|خلصت اللعبة|انتهت اللعبة/.test(String(answer||'')))return ['جولة جديدة'];
  if(/موضوع/.test(String(answer||'')))return ['جغرافيا','علوم','تاريخ'];
  return [];
 };
}
function ppStudySections(){
 var render=window.renderPanel;
 if(typeof render!=='function'||typeof TOOLS==='undefined')return;
 var path=TOOLS.findIndex(function(t){return t[1]==='مسار المذاكرة'});
 if(path<0)return;
 TOOLS[path][2]='قسّم ملفاتك الـPDF وتابع تقدّمك فيها';
 TOOLS.splice(path+1,0,['🏫','مسار معهد أبو قير','مواد المعهد وخطّة المذاكرة لكل مادة',function(){pPK=null;view('abuqir')}]);
 window.renderPanel=function(v){
  if(v==='tutor'||v==='abuqir'){
   var result=v==='tutor'?ppTutorPanel():(ppInstitute=true,pRender());
   var tools=document.querySelector('#bnav button[data-v="tools"]');if(tools)tools.classList.add('on');
   return result;
  }
  if(v==='path')ppInstitute=false;
  return render.apply(this,arguments);
 };
}
function ppCodeDirection(){
 var s=document.createElement('style');s.id='pp-code-direction';
 s.textContent='#list .bub code{direction:ltr;unicode-bidi:isolate}';
 document.head.appendChild(s);
}
function ppPlannerFont(){
 if(document.getElementById('planner-select-font'))return;
 var s=document.createElement('style');s.id='planner-select-font';
 s.textContent='#pld select,#pld select option{font-family:Cairo,"Noto Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif}';
 document.head.appendChild(s);
}
function ppApply(){for(var k in API){try{window[k]=API[k]}catch(_){}}ppPlannerFont();ppCodeDirection();ppHomeState();ppPlanLabels();ppPolish();ppQuizControls();ppStudySections()}
function ppTitles(){try{tStart()}catch(_){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){ppApply();setTimeout(ppTitles,1200)});else{ppApply();setTimeout(ppTitles,1200)}
})();
