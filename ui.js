/* ui.js — telas, folhas (sheets), módulos e eventos do Painel da Beleza */
(()=>{'use strict';
const {pad,esc,brl,digits,fmtPhone,first,parsePrice,hhmm,dayKey,mkDate,fmtMin,toMin,WD,MESES,uuid}=MK.u;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const DAY=864e5;

/* ---------- constantes ---------- */
const {AREAS,ORDEM}=MK.areas;
const ROSA='#ff1f8f',ROSA_ANTIGO='#e8749a';
const PRESETS=[ROSA,'#e87ba4','#d4a373','#a78bfa','#b0405e','#5b7fd6','#2fb39a'];
const TITLES={hoje:'Hoje',agenda:'Agenda',clientes:'Clientes',numeros:'Números',vitrine:'Vitrine',vantagens:'VIP'};
const SEGS=[['semana','Semana'],['proximos','Próximos'],['aguardando','Aguardando'],['historico','Histórico']];
const TONES=['Frio','Neutro','Quente'],SKINS=['Seca','Normal','Mista','Oleosa','Sensível'];

/* ---------- ícones ---------- */
const svg=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={
 hoje:svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 3v4M17 5h4M5 17v4M3 19h4"/>'),
 agenda:svg('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
 clientes:svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.6.2 4.2 1.8 4.7 4.5"/>'),
 numeros:svg('<path d="M5 20V11M12 20V4M19 20v-7"/>'),
 vitrine:svg('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5a1 1 0 0 0-1 1c0 2.3 1.5 3.9 3.8 4.3M16 6h2.5a1 1 0 0 1 1 1c0 2.3-1.5 3.9-3.8 4.3"/><path d="M12 13v4M8.5 20h7M10 17h4"/>'),
 menu:svg('<path d="M4 7h16M4 12h16M4 17h10"/>'),
 coroa:svg('<path d="M4 8l4 4 4-6 4 6 4-4-1.6 9H5.6z"/><path d="M6 20h12"/>'),
 gear:svg('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
 volOn:svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>'),
 volOff:svg('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l4 6M21 9l-4 6"/>'),
 nota:svg('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
 notaOff:svg('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/><path d="M3.5 3.5l17 17"/>'),
 plus:svg('<path d="M12 5v14M5 12h14"/>'),
 cabelo:svg('<circle cx="6" cy="6.5" r="3"/><circle cx="6" cy="17.5" r="3"/><path d="M8.5 8.2L20 17M8.5 15.8L20 7"/>'),
 unhas:svg('<path d="M9 9h6v3l2 2.5V19a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-4.5L9 12z"/><path d="M10 9V4.5a2 2 0 0 1 4 0V9"/>')
};

/* ---------- estado ---------- */
let P=null,CL=[],AP=[],WN={},PR=[];
let area='make';
const AR=()=>AREAS[area];
const X=()=>MK.extras[area]||null; // recursos próprios do sisteminha (cabelo.js, unhas.js)
/* todas as telas do sisteminha; só as 3 primeiras ficam na barra de baixo, as outras abrem pelo menu ☰ */
const abas=()=>(AR().extra?['hoje','agenda','clientes','studio','numeros']:['hoje','agenda','clientes','numeros']).concat(window.Vitrine?['vitrine']:[]).concat(window.Vip?['vantagens']:[]);
const NAV=3,abasNav=()=>abas().slice(0,NAV),abasMenu=()=>abas().slice(NAV);
const tituloDe=t=>t==='studio'?AR().extra.titulo:TITLES[t];
const kindDe=k=>AR().kinds[k]||AR().kinds.outro;
let tab='hoje',tabIdx=0,navIdx=0,animateNext=false,q='';
const view={seg:'semana',segPrev:0,week:0};
let soundOn=(()=>{try{return localStorage.getItem('make-sound')!=='0'}catch(e){return true}})();
let authMode='in',booted=false,lastLoad=0;
const chaveCache=a=>a==='make'?'make-cache-v1':'make-cache-v1:'+a;
/* maquiagem guarda os ajustes direto em modules (como sempre foi); os outros, em modules.cabelo e modules.unhas.
   Os avisos no celular valem pra conta inteira. */
const GLOBAIS=['vespera'];
const cfgDe=a=>a==='make'?((P&&P.modules)||{}):{...AREAS[a].padrao,...((P&&P.modules&&P.modules[a])||{})};
const cfg=()=>cfgDe(area);
const mod=k=>!!(P&&P.modules&&(GLOBAIS.includes(k)?P.modules[k]:cfg()[k]));
const meta=()=>area==='make'?+(P&&P.goal)||0:+cfg().meta||0;
const diasRetorno=()=>(area==='make'?P&&P.recall_days:+cfg().retorno_dias)||AR().retorno.padrao;
const comCfg=(patch,a=area)=>a==='make'?{...(P.modules||{}),...patch}:{...(P.modules||{}),[a]:{...((P.modules||{})[a]||{}),...patch}};
/* null = ainda não sei (sem internet na primeira vez): deixa usar, o banco é quem decide */
const acessoDe=a=>window.Vip?Vip.acesso(a):null;
const semAcesso=()=>acessoDe(area)===false;
const vazio=()=>!AP.length&&!CL.length&&!PR.length;
const cl=id=>CL.find(c=>c.id===id);
const st=a=>new Date(a.starts_at),en=a=>new Date(+new Date(a.starts_at)+a.duration_min*60000);
const live=a=>a.status!=='cancelado';
const byStart=(a,b)=>+st(a)-+st(b);
const due=a=>a.paid?0:Math.max(0,(+a.price||0)-(a.deposit_paid?(+a.deposit||0):0));
const phoneOf=a=>{const c=cl(a.client_id);return c?c.phone:''};
const svcOf=a=>a.service||kindDe(a.kind).label;
const brandN=()=>(P&&P.brand_name)||'meu studio';

/* ---------- cache local (mostra rápido e funciona sem internet para consulta) ---------- */
const saveCache=()=>{try{const s=MK.session();if(s)localStorage.setItem(chaveCache(area),JSON.stringify({uid:s.user&&s.user.id,P,CL,AP,WN,PR}))}catch(e){}};
/* ao trocar de sisteminha o perfil que está na memória é mais novo que o guardado: não sobrescreve */
const loadCache=()=>{try{const c=JSON.parse(localStorage.getItem(chaveCache(area))||'null'),s=MK.session();if(c&&s&&s.user&&c.uid===s.user.id&&c.P){if(!P){P=c.P;if(String(P.brand_color).toLowerCase()===ROSA_ANTIGO)P.brand_color=ROSA}CL=c.CL||[];AP=c.AP||[];WN=c.WN||{};PR=c.PR||[];return true}}catch(e){}return false};

/* ---------- marca (cor) ---------- */
const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(h,w,t)=>'#'+hex2rgb(h).map(v=>Math.round(v+(w-v)*t).toString(16).padStart(2,'0')).join('');
function applyBrand(prev){
 const tm=!prev&&window.Vip?Vip.tema():null,base=prev||(tm&&tm.cor)||(P&&P.brand_color); // o tema VIP só vale fora da prévia de cor
 const h=/^#[0-9a-f]{6}$/i.test(base)?base:ROSA,html=document.documentElement,r=html.style;
 if(tm)html.dataset.tema=tm.id;else delete html.dataset.tema;
 const mt=$('meta[name="theme-color"]');if(mt)mt.content=tm?tm.fundo:'#14030d';
 r.setProperty('--acc',h);r.setProperty('--acc-rgb',hex2rgb(h).join(','));r.setProperty('--acc2',mix(h,255,.35));r.setProperty('--accA',mix(h,255,.12));r.setProperty('--accB',mix(h,0,.16));
}

/* ---------- sons e vibração ---------- */
let AC=null;
const ac=()=>{if(!soundOn)return null;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}catch(e){return null}};
const tone=(f,at,dur,vol=.05,type='sine',f2)=>{const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+dur+.03)};
const SND={
 tap:()=>tone(1100,0,.04,.03,'triangle'),
 tab:()=>tone(480,0,.12,.035,'sine',760),
 open:()=>tone(560,0,.13,.035,'sine',860),
 close:()=>tone(760,0,.11,.028,'sine',460),
 save:()=>{tone(700,0,.1,.045);tone(940,.09,.16,.045)},
 done:()=>{[659.25,830.6,987.77,1318.5].forEach((f,i)=>tone(f,i*.07,.42,.05))},
 warn:()=>tone(320,0,.18,.045,'triangle',200),
 // o brilhinho da barriguinha da Nuvi: cinco notinhas agudas que tilintam, cada vez numa ordem
 brilho:()=>{const n=[2093,2349,2637,3136,3520].sort(()=>Math.random()-.5);n.forEach((f,i)=>tone(f,i*.055+Math.random()*.02,.34-i*.03,.02,'sine'));tone(1568,0,.5,.012,'triangle')}
};
// só o brilhinho da barriguinha tem som; as outras reações da Nuvi continuam quietas
if(window.Nuvi)Nuvi.som={tocar:n=>{if(n==='brilho')SND.brilho()},vibrar:(p,k)=>{if(k==='barriga')vib(p)}};
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- helpers de interface ---------- */
const R=i=>animateNext?` rv" style="--i:${i}`:'';
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2800)}
function slide(pill,a,b,n){
 if(!pill)return;const to=`translateX(${b*100}%)`;pill.style.transform=to;
 if(a===b||a<0||reduce||!pill.animate)return;
 const mid=`translateX(${(a+b)/2*100}%) scaleX(${1+Math.abs(b-a)*.3})`;
 pill.animate([{transform:`translateX(${a*100}%)`},{transform:mid,offset:.45},{transform:to}],{duration:480,easing:'cubic-bezier(.22,.8,.24,1)'});
}
function arm(el,label,fn){
 if(el.dataset.armed){fn();return}
 el.dataset.armed='1';const old=el.textContent;el.textContent=label;el.classList.add('armed');
 setTimeout(()=>{delete el.dataset.armed;el.textContent=old;el.classList.remove('armed')},3000);
}
function countUp(root){
 $$('[data-count]',root).forEach(el=>{
  const n=+el.dataset.count,mon=el.dataset.money,show=(v,exact)=>mon?brl(exact?v:Math.round(v)):String(Math.round(v));
  if(reduce||!animateNext||!n){el.textContent=show(n,true);return}
  const t0=performance.now(),dur=800;
  (function f(now){const p=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=show(p<1?n*e:n,p>=1);if(p<1)requestAnimationFrame(f)})(t0);
 });
}
const netMsg=e=>e&&e.offline?'Sem internet — não salvou. Tente de novo.':'Não consegui salvar. Tente de novo.';
async function mut(fn,remote){
 const snap=JSON.stringify({P,CL,AP,WN,PR}),onde=area;
 fn();saveCache();render();
 try{await remote()}
 catch(e){
  if(e&&e.status===401){return logout()}
  if(onde===area){({P,CL,AP,WN,PR}=JSON.parse(snap));saveCache();render()}
  SND.warn();
  if(e&&e.status===403){toast('Seu acesso a '+AREAS[onde].nome+' não está liberado.');if(window.Vip)Vip.carregar(true)}else toast(netMsg(e));
  return false;
 }
 return true;
}
const dLong=d=>`${WD[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
const dShort=d=>pad(d.getDate())+'/'+pad(d.getMonth()+1);
function dayLabel(d){
 const t=new Date();t.setHours(0,0,0,0);const x=new Date(d);x.setHours(0,0,0,0);const diff=Math.round((x-t)/DAY);
 if(diff===0)return'Hoje';if(diff===1)return'Amanhã';if(diff===-1)return'Ontem';
 return WD[d.getDay()].slice(0,3)+', '+dShort(d);
}
const until=ms=>{const m=Math.round(ms/60000);if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h+'h'+(r?pad(r):'')};

/* ---------- mensagens de WhatsApp ---------- */
const waURL=(phone,text)=>{const d=digits(phone);const n=d.length>=10?(d.startsWith('55')&&d.length>=12?d:'55'+d):'';return'https://wa.me/'+n+'?text='+encodeURIComponent(text)};
const openWA=u=>{const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()};
const depPending=a=>mod('pix')&&a.deposit>0&&!a.deposit_paid&&!a.paid;
const quando=a=>{const t=new Date();t.setHours(0,0,0,0);const diff=Math.round((new Date(st(a)).setHours(0,0,0,0)-t)/DAY);return diff===1?'amanhã':diff===0?'hoje':dLong(st(a))};
const varsDe=a=>({nome:first(a.client_name),studio:brandN(),servico:svcOf(a).toLowerCase(),data:dLong(st(a)),hora:hhmm(st(a)),local:a.location||'',quando:quando(a),sinal:a.deposit>0?brl(a.deposit):'',sinalPendente:depPending(a)});
const minha=(tipo,vars)=>window.Vip?Vip.mensagem(tipo,vars):null; // texto escrito por ela (VIP), se houver
const msgConfirm=a=>{const v=varsDe(a);return minha('confirm',v)||AR().msg.confirm(v)};
const msgRemind=a=>{const v=varsDe(a);return minha('remind',v)||AR().msg.remind(v)};
const msgRecall=(c,days,kind)=>{const v={nome:first(c.name),studio:brandN(),dias:String(days),kind};return minha('recall',v)||AR().msg.recall(v)};
const msgBday=c=>{const v={nome:first(c.name),studio:brandN()};return minha('bday',v)||AR().msg.bday(v)};

/* ---------- regras: conflito, recall, aniversário ---------- */
function conflicts(a){
 const out=[],s=+st(a),e=+en(a);
 for(const b of AP){
  if(b.id===a.id||!live(b)||b.status==='concluido')continue;
  const bs=+st(b),be=+en(b);
  if(X()&&X().semChoque&&X().semChoque(a,b))continue; // encaixe dentro da pausa da tinta
  if(bs<e&&be>s){out.push(`Choca com ${b.client_name} (${hhmm(st(b))}–${hhmm(en(b))})`);continue}
  if(!mod('deslocamento'))continue;
  if(be<=s&&s-be<(+a.travel_min||0)*60000&&dayKey(new Date(be))===dayKey(new Date(s)))out.push(`Só ${Math.round((s-be)/60000)} min depois de ${b.client_name}; você precisa de ${a.travel_min} min de trânsito`);
  if(bs>=e&&bs-e<(+b.travel_min||0)*60000&&dayKey(new Date(bs))===dayKey(new Date(e)))out.push(`${b.client_name} vem logo depois (${hhmm(st(b))}) e precisa de ${b.travel_min} min de trânsito`);
 }
 return out;
}
/* quem está na hora de voltar. Em cada grupo de serviços vale o último atendimento concluído */
function toRecall(){
 if(!mod('recall'))return[];
 const R_=AR().retorno,base=diasRetorno(),out=[];
 for(const c of CL){
  const mine=AP.filter(a=>a.client_id===c.id&&live(a));
  if(mine.some(a=>a.status!=='concluido'&&+en(a)>Date.now()))continue;
  const done=mine.filter(a=>a.status==='concluido').sort((a,b)=>+st(b)-+st(a));
  let achado=null;
  for(let g=0;g<R_.grupos.length&&!achado;g++){
   const ult=done.find(a=>R_.grupos[g].includes(a.kind));if(!ult)continue;
   const proprio=g===0&&c.ficha&&+c.ficha.retorno_dias,dias=proprio||R_.dias(ult.kind,base);
   if(dias)achado={ult,dias};
  }
  if(!achado)continue;
  const age=Math.floor((Date.now()-+st(achado.ult))/DAY);
  if(age<achado.dias-R_.antes)continue;
  if(c.recall_at&&Date.now()-+new Date(c.recall_at)<achado.dias*DAY&&+new Date(c.recall_at)>+st(achado.ult))continue;
  out.push({c,age,falta:achado.dias-age,kind:achado.ult.kind});
 }
 return out.sort((a,b)=>a.falta-b.falta);
}
function birthdays(){
 if(!mod('recall'))return[];
 const t=new Date();t.setHours(0,0,0,0);const out=[];
 for(const c of CL){
  if(!c.birthday)continue;const [,m,d]=c.birthday.split('-').map(Number);
  let n=new Date(t.getFullYear(),m-1,d);if(n<t)n=new Date(t.getFullYear()+1,m-1,d);
  const diff=Math.round((n-t)/DAY);if(diff<=7)out.push({c,diff});
 }
 return out.sort((a,b)=>a.diff-b.diff);
}
const lastComReceita=cid=>AP.filter(x=>x.client_id===cid&&x.recipe&&x.recipe.trim()).sort((x,y)=>+st(y)-+st(x))[0]||null;
const lastRecipe=cid=>{const a=lastComReceita(cid);return a?a.recipe:''};

/* ---------- dinheiro do mês, comemoração e ronda ---------- */
const noMes=()=>{const n=new Date();return AP.filter(a=>live(a)&&st(a).getMonth()===n.getMonth()&&st(a).getFullYear()===n.getFullYear())};
const recebidoDe=a=>a.paid?+a.price||0:a.deposit_paid?+a.deposit||0:0;
/* números do mês pra imagem de compartilhar (tudo calculado aqui, sem ir ao banco) */
function dadosMes(){
 const n=new Date(),y=n.getFullYear(),mo=n.getMonth(),m0=new Date(y,mo,1),m1=new Date(y,mo+1,1),p0=new Date(y,mo-1,1);
 const vivos=AP.filter(live),L=vivos.filter(a=>a.status==='concluido'&&st(a)>=m0&&st(a)<m1);
 const diasNoMes=new Date(y,mo+1,0).getDate(),dias=Array(diasNoMes+1).fill(0);
 L.forEach(a=>{dias[st(a).getDate()]++});
 const chave=a=>a.client_id||a.client_name,gente=new Set(L.map(chave));
 let novas=0;gente.forEach(k=>{if(!vivos.some(a=>chave(a)===k&&st(a)<m0))novas++});
 const minutos=L.reduce((t,a)=>t+(+a.duration_min||0),0);
 const sem=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();
 const serv={};L.forEach(a=>{const nome=svcOf(a),k=sem(nome);if(!k)return;(serv[k]=serv[k]||{nome:nome.trim(),n:0}).n++});
 const top=Object.values(serv).sort((a,b)=>b.n-a.n)[0];
 let cheio=0;dias.forEach((c,d)=>{if(d&&c>(dias[cheio]||0))cheio=d});
 const dow=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
 let seguidos=0,corrida=0;dias.forEach((c,d)=>{if(d&&c>0){corrida++;seguidos=Math.max(seguidos,corrida)}else corrida=0});
 const primeiro=dias.findIndex((c,d)=>d&&c>0);
 const recebido=vivos.filter(a=>st(a)>=m0&&st(a)<m1).reduce((t,a)=>t+recebidoDe(a),0);
 return{mes:MESES[mo],mesAnterior:MESES[(mo+11)%12],ano:y,primeiroDow:m0.getDay(),diasNoMes,hoje:n.getDate(),dias,
  atendimentos:L.length,clientes:gente.size,novas,voltaram:gente.size-novas,minutos,seguidos,primeiro:primeiro>0?primeiro:0,
  servico:top&&top.n>=2?{nome:top.nome,n:top.n}:null,
  diaCheio:cheio&&dias[cheio]>=2?{dia:cheio,sem:dow[new Date(y,mo,cheio).getDay()],n:dias[cheio]}:null,
  link:L.filter(a=>a.detalhes&&a.detalhes.origem==='link').length,
  anterior:vivos.filter(a=>a.status==='concluido'&&st(a)>=p0&&st(a)<m0).length,
  recebido,area:AR().nome,icone:AR().icone,marca:brandN()};
}
function comemorar(a,ganho){
 if(!window.Rec||!(ganho>0))return false;
 const L=noMes(),recebido=L.reduce((s,x)=>s+recebidoDe(x),0),previsto=L.reduce((s,x)=>s+(+x.price||0),0);
 // o pote é do mês: pagamento de atendimento de outro mês não entra nele
 const n=new Date(),doMes=st(a).getMonth()===n.getMonth()&&st(a).getFullYear()===n.getFullYear();
 Rec.plim({ganho,recebido,antes:doMes?recebido-ganho:recebido,meta:meta(),ticket:L.length?previsto/L.length:0,som:()=>SND.done(),vib});
 return true;
}
/* o que entrou de clientes que vieram pelo app (link ou retorno) neste sisteminha */
function trouxe(){
 const L=AP.filter(a=>live(a)&&!a.demo&&a.detalhes&&a.detalhes.origem&&recebidoDe(a)>0);
 return{total:L.reduce((s,a)=>s+recebidoDe(a),0),n:L.length,link:L.filter(a=>a.detalhes.origem==='link').length};
}
const cartaoTrouxe=()=>{const t=trouxe();return t.total>0?`<div class="card accent trouxe"><div class="sub">O app já te trouxe</div><div class="big">${brl(t.total)}</div><div class="sub">${t.n} ${t.n===1?'atendimento':'atendimentos'} pelo seu link de agendamento ou por um "chamar de volta"</div></div>`:''};
/* 3 atendimentos concluídos: o banco decide se ela ganha os 7 dias (uma vez por conta) */
let pedindoVip=false;
async function vitoriaVip(){
 if(pedindoVip||AP.filter(a=>a.status==='concluido'&&!a.demo).length<3)return;
 const k='make-vitoria-'+((P&&P.id)||'');
 try{if(localStorage.getItem(k))return}catch(e){}
 pedindoVip=true;
 try{
  const r=await MK.http('/rest/v1/rpc/vip_vitoria',{method:'POST',body:{}});
  if(r&&(r.ok||r.ja))try{localStorage.setItem(k,'1')}catch(e){}
  if(r&&r.ok){
   if(window.Vip)await Vip.carregar(true);
   clearTimeout(toast.t);$('#toast').classList.remove('on'); /* o aviso de "Concluído" não pode ficar por cima do presente */
   F=null;openSheet(`<h2>Presente por 3 atendimentos 👑</h2><div class="sub">Você ganhou <b>7 dias de VIP ${esc(AREAS[r.area]?AREAS[r.area].nome:'')}</b>. Experimente à vontade, com as suas clientes.</div><div class="actions"><button type="button" class="btn" data-vip="vantagens">Ver o que liberou</button><button type="button" class="btn ghost" data-act="close">Depois</button></div>`);
   render();
  }
 }catch(e){} // banco ainda sem a função ou sem internet: tenta no próximo concluído
 pedindoVip=false;
}
async function importar(lista){
 if(barrado())return 0;
 const novas=[],aps=[],agora=new Date().toISOString();
 for(const d of lista){
  let c=findClient(d.nome,d.fone)||novas.find(x=>x.name.toLowerCase()===d.nome.toLowerCase());
  if(!c){c={id:uuid(),area,ficha:{},name:d.nome,phone:d.fone||null,birthday:null,skin_tone:null,undertone:null,skin_type:null,allergies:null,notes:null,recall_at:null,demo:false,created_at:agora};novas.push(c)}
  const kind=Object.keys(AR().kinds).find(k=>d.serv.toLowerCase().includes(AR().kinds[k].label.toLowerCase()))||(AR().kinds.outro?'outro':AR().inicial);
  aps.push({id:uuid(),area,detalhes:{},client_id:c.id,client_name:c.name,kind,service:d.serv||kindDe(kind).label,starts_at:mkDate(d.data,d.hora).toISOString(),duration_min:kindDe(kind).min,travel_min:0,location:null,price:d.valor,deposit:0,deposit_paid:false,paid:false,reminded_at:null,status:'confirmado',recipe:null,kit_checked:[],wedding:null,notes:null,demo:false,created_at:agora});
 }
 const semData=({created_at,...r})=>r;
 const ok=await mut(()=>{CL.push(...novas);AP.push(...aps)},async()=>{for(const c of novas)await MK.db.ins('clients',c);for(const a of aps)await MK.db.ins('appointments',semData(a))});
 if(ok===false)return 0;
 if(window.Seq)Seq.primeiraVitoria();
 return aps.length;
}
function itensRonda(){
 if(semAcesso())return[];
 const now=Date.now(),lim=new Date();lim.setHours(0,0,0,0);lim.setDate(lim.getDate()+2);
 const out=AP.filter(a=>live(a)&&a.status!=='concluido'&&!a.reminded_at&&+st(a)>now&&st(a)<lim).sort(byStart)
  .map(a=>({k:'l'+a.id,tipo:'Lembrete',nome:a.client_name,sub:dayLabel(st(a))+' às '+hhmm(st(a))+' · '+svcOf(a),texto:()=>msgRemind(a),fone:phoneOf(a),marcar:()=>{const t=new Date().toISOString();return mut(()=>{a.reminded_at=t},()=>MK.db.upd('appointments',a.id,{reminded_at:t}))}}));
 birthdays().filter(b=>b.diff===0&&b.c.phone).forEach(({c})=>{if(!jaMandou('b'+c.id))out.push({k:'b'+c.id,tipo:'Aniversário 🎂',nome:c.name,sub:'Faz aniversário hoje',texto:()=>msgBday(c),fone:c.phone,marcar:()=>{}})});
 toRecall().filter(r=>r.c.phone).slice(0,5).forEach(r=>out.push({k:'r'+r.c.id,tipo:'Chamar de volta',nome:r.c.name,sub:AR().retorno.linha(r),texto:()=>msgRecall(r.c,r.age,r.kind),fone:r.c.phone,marcar:()=>{const t=new Date().toISOString();return mut(()=>{r.c.recall_at=t},()=>MK.db.upd('clients',r.c.id,{recall_at:t}))}}));
 return out;
}
const jaMandou=k=>{try{return localStorage.getItem('make-ronda-'+k)===dayKey(new Date())}catch(e){return false}};
function abrirRonda(){
 if(!window.Rec)return;
 Rec.ronda(itensRonda(),{abrir:h=>{F=null;openSheet(h)},fechar:closeSheet,som:n=>SND[n](),mandar:it=>{openWA(waURL(it.fone,it.texto()));try{localStorage.setItem('make-ronda-'+it.k,dayKey(new Date()))}catch(e){}it.marcar()}});
}

/* ---------- cartões ---------- */
function badges(a){
 const b=[];
 if(a.status==='pendente')b.push('<span class="badge warn">Aguardando</span>');
 else if(a.status==='confirmado')b.push('<span class="badge ok">Confirmado</span>');
 else if(a.status==='concluido')b.push(a.paid?'<span class="badge ok">Recebido</span>':'<span class="badge warn">A receber '+brl(due(a))+'</span>');
 else b.push('<span class="badge">Cancelado</span>');
 if(a.kind==='noiva')b.push('<span class="badge acc">Noiva</span>');
 if(a.reminded_at&&a.status!=='concluido'&&a.status!=='cancelado'&&+en(a)>Date.now())b.push('<span class="badge ok">Lembrada ✓</span>');
 if(a.status!=='concluido'&&a.status!=='cancelado'&&depPending(a))b.push('<span class="badge warn">Sinal '+brl(a.deposit)+' pendente</span>');
 if(a.status!=='concluido'&&a.status!=='cancelado'&&+en(a)>Date.now()){const c=conflicts(a);if(c.length)b.push('<span class="badge bad">'+(c.some(x=>x.startsWith('Choca'))?'Choque de horário':'Horário apertado')+'</span>')}
 if(X()&&X().badges)b.push(X().badges(a));
 return b.join('');
}
function card(a,i){
 const s=st(a);let btns='';
 if(a.status==='pendente')btns='<button class="btn ok" data-act="confirm">✓ Confirmar</button><button class="btn ghost" data-act="wa-confirm">WhatsApp</button>';
 else if(a.status==='confirmado')btns='<button class="btn ok" data-act="done">✓ Concluir</button>'+(+en(a)>Date.now()?'<button class="btn ghost" data-act="remind">'+(a.reminded_at?'Lembrar de novo':'Lembrar cliente')+'</button>':'');
 else if(a.status==='concluido'&&!a.paid)btns='<button class="btn" data-act="paid">Recebi '+brl(due(a))+'</button>';
 return`<div class="card it${R(i)}" data-id="${esc(a.id)}" data-act="edit">
  <div class="top"><div class="tm"><b>${hhmm(s)}</b><span>${a.duration_min>=60?Math.floor(a.duration_min/60)+'h'+(a.duration_min%60?pad(a.duration_min%60):''):a.duration_min+'min'}</span></div>
  <div class="mid"><div class="nm">${esc(a.client_name)}</div><div class="sub">${esc(svcOf(a))}${a.location?' · '+esc(a.location):''}</div><div class="badges">${badges(a)}</div></div>
  <div class="r"><div class="price">${a.price?brl(a.price):''}</div></div></div>
  ${X()&&X().linhaCard?X().linhaCard(a):''}${btns?`<div class="actions">${btns}</div>`:''}</div>`;
}
const empty=(txt,btn,act)=>`<div class="card empty"><div>${txt}</div>${btn?`<button class="btn" data-act="${act}">${btn}</button>`:''}</div>`;

/* ---------- telas ---------- */
function rHoje(){
 const now=new Date(),tk=dayKey(now),tomK=dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()+1));
 const L=AP.filter(live).sort(byStart);
 const today=L.filter(a=>dayKey(st(a))===tk),tom=L.filter(a=>dayKey(st(a))===tomK);
 const receber=today.reduce((s,a)=>s+due(a),0);
 const hr=now.getHours(),greet=hr<12?'Bom dia':hr<18?'Boa tarde':'Boa noite';
 let h='',i=0;
 h+=`<div class="card hero${R(i++)}"><div class="sub">${greet}</div><h2>${dLong(now)}</h2>
  <div class="stats"><div class="stat"><b data-count="${today.length}">0</b><span>hoje</span></div><div class="stat"><b data-count="${tom.length}">0</b><span>amanhã</span></div><div class="stat ${receber?'ok':''}"><b data-count="${receber}" data-money="1">0</b><span>a receber hoje</span></div></div></div>`;
 const sq=window.Seq&&Seq.estado();
 if(sq&&sq.primeira===false&&!semAcesso()&&!AP.some(a=>!a.demo))h+=`<div class="card accent cli"><div><b>🎁 Sua primeira vitória</b><div class="sub">Marque 1 atendimento e ganhe um baú agora</div></div><button type="button" class="btn sm" data-act="new">Marcar</button></div>`;
 const topoExtra=h.length; // a próxima cliente entra aqui, antes dos outros cartões
 if(window.Ped)h+=Ped.cartao();
 const ronda=itensRonda();
 if(ronda.length)h+=`<div class="card cli ronda-card${R(i++)}" data-act="ronda"><div><b>☀️ Ronda do dia</b><div class="sub">${ronda.length} ${ronda.length===1?'mensagem esperando':'mensagens esperando'} por você</div></div><button class="btn sm" data-act="ronda">Começar</button></div>`;
 if(window.Seq)h+=Seq.cartao();
 if(!isStandalone()&&!localStorage.getItem('make-install-x')&&MK.configured)h+=`<div class="card install${R(i++)}"><div class="inst-topo"><div><b>Coloque na tela inicial</b><div class="sub">Abre direto, igual aplicativo.</div></div><button class="x" data-act="install-x" aria-label="Dispensar">×</button></div>${botoesInstalar()}</div>`;
 if(!AP.length&&!CL.length&&!semAcesso())h+=`<div class="card demo${R(i++)}"><p>${AR().demoTexto}</p><button class="btn sm" data-act="seed">Ver exemplo</button></div>`;
 const nxt=today.find(a=>a.status!=='concluido'&&+en(a)>+now);
 if(nxt){
  const antes=h.length;
  const s=st(nxt),going=+s<=+now;
  const leave=mod('deslocamento')&&nxt.travel_min>0&&!going?new Date(+s-(nxt.travel_min+10)*60000):null;
  h+=`<div class="card accent${R(i++)}" data-id="${esc(nxt.id)}" data-act="edit"><div class="sub">${going?'Em andamento':'Próxima · em '+until(+s-+now)}</div>
   <div class="nm" style="font-size:19px;font-weight:700;margin:2px 0">${esc(nxt.client_name)} · ${hhmm(s)}</div>
   <div class="sub">${esc(svcOf(nxt))}${nxt.location?' · '+esc(nxt.location):''}</div>
   ${leave?`<div class="badges"><span class="badge acc">Sair de casa às ${hhmm(leave)}</span></div>`:''}
   ${nxt.location?`<div class="actions" style="margin-top:10px"><button class="btn ghost" data-act="route" data-id="${esc(nxt.id)}">Abrir rota</button></div>`:''}</div>`;
  h=h.slice(0,topoExtra)+h.slice(antes)+h.slice(topoExtra,antes);
 }
 if(today.length){h+='<h3 class="sec">Hoje</h3>';today.forEach(a=>h+=card(a,i++))}
 if(tom.length){h+='<h3 class="sec">Amanhã</h3>';tom.forEach(a=>h+=card(a,i++))}
 if(!today.length&&!tom.length&&(AP.length||CL.length))h+=empty('Nada marcado pra hoje nem amanhã. Dia livre ✨','Novo atendimento','new');
 // atenção
 const sinais=L.filter(a=>depPending(a)&&a.status!=='concluido'&&+en(a)>+now).slice(0,3);
 const rc=toRecall().slice(0,area==='make'?3:6),bd=birthdays().slice(0,3),ex=X()&&X().atencao?X().atencao():[];
 if(sinais.length||rc.length||bd.length||ex.length){
  h+='<h3 class="sec">Precisa de atenção</h3>';
  sinais.forEach(a=>h+=`<div class="card cli${R(i++)}"><div><div class="nm" style="font-weight:650">${esc(a.client_name)}</div><div class="sub">Sinal de ${brl(a.deposit)} pendente · ${dayLabel(st(a))}</div></div><button class="btn sm" data-act="pix" data-id="${esc(a.id)}">Cobrar Pix</button></div>`);
  bd.forEach(({c,diff})=>h+=`<div class="card cli${R(i++)}"><div><div class="nm" style="font-weight:650">${esc(c.name)}</div><div class="sub">${diff===0?'Faz aniversário hoje 🎂':'Aniversário em '+diff+(diff===1?' dia':' dias')}</div></div><button class="btn sm" data-act="bday" data-cid="${esc(c.id)}">Parabenizar</button></div>`);
  rc.forEach(r=>h+=`<div class="card cli${R(i++)}"><div><div class="nm" style="font-weight:650">${esc(r.c.name)}</div><div class="sub">${AR().retorno.linha(r)}</div></div><button class="btn sm" data-act="recall" data-cid="${esc(r.c.id)}">Chamar</button></div>`);
  ex.forEach(x=>h+=x);
 }
 return h;
}
function rAgenda(){
 const now=Date.now(),L=AP.slice().sort(byStart);
 const sets={
  proximos:L.filter(a=>live(a)&&a.status!=='concluido'&&+en(a)>=now),
  aguardando:L.filter(a=>a.status==='pendente'&&+en(a)>=now),
  historico:L.filter(a=>a.status==='concluido'||a.status==='cancelado'||+en(a)<now).reverse()
 };
 const idx=SEGS.findIndex(s=>s[0]===view.seg);
 let h=`<div class="seg" style="--n:4"><div class="pill" style="transform:translateX(${idx*100}%)"></div>${SEGS.map(([k,l])=>`<button data-act="seg" data-seg="${k}" class="${view.seg===k?'on':''}">${l}${k==='semana'?'':`<i>${sets[k].length}</i>`}</button>`).join('')}</div>`;
 if(window.Ped)h+=Ped.cartao(true)+Ped.cartaoLink();
 if(window.Cad)h+=Cad.botao();
 if(view.seg==='semana')return h+rSemana();
 const list=sets[view.seg];let i=0;
 if(!list.length)return h+empty(view.seg==='proximos'?'Nenhum atendimento marcado ainda.':view.seg==='aguardando'?'Ninguém aguardando confirmação 🎉':'Seu histórico aparece aqui.',view.seg==='proximos'?'Novo atendimento':'','new');
 let lastK='';
 for(const a of list){const k=dayKey(st(a));if(k!==lastK){lastK=k;h+=`<h3 class="sec">${dayLabel(st(a))}</h3>`}h+=card(a,i++)}
 return h;
}
const mondayOf=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
function wrow(a){
 const future=a.status!=='concluido'&&+en(a)>=Date.now();
 return`<div class="wr" data-act="edit" data-id="${esc(a.id)}"><div class="wt">${hhmm(st(a))}</div><div class="wm"><div class="wn">${esc(a.client_name)} <span class="mu">· ${esc(svcOf(a))}</span></div>${a.notes?`<div class="wnote">${esc(a.notes)}</div>`:''}<div class="badges">${badges(a)}</div></div>${future&&!a.reminded_at?`<button class="btn ghost sm" data-act="remind" data-id="${esc(a.id)}">Lembrar</button>`:''}</div>`;
}
function rSemana(){
 const mon=mondayOf(new Date());mon.setDate(mon.getDate()+view.week*7);
 const days=[...Array(7)].map((_,i)=>{const d=new Date(mon);d.setDate(d.getDate()+i);return d});
 const ws=dayKey(mon),we=dayKey(days[6]),tk=dayKey(new Date()),now=Date.now();
 const inWeek=AP.filter(a=>live(a)).sort(byStart).filter(a=>{const k=dayKey(st(a));return k>=ws&&k<=we});
 const open=inWeek.filter(a=>a.status!=='concluido'&&+en(a)>=now);
 const falta=open.filter(a=>!a.reminded_at).length,aguard=inWeek.filter(a=>a.status==='pendente'&&+en(a)>=now).length;
 const mn=d=>MESES[d.getMonth()].slice(0,3);
 let i=0,h=`<div class="wk"><button class="ibtn" data-act="wk" data-d="-1" aria-label="Semana anterior">‹</button><div class="wkt"><b>${days[0].getDate()} ${mn(days[0])} – ${days[6].getDate()} ${mn(days[6])}</b><div class="sub">${inWeek.length} ${inWeek.length===1?'atendimento':'atendimentos'}${aguard?' · '+aguard+' aguardando':''}${falta?' · '+falta+' sem lembrete':''}</div></div><button class="ibtn" data-act="wk" data-d="1" aria-label="Próxima semana">›</button></div>`;
 if(view.week!==0)h+='<button class="btn ghost sm" data-act="wk" data-d="0" style="margin-bottom:10px">Voltar para esta semana</button>';
 for(const d of days){
  const k=dayKey(d),list=inWeek.filter(a=>dayKey(st(a))===k),isT=k===tk;
  h+=`<div class="card day${isT?' today':''}${k<tk?' past':''}${list.length?'':' free'}${R(i++)}"><div class="dh"><div><b>${isT?'Hoje':WD[d.getDay()][0].toUpperCase()+WD[d.getDay()].slice(1)}</b> <span class="mu">${dShort(d)}${list.length?'':' · livre'}</span></div><div class="dh2">${list.length?`<span class="badge acc">${list.length}</span>`:''}<button class="x" data-act="new-day" data-date="${k}" aria-label="Agendar neste dia">+</button></div></div>${list.map(wrow).join('')}</div>`;
 }
 h+=`<h3 class="sec">Anotações da semana</h3><div class="card"><textarea id="wn" data-ws="${ws}" placeholder="${AR().semanaExemplo}">${esc(WN[ws]||'')}</textarea><div class="hint" id="wn-st">Salva sozinha</div></div>`;
 return h;
}
function rClientes(){
 let h=`<input class="search" id="q" type="search" placeholder="Buscar cliente…" value="${esc(q)}" autocomplete="off">`;
 const k=q.trim().toLowerCase(),L=CL.filter(c=>!k||c.name.toLowerCase().includes(k)||digits(c.phone).includes(digits(k)||'§')).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 if(!CL.length)return h+empty('Suas clientes aparecem aqui conforme você agenda.','Nova cliente','new');
 if(!L.length)return h+empty('Ninguém com esse nome.');
 let i=0;
 for(const c of L){
  const mine=AP.filter(a=>a.client_id===c.id&&live(a)),done=mine.filter(a=>a.status==='concluido').sort((a,b)=>+st(b)-+st(a))[0];
  h+=`<div class="card cli${R(i++)}" data-act="client" data-cid="${esc(c.id)}"><div style="min-width:0"><div class="nm" style="font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.name)}${mod('receita')&&c.allergies?' <span class="badge bad">⚠ alergia</span>':''}${X()&&X().seloCliente?X().seloCliente(c):''}</div><div class="sub">${mine.length} ${mine.length===1?'atendimento':'atendimentos'}${done?' · última '+dShort(st(done)):''}</div></div><button class="btn sm" data-act="book" data-cid="${esc(c.id)}">Agendar</button></div>`;
 }
 return h;
}
function rNumeros(){
 const now=new Date(),m0=new Date(now.getFullYear(),now.getMonth(),1),m1=new Date(now.getFullYear(),now.getMonth()+1,1);
 const act=AP.filter(live),inM=act.filter(a=>st(a)>=m0&&st(a)<m1);
 const rec=a=>a.paid?+a.price:a.deposit_paid?+a.deposit:0;
 const recebido=inM.reduce((s,a)=>s+rec(a),0),previsto=inM.reduce((s,a)=>s+(+a.price||0),0),areceber=inM.reduce((s,a)=>s+due(a),0);
 const n=inM.length,ticket=n?previsto/n:0,goal=meta();
 let h=`<div class="card accent"><div class="sub">Recebido em ${MESES[now.getMonth()]}</div><div class="big" data-count="${recebido}" data-money="1">0</div>
  ${goal>0?`<div class="meter"><i style="width:${animateNext?0:Math.min(100,recebido/goal*100)}%" data-w="${Math.min(100,recebido/goal*100)}"></i></div><div class="hint">${Math.round(recebido/goal*100)}% da meta de ${brl(goal)}</div><div class="meta-falta">${window.Rec?Rec.falta(recebido,goal,ticket):''}</div>`:'<div class="hint">Defina uma meta mensal em Ajustes para acompanhar aqui.</div>'}
  <div class="kpis"><div class="kpi"><b>${brl(previsto)}</b><span>previsto no mês</span></div><div class="kpi"><b>${brl(areceber)}</b><span>ainda a receber</span></div><div class="kpi"><b>${n}</b><span>atendimentos</span></div><div class="kpi"><b>${brl(ticket)}</b><span>ticket médio</span></div></div></div>`;
 h+=cartaoTrouxe();
 const feitos=inM.filter(a=>a.status==='concluido').length;
 if(feitos)h+=`<button type="button" class="card vip-entrada" data-act="retro"><i>✨</i><span><b>Meu mês em imagem</b><small>Pra postar nos stories (valores só se você quiser)</small></span><em>›</em></button>`;
 if(X()&&X().numeros)h+=X().numeros(inM);
 if(area==='make'&&window.Vip&&Vip.disponivel)h+=`<button type="button" class="card vip-entrada" data-vip="relatorio"><i>📊</i><span><b>Relatório do mês</b><small>Melhores clientes, serviços e planilha</small></span><em>${Vip.ativo()?'›':'👑'}</em></button>`;
 const months=[];for(let k=5;k>=0;k--){const a=new Date(now.getFullYear(),now.getMonth()-k,1),b=new Date(now.getFullYear(),now.getMonth()-k+1,1);months.push({l:MESES[a.getMonth()].slice(0,3),v:act.filter(x=>st(x)>=a&&st(x)<b).reduce((s,x)=>s+(+x.price||0),0)})}
 const mx=Math.max(1,...months.map(x=>x.v));
 h+=`<h3 class="sec">Últimos 6 meses</h3><div class="card"><div class="bars ${animateNext?'':'go'}" id="bars">${months.map((x,i)=>`<div class="bar" style="--i:${i}"><em>${x.v>=1000?(x.v/1000).toFixed(1).replace('.0','')+'k':x.v?Math.round(x.v):''}</em><i style="height:${Math.max(4,x.v/mx*100)}%"></i><span>${x.l}</span></div>`).join('')}</div></div>`;
 const since=Date.now()-90*DAY,cnt={};act.filter(a=>+st(a)>=since).forEach(a=>cnt[a.kind]=(cnt[a.kind]||0)+1);
 const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]);
 if(top.length)h+=`<h3 class="sec">O que mais sai (90 dias)</h3><div class="card">${top.map(([k,v])=>`<div class="cli" style="cursor:default;padding:5px 0"><span>${kindDe(k).label}</span><b>${v}</b></div>`).join('')}</div>`;
 return h;
}

