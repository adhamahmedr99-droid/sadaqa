(function(){
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2600)};
const LS=localStorage;
let people=[],charities=[],quran=null;

/* ---------- local preview defaults (used only when Supabase is not configured) ---------- */
const PREVIEW_PEOPLE=[
 {id:'p1',name:'أ/محمد بداري',death_date:'',gender:'m',dua:'',photo_url:'p1.jpg'},
 {id:'p2',name:'بلال مرسي',death_date:'',gender:'m',dua:'',photo_url:'p2.jpg'},
 {id:'p3',name:'شوكت ايمن',death_date:'',gender:'m',dua:'',photo_url:'p3.jpg'}];
const CHARITY_DEFAULT=[
 {icon:'water',title:'سقيا الماء',description:'المساهمة في توفير ماء الشرب للمحتاجين، من أعظم الصدقات الجارية.',link:''},
 {icon:'food',title:'إطعام الطعام',description:'إطعام الجائع وتوفير الوجبات للأسر المحتاجة.',link:'https://www.egyptianfoodbank.com'},
 {icon:'edu',title:'دعم التعليم',description:'المساهمة في تعليم طالب علم، فيبقى أثره ما بقي علمه.',link:''},
 {icon:'care',title:'كفالة المحتاجين',description:'رعاية الأيتام والأسر المتعففة والمرضى.',link:'https://www.resala.org'},
 {icon:'mosque',title:'المساهمة في بناء المساجد',description:'«مَن بَنى مسجدًا لله بنى الله له بيتًا في الجنة».',link:''},
 {icon:'tree',title:'زراعة الأشجار',description:'غرسٌ ينتفع به الناس والطير والدواب، فيكون صدقة جارية.',link:''}];
const ICONS={
 water:'<path d="M32 6C22 20 14 29 14 40a18 18 0 0036 0C50 29 42 20 32 6z"/><path d="M24 42a8 8 0 008 8"/>',
 food:'<path d="M12 28h40a20 20 0 01-40 0z"/><path d="M20 20c0-5 5-5 5-10M32 20c0-5 5-5 5-10"/><path d="M18 54h28"/>',
 edu:'<path d="M6 24L32 12l26 12-26 12z"/><path d="M16 30v14c8 8 24 8 32 0V30"/><path d="M58 24v16"/>',
 care:'<path d="M32 54S8 40 8 24a12 12 0 0124-4 12 12 0 0124 4c0 16-24 30-24 30z"/>',
 mosque:'<path d="M12 56V34h40v22"/><path d="M18 34c0-12 14-12 14-24 0 12 14 12 14 24"/><path d="M8 56h48M32 4v6"/>',
 tree:'<path d="M32 58V30"/><path d="M32 40c-14 0-20-10-18-22 12 0 20 6 18 22z"/><path d="M32 34c12 0 18-8 16-20-10 0-16 6-16 20z"/>'};

/* ---------- analytics (own, privacy-light; no cookies) ---------- */
const DNT=navigator.doNotTrack==='1';
function vid(){let v=LS.getItem('atar_vid');if(!v){v=(crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2)+Date.now());LS.setItem('atar_vid',v);LS.setItem('atar_first',Date.now());}return v}
function sid(){let s=sessionStorage.getItem('atar_sid');if(!s){s=(crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2));sessionStorage.setItem('atar_sid',s)}return s}
const returning=!!LS.getItem('atar_first') && (Date.now()-Number(LS.getItem('atar_first'))>3600e3);
function track(event,label){
  if(!API.on||DNT||LS.getItem('atar_exclude')==='1') return;
  API.insert('events',{visitor_id:vid(),session_id:sid(),is_returning:returning,event,label:label||'',path:location.pathname}).catch(()=>{});
}

