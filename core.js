/* core.js — utilidades, API Supabase (REST puro, sem biblioteca), Pix, cronograma da noiva, .ics e push */
(()=>{'use strict';
const MK=window.MK={};
const CFG=window.MAKE_CFG||{url:'https://xahzkvfpzfyjhtsrecdr.supabase.co',key:'sb_publishable_qjb_K28k-nYSEwNUo0MHdQ_YOo2Yhz1'};
MK.configured=!/__SUPABASE/.test(CFG.url+CFG.key);

/* ---------- utilidades ---------- */
const pad=n=>String(n).padStart(2,'0');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>'R$ '+(+n||0).toLocaleString('pt-BR',{minimumFractionDigits:(+n||0)%1?2:0,maximumFractionDigits:2});
const digits=s=>String(s||'').replace(/\D/g,'');
const fmtPhone=p=>{let d=digits(p);if(d.startsWith('55')&&d.length>=12)d=d.slice(2);if(d.length===11)return`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;if(d.length===10)return`(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;return d};
const first=n=>String(n||'').trim().split(/\s+/)[0]||'cliente';
const parsePrice=v=>{v=String(v||'').trim();if(!v)return 0;const n=v.includes(',')?parseFloat(v.replace(/\./g,'').replace(',','.')):parseFloat(v);return isFinite(n)&&n>0?n:0};
const hhmm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const dayKey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const mkDate=(ds,ts)=>{const [y,m,d]=ds.split('-').map(Number);const [h,mi]=(ts||'00:00').split(':').map(Number);return new Date(y,m-1,d,h,mi)};
const fmtMin=x=>{x=((Math.round(x)%1440)+1440)%1440;return pad(Math.floor(x/60))+':'+pad(x%60)};
const toMin=t=>{const [h,m]=String(t||'0:0').split(':').map(Number);return (h||0)*60+(m||0)};
const WD=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
MK.u={pad,esc,brl,digits,fmtPhone,first,parsePrice,hhmm,dayKey,mkDate,fmtMin,toMin,WD,MESES,uuid};

/* ---------- sessão e HTTP ---------- */
const SKEY='make-session-v1';
let ses=null;
try{ses=JSON.parse(localStorage.getItem(SKEY)||'null')}catch(e){}
const setSes=s=>{
  if(s&&s.access_token){
    ses={access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at||Math.floor(Date.now()/1000)+(s.expires_in||3600),user:s.user?{id:s.user.id,email:s.user.email}:(ses&&ses.user)};
    try{localStorage.setItem(SKEY,JSON.stringify(ses))}catch(e){}
  }else{ses=null;try{localStorage.removeItem(SKEY)}catch(e){}}
};
MK.session=()=>ses;
let refreshing=null;
const refresh=()=>refreshing||(refreshing=(async()=>{
  if(!ses)throw Object.assign(new Error('Sem sessão'),{status:401});
  const r=await fetch(CFG.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:CFG.key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:ses.refresh_token})});
  if(!r.ok){setSes(null);throw Object.assign(new Error('Sessão expirada'),{status:401})}
  setSes(await r.json());
})().finally(()=>{refreshing=null}));
const ensureFresh=async()=>{if(ses&&ses.expires_at*1000-Date.now()<60000)await refresh()};
async function http(path,{method='GET',body,headers={},auth=true,_retry}={}){
  if(!MK.configured)throw new Error('App ainda não configurado');
  const h={apikey:CFG.key,'Content-Type':'application/json',...headers};
  if(auth&&ses){await ensureFresh();h.Authorization='Bearer '+ses.access_token}else h.Authorization='Bearer '+CFG.key;
  let r;
  try{r=await fetch(CFG.url+path,{method,headers:h,body:body==null?undefined:JSON.stringify(body)})}
  catch(e){throw Object.assign(new Error('Sem conexão'),{offline:true})}
  const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(e){data=txt}
  if(r.status===401&&auth&&ses&&!_retry){try{await refresh()}catch(e){throw e}return http(path,{method,body,headers,auth,_retry:true})}
  if(!r.ok){
    const msg=(data&&(data.msg||data.message||data.error_description||data.error))||('Erro '+r.status);
    throw Object.assign(new Error(msg),{status:r.status,data});
  }
  return data;
}
MK.http=http;
/* foto do caderninho: ligar só depois de publicar a função ler-caderno e guardar a chave da API no Supabase */
MK.foto=!!CFG.foto;