/* ---------- render principal ---------- */
/* acesso vencido (ou nunca liberado): mostra o que é dela, sem deixar anotar coisa nova */
const faixaTrava=()=>semAcesso()?`<div class="card trava"><div><b>🔒 ${AR().nome} está só pra consulta</b><div class="sub">Libere o acesso pra marcar e editar de novo.</div></div><button type="button" class="btn sm" data-vip="planos">Liberar</button></div>`:'';
function pintarArea(){
 const c=$('#area-chip');if(c){c.innerHTML=`${AR().icone} ${AR().nome} <span aria-hidden="true">▾</span>`;c.setAttribute('aria-label','Sisteminha: '+AR().nome+'. Trocar')}
 document.body.dataset.area=area;
}
function pintarMusica(){
 if(!window.Musica)return;
 const q=Musica.querido;
 ['#btn-musica','#btn-musica-login'].forEach(sel=>{const b=$(sel);if(!b)return;
  b.innerHTML=q?IC.nota:IC.notaOff;b.classList.toggle('on',q);b.classList.toggle('carregando',Musica.preparando);
  b.setAttribute('aria-pressed',q?'true':'false');b.setAttribute('aria-label',q?'Desligar a música de fundo':'Ligar a música de fundo');
 });
}
if(window.Musica){Musica.aoMudar(pintarMusica);pintarMusica()}
function render(){
 if(!P)return;
 if(!(sheetOpen&&F&&F._settings))applyBrand();
 $('#shopname').textContent=P.brand_name||(MK.session()&&MK.session().user&&MK.session().user.email)||'';
 $('#btn-sound').innerHTML=soundOn?IC.volOn:IC.volOff;$('#btn-set').innerHTML=IC.gear;$('#btn-menu').innerHTML=IC.menu;pintarMenu();pintarMusica();
 pintarArea();
 const fab=$('#fab');fab.innerHTML=IC.plus;fab.classList.toggle('hide',tab==='numeros'||tab==='vitrine'||tab==='vantagens'||(tab==='studio'&&!(X()&&X().fab)));
 const sc=$('#s-'+tab);
 const fn={hoje:rHoje,agenda:rAgenda,clientes:rClientes,numeros:rNumeros,studio:()=>X()?X().render():'',vitrine:()=>window.Vitrine?Vitrine.render():'',vantagens:()=>window.Vip?Vip.vantagens():''}[tab];
 if(window.Guia)Guia.aoRender(tab);
 const keepQ=document.activeElement&&sc.contains(document.activeElement)&&/^(q|q-prod)$/.test(document.activeElement.id)?document.activeElement.id:'';
 sc.innerHTML=(tab==='vitrine'||tab==='vantagens'?'':faixaTrava())+fn();
 if(tab==='vitrine'&&window.Vitrine)Vitrine.depois(sc);
 countUp(sc);
 if(tab==='agenda')slide($('.seg .pill',sc),view.segPrev,SEGS.findIndex(s=>s[0]===view.seg));
 if(tab==='numeros'){requestAnimationFrame(()=>requestAnimationFrame(()=>{const b=$('#bars',sc);b&&b.classList.add('go');$$('.meter i',sc).forEach(m=>m.style.width=m.dataset.w+'%')}))}
 if(keepQ){const el=$('#'+keepQ);el.focus();el.setSelectionRange(el.value.length,el.value.length)}
}
function go(name,quiet){
 const i=abas().indexOf(name);if(i<0)return;const prev=tabIdx;
 tabIdx=i;tab=name;
 $$('.screen').forEach(s=>s.classList.remove('on','inR','inL'));
 const sc=$('#s-'+name);sc.classList.add('on');
 if(!quiet&&prev!==i){sc.classList.add(i>prev?'inR':'inL');animateNext=true;SND.tab()}
 const nv=abasNav(),ni=nv.indexOf(name),np=navIdx;navIdx=ni;
 $$('.tab').forEach((t,j)=>t.classList.toggle('on',j===ni));
 $('#nav').classList.toggle('fora',ni<0);
 if(ni>=0)slide($('nav .pill'),quiet||np<0?-1:np,ni);
 $('#title').textContent=tituloDe(name);
 view.segPrev=SEGS.findIndex(s=>s[0]===view.seg);
 render();animateNext=false;if(!quiet&&prev!==i)sc.scrollTop=0;
}