/* ---------- theme ---------- */
function setTheme(t){document.documentElement.dataset.theme=t;LS.setItem('atar_theme',t);$('#themeBtn').textContent=t==='dark'?'☀':'☾';$('meta[name=theme-color]').content=t==='dark'?'#1d231f':'#F5F0E7'}
setTheme(LS.getItem('atar_theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
$('#themeBtn').onclick=()=>{setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');track('theme_toggle')};

/* ---------- reveal + parallax ---------- */
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
function observe(){$$('.reveal:not(.in)').forEach(el=>io.observe(el))}
if(!reduce){addEventListener('scroll',()=>{const y=Math.min(scrollY,600);$('#heroBg').style.transform='translateY('+y*0.12+'px)'},{passive:true})}
const secIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){track('view_section',e.target.id);secIO.unobserve(e.target)}}),{threshold:.3});
$$('section.block').forEach(s=>secIO.observe(s));

/* ---------- data ---------- */
async function load(){
  if(API.on){
    try{
      const [s,p,c]=await Promise.all([API.select('site_settings','select=key,value'),API.select('people','select=*&order=position.asc,created_at.asc'),API.select('charities','select=*&order=position.asc')]);
      s.forEach(r=>{if(r.value){const el=$(`[data-s="${r.key}"]`);if(el)el.textContent=r.value}});
      people=p;charities=c;
    }catch(e){console.error(e);people=[];charities=CHARITY_DEFAULT;toast('تعذّر تحميل البيانات')}
  }else{people=PREVIEW_PEOPLE;charities=CHARITY_DEFAULT}
  renderPeople();renderCharity();renderDuaTabs();renderWalls();observe();
}
const duaFor=p=>p.dua&&p.dua.trim()?p.dua:DUAS.shortFor(p.gender);

/* ---------- people ---------- */
function renderPeople(){
  const g=$('#peopleGrid');
  if(!people.length){g.innerHTML='<div class="empty" style="grid-column:1/-1">لم تُضَف بيانات أصحاب الذكرى بعد. يُضيفها المسؤول من لوحة التحكم.</div>';return}
  g.innerHTML=people.map((p,i)=>`<article class="pcard reveal${i===0?' eldest':''}" data-id="${esc(p.id)}">
    <button class="frame" data-photo="${esc(p.id)}" aria-label="عرض صورة ${esc(p.name)}">${p.photo_url?`<img loading="lazy" src="${esc(p.photo_url)}" alt="صورة ${esc(p.name)}">`:'<span class="ph">✦</span>'}</button>
    <h3 class="pname"><button class="namebtn" data-more="${esc(p.id)}" aria-label="قسم ${esc(p.name)}">${esc(p.name)||'—'}</button></h3>
    <div class="pdate">${p.death_date?'تُوفي في '+esc(p.death_date):''}</div>
    <div class="pdua">${esc(duaFor(p))}</div>
    <button class="btn primary" data-dua="${esc(p.id)}">ادعُ له</button>
    </article>`).join('');
}
function pr(id){return people.find(p=>String(p.id)===String(id))}
function openLightbox(p){
  $('#lbInner').innerHTML=`${p.photo_url?`<img src="${esc(p.photo_url)}" alt="صورة ${esc(p.name)}">`:''}<h3>${esc(p.name)}</h3>${p.death_date?`<div class="note">تُوفي في ${esc(p.death_date)}</div>`:''}<p>${esc(duaFor(p))}</p>`;
  $('#lightbox').classList.add('open');track('photo_open',p.name);$('#lightbox .close').focus();
}
function showPanel(p){
  $$('.pcard').forEach(c=>c.classList.toggle('active',c.dataset.id==p.id));
  const d=DUAS.deceased(p.gender).map(x=>`<div class="dua-text">${esc(x.t)}<div class="s note">${esc(x.s)}</div></div>`).join('');
  const mem=memories.filter(m=>m.person_id==p.id).map(m=>`<div class="book mem"><div class="page"><div>${esc(m.body)}</div>${m.author?`<div class="who">— ${esc(m.author)}</div>`:''}</div></div>`).join('');
  $('#personPanel').innerHTML=`<div class="panel"><h3>${esc(p.name)}</h3>${p.death_date?`<div class="note">تُوفي في ${esc(p.death_date)}</div>`:''}${d}
   <div class="btns" style="justify-content:flex-start"><button class="btn primary" data-dua="${esc(p.id)}">ادعُ له</button><button class="btn" data-mem="${esc(p.id)}">اكتب ذكرى عنه</button></div>
   ${mem?`<h3 style="font-size:1.4rem;margin:24px 0 10px">ذكريات عنه</h3><div class="mem-grid">${mem}</div>`:''}</div>`;
  $('#personPanel').scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'});track('person_panel',p.name);
}

