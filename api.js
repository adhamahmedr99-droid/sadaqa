(function(){
const C = window.ATAR_CONFIG || {};
const on = !!(C.supabaseUrl && C.anonKey);
const H = (tok, extra) => Object.assign({apikey:C.anonKey, Authorization:'Bearer '+(tok||C.anonKey), 'Content-Type':'application/json'}, extra||{});
const tokKey='atar_admin_session';
function session(){try{return JSON.parse(localStorage.getItem(tokKey)||'null')}catch(e){return null}}
async function refresh(){
  const s=session(); if(!s) return null;
  if(s.expires_at*1000 > Date.now()+60000) return s;
  const r=await fetch(C.supabaseUrl+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:H(),body:JSON.stringify({refresh_token:s.refresh_token})});
  if(!r.ok){localStorage.removeItem(tokKey);return null}
  const n=await r.json(); localStorage.setItem(tokKey,JSON.stringify(n)); return n;
}
async function req(path,{method='GET',body,auth=false,prefer}={}){
  let tok=null; if(auth){const s=await refresh(); if(!s) throw new Error('auth'); tok=s.access_token}
  const r=await fetch(C.supabaseUrl+'/rest/v1/'+path,{method,headers:H(tok,prefer?{Prefer:prefer}:{}),body:body?JSON.stringify(body):undefined});
  if(!r.ok) throw new Error((await r.text())||r.status);
  const t=await r.text(); return t?JSON.parse(t):null;
}
window.API={
  on,
  select:(t,q='')=>req(t+(q?'?'+q:'')),
  adminSelect:(t,q='')=>req(t+(q?'?'+q:''),{auth:true}),
  insert:(t,row)=>req(t,{method:'POST',body:row}),
  adminInsert:(t,row)=>req(t,{method:'POST',body:row,auth:true,prefer:'return=representation'}),
  adminUpdate:(t,filter,row)=>req(t+'?'+filter,{method:'PATCH',body:row,auth:true,prefer:'return=representation'}),
  adminDelete:(t,filter)=>req(t+'?'+filter,{method:'DELETE',auth:true}),
  adminUpsert:(t,row)=>req(t,{method:'POST',body:row,auth:true,prefer:'resolution=merge-duplicates'}),
  rpc:async(fn,args)=>{const s=await refresh(); if(!s) throw new Error('auth');
    const r=await fetch(C.supabaseUrl+'/rest/v1/rpc/'+fn,{method:'POST',headers:H(s.access_token),body:JSON.stringify(args||{})});
    if(!r.ok) throw new Error(await r.text()); return r.json()},
  async login(email,password){
    const r=await fetch(C.supabaseUrl+'/auth/v1/token?grant_type=password',{method:'POST',headers:H(),body:JSON.stringify({email,password})});
    if(!r.ok) throw new Error('bad'); const s=await r.json(); localStorage.setItem(tokKey,JSON.stringify(s)); return s},
  logout(){localStorage.removeItem(tokKey)},
  session,
  refresh,
  async upload(file,name){
    const s=await refresh(); if(!s) throw new Error('auth');
    const r=await fetch(C.supabaseUrl+'/storage/v1/object/photos/'+name,{method:'POST',headers:{apikey:C.anonKey,Authorization:'Bearer '+s.access_token,'Content-Type':file.type,'x-upsert':'true'},body:file});
    if(!r.ok) throw new Error(await r.text());
    return C.supabaseUrl+'/storage/v1/object/public/photos/'+name;
  }
};
})();