/* ---------- folhas (sheets) ---------- */
let sheetOpen=false;
function openSheet(html){
 $('#sheet-body').innerHTML=html;$('#back').classList.add('on');$('#sheet').classList.add('on');$('#sheet').scrollTop=0;
 if(!sheetOpen)SND.open();sheetOpen=true;
}
function closeSheet(){
 if(!sheetOpen)return;sheetOpen=false;if(window.Voz)Voz.fechouFolha();
 $('#back').classList.remove('on');$('#sheet').classList.remove('on');SND.close();F=null;if(P)applyBrand();
 const a=document.activeElement;a&&a.blur&&a.blur();
}
const chips=(arr,cur,attr)=>arr.map(v=>`<button type="button" class="chip${v===cur?' on':''}" ${attr}="${esc(v)}">${esc(v)}</button>`).join('');

/* --- atendimento --- */
let F=null;
const nextSlot=()=>{const d=new Date();d.setMinutes(0,0,0);d.setHours(d.getHours()+1);if(d.getHours()>=20||d.getHours()<7){d.setDate(d.getDate()+(d.getHours()>=20?1:0));d.setHours(9)}return d};
const kitItems=k=>AR().kit(k);
const barrado=()=>{if(!semAcesso())return false;SND.warn();if(window.Vip)Vip.oferta(area);return true};
function openAppt(id,pre={}){
 const a=id?AP.find(x=>x.id===id):null;if(id&&!a)return;
 if(!a&&barrado())return;
 const c0=a?cl(a.client_id):(pre.cid?cl(pre.cid):null);
 const d0=a?st(a):(pre.date?mkDate(pre.date,'09:00'):nextSlot());
 const w=a&&a.wedding;
 F={id:a?a.id:null,pedido:pre.pedido||null,kind:a?a.kind:(pre.kind&&AR().kinds[pre.kind]?pre.kind:AR().inicial),det:{...((a&&a.detalhes)||{})},cid:c0?c0.id:null,status:a?a.status:'confirmado',paid:a?a.paid:false,depPaid:a?a.deposit_paid:false,ack:false,
    wp:w?{ceremony:w.ceremony,margin:w.margin,venueMin:w.venueMin,buffer:w.buffer,setup:w.setup}:{ceremony:'16:00',margin:30,venueMin:20,buffer:10,setup:20},
    people:w&&w.people?w.people.map(p=>({...p})):[{name:'Madrinha',min:50},{name:'Mãe da noiva',min:60},{name:'Noiva',min:120}],
    useWp:!!(w&&w.use),checked:new Set(a?a.kit_checked||[]:[])};
 const name=a?a.client_name:(c0?c0.name:(pre.name||''));
 const dateS=dayKey(d0),timeS=pre.time||hhmm(d0);
 openSheet(`<h2>${a?'Editar atendimento':'Novo atendimento'}</h2>
  <label for="f-client">Cliente</label><input id="f-client" list="dl-cli" value="${esc(name)}" placeholder="Nome da cliente" autocomplete="off"><datalist id="dl-cli">${CL.map(c=>`<option value="${esc(c.name)}">`).join('')}</datalist>
  <label for="f-phone">WhatsApp</label><input id="f-phone" inputmode="tel" value="${esc(c0?c0.phone||'':(pre.phone||''))}" placeholder="(51) 99999-9999">
  <label>Serviço</label><div class="chips" id="kinds">${Object.entries(AR().kinds).map(([k,v])=>`<button type="button" class="chip${F.kind===k?' on':''}" data-act="kind" data-kind="${k}">${v.label}</button>`).join('')}</div>
  <label for="f-svc">Detalhe (opcional)</label><input id="f-svc" value="${esc(a&&a.service&&a.service!==kindDe(a.kind).label?a.service:'')}" placeholder="${AR().exServico}">
  <div class="row2"><div><label for="f-date">Data</label><input id="f-date" type="date" value="${dateS}"></div><div><label for="f-time">Hora</label><input id="f-time" type="time" value="${timeS}"></div></div>
  <div class="row2"><div><label for="f-dur">Duração (min)</label><input id="f-dur" type="number" inputmode="numeric" min="5" step="5" value="${a?a.duration_min:(pre.dur||kindDe(F.kind).min)}"></div>${mod('deslocamento')?`<div><label for="f-travel">Trânsito até lá (min)</label><input id="f-travel" type="number" inputmode="numeric" min="0" step="5" value="${a?a.travel_min:0}"></div>`:'<div></div>'}</div>
  <label for="f-loc">Local</label><input id="f-loc" value="${esc(a?a.location||'':'')}" placeholder="Studio, casa da cliente, endereço…">
  ${mod('deslocamento')?'<div class="hint">O trânsito é usado para a hora de sair, para o aviso no celular e para alertar horário apertado.</div>':''}
  <div class="row2"><div><label for="f-price">Valor (R$)</label><input id="f-price" inputmode="decimal" value="${a&&a.price?String(a.price).replace('.',','):''}" placeholder="0"></div>
  ${mod('pix')?`<div><label for="f-dep">Sinal (R$)</label><input id="f-dep" inputmode="decimal" value="${a&&a.deposit?String(a.deposit).replace('.',','):''}" placeholder="0"></div>`:'<div></div>'}</div>
  <div class="chips" id="paychips">${mod('pix')?`<button type="button" class="chip${F.depPaid?' on':''}" data-act="tg" data-k="depPaid">Sinal recebido</button>`:''}<button type="button" class="chip${F.paid?' on':''}" data-act="tg" data-k="paid">Pago por completo</button></div>
  <label>Situação</label><div class="chips" id="stat">${[['pendente','Aguardando'],['confirmado','Confirmado'],['concluido','Concluído'],['cancelado','Cancelado']].map(([k,l])=>`<button type="button" class="chip${F.status===k?' on':''}" data-act="stat" data-s="${k}">${l}</button>`).join('')}</div>
  <div id="nvwrap">${nvHTML()}</div>
  ${mod('receita')?(X()?X().formAppt(a):`<label for="f-recipe">Receita da make (produtos e tons usados)</label><textarea id="f-recipe" placeholder="Ex.: base Fenty 230, corretivo 20N, sombra Morphe 35O…">${esc(a?a.recipe||'':'')}</textarea><div class="chips"><button type="button" class="chip" data-act="last-recipe">Usar a última receita dela</button></div>`):''}
  ${mod('vespera')?`<label>Kit do dia</label><div class="kit" id="kit">${kitHTML()}</div>`:''}
  <label for="f-notes">Anotações (aparecem no board da semana)</label><textarea id="f-notes">${esc(a?a.notes||'':(pre.notes||''))}</textarea>
  <div class="err" id="cf" role="alert"></div>
  <div class="actions"><button class="btn" id="f-save" data-act="save-appt">Salvar</button></div>
  ${a?`<div class="actions" style="margin-top:8px"><button class="btn ghost" data-act="cal" data-id="${a.id}">Calendário</button>${mod('pix')?`<button class="btn ghost" data-act="pix" data-id="${a.id}">Pix</button>`:''}<button class="btn ghost" data-act="wa-confirm" data-id="${a.id}">WhatsApp</button></div>${area==='make'&&window.Vip&&Vip.disponivel?`<div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-vip="orcamento" data-id="${a.id}">👑 Orçamento em imagem</button></div>`:''}${X()&&X().botoesAppt?X().botoesAppt(a):''}<div class="actions" style="margin-top:8px"><button class="btn ghost" data-act="del-appt" data-id="${a.id}">Apagar atendimento</button></div>`:''}`);
 if(F.kind==='noiva'&&mod('noiva'))nvPreview();
 if(X()&&X().aoMudarKind)X().aoMudarKind(F.kind);
}
function kitHTML(){return kitItems(F.kind).map(k=>`<label><input type="checkbox" data-kit="${esc(k)}" ${F.checked.has(k)?'checked':''}>${esc(k)}</label>`).join('')}
function nvHTML(){
 if(!(mod('noiva')&&F.kind==='noiva'))return'';
 const w=F.wp;
 return`<div class="card accent" style="margin-top:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><b>Cronograma da noiva</b><div class="hint" style="margin:2px 0 0">Calcula de trás pra frente a partir da cerimônia</div></div><button type="button" class="sw${F.useWp?' on':''}" id="w-use" data-act="wp-toggle" aria-label="Usar cronograma" aria-pressed="${F.useWp}"></button></div>
  <div id="nv-body" style="display:${F.useWp?'block':'none'}">
  <div class="row2"><div><label for="w-cer">Cerimônia às</label><input id="w-cer" data-nv type="time" value="${esc(w.ceremony)}"></div><div><label for="w-margin">Chegar antes (min)</label><input id="w-margin" data-nv type="number" inputmode="numeric" value="${w.margin}"></div></div>
  <div class="row3"><div><label for="w-venue">Make → local (min)</label><input id="w-venue" data-nv type="number" inputmode="numeric" value="${w.venueMin}"></div><div><label for="w-buffer">Intervalo (min)</label><input id="w-buffer" data-nv type="number" inputmode="numeric" value="${w.buffer}"></div><div><label for="w-setup">Montar kit (min)</label><input id="w-setup" data-nv type="number" inputmode="numeric" value="${w.setup}"></div></div>
  <label>Quem vai se maquiar (a última pessoa da lista, a noiva, termina por último)</label>
  <div id="nv-people">${peopleHTML()}</div>
  <div class="actions" style="margin-top:10px"><button type="button" class="btn ghost sm" data-act="wp-add">+ Pessoa</button><button type="button" class="btn ghost sm" data-act="wp-share">Mandar pra noiva</button></div>
  <div id="nv-out"></div></div></div>`;
}
const peopleHTML=()=>F.people.map((p,i)=>`<div class="pr"><input data-nv data-pn="${i}" value="${esc(p.name)}" placeholder="Nome" aria-label="Nome"><input data-nv data-pm="${i}" type="number" inputmode="numeric" value="${p.min}" aria-label="Minutos"><button type="button" class="x" data-act="wp-del" data-i="${i}" aria-label="Remover">×</button></div>`).join('');
function readWp(){
 const g=id=>$('#'+id);if(!g('w-cer'))return;
 F.wp={ceremony:g('w-cer').value||'16:00',margin:+g('w-margin').value||0,venueMin:+g('w-venue').value||0,buffer:+g('w-buffer').value||0,setup:+g('w-setup').value||0};
 $$('[data-pn]').forEach(el=>{const p=F.people[+el.dataset.pn];if(p)p.name=el.value});
 $$('[data-pm]').forEach(el=>{const p=F.people[+el.dataset.pm];if(p)p.min=Math.max(0,+el.value||0)});
}
function nvPlan(){readWp();const tr=+($('#f-travel')&&$('#f-travel').value)||0;return MK.planWedding({...F.wp,people:F.people},tr)}
function nvPreview(){
 const out=$('#nv-out');if(!out)return;
 const plan=nvPlan(),tr=+($('#f-travel')&&$('#f-travel').value)||0;
 if(!plan.items.length){out.innerHTML='';return}
 out.innerHTML=`<ul class="tl">${tr>0&&mod('deslocamento')?`<li><b>${fmtMin(plan.leaveAt)}</b> Sair de casa</li>`:''}<li><b>${fmtMin(plan.setupAt)}</b> Montar o kit</li>${plan.items.map(i=>`<li><b>${fmtMin(i.start)}</b> ${esc(i.name||'—')} <span class="mu">· ${i.min} min</span></li>`).join('')}<li class="m"><b>${esc(F.wp.ceremony)}</b> Cerimônia</li></ul>`;
 if(F.useWp){const t=$('#f-time'),d=$('#f-dur');if(plan.start!=null&&plan.start>=0){t.value=fmtMin(plan.start);d.value=plan.span}t.disabled=d.disabled=true}
}
function refreshKind(){
 $$('#kinds .chip').forEach(c=>c.classList.toggle('on',c.dataset.kind===F.kind));
 if(!F.id)$('#f-dur').value=kindDe(F.kind).min;
 $('#nvwrap').innerHTML=nvHTML();if(F.kind==='noiva'&&mod('noiva'))nvPreview();
 const k=$('#kit');if(k)k.innerHTML=kitHTML();
 if(X()&&X().aoMudarKind)X().aoMudarKind(F.kind);
 const t=$('#f-time'),d=$('#f-dur');if(!(F.useWp&&F.kind==='noiva')){t.disabled=d.disabled=false}
}
function findClient(name,phone){
 const n=name.trim().toLowerCase(),p=digits(phone).slice(-9);
 return CL.find(c=>c.name.trim().toLowerCase()===n)||(p.length>=8?CL.find(c=>digits(c.phone).slice(-9)===p):null)||null;
}
async function saveAppt(){
 const name=$('#f-client').value.trim(),date=$('#f-date').value,time=$('#f-time').value;
 let bad=false;
 if(!name){$('#f-client').classList.add('bad');bad=true}
 if(!date){$('#f-date').classList.add('bad');bad=true}
 if(!time){$('#f-time').classList.add('bad');bad=true}
 if(bad){SND.warn();vib(30);setTimeout(()=>$$('.bad').forEach(e=>e.classList.remove('bad')),600);return}
 const useWp=F.useWp&&F.kind==='noiva'&&mod('noiva');
 let start=mkDate(date,time),dur=Math.max(5,parseInt($('#f-dur').value)||kindDe(F.kind).min),wedding=null;
 if(useWp){const plan=nvPlan();if(plan.items.length){start=mkDate(date,fmtMin(plan.start));dur=Math.max(5,plan.span);wedding={...F.wp,people:F.people.map(p=>({name:p.name,min:p.min})),use:true}}}
 else if(F.kind==='noiva'&&mod('noiva')&&F.id){const old=AP.find(x=>x.id===F.id);if(old&&old.wedding)wedding={...old.wedding,use:false}}
 const phone=digits($('#f-phone').value);
 let client=findClient(name,phone),newClient=null;
 if(!client){newClient={id:uuid(),area,ficha:{},name,phone:phone||null,birthday:null,skin_tone:null,undertone:null,skin_type:null,allergies:null,notes:null,recall_at:null,demo:false,created_at:new Date().toISOString()};client=newClient}
 const old=F.id?AP.find(x=>x.id===F.id):null;
 const proprio=X()&&mod('receita')?X().lerAppt():null;
 const row={id:F.id||uuid(),area,detalhes:proprio?proprio.detalhes:((old&&old.detalhes)||{}),client_id:client.id,client_name:name,kind:F.kind,service:$('#f-svc').value.trim()||kindDe(F.kind).label,starts_at:start.toISOString(),duration_min:dur,
  travel_min:mod('deslocamento')?Math.max(0,parseInt($('#f-travel').value)||0):(old?old.travel_min:0),location:$('#f-loc').value.trim()||null,
  price:parsePrice($('#f-price').value),deposit:mod('pix')?parsePrice($('#f-dep').value):(old?old.deposit:0),deposit_paid:mod('pix')?F.depPaid:(old?old.deposit_paid:false),
  paid:F.paid,status:F.status,recipe:proprio?proprio.recipe:mod('receita')?($('#f-recipe').value.trim()||null):(old?old.recipe:null),
  kit_checked:mod('vespera')?$$('#kit input:checked').map(i=>i.dataset.kit):(old?old.kit_checked:[]),wedding,notes:$('#f-notes').value.trim()||null,
  reminded_at:old&&old.starts_at===start.toISOString()?old.reminded_at:null,demo:old?old.demo:false,created_at:old?old.created_at:new Date().toISOString()};
 // de onde veio: do link de agendamento ou de um "chamar de volta" dos últimos 30 dias
 const origem=old?old.detalhes&&old.detalhes.origem:F.pedido?'link':client.recall_at&&Date.now()-+new Date(client.recall_at)<30*DAY?'retorno':null;
 if(origem)row.detalhes={...row.detalhes,origem};
 if(row.paid){row.deposit_paid=row.deposit_paid||row.deposit>0}
 // avisos de choque / trânsito (confirma na 2ª vez)
 if(row.status!=='cancelado'&&!F.ack){const cf=conflicts(row);if(cf.length){F.ack=true;$('#cf').textContent='⚠ '+cf.join(' · ');$('#f-save').textContent='Salvar mesmo assim';SND.warn();vib(30);return}}
 const wasNewClient=!!newClient,pedido=F.pedido||null;
 // se tinha cliente e o telefone mudou/preencheu, atualiza a ficha
 let phonePatch=null;if(client&&!newClient&&phone&&digits(client.phone)!==phone)phonePatch=phone;
 const ok=await mut(()=>{
  if(newClient)CL.push(newClient);
  if(phonePatch)cl(client.id).phone=phonePatch;
  const i=AP.findIndex(x=>x.id===row.id);if(i>=0)AP[i]=row;else AP.push(row);
 },async()=>{
  if(newClient)await MK.db.ins('clients',newClient);
  if(phonePatch)await MK.db.upd('clients',client.id,{phone:phonePatch});
  const {created_at,...rest}=row;
  if(old)await MK.db.upd('appointments',row.id,rest);else await MK.db.ins('appointments',rest);
 });
 if(ok===false)return;
 closeSheet();SND.save();vib(12);toast(old?'Atendimento salvo ✓':'Agendado ✓');
 if(pedido&&window.Ped)Ped.fechou(pedido,row.id);
 if(!old&&window.Seq)Seq.primeiraVitoria();
 if(row.status==='concluido')vitoriaVip();
 if(!old&&tab!=='agenda'&&tab!=='hoje')go('agenda');
}