/* ---------- dialogs ---------- */
function openDialog(html){$('#dlgInner').innerHTML=html;$('#dialog').classList.add('open');const f=$('#dlgInner input,#dlgInner textarea');if(f)f.focus()}
function closeAll(){$$('.lightbox,.dialog').forEach(d=>d.classList.remove('open'))}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-close],[data-photo],[data-dua],[data-more],[data-mem],[data-ev]');
  if(e.target.classList.contains('lightbox')||e.target.classList.contains('dialog'))return closeAll();
  if(!t)return;
  if(t.hasAttribute('data-close'))closeAll();
  else if(t.dataset.photo)openLightbox(pr(t.dataset.photo));
  else if(t.dataset.more)showPanel(pr(t.dataset.more));
  else if(t.dataset.dua)submitDialog('dua',t.dataset.dua);
  else if(t.dataset.mem)submitDialog('memory',t.dataset.mem);
  else if(t.dataset.ev)track(t.dataset.ev);
});
addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
$('#writeDua').onclick=()=>submitDialog('dua','');
$('#writeMem').onclick=()=>submitDialog('memory','');
function submitDialog(kind,pid){
  const p=pid?pr(pid):null,isDua=kind==='dua';
  let pre='';
  if(isDua&&p)pre=`<div class="dua-text" style="font-family:var(--serif);font-size:1.3rem;line-height:2">${esc(DUAS.deceased(p.gender)[0].t)}</div><p class="note">يمكنك قراءة هذا الدعاء، أو كتابة دعاء بكلماتك أدناه.</p>`;
  if(!API.on){openDialog(`<h3>${isDua?'ادعُ له':'اكتب ذكرى'}</h3>${pre}<p class="note err">الإرسال غير مفعّل بعد: لم يُربط الموقع بقاعدة بيانات. سيعمل بعد إعداد Supabase (راجع ملف README).</p>`);if(p)track('dua_open',p.name);return}
  const opts='<option value="">عام (للجميع)</option>'+people.map(x=>`<option value="${esc(x.id)}"${p&&x.id==p.id?' selected':''}>${esc(x.name)}</option>`).join('');
  openDialog(`<h3>${isDua?'اكتب دعاءً':'اكتب ذكرى'}</h3>${pre}
  <form id="subForm" novalidate><label for="sfWho">لمن؟</label><select id="sfWho">${opts}</select>
  <label for="sfName">اسمك (اختياري)</label><input id="sfName" maxlength="60" autocomplete="off">
  <label for="sfBody">${isDua?'الدعاء':'الذكرى أو الكلمة الطيبة'}</label><textarea id="sfBody" maxlength="1000" required></textarea>
  <input class="hp" id="sfHp" tabindex="-1" autocomplete="off" aria-hidden="true">
  <p class="note">لن يظهر ما تكتبه إلا بعد مراجعته والموافقة عليه.</p>
  <div class="btns" style="justify-content:flex-start"><button class="btn primary" type="submit">إرسال</button></div><p id="sfMsg" class="note" role="status"></p></form>`);
  const opened=Date.now();
  $('#subForm').onsubmit=async ev=>{
    ev.preventDefault();const msg=$('#sfMsg'),body=$('#sfBody').value.trim();
    if($('#sfHp').value)return;                       // honeypot
    if(Date.now()-opened<3000){msg.className='note err';msg.textContent='من فضلك أعد المحاولة بعد لحظات.';return}
    if(body.length<3){msg.className='note err';msg.textContent='النص قصير جدًا.';return}
    const last=Number(LS.getItem('atar_last_sub')||0);
    if(Date.now()-last<30000){msg.className='note err';msg.textContent='انتظر قليلًا قبل إرسال رسالة أخرى.';return}
    try{await API.insert('submissions',{kind,person_id:$('#sfWho').value||null,author:$('#sfName').value.trim().slice(0,60),body,status:'pending'});
      LS.setItem('atar_last_sub',Date.now());track('submit_'+kind);msg.className='note ok';msg.textContent='تم الإرسال. جزاك الله خيرًا، وسيظهر بعد المراجعة.';$('#subForm button[type=submit]').disabled=true;
    }catch(er){msg.className='note err';msg.textContent='تعذّر الإرسال، حاول لاحقًا.'}
  };
  if(p)track('dua_open',p.name);
}

