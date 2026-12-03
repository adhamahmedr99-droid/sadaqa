(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=$('#app');
const SET=[['site_name','اسم الموقع'],['tagline','الشعار (العبارة تحت العنوان)'],['hero_verse','الآية في الواجهة'],['hero_text','نص الواجهة الرئيسي'],['footer_text','نص التذييل']];
const ICONS=[['water','سقيا الماء'],['food','إطعام'],['edu','تعليم'],['care','كفالة'],['mosque','مساجد'],['tree','أشجار']];
const msg=(t,ok)=>{const m=$('#flash');if(m){m.className='note '+(ok?'ok':'err');m.textContent=t;setTimeout(()=>m.textContent='',3500)}};
let tab='stats';

if(!API.on){app.innerHTML='<div class="box"><b>لوحة التحكم غير مفعّلة بعد.</b><p class="note err">الموقع غير مربوط بقاعدة بيانات. افتح config.js وضع رابط مشروع Supabase والمفتاح العام، ونفّذ ملف supabase/schema.sql (التفاصيل في README).</p></div>';return}
start();
async function start(){
  const s=API.session();
  if(!s)return login();
  try{await API.adminSelect('admins','select=email')}catch(e){API.logout();return login('هذا الحساب ليس مسؤولًا أو انتهت الجلسة.')}
  localStorage.setItem('atar_exclude','1');   // your own visits are excluded from statistics
  shell();
}
function login(err){
  app.innerHTML=`<form class="box" id="lf"><h3>تسجيل الدخول</h3><label for="e">البريد الإلكتروني</label><input id="e" type="email" required autocomplete="username"><label for="p">كلمة المرور</label><input id="p" type="password" required autocomplete="current-password"><div class="btns" style="justify-content:flex-start;margin-top:14px"><button class="btn primary">دخول</button></div><p class="note err" id="le">${esc(err||'')}</p></form>`;
  $('#lf').onsubmit=async ev=>{ev.preventDefault();try{await API.login($('#e').value.trim(),$('#p').value);start()}catch(e){$('#le').textContent='بيانات الدخول غير صحيحة.'}};
}
function shell(){
  const T=[['stats','الإحصائيات'],['texts','النصوص'],['people','أصحاب الذكرى'],['charity','أبواب الخير'],['duas','الأدعية المرسلة'],['mems','الذكريات']];
  app.innerHTML=`<div class="tabs">${T.map(([k,l])=>`<button class="tab" data-t="${k}" aria-selected="${k===tab}">${l}</button>`).join('')}<button class="tab" id="out">خروج</button></div><p id="flash" class="note" role="status"></p><div id="view"></div>`;
  $$('.tab[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;shell()});
  $('#out').onclick=()=>{API.logout();location.reload()};
  ({stats,texts,people,charity,duas:()=>subs('dua'),mems:()=>subs('memory')})[tab]();
}
async function stats(days=30){
  const v=$('#view');v.innerHTML='جارٍ التحميل…';
  try{const d=await API.rpc('admin_stats',{days});
  const mx=Math.max(1,...d.daily.map(x=>x.views));
  v.innerHTML=`<div class="box"><div class="row"><label style="flex:0 0 auto">الفترة:</label><select id="dd" style="flex:0 0 160px">${[7,30,90].map(n=>`<option value="${n}"${n==days?' selected':''}>آخر ${n} يوم</option>`).join('')}</select></div></div>
  <div class="row"><div class="stat"><b>${d.unique_visitors}</b>الزوار الفريدون (تقريبًا)</div><div class="stat"><b>${d.visits}</b>الزيارات (الجلسات)</div><div class="stat"><b>${d.pageviews}</b>مشاهدات الصفحات</div><div class="stat"><b>${d.returning_visitors}</b>الزوار العائدون</div></div>
  <p class="note">الأرقام تقريبية: الشخص قد يستخدم أكثر من جهاز أو يمسح بيانات المتصفح. زياراتك أنت مستبعدة من هذا المتصفح بعد تسجيل الدخول، ومن يفعّل «عدم التتبع» لا يُحتسب.</p>
  <div class="box"><h3>المشاهدات اليومية</h3>${d.daily.length?d.daily.map(x=>`<div class="row" style="flex-wrap:nowrap"><span style="flex:0 0 96px">${x.d}</span><div class="bar" style="width:${x.views/mx*100}%;flex:none"></div><span style="flex:0 0 auto">${x.views} (${x.visitors} زائر)</span></div>`).join(''):'<div class="empty">لا توجد بيانات بعد.</div>'}</div>
  <div class="box"><h3>التفاعلات</h3>${d.actions.length?`<table>${d.actions.map(x=>`<tr><td>${esc(x.event)}</td><td>${esc(x.label)}</td><td>${x.c}</td></tr>`).join('')}</table>`:'<div class="empty">لا توجد تفاعلات بعد.</div>'}</div>`;
  $('#dd').onchange=e=>stats(Number(e.target.value));
  }catch(e){v.innerHTML='<div class="empty err">تعذّر تحميل الإحصائيات.</div>'}
}
async function texts(){
  const rows=await API.adminSelect('site_settings','select=key,value');const m=Object.fromEntries(rows.map(r=>[r.key,r.value]));
  $('#view').innerHTML=`<form class="box" id="tf"><p class="note">اترك الخانة فارغة لاستخدام النص الافتراضي.</p>${SET.map(([k,l])=>`<label for="s_${k}">${l}</label><textarea id="s_${k}" style="min-height:70px">${esc(m[k]||'')}</textarea>`).join('')}<div class="btns" style="justify-content:flex-start;margin-top:14px"><button class="btn primary">حفظ</button></div></form>`;
  $('#tf').onsubmit=async ev=>{ev.preventDefault();try{await API.adminUpsert('site_settings',SET.map(([k])=>({key:k,value:$('#s_'+k).value.trim(),updated_at:new Date().toISOString()})));msg('تم الحفظ',1)}catch(e){msg('تعذّر الحفظ')}};
}
async function resize(file){ // compress photos before upload: max 1200px, JPEG 0.85
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(file)});
  const k=Math.min(1,1200/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(b=>r(b),'image/jpeg',.85));
}
async function people(){
  const rows=await API.adminSelect('people','select=*&order=position.asc,created_at.asc');
  $('#view').innerHTML=rows.map(p=>`<form class="box pf" data-id="${p.id}"><div class="row" style="flex-wrap:nowrap;align-items:flex-start">${p.photo_url?`<img class="thumb" src="${esc(p.photo_url)}" alt="">`:'<div class="thumb"></div>'}<div style="flex:1"><label>الاسم</label><input name="name" value="${esc(p.name)}"><div class="row"><div><label>تاريخ الوفاة (نص حر)</label><input name="death_date" value="${esc(p.death_date)}"></div><div><label>النوع (لصيغة الدعاء)</label><select name="gender"><option value="m"${p.gender==='m'?' selected':''}>ذكر</option><option value="f"${p.gender==='f'?' selected':''}>أنثى</option></select></div><div><label>الترتيب</label><input name="position" type="number" value="${p.position}"></div></div></div></div>
  <label>الدعاء الخاص (اتركه فارغًا للدعاء الافتراضي)</label><textarea name="dua">${esc(p.dua)}</textarea><label>تغيير الصورة</label><input type="file" name="photo" accept="image/*">
  <div class="btns" style="justify-content:flex-start;margin-top:12px"><button class="btn primary">حفظ</button></div></form>`).join('')||'<div class="empty">لا يوجد أشخاص بعد.</div>';
  $('#view').insertAdjacentHTML('beforeend','<div class="box"><button class="btn" id="addP">إضافة شخص</button></div>');
  $('#addP').onclick=async()=>{await API.adminInsert('people',{name:'اسم جديد',position:rows.length+1});people()};
  $$('.pf').forEach(f=>f.onsubmit=async ev=>{ev.preventDefault();const id=f.dataset.id,fd=new FormData(f);
    try{const row={name:fd.get('name').trim(),death_date:fd.get('death_date').trim(),gender:fd.get('gender'),position:Number(fd.get('position')||0),dua:fd.get('dua').trim()};
      const file=fd.get('photo');if(file&&file.size){const b=await resize(file);row.photo_url=await API.upload(b,'p-'+id+'-'+Date.now()+'.jpg')}
      await API.adminUpdate('people','id=eq.'+id,row);msg('تم الحفظ',1);people()}catch(e){msg('تعذّر الحفظ')}});
}
async function charity(){
  const rows=await API.adminSelect('charities','select=*&order=position.asc');
  $('#view').innerHTML=rows.map(c=>`<form class="box cf" data-id="${c.id}"><div class="row"><div><label>العنوان</label><input name="title" value="${esc(c.title)}"></div><div><label>الأيقونة</label><select name="icon">${ICONS.map(([k,l])=>`<option value="${k}"${c.icon===k?' selected':''}>${l}</option>`).join('')}</select></div><div><label>الترتيب</label><input name="position" type="number" value="${c.position}"></div></div>
  <label>الوصف</label><textarea name="description" style="min-height:70px">${esc(c.description)}</textarea><label>رابط الجهة الخيرية (https://…)</label><input name="link" dir="ltr" value="${esc(c.link)}">
  <div class="btns" style="justify-content:flex-start;margin-top:12px"><button class="btn primary">حفظ</button><button class="btn" type="button" data-del>حذف</button></div></form>`).join('')+'<div class="box"><button class="btn" id="addC">إضافة باب خير</button></div>';
  $('#addC').onclick=async()=>{await API.adminInsert('charities',{title:'باب خير جديد',position:rows.length+1});charity()};
  $$('.cf').forEach(f=>{const id=f.dataset.id;
    f.onsubmit=async ev=>{ev.preventDefault();const fd=new FormData(f);let link=fd.get('link').trim();
      if(link&&!/^https:\/\//i.test(link)){return msg('الرابط يجب أن يبدأ بـ https://')}
      try{await API.adminUpdate('charities','id=eq.'+id,{title:fd.get('title').trim(),icon:fd.get('icon'),position:Number(fd.get('position')||0),description:fd.get('description').trim(),link});msg('تم الحفظ',1)}catch(e){msg('تعذّر الحفظ')}};
    $('[data-del]',f).onclick=async()=>{if(confirm('حذف هذا الباب؟')){await API.adminDelete('charities','id=eq.'+id);charity()}}});
}
async function subs(kind){
  const [rows,pp]=await Promise.all([API.adminSelect('submissions','select=*&kind=eq.'+kind+'&order=created_at.desc&limit=200'),API.adminSelect('people','select=id,name')]);
  const nm=Object.fromEntries(pp.map(p=>[p.id,p.name]));
  const st={pending:'بانتظار المراجعة',approved:'منشور',rejected:'مرفوض'};
  $('#view').innerHTML=rows.map(r=>`<div class="box" data-id="${r.id}"><div class="note">${new Date(r.created_at).toLocaleString('ar-EG')} · ${esc(r.author||'بدون اسم')} · ${r.person_id?esc(nm[r.person_id]||''):'عام'} · <b>${st[r.status]}</b></div><p style="white-space:pre-wrap;margin:8px 0">${esc(r.body)}</p><div class="btns" style="justify-content:flex-start"><button class="btn primary" data-s="approved">قبول</button><button class="btn" data-s="rejected">رفض</button><button class="btn" data-s="del">حذف</button></div></div>`).join('')||'<div class="empty">لا توجد رسائل.</div>';
  $$('[data-s]').forEach(b=>b.onclick=async()=>{const id=b.closest('.box').dataset.id;
    try{if(b.dataset.s==='del'){if(!confirm('حذف نهائي؟'))return;await API.adminDelete('submissions','id=eq.'+id)}else await API.adminUpdate('submissions','id=eq.'+id,{status:b.dataset.s});subs(kind)}catch(e){msg('تعذّر التنفيذ')}});
}
})();