/* --- cliente --- */
function openClient(id){
 const c=id?cl(id):null;if(id&&!c)return;
 if(!c&&barrado())return;
 const hist=c?AP.filter(a=>a.client_id===c.id&&live(a)).sort((a,b)=>+st(b)-+st(a)).slice(0,area==='make'?5:8):[];
 F={id:c?c.id:null,tone:c?c.undertone:null,skin:c?c.skin_type:null,ficha:{...((c&&c.ficha)||{})}};
 openSheet(`<h2>${c?esc(c.name):'Nova cliente'}</h2>
  <label for="c-name">Nome</label><input id="c-name" value="${esc(c?c.name:'')}" placeholder="Nome da cliente">
  <div class="row2"><div><label for="c-phone">WhatsApp</label><input id="c-phone" inputmode="tel" value="${esc(c?c.phone||'':'')}" placeholder="(51) 99999-9999"></div><div><label for="c-bday">Aniversário</label><input id="c-bday" type="date" value="${esc(c?c.birthday||'':'')}"></div></div>
  ${mod('receita')?(X()?X().formCliente(c):`<label>Subtom da pele</label><div class="chips" id="c-tone">${chips(TONES,F.tone,'data-tone')}</div>
  <label>Tipo de pele</label><div class="chips" id="c-skin">${chips(SKINS,F.skin,'data-skin')}</div>
  <label for="c-tom">Tom (base que usa)</label><input id="c-tom" value="${esc(c?c.skin_tone||'':'')}" placeholder="Ex.: média 230">
  <label for="c-all">Alergias e sensibilidades</label><input id="c-all" value="${esc(c?c.allergies||'':'')}" placeholder="Ex.: látex, cola de cílios">`):''}
  <label for="c-notes">Observações</label><textarea id="c-notes">${esc(c?c.notes||'':'')}</textarea>
  ${c&&X()&&X().clienteExtra?X().clienteExtra(c):''}
  ${hist.length?`<h3 class="sec" style="margin-top:16px">Últimos atendimentos</h3>${hist.map(a=>`<div class="card" style="padding:10px 12px;margin-bottom:6px"><b>${dShort(st(a))}</b> · ${esc(svcOf(a))}${a.recipe?`<div class="sub">${esc(a.recipe.slice(0,110))}${a.recipe.length>110?'…':''}</div>`:''}</div>`).join('')}`:''}
  <div class="actions"><button class="btn" data-act="save-client">Salvar</button></div>
  ${c?`<div class="actions" style="margin-top:8px"><button class="btn ghost" data-act="book" data-cid="${c.id}">Agendar</button><button class="btn ghost" data-act="wa-client" data-cid="${c.id}">WhatsApp</button><button class="btn ghost" data-act="del-client" data-cid="${c.id}">Apagar</button></div>`:''}`);
}
async function saveClient(){
 const name=$('#c-name').value.trim();
 if(!name){$('#c-name').classList.add('bad');SND.warn();setTimeout(()=>$('#c-name').classList.remove('bad'),600);return}
 const old=F.id?cl(F.id):null,g=id=>$('#'+id);
 const proprio=X()&&mod('receita')?X().lerCliente():null;
 const row={id:F.id||uuid(),area,ficha:proprio?proprio.ficha:((old&&old.ficha)||{}),name,phone:digits(g('c-phone').value)||null,birthday:g('c-bday').value||null,
  skin_tone:g('c-tom')?g('c-tom').value.trim()||null:(old?old.skin_tone:null),undertone:mod('receita')&&area==='make'?F.tone||null:(old?old.undertone:null),skin_type:mod('receita')&&area==='make'?F.skin||null:(old?old.skin_type:null),
  allergies:g('c-all')?g('c-all').value.trim()||null:(old?old.allergies:null),notes:g('c-notes').value.trim()||null,recall_at:old?old.recall_at:null,demo:old?old.demo:false,created_at:old?old.created_at:new Date().toISOString()};
 const ok=await mut(()=>{const i=CL.findIndex(x=>x.id===row.id);if(i>=0)CL[i]=row;else CL.push(row);
  AP.forEach(a=>{if(a.client_id===row.id)a.client_name=row.name})},
 async()=>{const {created_at,...rest}=row;if(old){await MK.db.upd('clients',row.id,rest);if(old.name!==name)await MK.http(`/rest/v1/appointments?client_id=eq.${encodeURIComponent(row.id)}`,{method:'PATCH',body:{client_name:name},headers:{Prefer:'return=minimal'}})}else await MK.db.ins('clients',rest)});
 if(ok===false)return;
 closeSheet();SND.save();toast('Cliente salva ✓');
}

