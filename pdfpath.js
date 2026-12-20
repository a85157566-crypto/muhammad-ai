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
 if(ppInstitute)h+='<button class="pcard psubj" data-audio="1"><span class="pico">🎧</span><span class="pbody"><b>الصوت الرقمي — مراجعة الأسئلة</b><small class="psub">مراجعة أسئلة محاضرة ٥ · الحلقات مش متاحة دلوقتي</small></span></button>';
 if(!ppInstitute)h+='<button class="pcard psubj" id="pup"><span class="pico">➕</span><span class="pbody"><b>ارفع ملفك (PDF)</b>'
  +'<small class="psub">محاضرة أو ملزمة عندك: تتقسّم سيشنز وتدخل المدرّس والمسار</small><span class="pup">من تليفونك</span></span></button>';
 h+='<input type="file" id="pfile" accept="application/pdf,.pdf" hidden>';
 h+='<div class="pnote" id="pmsg">'+(ppInstitute?'':'الملف بيتقرا على تليفونك ومش بيتخزن على السيرفر، والمسار بيتحفظ على نفس التليفون.')+'</div>';
 $('panel').innerHTML=h;
 document.querySelectorAll('#bnav button').forEach(function(b){b.classList.toggle('on',b.dataset.v==='tools')});
 $('panel').querySelectorAll('[data-p]').forEach(function(b){b.onclick=function(){pOpen(b.getAttribute('data-p'))}});
 $('panel').querySelectorAll('[data-u]').forEach(function(b){b.onclick=function(){pAsk(b.getAttribute('data-u'))}});
 $('panel').querySelectorAll('[data-audio]').forEach(function(b){b.onclick=function(){try{pAudio()}catch(_){}}});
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
 if(k==='fin')h+='<button class="pcard psubj" data-lectvid="/media/lec-fin-1-3.mp4" data-t="محاضرات ١ و٢ و٣ — شرح كامل"><span class="pico">🎬</span><span class="pbody"><b>محاضرات ١ و٢ و٣ — شرح كامل</b><small class="psub">فيديو · ٢٢ دقيقة</small></span></button>';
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
 $('panel').querySelectorAll('[data-lectvid]').forEach(function(b){b.onclick=function(){try{pVid(b.getAttribute('data-lectvid'),b.getAttribute('data-t'))}catch(_){}}});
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
/* مادة «قوائم وتقارير مالية» — المستوى الأول — د. تامر مرسي: ست سيشنات شرح وأسئلة تدريب. ملف مستقل، بيضيف المادة على بيانات المسار بعد ما الصفحة تجهز. */
(function(){
'use strict';
var K="fin";
var NM="قوائم وتقارير مالية";
var FL="بنك أسئلة قوائم وتقارير مالية — المستوى الأول — د. تامر مرسي";
var SESS=[{"t": "الالتزامات وحقوق الملكية", "p": "١", "n": "المعادلة المحاسبية", "m": 10}, {"t": "الأصول المتداولة وغير المتداولة", "p": "٣", "n": "الترتيب حسب السيولة", "m": 10}, {"t": "قائمة التدفقات النقدية وأنشطتها الثلاثة", "p": "٩", "n": "تشغيلية واستثمارية وتمويلية", "m": 12}, {"t": "مجمل الربح وتكلفة البضاعة المباعة", "p": "١٢", "n": "مسألة الشركة التجارية", "m": 12}, {"t": "الإيرادات على أساس الاستحقاق مقابل الأساس النقدي", "p": "٤", "n": "مستحق ومقدم", "m": 12}, {"t": "نسبة إنجاز العقد في شركات المقاولات", "p": "١٣", "n": "توزيع ربح العقد على السنوات", "m": 14}];
var TX=["المعادلة اللي كل حاجة في المحاسبة مبنية عليها: الأصول = الالتزامات + حقوق الملكية.\n\nالأصول: كل اللي المنشأة بتملكه أو ليها حق فيه، زي النقدية والمخزون والمدينين والآلات والمباني. الالتزامات: كل اللي على المنشأة لغيره، زي الموردين والقروض وأوراق الدفع والمصروفات المستحقة. حقوق الملكية: نصيب المالك في المنشأة، وبنسميها كمان صافي الأصول.\n\nليه المعادلة دي صحيحة؟ لأن أي جنيه في أصول المنشأة لازم يكون جاله مصدر تمويل. يا إما فلوس جاية من بره، ودي التزام لازم يترد، يا إما فلوس جاية من المالك أو من أرباح اتحجزت جوه المنشأة، ودي حقوق ملكية مش لازم تترد. فالمجموعين لازم يتساووا بالضرورة.\n\nمن هنا أهم استنتاج: حقوق الملكية = الأصول − الالتزامات. يعني لو المنشأة اتباعت ودفعت كل التزاماتها، اللي فاضل هو نصيب المالك.\n\nمثال بأرقام: منشأة أصولها 1,000,000 جنيه والتزاماتها 800,000 جنيه. صافي الأصول = 1,000,000 − 800,000 = 200,000 جنيه، ودي حقوق الملكية. ولو حد اشترى المنشأة بـ 250,000 جنيه، يبقى دفع 50,000 جنيه أكتر من صافي أصولها، والفرق ده شهرة المحل، وأساسه إن صافي الأصول اتحسب الأول.\n\nمثال تاني: رأس المال 300,000 + أرباح محتجزة 50,000 + أرباح العام 30,000 = حقوق ملكية 380,000. وعليها قرض طويل الأجل 200,000 ودائنون 120,000 = التزامات 320,000. إجمالي الأصول = 380,000 + 320,000 = 700,000.\n\nالغلطة الشائعة: الطالب يفتكر إن القرض طويل الأجل جزء من حقوق الملكية لأنه مش مستحق خلال سنة. التصنيف هنا مش بالوقت، التصنيف بالمصدر: فلوس الغير تبقى التزام مهما كانت مدة السداد، وفلوس المالك والأرباح تبقى حقوق ملكية. غلطة تانية: جمع الأصول مع الالتزامات بدل الطرح، فتطلع حقوق الملكية أكبر من الحقيقة.", "صفحة ٢: أسئلة اختيار من متعدد على تعريفات التقارير المالية والمستفيدين منها ومصطلحات التكلفة.", "الأصول بتتقسم في قائمة المركز المالي حسب سرعة تحولها لنقد، مش حسب شكلها ولا حجمها.\n\nالأصول المتداولة: بتتحول لنقد خلال سنة أو خلال دورة التشغيل، أيهما أطول. زي النقدية، المدينون (العملاء)، المخزون، أوراق القبض، والمصروفات المقدمة.\n\nالأصول غير المتداولة: بتفضل في المنشأة أكتر من سنة. زي الأراضي، المباني، الآلات، المعدات، السيارات، الاستثمارات طويلة الأجل، والأصول غير الملموسة زي الشهرة وعلامة تجارية وحق اختراع وبرامج الكمبيوتر.\n\nليه التقسيم مهم؟ عشان تعرف المنشأة تقدر تسدد التزاماتها القصيرة من غير ما تبيع أصولها الأساسية. الفرق بين الأصول المتداولة والالتزامات المتداولة اسمه رأس المال العامل، وبيتحسب: الأصول المتداولة − الالتزامات المتداولة.\n\nمثال بأرقام: نقدية 50,000 + مخزون 150,000 + مدينون 100,000 = أصول متداولة 300,000. وآلات 400,000 + مباني 800,000 + شهرة 100,000 = غير متداولة 1,300,000. إجمالي الأصول 1,600,000. ولو الالتزامات المتداولة 120,000، رأس المال العامل = 300,000 − 120,000 = 180,000 جنيه.\n\nالغلطة الشائعة: تصنيف المخزون غير متداول لأنه بضاعة بتقعد في المخزن كتير، والصح إنه متداول لأنه بيتحول لنقد في دورة التشغيل. غلطة تانية: اعتبار الشهرة أصل ملموس، وهي غير ملموسة وملهاش كيان مادي. غلطة ثالثة: حسبان رأس المال العامل بجمع المتداول مع الالتزامات المتداولة بدل الطرح.", "الفرق بين الأساسين سؤال واحد بس: امتى نعترف بالإيراد والمصروف؟ مش امتى الفلوس اتحركت.\n\nأساس الاستحقاق: الإيراد بيتعترف بيه لما يتحقق، يعني لما البضاعة تتسلم أو الخدمة تتأدى، والمصروف بيتعترف بيه لما يحدث، بغض النظر عن التحصيل أو الدفع. الأساس النقدي: الإيراد عند التحصيل بس، والمصروف عند الدفع بس.\n\nليه الاستحقاق هو الأساس المتعارف عليه؟ لأن كل فترة لازم تتحمل بإيراداتها ومصروفاتها الحقيقية. لو ربطنا الاعتراف بالتحصيل، سنة ممكن تطلع ضعيفة وسنة قوية لمجرد إن عميل دفع متأخر، والربح يبقى صورة عن توقيت التحصيل مش عن الأداء.\n\nأمثلة بأرقام:\nأتعاب 10,000 مقدمة في العام الماضي، وأتعاب 20,000 عن العام الحالي، والمحصل نقداً 17,000. الإيراد على أساس الاستحقاق = 20,000 لأنه اللي اتحقق السنة دي، والنقدي 17,000 بس.\nعملية جراحية بـ 60,000 ومدفوع 80,000، فيه 20,000 مقدمة. المصروف على أساس الاستحقاق = 60,000.\nمصروفات مسددة 1,000,000 ومصروفات مستحقة 2,000,000: المصروف على أساس الاستحقاق = 3,000,000.\nإيرادات محصلة 5,000,000 وآجلة 3,000,000: الإيراد = 8,000,000.\nصافي ربح قبل الضريبة 200,000 ومعدل الضريبة 20٪: الضريبة = 40,000 وصافي الربح بعد الضريبة = 160,000. وربحية السهم لو عدد الأسهم 1,000 = 160,000 ÷ 1,000 = 160 جنيه للسهم.\n\nالغلطة الشائعة: حساب المصروف = المسدد فقط ونسيان المستحق، أو الإيراد = المحصل فقط. غلطة تانية: ضرب الضريبة على الربح بعد خصمها، يعني على 160,000 بدل 200,000. غلطة ثالثة: جمع المصروف المقدم على مصروف الفترة بدل استبعاده.", "صفحة ٥: ملاحظات وتوضيح للاختيارات بالأرقام، وفيها جدول الإجابات النموذجية.", "صفحة ٦: نهاية التدريب على الجزء قبل الميدترم وبداية أسئلة صح أو خطأ للجزء بعد الميدترم.", "صفحة ٧: أسئلة صح أو خطأ على الجزء بعد الميدترم، وبتغطي نفس المفاهيم: الالتزامات وحقوق الملكية، والمتداول وغير المتداول، والتدفقات النقدية، ونسبة إنجاز العقد.", "صفحة ٨: الإجابات النموذجية لأسئلة صح أو خطأ، وأول أسئلة الاختيار من متعدد للجزء بعد الميدترم.", "قائمة التدفقات النقدية بتجاوب على سؤال واحد: النقد دخل وخرج إزاي خلال الفترة؟ وهي مش بديل لقائمة الدخل، لأن قائمة الدخل بتحسب الربح على أساس الاستحقاق، وممكن شركة تكون رابحة وفلوسها محبوسة في مخزون ومدينين.\n\nالأنشطة الثلاثة:\nالتشغيلية: كل حركة نقد من النشاط الأساسي، تحصيل من العملاء، دفع للموردين، المرتبات، الضرائب، والفوائد المدفوعة في العادة هنا.\nالاستثمارية: شراء أو بيع أصول طويلة الأجل زي أرض أو آلة أو مبنى، والاستثمارات، والإقراض للغير.\nالتمويلية: علاقة المنشأة بأصحاب التمويل، رأس مال جديد، قروض ورد قروض، وتوزيعات أرباح.\n\nالمصدر المستدام للسيولة هو التشغيلية، لأنها بتتكرر كل سنة من النشاط نفسه. التمويلية بتجيب فلوس بس بتزود الالتزام أو بتقلل حق المالك، والاستثمارية في العادة بتطلع نقد.\n\nمثال بأرقام: رصيد النقد أول الفترة 2 مليون جنيه. تشغيلية +7 مليون، استثمارية (3) مليون خروج، تمويلية +4 مليون. صافي التغير = 7 − 3 + 4 = 8 مليون. رصيد آخر الفترة = 2 + 8 = 10 مليون.\n\nالغلطة الشائعة: حط شراء أصل ثابت في الأنشطة التشغيلية لأنه دفع نقد عادي، والصح استثمارية. غلطة تانية: القول إن التمويلية أفضل مصدر للسيولة، والصح التشغيلية. غلطة ثالثة: حساب التغير من نشاط واحد أو نسيان رصيد أول الفترة في الرصيد النهائي.", "صفحة ١٠: مفتاح إجابات الاختيار من متعدد وملاحظات على الاختيارات.", "صفحة ١١: ملاحظات فيها جداول توضيحية لحساب التدفقات النقدية وربح عقد المقاولات سنة بسنة.", "في الشركات التجارية الربح بيتحسب على مرتين: مجمل الربح، وبعده صافي الربح.\n\nتكلفة البضاعة المتاحة للبيع = مخزون أول الفترة + صافي المشتريات. دي قيمة كل اللي كان متاح للبيع فعلاً خلال الفترة.\nتكلفة البضاعة المباعة = المتاح للبيع − مخزون آخر الفترة. اللي فضل في المخزن محصلوش بيع، فبيتخصم.\nمجمل الربح = صافي المبيعات − تكلفة البضاعة المباعة.\n\nليه الترتيب ده؟ لأن التكلفة بتتحرك مع البضاعة اللي اتباعت، مش مع البضاعة اللي اتقرر شراؤها. المخزون آخر الفترة لسه أصل، مش مصروف، فمينفعش يتحمل على الفترة.\n\nمثال بأرقام من المسألة: مخزون أول 100,000 + مشتريات 800,000 = متاح للبيع 900,000. مخزون آخر 500,000، يبقى تكلفة البضاعة المباعة = 900,000 − 500,000 = 400,000. صافي المبيعات 600,000، يبقى مجمل الربح = 600,000 − 400,000 = 200,000 جنيه، ونسبة مجمل الربح = 200,000 ÷ 600,000 = 33.3٪ تقريباً.\n\nنفس الخطوات بأرقام تانية: مخزون أول 200,000 + مشتريات 700,000 = 900,000، ناقص مخزون آخر 300,000 = تكلفة 600,000.\n\nالغلطة الشائعة: حساب مجمل الربح = المبيعات − المشتريات، وده بيهمل المخزون خالص. غلطة تانية: نسيان خصم مخزون آخر الفترة، فتطلع التكلفة أكبر والربح أقل. غلطة ثالثة: حساب النسبة على التكلفة بدل المبيعات، فتطلع 50٪ بدل 33.3٪.", "شركات المقاولات بتشتغل عقود بتمتد سنين، وقيمة العقد بتتوزع على الفترات على أساس نسبة الإنجاز.\n\nنسبة الإنجاز = التكاليف الفعلية المتراكمة ÷ إجمالي التكاليف المقدرة للعقد. التكاليف أفضل مقياس للتقدم، لأنها بتتحرك مع الشغل الفعلي.\nالإيراد المعترف به = قيمة العقد × نسبة الإنجاز.\nالربح المتراكم لحد دلوقتي = الإيراد المعترف به − التكاليف الفعلية المتراكمة، أو بنفس النتيجة: إجمالي الربح المقدر × نسبة الإنجاز.\nربح السنة = الربح المتراكم − الأرباح اللي اتعترف بيها في السنوات السابقة.\n\nليه الطريقة دي؟ لو استنينا التسليم النهائي، هيبقى فيه سنتين من غير إيراد وسنة واحدة فيها كل الربح، والقوائم تبقى مضللة. نسبة الإنجاز بتوزع الجهد على الفترات اللي اتعمل فيها.\n\nمثال بأرقام: قيمة العقد 100 مليون، التكاليف المقدرة 80 مليون، يبقى إجمالي الربح المقدر 20 مليون. السنة الأولى نسبة الإنجاز 10٪، ربحها = 20 × 10٪ = 2 مليون. السنة الثانية نسبة الإنجاز المتراكمة 40٪، الربح المتراكم = 8 مليون، وربح السنة الثانية = 8 − 2 = 6 مليون.\n\nمثال تاني بالتكاليف الفعلية: العقد 100 مليون، والتكاليف الفعلية على مدى العقد 85 مليون، والأرباح اللي اتعترف بيها في سنتين سابقتين 2 + 8 = 10 مليون. إجمالي الربح الفعلي = 100 − 85 = 15 مليون، وربح السنة الأخيرة = 15 − 10 = 5 مليون. ولو التكاليف الفعلية النهائية طلعت 105 مليون، النتيجة خسارة 5 مليون، والسنة الأخيرة تتحمل 5 + 10 = 15 مليون خسارة.\n\nالغلطة الشائعة: حساب ربح السنة = إجمالي الربح × نسبة الإنجاز من غير طرح الأرباح السابقة، فيتكرر نفس الربح كل سنة. غلطة تانية: حساب النسبة من المبيعات أو من مدة العقد بدل التكاليف. غلطة ثالثة: تجاهل التكاليف الفعلية النهائية، وهي اللي بتحكم على الربح الحقيقي."];
var QB=[[{"q": "حقوق الملكية تساوي الأصول ناقص الالتزامات.", "o": ["صح", "خطأ"], "a": 0, "e": "دي نفس المعادلة المحاسبية مقلوبة: الأصول = الالتزامات + حقوق الملكية، فالطرح بيطلع نصيب المالك."}, {"q": "القرض البنكي طويل الأجل يُعد من حقوق الملكية لأن سداده بعد أكتر من سنة.", "o": ["صح", "خطأ"], "a": 1, "e": "التصنيف بالمصدر مش بالمدة: فلوس الغير التزام، ولو السداد بعد عشر سنين."}, {"q": "منشأة أصولها 900,000 جنيه والتزاماتها 350,000 جنيه. حقوق الملكية تساوي:", "o": ["1,250,000 جنيه", "550,000 جنيه", "350,000 جنيه", "900,000 جنيه"], "a": 1, "e": "900,000 − 350,000 = 550,000 جنيه."}, {"q": "أي بند من دول التزام على المنشأة؟", "o": ["أرباح محتجزة", "رأس المال", "دائنون (موردون)", "شهرة المحل"], "a": 2, "e": "الدائنون فلوس الغير. رأس المال والأرباح المحتجزة حقوق ملكية، والشهرة أصل غير ملموس."}], [{"q": "المخزون أصل متداول.", "o": ["صح", "خطأ"], "a": 0, "e": "بيتحول لنقد خلال دورة التشغيل، فهو متداول."}, {"q": "الشهرة أصل ملموس.", "o": ["صح", "خطأ"], "a": 1, "e": "الشهرة غير ملموسة، ملهاش كيان مادي."}, {"q": "نقدية 50,000 + مخزون 150,000 + مدينون 100,000. إجمالي الأصول المتداولة يساوي:", "o": ["200,000 جنيه", "300,000 جنيه", "150,000 جنيه", "250,000 جنيه"], "a": 1, "e": "50,000 + 150,000 + 100,000 = 300,000 جنيه."}, {"q": "أصول متداولة 300,000 جنيه والتزامات متداولة 120,000 جنيه. رأس المال العامل يساوي:", "o": ["420,000 جنيه", "180,000 جنيه", "300,000 جنيه", "120,000 جنيه"], "a": 1, "e": "رأس المال العامل = المتداول − الالتزامات المتداولة = 300,000 − 120,000 = 180,000 جنيه."}], [{"q": "شراء آلة جديدة يظهر ضمن الأنشطة التشغيلية في قائمة التدفقات النقدية.", "o": ["صح", "خطأ"], "a": 1, "e": "شراء أصل طويل الأجل نشاط استثماري، مش تشغيلي."}, {"q": "صافي التغير في النقد يساوي مجموع صافي التدفقات من الأنشطة الثلاثة.", "o": ["صح", "خطأ"], "a": 0, "e": "تشغيلية + استثمارية + تمويلية = التغير، وبعدها نضيف رصيد أول الفترة."}, {"q": "رصيد النقد أول الفترة 2 مليون، تشغيلية +7 مليون، استثمارية (3) مليون، تمويلية +4 مليون. رصيد آخر الفترة يساوي:", "o": ["2 مليون جنيه", "8 مليون جنيه", "10 مليون جنيه", "14 مليون جنيه"], "a": 2, "e": "التغير = 7 − 3 + 4 = 8، والرصيد = 2 + 8 = 10 مليون جنيه."}, {"q": "أي بند من دول نشاط تمويلي؟", "o": ["تحصيل من عميل", "سداد قرض بنكي", "شراء أرض", "بيع آلة قديمة"], "a": 1, "e": "سداد القرض علاقة بأصحاب التمويل، أما التحصيل فتشغيلي وشراء الأرض وبيع الآلة استثماري."}], [{"q": "تكلفة البضاعة المباعة = مخزون أول المدة + المشتريات − مخزون آخر المدة.", "o": ["صح", "خطأ"], "a": 0, "e": "المتاح للبيع ناقص اللي فضل في المخزن."}, {"q": "مخزون أول 200,000 + مشتريات 700,000، ومخزون آخر 300,000. تكلفة البضاعة المباعة تساوي:", "o": ["900,000 جنيه", "600,000 جنيه", "300,000 جنيه", "1,200,000 جنيه"], "a": 1, "e": "المتاح 900,000 − مخزون آخر 300,000 = 600,000 جنيه."}, {"q": "صافي المبيعات 600,000 وتكلفة البضاعة المباعة 400,000. نسبة مجمل الربح تساوي:", "o": ["66.7٪", "50٪", "33.3٪", "40٪"], "a": 2, "e": "مجمل الربح 200,000 ÷ المبيعات 600,000 = 33.3٪."}, {"q": "مجمل الربح = صافي المبيعات − المشتريات.", "o": ["صح", "خطأ"], "a": 1, "e": "لازم نخصم تكلفة البضاعة المباعة، ودي بتشمل المخزون أول وآخر المدة."}], [{"q": "على أساس الاستحقاق، الإيراد يُعترف به عند التحصيل النقدي.", "o": ["صح", "خطأ"], "a": 1, "e": "الاعتراف عند تحقق الإيراد، والتحصيل مسألة توقيت مش أساس."}, {"q": "مصروفات مسددة 1,000,000 ومصروفات مستحقة 2,000,000. المصروف على أساس الاستحقاق يساوي:", "o": ["1,000,000 جنيه", "2,000,000 جنيه", "3,000,000 جنيه", "1,500,000 جنيه"], "a": 2, "e": "المسدد + المستحق = 3,000,000 جنيه، لأن المستحق مصروف الفترة ولو ما اتدفعش."}, {"q": "صافي الربح قبل الضريبة 200,000 ومعدل الضريبة 20٪. صافي الربح بعد الضريبة يساوي:", "o": ["200,000 جنيه", "180,000 جنيه", "160,000 جنيه", "40,000 جنيه"], "a": 2, "e": "الضريبة 40,000، والصافي 200,000 − 40,000 = 160,000 جنيه."}, {"q": "صافي الربح بعد الضريبة 160,000 وعدد الأسهم 1,000. ربحية السهم تساوي:", "o": ["1,600 جنيه", "160 جنيه", "16 جنيه", "1,000 جنيه"], "a": 1, "e": "160,000 ÷ 1,000 = 160 جنيه للسهم."}], [{"q": "نسبة الإنجاز = التكاليف الفعلية المتراكمة ÷ إجمالي التكاليف المقدرة للعقد.", "o": ["صح", "خطأ"], "a": 0, "e": "التكاليف أفضل مقياس للتقدم في العقد."}, {"q": "عقد قيمته 100 مليون وتكاليفه المقدرة 80 مليون، ونسبة الإنجاز المتراكمة 40٪، وأرباح اتعترف بيها السنة الأولى 2 مليون. ربح السنة الثانية يساوي:", "o": ["8 مليون جنيه", "6 مليون جنيه", "2 مليون جنيه", "20 مليون جنيه"], "a": 1, "e": "الربح المتراكم = 20 × 40٪ = 8، وناقص 2 = 6 مليون جنيه."}, {"q": "العقد 100 مليون والتكاليف الفعلية النهائية 85 مليون وأرباح معترف بها قبل كده 10 مليون. ربح السنة الأخيرة يساوي:", "o": ["15 مليون جنيه", "10 مليون جنيه", "5 مليون جنيه", "20 مليون جنيه"], "a": 2, "e": "إجمالي الربح الفعلي 100 − 85 = 15، وناقص 10 = 5 مليون جنيه."}, {"q": "ربح السنة = إجمالي الربح المقدر × نسبة الإنجاز، من غير أي طرح.", "o": ["صح", "خطأ"], "a": 1, "e": "لازم نطرح الأرباح المعترف بها في السنوات السابقة، وإلا الربح يتكرر كل سنة."}]];
function ppFinGo(){
 try{
  if(typeof PSUBJ==="undefined"||typeof PSEED==="undefined"||typeof PGTX==="undefined"||typeof PQ==="undefined")return;
  var i,found=-1;
  for(i=0;i<PSUBJ.length;i++){if(PSUBJ[i][0]===K){found=i;break}}
  if(found>=0){PSUBJ[found][1]="\ud83d\udcca";PSUBJ[found][2]=NM}
  else PSUBJ.push([K,"\ud83d\udcca",NM]);
  if(!PSEED[K])PSEED[K]={file:FL,pages:13,days:3,sessions:SESS.map(function(s){return {t:s.t,p:s.p,n:s.n,m:s.m}})};
  if(!PGTX[K])PGTX[K]=TX;
  if(!PQ[K])PQ[K]=QB;
 }catch(_){}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ppFinGo);else ppFinGo();
})();