/* ---------- autenticação ---------- */
const AUTH_ERR={
  'Invalid login credentials':'E-mail ou senha incorretos.',
  'Email not confirmed':'Confirme seu e-mail primeiro (veja a caixa de entrada e o Spam).',
  'User already registered':'Esse e-mail já tem conta. Toque em Entrar.',
  'Password should be at least 6 characters':'A senha precisa ter pelo menos 6 caracteres.',
  'Error sending confirmation email':'Não consegui enviar o e-mail de confirmação. Tente de novo em alguns minutos.'
};
const authMsg=e=>e.offline?'Sem conexão com a internet.':(AUTH_ERR[e.message]
  ||(/rate limit/i.test(e.message)?'Muitas tentativas. Espere um minutinho.'
  :/you can only request this after/i.test(e.message)?'Espere um minutinho antes de pedir outro e-mail.'
  :/not authorized/i.test(e.message)?'Não consegui enviar e-mail para esse endereço. Fale com o desenvolvedor.'
  :e.message));
MK.authMsg=authMsg;
MK.signIn=async(email,password)=>{setSes(await http('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password},auth:false}));return ses};
MK.appURL=()=>location.origin+location.pathname.replace(/index\.html$/,'');
const volta=()=>'?redirect_to='+encodeURIComponent(MK.appURL()); // para onde o link do e-mail traz a pessoa
MK.signUp=async(email,password,data)=>{
  const r=await http('/auth/v1/signup'+volta(),{method:'POST',body:{email,password,...(data&&Object.keys(data).length?{data}:{})},auth:false});
  if(r&&r.access_token){setSes(r);return{session:ses}}
  return{needsConfirm:true};
};
MK.resend=email=>http('/auth/v1/resend'+volta(),{method:'POST',body:{type:'signup',email},auth:false});
MK.recover=email=>http('/auth/v1/recover'+volta(),{method:'POST',body:{email},auth:false});
MK.setPassword=async pw=>http('/auth/v1/user',{method:'PUT',body:{password:pw}});
MK.signOut=async()=>{try{if(ses)await http('/auth/v1/logout',{method:'POST'})}catch(e){}setSes(null)};
/* links dos e-mails (confirmar conta, nova senha) voltam como #access_token=...&type=... ou #error=... */
MK.adoptLink=()=>{
  const h=new URLSearchParams(location.hash.replace(/^#/,''));
  const limpa=()=>history.replaceState(null,'',location.pathname+location.search);
  if(h.get('error')||h.get('error_code')){limpa();return{erro:h.get('error_code')||h.get('error')}}
  const tipo=h.get('type'),token=h.get('access_token');
  if(!token||!['recovery','signup','email','magiclink','invite'].includes(tipo))return null;
  limpa();
  if(tipo!=='recovery'&&ses)return{tipo}; // já tem uma conta aberta neste aparelho: não troca
  ses=null;
  setSes({access_token:token,refresh_token:h.get('refresh_token'),expires_in:+h.get('expires_in')||3600});
  return{tipo};
};
MK.loadUser=async()=>{
  if(!ses||(ses.user&&ses.user.id))return;
  const u=await http('/auth/v1/user');
  if(u&&u.id&&ses){ses.user={id:u.id,email:u.email};try{localStorage.setItem(SKEY,JSON.stringify(ses))}catch(e){}}
};

/* ---------- presença: um aviso por dia de que a conta abriu o app (painel dos sócios) ---------- */
let marcado='';
MK.marcarAcesso=async()=>{
  if(!ses)return;
  const k=((ses.user&&ses.user.id)||'')+'|'+dayKey(new Date());
  if(k===marcado)return;
  marcado=k;
  try{await http('/rest/v1/rpc/registrar_acesso',{method:'POST',body:{}})}catch(e){marcado=''}
};

/* ---------- dados (PostgREST) ---------- */
MK.db={
  sel:(t,q='select=*')=>http(`/rest/v1/${t}?${q}`),
  ins:(t,row,q='')=>http(`/rest/v1/${t}${q}`,{method:'POST',body:row,headers:{Prefer:'return=minimal'}}),
  upsert:(t,row,on)=>http(`/rest/v1/${t}?on_conflict=${on}`,{method:'POST',body:row,headers:{Prefer:'resolution=merge-duplicates,return=minimal'}}),
  upd:(t,id,patch)=>http(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',body:patch,headers:{Prefer:'return=minimal'}}),
  del:(t,id)=>http(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`,{method:'DELETE',headers:{Prefer:'return=minimal'}}),
  delWhere:(t,q)=>http(`/rest/v1/${t}?${q}`,{method:'DELETE',headers:{Prefer:'return=minimal'}})
};

/* ---------- Pix copia e cola (BR Code estático) ---------- */
const crc16=s=>{let c=0xFFFF;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=(c&0x8000)?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')};
const tlv=(id,v)=>id+pad(v.length)+v;
const ascii=(s,n)=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 ]/g,'').toUpperCase().trim().slice(0,n).trim()||'NA';
MK.crc16=crc16;
MK.pixCode=(key,name,city,amount,txid)=>{
  key=String(key||'').trim();
  const acct=tlv('00','br.gov.bcb.pix')+tlv('01',key);
  const tx=String(txid||'').replace(/[^A-Za-z0-9]/g,'').slice(0,25)||'***';
  let p=tlv('00','01')+tlv('26',acct)+tlv('52','0000')+tlv('53','986')+(amount>0?tlv('54',(+amount).toFixed(2)):'')+tlv('58','BR')+tlv('59',ascii(name,25))+tlv('60',ascii(city,15))+tlv('62',tlv('05',tx));
  p+='6304';return p+crc16(p);
};

/* ---------- Modo Noiva: cronograma calculado de trás pra frente ---------- */
// w={ceremony:'16:00',margin:30,venueMin:20,buffer:10,setup:20,people:[{name,service,min}]} ; a última pessoa da lista (a noiva) termina por último
MK.planWedding=(w,travelToStudio=0)=>{
  const people=(w.people||[]).filter(p=>p&&p.min>0);
  let end=toMin(w.ceremony)-(+w.margin||0)-(+w.venueMin||0);
  const items=[];
  for(let i=people.length-1;i>=0;i--){const st=end-people[i].min;items.unshift({name:people[i].name,service:people[i].service,min:people[i].min,start:st,end});end=st-(+w.buffer||0)}
  if(!items.length)return{items:[],setupAt:null,leaveAt:null,start:null,end:null,span:0};
  const start=items[0].start,fin=items[items.length-1].end;
  const setupAt=start-(+w.setup||0);
  return{items,setupAt,leaveAt:setupAt-(+travelToStudio||0),start,end:fin,span:fin-start,leaveVenue:fin+(+w.venueMin||0)};
};

/* ---------- calendário (.ics com alarmes) ---------- */
const icsEsc=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const icsFold=l=>{const out=[];let s=l;while(s.length>73){out.push(s.slice(0,73));s=' '+s.slice(73)}out.push(s);return out.join('\r\n')};
MK.buildICS=(a,brand)=>{
  const s=new Date(a.starts_at),e=new Date(+s+a.duration_min*60000);
  const f=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Painel da Beleza//PT-BR','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',
   'UID:'+a.id+'@painel-make','DTSTAMP:'+f(new Date()),'DTSTART:'+f(s),'DTEND:'+f(e),
   'SUMMARY:'+icsEsc((a.service||'Atendimento')+' — '+a.client_name),
   'LOCATION:'+icsEsc(a.location||''),
   'DESCRIPTION:'+icsEsc([brand||'',a.notes||''].filter(Boolean).join('\n')),
   'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Amanhã: '+icsEsc(a.client_name),'END:VALARM',
   'BEGIN:VALARM','TRIGGER:-PT'+Math.min(180,60+(a.travel_min||0))+'M','ACTION:DISPLAY','DESCRIPTION:Hora de sair: '+icsEsc(a.client_name),'END:VALARM',
   'END:VEVENT','END:VCALENDAR'];
  return L.map(icsFold).join('\r\n')+'\r\n';
};

/* ---------- push ---------- */
const b64u=s=>{const p='='.repeat((4-s.length%4)%4),b=(s+p).replace(/-/g,'+').replace(/_/g,'/'),r=atob(b);return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
MK.pushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
MK.pushState=async()=>{
  if(!MK.pushSupported())return'unsupported';
  if(Notification.permission==='denied')return'denied';
  try{const reg=await navigator.serviceWorker.getRegistration();const sub=reg&&await reg.pushManager.getSubscription();return sub&&Notification.permission==='granted'?'on':'off'}catch(e){return'off'}
};
const fn=(q,opts)=>http('/functions/v1/send-reminders?'+q,opts);
MK.pushEnable=async()=>{
  if(!MK.pushSupported())throw new Error('Este aparelho não suporta avisos.');
  const perm=await Notification.requestPermission();
  if(perm!=='granted')throw new Error('Permissão negada. Libere as notificações nas configurações do navegador.');
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub){const {key}=await fn('action=vapid',{auth:false});sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)})}
  const j=sub.toJSON();
  await MK.db.upsert('push_subscriptions',{endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,user_agent:navigator.userAgent.slice(0,200)},'endpoint');
};
MK.pushTest=()=>fn('action=test',{method:'POST',body:{}});
MK.pushDisable=async()=>{
  const reg=await navigator.serviceWorker.getRegistration();const sub=reg&&await reg.pushManager.getSubscription();
  if(sub){try{await MK.db.delWhere('push_subscriptions','endpoint=eq.'+encodeURIComponent(sub.endpoint))}catch(e){}await sub.unsubscribe()}
};
})();