/* --- Pix --- */
function openPix(id){
 const a=AP.find(x=>x.id===id);if(!a)return;
 if(!P.pix_key){toast('Cadastre sua chave Pix em Ajustes primeiro');return openSettings()}
 const sinal=a.deposit>0&&!a.deposit_paid,amount=sinal?a.deposit:due(a);
 if(!(amount>0)){toast('Nada a cobrar neste atendimento');return}
 const code=MK.pixCode(P.pix_key,P.brand_name||'Studio',P.pix_city||'Brasil',amount,AR().txid+a.id.replace(/-/g,'').slice(0,10));
 F={pix:code,pixId:a.id,amount,sinal};
 openSheet(`<h2>${sinal?'Sinal':'Pagamento'} · ${brl(amount)}</h2><div class="sub">${esc(a.client_name)} · ${dayLabel(st(a))} às ${hhmm(st(a))}</div>
  <div class="pix" id="pix-code">${esc(code)}</div>
  <div class="hint">Pix copia e cola. A cliente cola no app do banco e paga para ${esc(P.brand_name||'você')}.</div>
  <div class="actions"><button class="btn" data-act="pix-copy">Copiar código</button><button class="btn ghost" data-act="pix-wa">Enviar no WhatsApp</button></div>
  <div class="actions" style="margin-top:8px"><button class="btn ok" data-act="pix-paid">${sinal?'Sinal recebido ✓':'Recebi ✓'}</button></div>`);
}
async function copyText(t){
 try{await navigator.clipboard.writeText(t);return true}catch(e){
  try{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok}catch(_){return false}
 }
}

/* --- ajustes --- */
async function openSettings(){
 const c=cfg(),mods=AR().mods;
 F={color:P.brand_color,mods:area==='make'?{...(P.modules||{})}:{...c,vespera:!!(P.modules||{}).vespera},_settings:true};
 openSheet(`<h2>Ajustes · ${AR().icone} ${AR().nome}</h2>
  <div class="sec2">Sua marca</div>
  <label for="s-brand">Nome do studio</label><input id="s-brand" value="${esc(P.brand_name||'')}" placeholder="Ex.: Studio Julia">
  <label>Cor do app</label><div class="colors" id="s-colors">${PRESETS.map(c=>`<button type="button" class="dot${c.toLowerCase()===String(F.color).toLowerCase()?' on':''}" style="background:${c}" data-act="color" data-c="${c}" aria-label="Cor ${c}"></button>`).join('')}<input id="s-color" type="color" value="${esc(F.color)}" style="width:48px" aria-label="Outra cor"></div>${window.Vip&&Vip.tema()?'<div class="hint">Um tema VIP está ligado. Escolher uma cor aqui desliga o tema.</div>':''}
  <div class="sec2">Módulos — ligue só o que você usa</div>
  ${mods.map(x=>`<div class="mod"><div><b>${x.n}</b><span>${x.d}</span></div><button type="button" class="sw${F.mods[x.k]&&!x.soon?' on':''}" data-act="mod" data-k="${x.k}" ${x.soon?'disabled':''} aria-label="${x.n}" aria-pressed="${!!F.mods[x.k]}"></button></div>`).join('')}
  <div class="sec2">Pix do sinal</div>
  <label for="s-pix">Chave Pix</label><input id="s-pix" value="${esc(P.pix_key||'')}" placeholder="CPF, e-mail, +5551999999999 ou chave aleatória" autocapitalize="off"><div class="hint">Digite exatamente como está cadastrada no banco. Telefone vai com +55.</div>
  <label for="s-city">Cidade</label><input id="s-city" value="${esc(P.pix_city||'')}" placeholder="Ex.: São Leopoldo">
  <div class="sec2">Avisos no celular</div>
  <div class="hint" id="push-st">Verificando…</div>
  <div class="actions" style="margin-top:8px" id="push-btns"></div>
  <label for="s-lead">Lembrete antes de cada atendimento</label><select id="s-lead">${[30,60,90,120,180].map(v=>`<option value="${v}"${v===(P.appt_lead_min||60)?' selected':''}>${v<60?v+' min':Math.floor(v/60)+'h'+(v%60?pad(v%60):'')} antes</option>`).join('')}</select><div class="hint">Se o atendimento tem trânsito, o aviso chega antes, somando o tempo de deslocamento.</div>
  <div class="row2"><div><label for="s-rem">Resumo de amanhã às</label><input id="s-rem" type="time" value="${esc(String(P.reminder_time||'20:00').slice(0,5))}"></div><div><label for="s-recall">${AR().retorno.campo}</label><input id="s-recall" type="number" inputmode="numeric" min="7" value="${diasRetorno()}"></div></div>
  <label for="s-goal">Meta mensal (R$)</label><input id="s-goal" inputmode="decimal" value="${meta()?String(meta()).replace('.',','):''}" placeholder="0">
  <div class="actions"><button class="btn" data-act="save-set">Salvar ajustes</button></div>
  ${window.Vip&&Vip.disponivel?`<div class="sec2">Meus sisteminhas</div>
  <div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-act="areas">🔁 Trocar de sisteminha</button><button type="button" class="btn ghost" data-vip="planos">💳 Planos</button></div>
  <div class="sec2">Área VIP 👑</div>
  ${area==='make'?`<div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-vip="temas">🎨 Temas</button><button type="button" class="btn ghost" data-vip="mensagens">💬 Mensagens</button></div>`:''}
  <div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-vip="abrir">👑 VIP ${AR().nome} e convites</button></div>`:''}
  ${window.Seq?Seq.ajustes():''}
  <div class="sec2">App na tela inicial</div>
  <div id="inst-sec">${isStandalone()?'<div class="hint">Já está instalado neste aparelho ✓</div>':botoesInstalar()}</div>
  <div class="sec2">Atualizar o app</div>
  <div class="hint">${versaoApp&&/v(\d+)/.test(versaoApp)?'Versão '+versaoApp.match(/v(\d+)/)[1]+'. ':''}O app se atualiza sozinho. Se quiser conferir agora, toque abaixo (se mexeu em algum ajuste, salve antes).</div>
  <div class="actions" style="margin-top:8px"><button class="btn ghost" data-act="atualizar">🔄 Atualizar para a versão mais recente</button></div>
  <div class="sec2">Seus dados</div>
  <div class="actions" style="margin-top:8px"><button class="btn ghost" data-act="export">Baixar meus dados</button></div>
  <div class="actions" style="margin-top:8px"><button class="btn ghost" data-act="rm-demo">Apagar exemplos</button><button class="btn ghost" data-act="logout">Sair</button></div>
  <div class="actions" style="margin-top:8px"><button class="btn ghost" data-act="wipe">Apagar tudo de ${AR().nome}</button></div>
  <div class="hint">Os dados das suas clientes ficam só na sua conta. Para excluir a conta inteira, fale com o suporte.</div>
  <div class="actions" style="margin-top:14px"><button class="btn ghost" data-act="tour">✨ Ver o tutorial da Nuvi</button></div>`);
 pushUI();
}
async function pushUI(){
 const stt=await MK.pushState(),el=$('#push-st'),b=$('#push-btns');if(!el)return;
 const ios=isIOS()&&!isStandalone();
 if(stt==='unsupported'||ios){el.textContent=ios?'No iPhone, os avisos só funcionam depois de instalar o app na tela inicial.':'Este aparelho/navegador não suporta avisos.';b.innerHTML=ios?'<button class="btn ghost" data-act="install">Como instalar</button>':'';return}
 if(stt==='denied'){el.textContent='Avisos bloqueados. Libere as notificações deste site nas configurações do navegador.';b.innerHTML='';return}
 if(stt==='on'){el.textContent='Avisos ligados neste aparelho ✓';b.innerHTML='<button class="btn ghost" data-act="push-test">Enviar teste</button><button class="btn ghost" data-act="push-off">Desligar</button>';return}
 el.textContent='Receba no celular o resumo do dia seguinte, mesmo com o app fechado.';b.innerHTML='<button class="btn" data-act="push-on">Ativar avisos neste aparelho</button>';
}
async function saveSettings(manter){
 const pix=$('#s-pix').value.trim()||null,dias=Math.min(365,Math.max(7,parseInt($('#s-recall').value)||AR().retorno.padrao)),metaV=parsePrice($('#s-goal').value);
 const patch={brand_name:$('#s-brand').value.trim()||null,brand_color:F.color,pix_key:pix,pix_city:$('#s-city').value.trim()||null,
  reminder_time:($('#s-rem').value||'20:00')+':00',appt_lead_min:parseInt($('#s-lead').value)||60};
 let modules;
 if(area==='make'){
  // msgs, tema, guia e os outros sisteminhas são guardados em outros lugares: aqui vale sempre o que está no perfil
  const {msgs,tema,guia,cabelo,unhas,...chaves}=F.mods;modules={...(P.modules||{}),...chaves};
  patch.recall_days=dias;patch.goal=metaV;
 }else{
  const chaves={};AR().mods.forEach(x=>{if(!x.soon&&!GLOBAIS.includes(x.k))chaves[x.k]=!!F.mods[x.k]});
  modules=comCfg({...chaves,retorno_dias:dias,meta:metaV});modules.vespera=!!F.mods.vespera;
 }
 if(F.trocouCor&&modules.tema)modules.tema='';
 patch.modules=modules;
 const ok=await mut(()=>{P={...P,...patch}},()=>MK.db.upd('profiles',P.id,patch));
 if(ok===false)return false;
 if(manter!==true){closeSheet();SND.save();toast('Ajustes salvos ✓')}
 return true;
}

/* --- primeira vez: tutorial da Nuvi (guia.js) --- */
const guiaChave=()=>{const u=MK.session()&&MK.session().user;return'make-guia-'+((u&&u.id)||(P&&P.id)||'')+(area==='make'?'':':'+area)};
function guiaPendente(){
 if(!P||$('#app').hidden||semGuia||semAcesso())return false;
 if(cfg().guia)return false;
 try{return!localStorage.getItem(guiaChave())}catch(e){return true}
}
async function marcarGuia(){
 if(!P)return;try{localStorage.setItem(guiaChave(),'1')}catch(e){}
 if(cfg().guia)return;
 P.modules=comCfg({guia:true});if(F&&F._settings&&F.mods)F.mods.guia=true;saveCache();
 try{await MK.db.upd('profiles',P.id,{modules:P.modules})}catch(e){} // sem internet: o aparelho já guardou
}

/* --- instalar --- */
const UA=navigator.userAgent||'';
const isIOS=()=>/iphone|ipad|ipod/i.test(UA)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const inApp=()=>/FBAN|FBAV|FB_IAB|Messenger|Instagram|WhatsApp|TikTok|musical_ly|Snapchat|LinkedInApp|Pinterest|Twitter|Line\/|; wv\)/i.test(UA);
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e});
window.addEventListener('appinstalled',()=>{deferredInstall=null;SND.done();toast('App instalado ✓');render()});
const isAndroid=()=>!isIOS()&&/android/i.test(UA);
/* UM botão só: ele descobre sozinho se é iPhone ou Android. Quem usa outro aparelho tem o link pequeno logo abaixo. */
function botoesInstalar(){
 const nav=isIOS()?'Safari':'Chrome';
 return `${inApp()?`<div class="inst-aviso">⚠️ Você está dentro de outro app. Toque nos <b>⋯</b> e em <b>Abrir no ${nav}</b> pra conseguir instalar.</div>`:''}<div class="actions inst2"><button type="button" class="btn" data-act="install">📲 Instalar o app</button></div>
 <div class="inst-outro">Outro aparelho? <button type="button" class="lk" data-act="install" data-so="ios">iPhone</button> · <button type="button" class="lk" data-act="install" data-so="android">Android</button></div>`;
}
/* o iPhone não deixa um site se instalar sozinho: lá o botão mostra o passo a passo, bem visual e curtinho */
const ICO_INST={
 share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/></svg>',
 mais:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
 ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
 pontos:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>'
};
const PASSOS_INSTALAR={
 ios:[
  ['share','Toque em <b>Compartilhar</b>','O quadradinho com seta, embaixo da tela. Não achou? Toque nos <b>•••</b> ao lado do endereço.'],
  ['mais','Escolha <b>Adicionar à Tela de Início</b>','Role a lista pra baixo, ou toque em <b>Ver Mais</b>.'],
  ['ok','Toque em <b>Adicionar</b>','Se aparecer <b>Abrir como app</b>, deixe ligado. Depois é só abrir pelo ícone novo.']],
 android:[
  ['pontos','Toque nos <b>três pontinhos</b>','No canto de cima do Chrome.'],
  ['mais','Escolha <b>Instalar app</b>','Ou <b>Adicionar à tela inicial</b>.'],
  ['ok','Toque em <b>Instalar</b>','O ícone aparece na tela do celular.']]
};
async function doInstall(so){
 if(isStandalone()){toast('O app já está instalado ✓');return}
 so=so||(isIOS()?'ios':'android');
 if(so==='android'&&isAndroid()&&deferredInstall){const ev=deferredInstall;deferredInstall=null;try{ev.prompt();await ev.userChoice}catch(e){}return}
 const meu=so==='ios'?isIOS():isAndroid(),nav=so==='ios'?'Safari':'Chrome';
 openSheet(`<h2>Colocar no ${so==='ios'?'iPhone':'Android'}</h2>${meu&&inApp()?`<div class="card inst-fora"><b>Abra no ${nav} primeiro</b><p>Aqui dentro não dá pra instalar. Toque nos <b>⋯</b> (ou no menu) e escolha <b>Abrir no ${nav}</b>. Se não aparecer, copie o link e cole no ${nav}.</p><button type="button" class="btn ghost" data-act="copiar-link">🔗 Copiar link</button></div>`:''}
  <ol class="ipasso">${PASSOS_INSTALAR[so].map((p,n)=>`<li><span class="ipn">${n+1}</span><i class="ipi">${ICO_INST[p[0]]}</i><div><strong class="ipt">${p[1]}</strong><small>${p[2]}</small></div></li>`).join('')}</ol>
  <div class="actions"><button class="btn" data-act="close">Entendi</button></div>`);
}
async function copiarLink(){
 const u=location.href.split('#')[0];
 try{await navigator.clipboard.writeText(u);toast('Link copiado ✓ Cole no navegador')}catch(e){
  try{const t=document.createElement('textarea');t.value=u;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();toast('Link copiado ✓ Cole no navegador')}catch(_){toast('Não consegui copiar. Segure no endereço do navegador.')}}
}