/* ---------- approved submissions ---------- */
let memories=[],duasWall=[];
async function renderWalls(){
  if(API.on){try{const r=await API.select('submissions','select=*&status=eq.approved&order=created_at.desc&limit=200');memories=r.filter(x=>x.kind==='memory');duasWall=r.filter(x=>x.kind==='dua')}catch(e){}}
  const card=m=>`<div class="book mem reveal"><div class="page"><div>${esc(m.body)}</div>${m.author?`<div class="who">— ${esc(m.author)}</div>`:''}</div></div>`;
  $('#memGrid').innerHTML=memories.length?memories.map(card).join(''):'<div class="empty" style="column-span:all">لا توجد ذكريات منشورة بعد. كن أول من يكتب.</div>';
  $('#duaWall').innerHTML=duasWall.length?duasWall.map(card).join(''):'<div class="empty" style="column-span:all">لا توجد أدعية منشورة بعد.</div>';
  observe();
}

/* ---------- Quran ---------- */
let cur=1,qSize=Number(LS.getItem('atar_qsize')||30);
async function getQuran(){if(!quran){quran=await (await fetch('quran.json')).json()}return quran}
function ayahText(ref){ // "2:255" or "112:1-4"
  const [s,a]=ref.split(':'),[from,to]=a.split('-').map(Number),sur=quran[s-1];
  return sur.a.slice(from-1,(to||from)).join(' ')}
async function initQuran(){
  await getQuran();renderQList('');
  $('#qSearch').oninput=e=>renderQList(e.target.value.trim());
  $('#qPlus').onclick=()=>{qSize=Math.min(56,qSize+3);LS.setItem('atar_qsize',qSize);applySize()};
  $('#qMinus').onclick=()=>{qSize=Math.max(20,qSize-3);LS.setItem('atar_qsize',qSize);applySize()};
  $('#qNight').onclick=e=>{const b=e.currentTarget,on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);setTheme(on?'dark':'light')};
  $('#qPrev').onclick=()=>openSurah(cur>1?cur-1:114);$('#qNext').onclick=()=>openSurah(cur<114?cur+1:1);
  $('#qAudio').addEventListener('ended',()=>{if(cur<114)openSurah(cur+1,true)});
  openSurah(1,false,true);
}
const norm=s=>s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
function renderQList(q){
  const nq=norm(q);
  const L=quran.filter(s=>!q||String(s.n)===q||norm(s.name).includes(nq)||s.en.toLowerCase().includes(q.toLowerCase()));
  $('#qList').innerHTML=L.length?L.map(s=>`<button class="q-item" data-n="${s.n}" aria-current="${s.n===cur}"><span class="n">${s.n}</span><span>${esc(s.name.replace(/^سُورَةُ\s*/,''))}<small>${s.a.length} آية · ${s.type==='Meccan'?'مكية':'مدنية'}</small></span></button>`).join(''):'<div class="empty">لا توجد نتيجة.</div>';
  $$('.q-item').forEach(b=>b.onclick=()=>openSurah(Number(b.dataset.n)));
}
function applySize(){const a=$('.ayat');if(a)a.style.fontSize=qSize+'px'}
function openSurah(n,autoplay,silent){
  cur=n;const s=quran[n-1];
  $('#qRead').innerHTML=`<div class="q-title">${esc(s.name)}</div>${n!==1&&n!==9?'<div class="bsm" style="font-size:'+(qSize)+'px">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>':''}<div class="ayat" style="font-size:${qSize}px">${s.a.map((t,i)=>esc(t)+'<span class="num">'+(i+1).toLocaleString('ar-EG')+'</span>').join(' ')}</div>`;
  $('#qRead').scrollTop=0;
  $$('.q-item').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.n)===n));
  const au=$('#qAudio');au.src='https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/'+n+'.mp3';
  if(autoplay)au.play().catch(()=>{});
  if(!silent)track('quran_open','surah '+n);
}