/* --- calendário --- */
async function addCal(a){
 const ics=MK.buildICS(a,P.brand_name),file=new File([ics],'atendimento.ics',{type:'text/calendar'});
 if(isIOS()&&isStandalone()&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
 const u=URL.createObjectURL(file),l=document.createElement('a');l.href=u;l.download='atendimento.ics';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
 toast('Abra o arquivo para adicionar ao calendário');
}

/* ---------- dados de exemplo ---------- */
function exemploMake(at,mkC,ap,bd){
 const c=[mkC('Mariana Costa','55199990001',{undertone:'Quente',skin_type:'Mista',skin_tone:'média 230'}),mkC('Luísa Prado','55199990002',{birthday:bd,allergies:'cola de cílios'}),mkC('Beatriz Lemos','55199990003',{undertone:'Neutro',skin_type:'Seca'}),mkC('Camila Duarte','55199990004'),mkC('Fernanda Rocha','55199990005')];
 const wedding={ceremony:'16:00',margin:30,venueMin:20,buffer:10,setup:20,use:true,people:[{name:'Madrinha',min:50},{name:'Mãe da noiva',min:60},{name:'Beatriz (noiva)',min:120}]};
 const plan=MK.planWedding(wedding,40);
 const a=[
  ap(c[0],0,15,0,'social',60,180,{location:'Studio',notes:'Pele mista — levar primer matte',reminded_at:new Date().toISOString(),recipe:'Base média 230, corretivo 20N, sombra bronze, batom nude rosado'}),
  ap(c[3],0,18,30,'formatura',90,280,{location:'Casa da cliente · Centro',travel_min:30,deposit:100,deposit_paid:true}),
  ap(c[1],1,9,0,'social',60,150,{status:'pendente',deposit:50,location:'Studio',notes:'Alérgica a cola de cílios — usar a hipoalergênica'}),
  ap(c[2],4,0,0,'noiva',plan.span,900,{starts_at:at(4,Math.floor(plan.start/60),plan.start%60),location:'Casa da noiva · Campina',travel_min:40,deposit:300,wedding,notes:'Cerimônia às 16h'}),
  ap(c[0],-45,10,0,'social',60,170,{status:'concluido',paid:true,deposit_paid:true,recipe:'Base média 230, sombra cobre, delineado fino'}),
  ap(c[4],-60,14,0,'madrinha',60,160,{status:'concluido',paid:true,deposit_paid:true}),
  ap(c[1],-10,16,0,'social',60,150,{status:'concluido',paid:false})
 ];
 return{clientes:c,atendimentos:a,produtos:[]};
}
async function seedDemo(){
 if(barrado())return;
 const T=new Date();T.setHours(0,0,0,0);
 const at=(dd,h,m=0)=>{const d=new Date(T);d.setDate(d.getDate()+dd);d.setHours(h,m,0,0);return d.toISOString()};
 const bdd=new Date(T);bdd.setDate(bdd.getDate()+3);
 const bd=`2000-${pad(bdd.getMonth()+1)}-${pad(bdd.getDate())}`;
 const mkC=(name,ph,extra={})=>({id:uuid(),area,ficha:{},name,phone:ph,birthday:null,skin_tone:null,undertone:null,skin_type:null,allergies:null,notes:null,recall_at:null,demo:true,created_at:new Date().toISOString(),...extra});
 const ap=(cl_,dd,h,m,kind,dur,price,extra={})=>({id:uuid(),area,detalhes:{},client_id:cl_.id,client_name:cl_.name,kind,service:kindDe(kind).label,starts_at:at(dd,h,m),duration_min:dur,travel_min:0,location:null,price,deposit:0,deposit_paid:false,paid:false,reminded_at:null,status:'confirmado',recipe:null,kit_checked:[],wedding:null,notes:null,demo:true,...extra});
 const mkP=(nome,extra={})=>({id:uuid(),area,nome,marca:null,tipo:null,cor:null,situacao:'ok',preco:0,tamanho:0,demo:true,created_at:new Date().toISOString(),...extra});
 const ex=X()?X().exemplo({at,mkC,ap,mkP,bd}):exemploMake(at,mkC,ap,bd);
 const sem=({created_at,...r})=>r;
 const ok=await mut(()=>{CL.push(...ex.clientes);AP.push(...ex.atendimentos);PR.push(...ex.produtos)},async()=>{
  await MK.db.ins('clients',ex.clientes.map(sem));
  await MK.db.ins('appointments',ex.atendimentos.map(sem));
  if(ex.produtos.length)await MK.db.ins('produtos',ex.produtos.map(sem));
 });
 if(ok!==false){SND.done();toast('Exemplo carregado ✓ (apague em Ajustes)')}
}
async function removeDemo(){
 const q=`area=eq.${area}&demo=is.true`,temProdutos=PR.some(p=>p.demo);
 const ok=await mut(()=>{AP=AP.filter(a=>!a.demo);CL=CL.filter(c=>!c.demo);PR=PR.filter(p=>!p.demo)},async()=>{await MK.db.delWhere('appointments',q);await MK.db.delWhere('clients',q);if(temProdutos)await MK.db.delWhere('produtos',q)});
 if(ok!==false){toast('Exemplos apagados');closeSheet()}
}

/* ---------- autenticação (tela) ---------- */
let authNuvi=null,semGuia=false;
/* a Nuvi lê o recadinho da tela de entrada quando a pessoa toca (precisa de um toque pra o som liberar) */
const falaEntrada=()=>{if(window.Voz)Voz.id(authMode==='up'?'e02':'e01',authNuvi,'solto')};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#auth .nuvi-topo'))falaEntrada()});
/* qual sisteminha: o do link (?s=), o último usado neste aparelho, ou nenhum (aí ela escolhe) */
const lembrar=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const lembrado=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}};
let escolha=(()=>{const doLink=window.Vip&&Vip.areaDoLink?Vip.areaDoLink():'';const a=doLink||lembrado('beleza-area');return AREAS[a]?a:''})(),tocouArea=false;
function pintarEscolha(){
 $$('#auth-areas button').forEach(b=>{const on=b.dataset.area===escolha;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});
 const a=AREAS[escolha],h=$('#auth-h'),p=$('#auth-p'),dica=$('#auth-areas-hint');
 if(h)h.textContent=a?a.h1:'Sua agenda de beleza, no bolso.';
 if(p)p.textContent=a?a.p:'Um sisteminha pra cada trabalho. Escolha o seu.';
 if(dica)dica.textContent=authMode==='up'?(a?`${a.nome} fica grátis pra sempre. Os outros dá pra liberar depois.`:'Escolha um: ele fica grátis pra sempre.'):'Toque no sisteminha que quer abrir.';
}
function escolherArea(a){if(!AREAS[a])return;escolha=a;tocouArea=true;lembrar('beleza-area',a);SND.tap();pintarEscolha();$('#a-err').textContent=''}
function lembrarEmail(){
 const m=$('#a-mail'),outro=$('#a-outro'),guardado=lembrado('beleza-mail');
 if(guardado&&!m.value)m.value=guardado;
 if(outro)outro.hidden=!(guardado&&m.value===guardado&&authMode==='in');
}
function outroEmail(){try{localStorage.removeItem('beleza-mail')}catch(e){}$('#a-mail').value='';$('#a-pass').value='';verSenha('a-pass',false);$('#a-outro').hidden=true;$('#a-mail').focus()}
function showAuth(msg){
 $('#app').hidden=true;$('#auth').classList.add('on');pintarMusica();
 verSenha('a-pass',false);lembrarEmail();pintarEscolha();
 if(window.Nuvi){if(!authNuvi)authNuvi=Nuvi.nuvem($('#auth-nuvi'),{humor:'sorrindo',cena:false,seguir:true,falar:false});setTimeout(()=>authNuvi.reagir('acenar'),500)}
 const ai=$('#auth-inst');if(ai){ai.hidden=isStandalone();$('#auth-inst-btns').innerHTML=botoesInstalar()}
 const cv=convidada(),cod=$('#a-cod');if(cod&&cv)cod.value=cv;
 const pr=presenteada();
 if(cv||pr||(window.Vip&&Vip.linkNovo()&&!lembrado('beleza-mail')))setAuthMode('up'); // chegou por um link de convite: já abre em "Criar conta"
 if(pr)Vip.presente.tipo().then(t=>{if(t===null)presenteGasto=true;else presenteTipo=t;pintarConvite()});
 if(msg){$('#a-err').style.color='';$('#a-err').textContent=msg}
 slide($('#auth-seg .pill'),-1,authMode==='in'?0:1);
 lembrarEmail();pintarEscolha();
 if(!MK.configured)$('#a-err').textContent='App ainda não conectado ao banco de dados.';
}
const convidada=()=>window.Vip?Vip.convite.ler():'';
const presenteada=()=>window.Vip?Vip.presente.ler():'';
let presenteGasto=false,presenteTipo='';
function pintarConvite(){
 const e=$('#convite-aviso');if(!e)return;
 const p=!!presenteada(),c=!!convidada(),pacote=p&&(presenteTipo==='semana'||presenteTipo==='mes'),novo=authMode==='up';
 const vm=p&&presenteTipo.startsWith('vipmes:')?presenteTipo.slice(7).split(','):null;
 e.innerHTML=vm?`👑 <b>Você ganhou 1 mês de VIP ${vm.length===ORDEM.length?'nos 3 sisteminhas':'em '+vm.map(a=>AREAS[a].nome).join(' e ')}!</b> ${vm.length>1?'Escolha o seu sisteminha grátis e crie a sua conta pra liberar.':'Crie a sua conta pra liberar o presente.'}`
  :pacote?`🎁 <b>Você ganhou ${presenteTipo==='mes'?'1 mês':'1 semana'} nos 3 sisteminhas!</b> ${novo?'Escolha o que fica grátis pra sempre e crie a sua conta. Já tem conta? Toque em Entrar.':'Entre na sua conta que o presente libera sozinho.'}`
  :p?(presenteTipo==='vip'?'🎁 <b>Você ganhou 1 semana de VIP!</b> Crie a sua conta pra liberar o presente.':'🎁 <b>Você ganhou um presente!</b> Crie a sua conta pra liberar.')
  :presenteGasto?'Esse presente já foi usado 🥺 Mas dá pra criar a sua conta normalmente.':'💌 <b>Você foi convidada!</b> Crie a sua conta pra começar.';
 e.hidden=!(pacote||(novo&&(p||c||presenteGasto)));
}
const mostrar=(sel,sim)=>{const e=$(sel);if(e)e.hidden=!sim};
function setAuthMode(m){
 const prev=authMode==='in'?0:1;authMode=m;
 $$('#auth-seg button').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
 slide($('#auth-seg .pill'),prev,m==='in'?0:1);
 const q=$('#a-quem');if(q)q.hidden=m!=='up';
 $('#a-go').textContent=m==='in'?'Entrar':'Criar minha conta';$('#a-pass').autocomplete=m==='in'?'current-password':'new-password';$('#a-err').textContent='';
 mostrar('#a-cod-wrap',m==='up');pintarConvite();mostrar('#a-resend',false);
 const diz=$('#auth-diz');if(diz)diz.innerHTML=m==='up'?'Psiu! Depois de criar a conta, olhe a caixa de <b>Spam</b>: o <span>e-mail</span> de confirmação geralmente cai lá 📩':'Psiu! Criou a conta agora? O <span>e-mail</span> de confirmação geralmente cai na caixa de <b>Spam</b> 📩';
 if(m==='up'&&lembrado('beleza-mail')&&$('#a-mail').value===lembrado('beleza-mail'))$('#a-mail').value=''; // conta nova: e-mail em branco
 lembrarEmail();pintarEscolha();
}
async function authGo(){
 const email=$('#a-mail').value.trim(),pass=$('#a-pass').value,err=$('#a-err'),btn=$('#a-go');
 if(!/^\S+@\S+\.\S+$/.test(email)){err.textContent='Digite um e-mail válido.';$('#a-mail').classList.add('bad');setTimeout(()=>$('#a-mail').classList.remove('bad'),600);return}
 if(pass.length<6){err.textContent='A senha precisa ter pelo menos 6 caracteres.';$('#a-pass').classList.add('bad');setTimeout(()=>$('#a-pass').classList.remove('bad'),600);return}
 const cod=authMode==='up'&&$('#a-cod')?$('#a-cod').value.trim().toLowerCase():'';
 if(cod&&!/^[a-z0-9]{6,16}$/.test(cod)){err.style.color='';err.textContent='Esse código de convite não parece certo. Confira ou deixe em branco.';return}
 if(authMode==='up'&&!escolha){err.style.color='';err.textContent='Escolha o seu sisteminha lá em cima: Maquiagem, Cabelo ou Unhas.';$('#auth-areas').scrollIntoView({block:'center'});SND.warn();return}
 const quem={},nm=$('#a-nome'),zp=$('#a-zap');
 if(authMode==='up'&&nm&&zp){
  const nome=nm.value.trim(),zap=digits(zp.value),falta=(el,t)=>{err.style.color='';err.textContent=t;el.classList.add('bad');setTimeout(()=>el.classList.remove('bad'),600);el.focus()};
  if(nome.length<2)return falta(nm,'Digite o seu nome.');
  if(zap.length<10||zap.length>13)return falta(zp,'Digite o seu WhatsApp com DDD.');
  quem.nome=nome;quem.whatsapp=zap;
 }
 if(cod)quem.convite=cod;
 if(authMode==='up'&&presenteada())quem.presente=presenteada();
 if(authMode==='up')quem.area=escolha;
 err.textContent='';btn.disabled=true;btn.textContent='Aguarde…';
 try{
  if(authMode==='up'){const r=await MK.signUp(email,pass,quem);if(r.needsConfirm){
   if(window.Vip)Vip.convite.limpar(); // o código já seguiu junto com o cadastro
   lembrar('beleza-mail',email);
   setAuthMode('in');verSenha('a-pass',false);err.style.color='var(--ok)';err.textContent=`Quase lá! Mandamos um link para ${email}. Não achou? Olhe a caixa de Spam. Depois de confirmar, entre aqui. Se você já tinha conta, é só entrar.`+(quem.presente?' Seu presente libera quando você confirmar o e-mail 🎁':'');mostrar('#a-resend',true);SND.save();avisoConfirmar(email,!!quem.presente);return}}
  else await MK.signIn(email,pass);
  lembrar('beleza-mail',email);$('#a-pass').value='';verSenha('a-pass',false);
  err.style.color='';SND.done();await enterApp();
 }catch(e){err.style.color='';err.textContent=MK.authMsg(e);if(e.message==='Email not confirmed')mostrar('#a-resend',true);SND.warn()}
 finally{btn.disabled=false;btn.textContent=authMode==='in'?'Entrar':'Criar minha conta'}
}
async function resend(){
 const email=$('#a-mail').value.trim(),err=$('#a-err'),b=$('#a-resend');
 if(!/^\S+@\S+\.\S+$/.test(email)){err.style.color='';err.textContent='Digite seu e-mail acima e toque de novo.';return}
 b.disabled=true;
 try{await MK.resend(email);err.style.color='var(--ok)';err.textContent='E-mail reenviado. Olhe também a caixa de Spam 📩'}catch(e){err.style.color='';err.textContent=MK.authMsg(e)}
 b.disabled=false;
}
async function forgot(){
 const email=$('#a-mail').value.trim(),err=$('#a-err');
 if(!/^\S+@\S+\.\S+$/.test(email)){err.style.color='';err.textContent='Digite seu e-mail acima e toque de novo.';return}
 try{await MK.recover(email);err.style.color='var(--ok)';err.textContent='Se esse e-mail tem conta, enviamos o link para criar uma nova senha. Olhe também a caixa de Spam.'}catch(e){err.style.color='';err.textContent=MK.authMsg(e)}
}
/* olhinho da senha: mostra o que está sendo digitado, pra não salvar errado */
function botaoOlho(id){return`<button type="button" class="olho" data-act="ver-senha" data-alvo="${id}" aria-label="Mostrar a senha" aria-pressed="false">${svg('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="risco" d="M4 4l16 16"/>')}</button>`}
function verSenha(id,ver){
 const i=$('#'+id),b=$(`.olho[data-alvo="${id}"]`);if(!i||!b)return;
 const digitando=document.activeElement===i;
 i.type=ver?'text':'password';b.setAttribute('aria-pressed',ver);b.setAttribute('aria-label',ver?'Esconder a senha':'Mostrar a senha');
 if(digitando)requestAnimationFrame(()=>{const n=i.value.length;i.setSelectionRange(n,n)}); // o cursor continua no fim
}
/* depois do cadastro: avisa bem claro que o e-mail pode cair no spam */
function avisoConfirmar(email,comPresente){
 openSheet(`<h2>Falta só confirmar 📩</h2><p>Mandamos um link para <b>${esc(email)}</b>. Toque nele e depois entre aqui com a sua senha.</p>
 <div class="spam"><strong>⚠️ O e-mail pode cair no Spam!</strong>Não achou na caixa de entrada? Olhe na pasta <b>Spam</b> (ou Lixo eletrônico) e marque como <b>“Não é spam”</b>.</div>
 ${comPresente?'<p>Seu presente libera quando você confirmar o e-mail 🎁</p>':''}
 <div class="actions"><button class="btn" data-act="close">Entendi</button></div>`);
}
function openNewPassword(){
 openSheet(`<h2>Nova senha</h2><label for="n-pass">Digite a nova senha</label><div class="senha"><input id="n-pass" type="password" autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="mínimo 6 caracteres">${botaoOlho('n-pass')}</div><div class="err" id="n-err" role="alert"></div><div class="actions"><button class="btn" data-act="save-pass">Salvar senha</button></div>`);
}
async function logout(aviso){
 fecharMenu();
 if(window.Guia)Guia.aoSair();
 if(window.Vip)Vip.sair();
 if(window.Seq)Seq.sair();
 if(window.Ped)Ped.sair();
 if(window.Vitrine)Vitrine.sair();
 try{if(MK.pushSupported())await MK.pushDisable()}catch(e){}
 await MK.signOut();P=null;CL=[];AP=[];WN={};PR=[];try{ORDEM.forEach(a=>localStorage.removeItem(chaveCache(a)))}catch(e){}
 tocouArea=false;area='make';tab='hoje';tabIdx=0;
 applyBrand(); // a tela de entrada volta ao visual padrão, sem tema de ninguém
 closeSheet();$('#sheet').classList.remove('on');setAuthMode('in');showAuth(typeof aviso==='string'?aviso:'');
}