/* ---------- duas & adhkar ---------- */
const TABS=[['deceased','للمتوفين'],['quran','من القرآن'],['morning','أذكار الصباح'],['evening','أذكار المساء'],['istighfar','الاستغفار']];
let tab='deceased';
function renderDuaTabs(){
  $('#duaTabs').innerHTML=TABS.map(([k,l])=>`<button class="tab" role="tab" data-tab="${k}" aria-selected="${k===tab}">${l}</button>`).join('');
  $$('#duaTabs .tab').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderDuaTabs();track('dua_tab',tab)});
  renderDuaList();
}
async function renderDuaList(){
  await getQuran();let items;
  if(tab==='deceased')items=[...DUAS.deceased('m').map(x=>({t:x.t,s:x.s+' (للمذكر)'})),...DUAS.deceased('f').map(x=>({t:x.t,s:x.s+' (للمؤنثة)'})),...DUAS.general];
  else if(tab==='quran')items=DUAS.quranRefs.map(r=>({t:ayahText(r),s:quran[r.split(':')[0]-1].name+' · آية '+r.split(':')[1]}));
  else items=DUAS[tab].map(x=>x.ref?{t:ayahText(x.ref),s:x.s+' · '+quran[x.ref.split(':')[0]-1].name}:x);
  $('#duaList').innerHTML=items.map(x=>`<div class="dua-item"><div class="t">${esc(x.t)}</div><div class="s">${esc(x.s)}</div></div>`).join('');
}

/* ---------- charity ---------- */
function renderCharity(){
  $('#charityGrid').innerHTML=charities.map(c=>`<article class="ccard reveal"><svg viewBox="0 0 64 64" fill="none" stroke="#B69A65" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[c.icon]||ICONS.care}</svg><h3>${esc(c.title)}</h3><p>${esc(c.description)}</p>${c.link?`<a class="btn" href="${esc(c.link)}" target="_blank" rel="noopener noreferrer" data-ev="charity_link">زيارة الجهة الخيرية</a>`:''}</article>`).join('');
}

/* ---------- share ---------- */
$('#shareBtn').onclick=async()=>{const d={title:'أثر طيّب',text:'تبقى الآثار وإن غاب أصحابها. ادعُ لهم وشارك في الخير.',url:location.href.split('#')[0]};track('share');
  if(navigator.share){try{await navigator.share(d)}catch(e){}}else{await copy(d.url)}};
$('#copyBtn').onclick=()=>copy(location.href.split('#')[0]);
async function copy(u){try{await navigator.clipboard.writeText(u);toast('تم نسخ الرابط')}catch(e){prompt('انسخ الرابط',u)}}

load();initQuran();track('pageview');
})();