/* ---------- carregar dados (só do sisteminha aberto) ---------- */
async function loadAll(){
 const a=area,f='&area=eq.'+a;
 const [pr,cs,ap,wn,pd]=await Promise.all([MK.db.sel('profiles','select=*'),MK.db.sel('clients','select=*&order=name.asc&limit=2000'+f),MK.db.sel('appointments','select=*&order=starts_at.asc&limit=3000'+f),MK.db.sel('week_notes','select=*&limit=500'+f),
  a==='make'?Promise.resolve([]):MK.db.sel('produtos','select=*&order=nome.asc&limit=1000'+f)]);
 if(a!==area)return; // trocou de sisteminha no meio do caminho
 if(!pr||!pr[0]){await contaExiste();throw new Error('Perfil não encontrado')}
 P=pr[0];if(!P.brand_color||String(P.brand_color).toLowerCase()===ROSA_ANTIGO)P.brand_color=ROSA; // quem ficou na cor antiga passa para o rosa choque
 P.reminder_time=String(P.reminder_time||'20:00:00');CL=cs||[];AP=ap||[];PR=pd||[];WN={};(wn||[]).forEach(n=>{WN[n.week_start]=n.body});lastLoad=Date.now();saveCache();
}
/* sem perfil: pergunta ao servidor se a conta ainda existe (ela pode ter sido excluída no painel) */
async function contaExiste(){
 try{await MK.http('/auth/v1/user')}
 catch(e){if([401,403,404].includes(e.status))throw Object.assign(new Error('Essa conta não existe mais.'),{status:401,apagada:true})}
}
const uidAtual=()=>{const s=MK.session();return(s&&s.user&&s.user.id)||''};
const guardarArea=()=>{lembrar('beleza-area',area);lembrar('beleza-area-'+uidAtual(),area)};
const espera=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
async function enterApp(){
 $('#auth').classList.remove('on');$('#app').hidden=false;
 if(window.Vip){Vip.convite.limpar();presenteGasto=false;presenteTipo=''}
 await MK.loadUser().catch(()=>{});
 // primeiro o presente do link (se tiver), pra já vir liberado no que o banco responde
 const vipPronto=window.Vip?Vip.resgatar().then(()=>Vip.carregar()):null;
 // 1º o que ela tocou agora; 2º o último que abriu; 3º o grátis dela
 const pedida=tocouArea?escolha:'',ultima=lembrado('beleza-area-'+uidAtual());
 if(!pedida&&!AREAS[ultima]&&vipPronto)await espera(vipPronto,2500);
 area=pedida||(AREAS[ultima]?ultima:'')||(window.Vip&&Vip.gratis())||'make';
 tab='hoje';tabIdx=0;montarNav();
 const cached=loadCache();
 if(cached){render0()}
 let semRede=false;
 try{await loadAll()}
 catch(e){
  if(e.status===401){return logout(e.apagada?e.message:'')}
  if(!cached){toast(e.offline?'Sem internet. Conecte e tente de novo.':'Não consegui carregar seus dados.');$('#app').hidden=true;showAuth(e.offline?'Sem internet.':'Erro ao carregar. Tente de novo.');return}
  semRede=true;toast('Sem conexão — mostrando o último que você viu');
 }
 // o tutorial precisa saber se a coroa e o acesso existem; se a rede demorar, segue sem esperar
 if(vipPronto)await espera(vipPronto,2500);
 let pediu='';
 const gratis=window.Vip&&Vip.gratis();
 if(!semRede&&semAcesso()&&vazio()&&gratis&&gratis!==area){
  pediu=pedida;area=gratis;montarNav();loadCache();
  try{await loadAll()}catch(e){if(e.status===401)return logout(e.apagada?e.message:'')}
 }
 tocouArea=false;guardarArea();
 render0();
 if(MK.marcarAcesso)MK.marcarAcesso();
 if(window.Seq)Seq.aoEntrar();
 if(window.Ped)Ped.aoEntrar();
 if(pediu)return Vip.oferta(pediu); // quis abrir um que não tem: mostra como liberar
 if(window.Guia&&MK.session())Guia.aoEntrar();
}
/* troca de sisteminha sem sair da conta */
async function trocarArea(a){
 fecharMenu();
 if(!AREAS[a]||!P)return;
 if(a===area){closeSheet();return}
 await flushNote();
 if(window.Guia)Guia.aoSair();
 closeSheet();
 const antes={area,CL,AP,WN,PR};
 area=a;CL=[];AP=[];WN={};PR=[];view.week=0;view.seg='semana';q='';
 const cached=loadCache();
 tab='hoje';tabIdx=0;montarNav();render0();
 try{await loadAll()}
 catch(e){
  if(e.status===401)return logout(e.apagada?e.message:'');
  if(!cached){({area,CL,AP,WN,PR}=antes);montarNav();render0();toast(netMsg(e));return}
 }
 if(area!==a)return;
 guardarArea();render();SND.done();toast(AR().icone+' '+AR().nome);
 if(window.Vip)Vip.aplicar();
 if(window.Guia&&MK.session())Guia.aoEntrar();
}
let navDe='';
function montarNav(){
 const nav=$('#nav');
 if(navDe!==area){
  navDe=area;$$('.tab',nav).forEach(b=>b.remove());
  const t=abasNav();nav.style.setProperty('--tabs',t.length);
  nav.insertAdjacentHTML('beforeend',t.map(k=>`<button class="tab" data-act="tab" data-tab="${k}">${k==='studio'?IC[area]:IC[k]}<span>${tituloDe(k)}</span></button>`).join(''));
 }
}
function render0(){
 const want=booted?null:new URLSearchParams(location.search).get('tab');booted=true;animateNext=true;
 montarNav();
 go(abas().includes(want)?want:(abas().includes(tab)?tab:'hoje'),true);animateNext=false;
}

/* baixa tudo da conta, dos três sisteminhas */
async function exportar(){
 let clientes=CL,atendimentos=AP,produtos=PR;
 try{[clientes,atendimentos,produtos]=await Promise.all([MK.db.sel('clients','select=*&limit=5000'),MK.db.sel('appointments','select=*&limit=9000'),MK.db.sel('produtos','select=*&limit=3000')])}
 catch(e){toast('Sem internet: o arquivo leva só '+AR().nome+'.')}
 const blob=new Blob([JSON.stringify({exportado_em:new Date().toISOString(),perfil:P,clientes,atendimentos,produtos},null,2)],{type:'application/json'});
 const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download='painel-da-beleza-meus-dados.json';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
}

/* ---------- menu lateral (☰): as telas que não cabem na barra de baixo ---------- */
const MENU_SUB={numeros:'Quanto entrou no mês',vitrine:'Placar e cartão da profissional',vantagens:'O que o VIP libera'};
const menuSub=k=>k==='studio'?(area==='cabelo'?'Cronograma, fórmulas e ferramentas':'Sua maleta e lista de compras'):MENU_SUB[k]||'';
let menuAberto=false,menuVisto=true;
try{menuVisto=localStorage.getItem('make-menu-visto')==='1'}catch(_){}
function menuHTML(){
 const itens=abasMenu().map(k=>{
  const vip=k==='vantagens',ic=vip?IC.coroa:(k==='studio'?IC[area]:IC[k]);
  const selo=vip&&window.Vip&&Vip.ativo(area)?'<em>VIP</em>':'';
  return`<button type="button" class="menu-item${vip?' vip':''}${tab===k?' on':''}" data-act="menu-ir" data-tab="${k}"><i>${ic}</i><span><b>${vip?'VANTAGENS VIP':tituloDe(k)}</b><small>${menuSub(k)}</small></span>${selo}</button>`;
 }).join('');
 return`<div class="menu-top"><b>Menu</b><button type="button" class="ibtn" data-act="menu-fechar" aria-label="Fechar o menu">✕</button></div><div class="menu-area">${AR().icone} ${AR().nome} · mais telas</div>${itens}`;
}
function abrirMenu(){
 if(menuAberto)return;menuAberto=true;
 const m=$('#menu');m.innerHTML=menuHTML();m.setAttribute('aria-hidden','false');
 $('#mback').classList.add('on');m.classList.add('on');
 const b=$('#btn-menu');b.setAttribute('aria-expanded','true');b.classList.remove('novo');
 if(!menuVisto){menuVisto=true;try{localStorage.setItem('make-menu-visto','1')}catch(_){}}
 SND.open();
 setTimeout(()=>{const f=$('.menu-item',m);if(f&&menuAberto)f.focus({preventScroll:true})},80);
}
function fecharMenu(){
 if(!menuAberto)return;menuAberto=false;
 const m=$('#menu');m.classList.remove('on');m.setAttribute('aria-hidden','true');$('#mback').classList.remove('on');
 const b=$('#btn-menu');b.setAttribute('aria-expanded','false');
}
const pintarMenu=()=>{const b=$('#btn-menu');if(b)b.classList.toggle('novo',!menuVisto)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuAberto){fecharMenu();const b=$('#btn-menu');b&&b.focus()}});

/* ---------- eventos ---------- */
document.addEventListener('click',async e=>{
 // um botão de cabelo, unhas ou VIP dentro de um cartão clicável não abre o cartão junto
 const el=e.target.closest('[data-act],[data-cab],[data-un],[data-vip]');if(!el||!el.dataset.act)return;
 const act=el.dataset.act,card=el.closest('[data-id]'),id=el.dataset.id||(card&&card.dataset.id);
 const A=()=>AP.find(x=>x.id===id);
 switch(act){
  case'tab':if(el.dataset.tab!==tab)go(el.dataset.tab);else SND.tap();break;
  case'menu':if(menuAberto)fecharMenu();else abrirMenu();break;
  case'menu-fechar':fecharMenu();break;
  case'menu-ir':{const k=el.dataset.tab;fecharMenu();
   if(k==='vantagens'&&window.Vip&&!Vip.disponivel){toast('As vantagens VIP ainda não estão disponíveis. Tente de novo mais tarde.');break}
   if(k!==tab)go(k);else SND.tap();break}
  case'atualizar':atualizarApp(el);break;
  case'musica':if(window.Musica){const era=Musica.querido;if(!era)toast('Preparando a musiquinha… 🎵');Musica.alternar().then(ok=>{if(!era&&ok===false)toast('Não consegui tocar a música neste aparelho 😕')})}break;
  case'sound':soundOn=!soundOn;try{localStorage.setItem('make-sound',soundOn?'1':'0')}catch(_){}render();if(soundOn)SND.tab();break;
  case'settings':openSettings();break;
  case'close':closeSheet();break;
  case'new':SND.tap();if(tab==='studio'){if(X()&&X().fab&&!barrado())X().fab()}else tab==='clientes'?openClient(null):openAppt(null);break;
  case'edit':{const a=A();if(a){SND.tap();openAppt(a.id)}break}
  case'seg':{if(el.dataset.seg!==view.seg){view.segPrev=SEGS.findIndex(s=>s[0]===view.seg);view.seg=el.dataset.seg;SND.tab();render()}break}
  case'client':openClient(el.dataset.cid);SND.tap();break;
  case'book':{const cid=el.dataset.cid;closeSheet();setTimeout(()=>openAppt(null,{cid}),sheetOpen?0:120);break}
  case'confirm':{const a=A();if(!a)break;const ok=await mut(()=>{a.status='confirmado'},()=>MK.db.upd('appointments',a.id,{status:'confirmado'}));if(ok!==false){SND.save();vib(12);toast('Confirmado ✓')}break}
  case'done':{const a=A();if(!a)break;const ok=await mut(()=>{a.status='concluido'},()=>MK.db.upd('appointments',a.id,{status:'concluido'}));if(ok!==false){SND.done();vib([12,40,12]);toast(due(a)>0?`Concluído ✓ Falta receber ${brl(due(a))}`:'Concluído ✓');vitoriaVip()}break}
  case'ronda':SND.tap();abrirRonda();break;
  case'retro':{SND.tap();if(window.Rec)Rec.retro(Object.assign(dadosMes(),{abrir:h=>{F=null;openSheet(h)},toast}));break}
  case'paid':{const a=A();if(!a)break;const ganho=due(a);const ok=await mut(()=>{a.paid=true;a.deposit_paid=true},()=>MK.db.upd('appointments',a.id,{paid:true,deposit_paid:true}));if(ok!==false&&!comemorar(a,ganho)){SND.done();vib(12);toast('Recebido ✓')}break}
  case'remind':{const a=A();if(a){SND.tap();openWA(waURL(phoneOf(a),msgRemind(a)));const t=new Date().toISOString();mut(()=>{a.reminded_at=t},()=>MK.db.upd('appointments',a.id,{reminded_at:t}));toast('Marcada como lembrada ✓')}break}
  case'wk':{const d=+el.dataset.d;view.week=d===0?0:view.week+d;SND.tab();render();$('#s-agenda').scrollTop=0;break}
  case'new-day':{SND.tap();openAppt(null,{date:el.dataset.date});break}
  case'wa-confirm':{const a=A();if(a){SND.tap();openWA(waURL(phoneOf(a),msgConfirm(a)))}break}
  case'route':{const a=A();if(a&&a.location)window.open('https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(a.location),'_blank','noopener');break}
  case'pix':openPix(id);break;
  case'pix-copy':{const ok=await copyText(F.pix);SND.save();toast(ok?'Código copiado ✓':'Não consegui copiar. Segure e copie o texto.');break}
  case'pix-wa':{const a=AP.find(x=>x.id===F.pixId);if(a)openWA(waURL(phoneOf(a),`Oi, ${first(a.client_name)}! Segue o Pix copia e cola ${F.sinal?'do sinal ':''}(${brl(F.amount)}):\n\n${F.pix}\n\nAssim que pagar, me avisa 💗`));break}
  case'pix-paid':{const a=AP.find(x=>x.id===F.pixId);if(!a)break;const sinal=F.sinal,ganho=sinal?+a.deposit||0:due(a);const ok=await mut(()=>{if(sinal)a.deposit_paid=true;else{a.paid=true;a.deposit_paid=true}},()=>MK.db.upd('appointments',a.id,sinal?{deposit_paid:true}:{paid:true,deposit_paid:true}));if(ok!==false){closeSheet();if(!comemorar(a,ganho)){SND.done();toast('Pagamento registrado ✓')}}break}
  case'recall':case'bday':{const c=cl(el.dataset.cid);if(!c)break;SND.tap();
   if(act==='recall'){const r=toRecall().find(x=>x.c.id===c.id);openWA(waURL(c.phone,msgRecall(c,r?r.age:diasRetorno(),r&&r.kind)));const now=new Date().toISOString();await mut(()=>{c.recall_at=now},()=>MK.db.upd('clients',c.id,{recall_at:now}))}
   else openWA(waURL(c.phone,msgBday(c)));break}
  case'wa-client':{const c=cl(el.dataset.cid);if(c)openWA(waURL(c.phone,AR().msg.oi({nome:first(c.name),studio:brandN()})));break}
  case'seed':seedDemo();break;
  case'install':doInstall(el.dataset.so);break;
  case'copiar-link':copiarLink();break;
  case'install-x':try{localStorage.setItem('make-install-x','1')}catch(_){}render();break;
  case'cal':{const a=A();if(a)addCal(a);break}
  /* formulário de atendimento */
  case'kind':if(F){F.kind=el.dataset.kind;SND.tap();refreshKind()}break;
  case'tg':if(F){F[el.dataset.k]=!F[el.dataset.k];el.classList.toggle('on',F[el.dataset.k]);SND.tap()}break;
  case'stat':if(F){F.status=el.dataset.s;$$('#stat .chip').forEach(c=>c.classList.toggle('on',c.dataset.s===F.status));SND.tap()}break;
  case'last-recipe':{const c=findClient($('#f-client').value,$('#f-phone').value),r=c&&lastRecipe(c.id);if(r){$('#f-recipe').value=r;SND.save();toast('Receita anterior copiada')}else toast('Ainda não tem receita anterior dessa cliente');break}
  case'wp-toggle':if(F){readWp();F.useWp=!F.useWp;el.classList.toggle('on',F.useWp);el.setAttribute('aria-pressed',F.useWp);$('#nv-body').style.display=F.useWp?'block':'none';SND.tap();if(F.useWp)nvPreview();else{$('#f-time').disabled=$('#f-dur').disabled=false}}break;
  case'wp-add':if(F){readWp();F.people.splice(Math.max(0,F.people.length-1),0,{name:'Madrinha',min:50});$('#nv-people').innerHTML=peopleHTML();nvPreview();SND.tap()}break;
  case'wp-del':if(F){readWp();if(F.people.length>1)F.people.splice(+el.dataset.i,1);$('#nv-people').innerHTML=peopleHTML();nvPreview();SND.tap()}break;
  case'wp-share':if(F){const plan=nvPlan();const d=mkDate($('#f-date').value||dayKey(new Date()),'12:00');
   const lines=[`Cronograma do dia ${dLong(d)} 💍`,'',...plan.items.map(i=>`${fmtMin(i.start)} — ${i.name} (${i.min} min)`),`${F.wp.ceremony} — Cerimônia`,'',`Qualquer dúvida é só me chamar! — ${brandN()}`];
   const c=findClient($('#f-client').value,$('#f-phone').value),ph=$('#f-phone').value||(c&&c.phone)||'';openWA(waURL(ph,lines.join('\n')))}break;
  case'save-appt':saveAppt();break;
  case'del-appt':arm(el,'Toque de novo para apagar',async()=>{const a=A();if(!a)return;const ok=await mut(()=>{AP=AP.filter(x=>x.id!==a.id)},()=>MK.db.del('appointments',a.id));if(ok!==false){closeSheet();SND.close();toast('Atendimento apagado')}});break;
  /* cliente */
  case'save-client':saveClient();break;
  case'del-client':arm(el,'Toque de novo para apagar',async()=>{const c=cl(el.dataset.cid);if(!c)return;const ok=await mut(()=>{CL=CL.filter(x=>x.id!==c.id);AP.forEach(a=>{if(a.client_id===c.id)a.client_id=null})},()=>MK.db.del('clients',c.id));if(ok!==false){closeSheet();toast('Cliente apagada')}});break;
  /* ajustes */
  case'color':if(F){F.color=el.dataset.c;F.trocouCor=true;$$('#s-colors .dot').forEach(d=>d.classList.toggle('on',d.dataset.c===F.color));applyBrand(F.color);SND.tap()}break;
  case'mod':if(F&&F.mods){const k=el.dataset.k;F.mods[k]=!F.mods[k];el.classList.toggle('on',F.mods[k]);el.setAttribute('aria-pressed',F.mods[k]);SND.tap()}break;
  case'save-set':saveSettings();break;
  case'ajuda':SND.tap();if(window.Guia)Guia.ajuda();break;
  case'tour':closeSheet();setTimeout(()=>window.Guia&&Guia.iniciar(),360);break;
  case'push-on':try{el.disabled=true;await MK.pushEnable();SND.done();toast('Avisos ativados ✓')}catch(err){SND.warn();toast(err.message||'Não consegui ativar os avisos')}pushUI();break;
  case'push-off':try{await MK.pushDisable();toast('Avisos desligados neste aparelho')}catch(err){toast('Não consegui desligar')}pushUI();break;
  case'push-test':try{el.disabled=true;const r=await MK.pushTest();toast(r&&r.sent?'Aviso enviado — olhe a barra de notificações':'Nenhum aparelho registrado ainda')}catch(err){toast('Falha ao enviar o teste')}el.disabled=false;break;
  case'export':exportar();break;
  case'rm-demo':removeDemo();break;
  case'wipe':arm(el,'Toque de novo: apaga tudo daqui',async()=>{const q='area=eq.'+area,temProdutos=PR.length>0;const ok=await mut(()=>{AP=[];CL=[];PR=[];WN={}},async()=>{await MK.db.delWhere('appointments',q);await MK.db.delWhere('clients',q);await MK.db.delWhere('week_notes',q);if(temProdutos)await MK.db.delWhere('produtos',q)});if(ok!==false){closeSheet();toast('Os dados de '+AR().nome+' foram apagados')}});break;
  case'areas':SND.tap();if(window.Vip&&Vip.disponivel)Vip.sisteminhas();else toast('Ainda não consegui ver seus sisteminhas. Confira a internet.');break;
  case'area':trocarArea(el.dataset.area);break;
  case'auth-area':escolherArea(el.dataset.area);break;
  case'auth-outro':outroEmail();break;
  case'ver-senha':verSenha(el.dataset.alvo,$('#'+el.dataset.alvo).type==='password');SND.tap();break;
  case'logout':arm(el,'Toque de novo para sair da conta',()=>logout());break;
  case'save-pass':{const p=$('#n-pass').value;if(p.length<6){$('#n-err').textContent='Mínimo 6 caracteres.';break}try{await MK.setPassword(p);closeSheet();SND.done();toast('Senha alterada ✓')}catch(err){$('#n-err').textContent=MK.authMsg(err)}break}
  /* login */
  case'auth-mode':{const antes=authMode;setAuthMode(el.dataset.mode);if(antes!==authMode)falaEntrada()}break;
  case'auth-go':authGo();break;
  case'auth-forgot':forgot();break;
  case'auth-resend':resend();break;
 }
});
let wnTimer=null,wnPending=null;
async function flushNote(){
 clearTimeout(wnTimer);if(!wnPending)return;const {ws,body,onde}=wnPending;wnPending=null;const st_=$('#wn-st');
 try{await MK.db.upsert('week_notes',{week_start:ws,body,area:onde},'user_id,area,week_start');saveCache();if(st_)st_.textContent='Salvo ✓'}
 catch(e){if(e&&e.status===403){if(st_)st_.textContent='Não salvou — acesso não liberado.';return}if(st_)st_.textContent='Não salvou — sem conexão?';wnPending={ws,body,onde}}
}
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='wn'){WN[t.dataset.ws]=t.value;wnPending={ws:t.dataset.ws,body:t.value,onde:area};const st_=$('#wn-st');if(st_)st_.textContent='Salvando…';clearTimeout(wnTimer);wnTimer=setTimeout(flushNote,800);return}
 if(t.id==='q'){q=t.value;render()}
 else if(t.matches&&t.matches('[data-nv]')){nvPreview()}
 else if(t.id==='f-client'&&F){const c=findClient(t.value,'');if(c&&!$('#f-phone').value)$('#f-phone').value=fmtPhone(c.phone)}
 else if(t.id==='s-color'&&F&&F._settings){F.color=t.value;F.trocouCor=true;$$('#s-colors .dot').forEach(d=>d.classList.remove('on'));applyBrand(F.color)}
});
document.addEventListener('change',e=>{if(e.target.id==='f-travel'&&F&&F.useWp)nvPreview()});
// chips de tom / pele no cadastro da cliente (são botões, tratados no clique)
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-tone],[data-skin]');if(!b||!F)return;
 if(b.dataset.tone!=null){F.tone=F.tone===b.dataset.tone?null:b.dataset.tone;$$('#c-tone .chip').forEach(c=>c.classList.toggle('on',c.dataset.tone===F.tone))}
 if(b.dataset.skin!=null){F.skin=F.skin===b.dataset.skin?null:b.dataset.skin;$$('#c-skin .chip').forEach(c=>c.classList.toggle('on',c.dataset.skin===F.skin))}
 SND.tap();
});
document.addEventListener('mousedown',e=>{if(e.target.closest('.olho'))e.preventDefault()}); // o teclado não fecha ao tocar no olhinho
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&sheetOpen)closeSheet();
 if(e.key==='Enter'&&$('#auth').classList.contains('on')&&['a-nome','a-zap','a-mail','a-pass','a-cod'].includes(e.target.id))authGo();
});
document.addEventListener('visibilitychange',async()=>{
 if(document.visibilityState==='hidden'){flushNote();return}
 if(document.visibilityState!=='visible'||!P||!MK.session())return;
 if(MK.marcarAcesso)MK.marcarAcesso();
 if(window.Seq)Seq.checar();
 if(window.Ped)Ped.checar();
 if(Date.now()-lastLoad>60000&&!sheetOpen){try{await loadAll();render()}catch(e){if(e.status===401)logout(e.apagada?e.message:'')}}else if(!sheetOpen)render();
});

/* ---------- ponte para o guia.js ---------- */
const salvarModulos=async patch=>{const modules={...(P.modules||{}),...patch};return(await mut(()=>{P={...P,modules}},()=>MK.db.upd('profiles',P.id,{modules})))!==false};
const salvarCfg=async patch=>{const modules=comCfg(patch);return(await mut(()=>{P={...P,modules}},()=>MK.db.upd('profiles',P.id,{modules})))!==false};
MK.app={
 openSheet:h=>{if(F&&F._settings)applyBrand();F=null;openSheet(h)}, // folha de fora: os ajustes deixam de estar abertos
 folha:h=>openSheet(h), // mantém o formulário que está sendo preenchido
 closeSheet,
 perfil:()=>P,atendimentos:()=>AP,nomeServico:svcOf,aplicarMarca:()=>applyBrand(),render,
 salvarModulos,openSettings,go,toast,openWA,isIOS,isStandalone,guiaPendente,marcarGuia,
 salvarAjustes:saveSettings,seed:seedDemo,som:n=>SND[n]&&SND[n](),somLigado:()=>soundOn,
 aba:()=>tab,folhaAberta:()=>sheetOpen,ajustesAbertos:()=>sheetOpen&&!!(F&&F._settings),
 semDados:()=>!AP.length&&!CL.length,
 /* para os sisteminhas de cabelo e unhas */
 area:()=>area,trocarArea,cfg,salvarCfg,mod,semAcesso,barrado,vazio,
 clientes:()=>CL,produtos:()=>PR,cliente:cl,form:()=>F,mut,novoForm:v=>{F=v},
 trouxe:cartaoTrouxe,importar,barrado,
 marca:brandN,waURL,copiar:copyText,armar:arm,acharCliente:findClient,ultimoComReceita:lastComReceita,
 novoAtendimento:openAppt,abrirCliente:openClient,rota:()=>go(tab,true),vib,
 inicio:st,fim:en,vivo:live,diaCurto:dShort,diaNome:dayLabel,
 setLista:(nome,v)=>{if(nome==='PR')PR=v}
};

/* ---------- botão "Atualizar para a versão mais recente" ---------- */
let versaoApp=''; // versão do app quando esta tela abriu (lida do sw.js)
const lerVersaoSw=async()=>{try{const r=await fetch('sw.js',{cache:'no-store'});if(!r.ok)return'';const t=await r.text();return(t.match(/CACHE='([^']+)'/)||[])[1]||''}catch(e){return''}};
async function atualizarApp(btn){
 if(atualizarApp.rodando)return;atualizarApp.rodando=true;
 const txt=btn&&btn.textContent;if(btn){btn.disabled=true;btn.textContent='Procurando versão nova…'}
 let vaiRecarregar=false;
 try{
  const nova=await lerVersaoSw();
  if(!nova){toast('Sem internet agora. Tenta de novo daqui a pouco 📶');return}
  if(versaoApp&&nova===versaoApp){toast('Você já está na versão mais recente ✨');return}
  toast('Atualizando o app… ✨');
  // baixa os arquivos de novo ignorando o cache do navegador (a hospedagem guarda por ~10 min)
  const urls=new Set([location.pathname,'sw.js']);
  document.querySelectorAll('script[src],link[href]').forEach(e=>urls.add(e.getAttribute('src')||e.getAttribute('href')));
  await Promise.all([...urls].map(u=>{try{const x=new URL(u,location.href);return x.origin===location.origin?fetch(x.href,{cache:'reload'}).catch(()=>{}):0}catch(e){return 0}}));
  try{const reg=await navigator.serviceWorker.getRegistration();if(reg)await reg.update()}catch(e){}
  try{const ks=await caches.keys();await Promise.all(ks.filter(k=>/^make-/.test(k)).map(k=>caches.delete(k)))}catch(e){}
  try{await flushNote()}catch(e){}
  vaiRecarregar=true;location.reload();
 }finally{
  atualizarApp.rodando=false;
  if(!vaiRecarregar&&btn){btn.disabled=false;btn.textContent=txt}
 }
}
/* ---------- app se atualiza sozinho ---------- */
// Quando uma versão nova do app assume (sw.js novo), recarrega a tela sozinho: na hora em que a pessoa volta pro app
// ou, se ela está usando, assim que não houver nada aberto/digitando. Assim o app instalado na tela inicial nunca fica pra trás.
function vigiarAtualizacao(){
 let tinha=!!navigator.serviceWorker.controller,pendente=false,t=0;
 const seguro=()=>!sheetOpen&&!document.body.classList.contains('tut-on')&&!$('#auth').classList.contains('on')&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'');
 const recarregar=()=>{clearTimeout(t);if(!seguro()){t=setTimeout(recarregar,3000);return}
  let ok=false;const ir=()=>{if(!ok){ok=true;location.reload()}};
  try{Promise.resolve(flushNote()).catch(()=>{}).then(ir)}catch(e){ir()}setTimeout(ir,1500)};
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(!tinha){tinha=true;return} // primeira instalação do app: não precisa recarregar
  if(pendente)return;pendente=true;
  if(document.visibilityState==='visible')t=setTimeout(recarregar,1500);
 });
 document.addEventListener('visibilitychange',()=>{if(pendente&&document.visibilityState==='visible')recarregar()});
}
/* ---------- início ---------- */
(async function init(){
 applyBrand();
 if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){navigator.serviceWorker.register('sw.js').then(reg=>{const checar=()=>{try{reg.update().catch(()=>{})}catch(e){}};document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checar()});setInterval(checar,20*60*1000)}).catch(()=>{});vigiarAtualizacao();lerVersaoSw().then(v=>{versaoApp=v})}
 const link=MK.adoptLink(),vencido='Esse link venceu ou já foi usado. Se você já confirmou, é só entrar.';
 const rec=!!link&&link.tipo==='recovery';semGuia=rec; // quem veio trocar a senha não é interrompida pelo tutorial
 if(MK.session()){
  await enterApp();
  if(P&&rec)openNewPassword();
  else if(P&&link)toast(link.erro?'Esse link venceu ou já foi usado.':'E-mail confirmado ✓');
 }
 else showAuth(link&&link.erro?vencido:'');
})();
})();
