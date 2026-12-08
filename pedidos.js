/* pedidos.js — link de agendamento (cartão na Agenda + folha própria) e pedidos de horário (cartão na Hoje e na Agenda).
   O banco decide tudo (funções agendar_* e pedido*): quem pode ter link, limite do mês e o que entra.
   A cliente preenche a página /a (a.html); o pedido cai aqui e a profissional chama no WhatsApp, fecha na agenda ou descarta. */
(()=>{'use strict';
const MK=window.MK,{esc,digits,first,WD,pad}=MK.u;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const App=()=>MK.app;
const rpc=(fn,body)=>MK.http('/rest/v1/rpc/'+fn,{method:'POST',body:body||{}});
const area=()=>App().area();
const AR=a=>MK.areas.AREAS[a||area()];
const TURNO={manha:'manhã',tarde:'tarde',noite:'noite',qualquer:'qualquer horário'};
const HORA={manha:'09:00',tarde:'14:00',noite:'19:00'};
const COISA={make:'sua make',cabelo:'seu cabelo',unhas:'suas unhas'};
const CHAVE_OK=/^(?:[a-f0-9]{10}|[a-f0-9]{16})$/;
const DICA_K='make-ped-dica-x';

let S={};            // por sisteminha: {meu, lista, em}
let voando={};       // carregamentos em andamento
let ultimo=0;

/* ---------- dados ---------- */
async function carregar(a=area()){
 if(!MK.configured||!MK.session()||voando[a])return;
 voando[a]=true;
 try{
  const [meu,pl]=await Promise.all([rpc('agendar_meu',{p_area:a}),rpc('pedidos_listar',{p_area:a})]);
  S[a]={meu:meu&&meu.ok?meu:null,lista:Array.isArray(pl&&pl.lista)?pl.lista:[],em:Date.now()};
 }catch(e){
  if(!S[a])S[a]={meu:null,lista:[],em:Date.now(),erro:true};   // offline: não fica tentando a cada desenho
  else S[a].em=Date.now();
 }finally{delete voando[a]}
 refrescar();
}
function refrescar(){
 const A=App();if(!A)return;
 if(A.folhaAberta()){redesenhar();return}
 if(['hoje','agenda'].includes(A.aba()))A.render();
}
const est=(a=area())=>S[a]||null;
const urlDe=chave=>MK.appURL()+'a?c='+encodeURIComponent(chave);

/* ---------- textos ---------- */
const dataLabel=(iso,turno)=>{
 const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||'');if(!m)return'';
 const d=new Date(+m[1],+m[2]-1,+m[3]);
 return WD[d.getDay()].slice(0,3)+' '+m[3]+'/'+m[2]+(turno?' · '+(TURNO[turno]||''):'');
};
const diaExtenso=iso=>{
 const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||'');if(!m)return'';
 const d=new Date(+m[1],+m[2]-1,+m[3]);
 return WD[d.getDay()]+', '+m[3]+'/'+m[2];
};
const faz=iso=>{
 const s=(Date.now()-new Date(iso).getTime())/1000;
 if(!(s>=0))return'agora';
 if(s<90)return'agora';if(s<3600)return'há '+Math.round(s/60)+' min';if(s<86400)return'há '+Math.round(s/3600)+' h';
 const d=Math.round(s/86400);return'há '+d+(d===1?' dia':' dias');
};
const nomeServico=(p,a=area())=>((AR(a).kinds[p.servico])||{label:p.servico}).label;
const nomeCompleto=p=>(p.nome+' '+p.sobrenome).trim();
function mensagem(p,q){
 const a=AR(),nome=first(p.nome),studio=App().marca(),ic=a.icone,sv=nomeServico(p).toLowerCase();
 if(q===0)return`Oi, ${nome}! Aqui é ${studio} ${ic} Recebi o seu pedido de ${sv}, obrigada! 💗 Infelizmente não tenho essas datas livres. Me diz outras opções de dia e turno que eu vejo o que consigo?`;
 const d=q===1?p.data1:p.data2,t=q===1?p.turno1:p.turno2;
 const quando=diaExtenso(d)+(t&&t!=='qualquer'?', de '+TURNO[t]:'');
 return`Oi, ${nome}! Aqui é ${studio} ${ic} Recebi o seu pedido de ${sv}. Tenho horário na ${quando} 🎉 Qual horário fica melhor pra você? Assim que você me confirmar, eu reservo ✨`;
}
const msgLink=(chave)=>`${AR().icone} ${App().marca()}: peça o seu horário por esse link, escolhendo duas datas que ficam boas pra você 💗\n${urlDe(chave)}`;

/* ---------- cartão (Hoje e Agenda) ---------- */
function cartao(compacto){
 const a=area(),s=est(a);
 if(!s){carregar(a);return''}
 if(s.lista.length){
  const n=s.lista.length,novos=s.lista.filter(x=>x.status==='novo').length;
  const nomes=s.lista.slice(0,3).map(x=>esc(first(x.nome)));
  const quem=nomes.length===1?nomes[0]:nomes.slice(0,-1).join(', ')+' e '+nomes[nomes.length-1];
  const mais=n>3?` +${n-3}`:'';
  return`<div class="card cli ped-card${novos?' novo':''}" data-ped="abrir" role="button" tabindex="0" aria-label="Ver pedidos de horário"><div><div class="nm">📩 ${n} ${n===1?'pedido':'pedidos'} de horário${novos?` <span class="badge acc">${novos} ${novos===1?'novo':'novos'}</span>`:''}</div><div class="sub">${quem}${mais} ${n===1?'quer':'querem'} marcar</div></div><button type="button" class="btn sm" data-ped="abrir">Ver</button></div>`;
 }
 if(!compacto&&s.meu&&s.meu.existe===false&&!dispensado()&&App().semAcesso()===false){
  return`<div class="card ped-dica"><div class="ped-dica-t"><b>🔗 Novo: link de agendamento</b><button type="button" class="x" data-ped="dispensar" aria-label="Esconder">×</button></div><div class="sub">A cliente escolhe duas datas sozinha e o pedido cai aqui na sua agenda.</div><div class="actions" style="margin-top:10px"><button type="button" class="btn sm" data-ped="abrirlink">Criar meu link</button></div></div>`;
 }
 return'';
}
/* cartão fixo do link na Agenda: abre a folha só do link (fora dos Ajustes) */
function cartaoLink(){
 const a=area(),s=est(a);
 if(!s)carregar(a);
 if(App().semAcesso()===true)return'';
 const m=s&&s.meu;
 let sub,bt;
 if(!m){sub='A cliente escolhe duas datas e o pedido cai aqui.';bt='<button type="button" class="btn ghost sm" data-ped="abrirlink">Abrir</button>'}
 else if(!m.existe){sub='Crie o seu link e mande pra cliente pedir horário.';bt='<button type="button" class="btn sm" data-ped="abrirlink">Criar meu link</button>'}
 else if(!m.ativo){sub='Pausado: não está recebendo pedidos.';bt='<button type="button" class="btn ghost sm" data-ped="abrirlink">Abrir</button>'}
 else{sub='Recebendo pedidos. Mande pra cliente.';bt='<button type="button" class="btn sm" data-ped="copiar">📋 Copiar</button>'}
 return`<div class="card cli ped-lk" data-ped="abrirlink" role="button" tabindex="0" aria-label="Link de agendamento"><div><div class="nm">🔗 Link de agendamento</div><div class="sub">${sub}</div></div>${bt}</div>`;
}
const dispensado=()=>{try{return localStorage.getItem(DICA_K)==='1'}catch(e){return false}};

/* ---------- folha dos pedidos ---------- */
let vista={tipo:'lista'};   // lista | zap | fechou
function pedidoHTML(p){
 const a=area(),ic=AR(a).icone;
 const em=p.status==='conversando';
 return`<div class="card ped-it${em?' conv':''}" data-pid="${esc(p.id)}">
  <div class="ped-topo"><div><div class="nm" style="font-weight:650">${esc(nomeCompleto(p))}</div><div class="sub">${ic} ${esc(nomeServico(p))} · ${faz(p.criado_em)}</div></div><span class="badge ${em?'warn':'acc'}">${em?'em conversa':'novo'}</span></div>
  <div class="ped-datas"><span class="ped-d"><i>1ª</i>${esc(dataLabel(p.data1,p.turno1))}</span><span class="ped-d"><i>2ª</i>${esc(dataLabel(p.data2,p.turno2))}</span></div>
  ${p.obs?`<div class="ped-obs">“${esc(p.obs)}”</div>`:''}
  <div class="ped-bt"><button type="button" class="btn sm zap" data-ped="zap" data-id="${esc(p.id)}">💬 Chamar no WhatsApp</button><button type="button" class="btn sm" data-ped="fechou" data-id="${esc(p.id)}">✅ Fechou</button><button type="button" class="btn ghost sm" data-ped="perdida" data-id="${esc(p.id)}">Não fechou</button></div>
 </div>`;
}
function conteudo(){
 const s=est(),a=area(),A=AR(a);
 const lista=(s&&s.lista)||[];
 if(vista.tipo==='zap'||vista.tipo==='fechou'){
  const p=lista.find(x=>String(x.id)===String(vista.id));
  if(!p){vista={tipo:'lista'}}
  else if(vista.tipo==='zap'){
   return`<h2>Chamar ${esc(first(p.nome))} 💬</h2><div class="sub">Escolha a resposta. O WhatsApp abre com a mensagem pronta e você ainda pode mudar o texto lá.</div>
   <div class="ped-esc">
    <button type="button" class="btn ok" data-ped="msg" data-id="${esc(p.id)}" data-q="1">✅ Tenho a 1ª data<small>${esc(dataLabel(p.data1,p.turno1))}</small></button>
    <button type="button" class="btn ok" data-ped="msg" data-id="${esc(p.id)}" data-q="2">✅ Tenho a 2ª data<small>${esc(dataLabel(p.data2,p.turno2))}</small></button>
    <button type="button" class="btn ghost" data-ped="msg" data-id="${esc(p.id)}" data-q="0">😕 Nenhuma dessas datas<small>Peço outras opções</small></button>
   </div><div class="actions" style="margin-top:12px"><button type="button" class="btn ghost" data-ped="voltar">Voltar</button></div>`;
  }else{
   return`<h2>Fechou com ${esc(first(p.nome))} ✅</h2><div class="sub">Qual data ficou? Eu abro o atendimento já preenchido pra você só conferir o horário.</div>
   <div class="ped-esc">
    <button type="button" class="btn" data-ped="agendar" data-id="${esc(p.id)}" data-q="1">1ª data<small>${esc(dataLabel(p.data1,p.turno1))}</small></button>
    <button type="button" class="btn" data-ped="agendar" data-id="${esc(p.id)}" data-q="2">2ª data<small>${esc(dataLabel(p.data2,p.turno2))}</small></button>
    <button type="button" class="btn ghost" data-ped="agendar" data-id="${esc(p.id)}" data-q="3">Outra data</button>
   </div><div class="actions" style="margin-top:12px"><button type="button" class="btn ghost" data-ped="voltar">Voltar</button></div>`;
  }
 }
 return`<h2>Pedidos de horário · ${A.icone} ${A.nome}</h2>
  ${lista.length?lista.map(pedidoHTML).join(''):'<div class="card"><div class="sub">Nenhum pedido esperando resposta 🎉 Quando uma cliente pedir pelo seu link, aparece aqui.</div></div>'}
  <div class="hint">“Fechou” abre o atendimento já preenchido. “Não fechou” tira o pedido da lista. Os dados da cliente que não fechou são apagados em 7 dias.</div>`;
}
function abrir(){vista={tipo:'lista'};App().openSheet('<div id="ped-folha">'+conteudo()+'</div>')}
function redesenhar(){const r=$('#ped-folha');if(r)r.innerHTML=conteudo();const g=$('#ped-link-folha');if(g)g.innerHTML=linkHTML()}

function marcarLocal(id,status){
 const s=est();if(!s)return;
 if(status==='perdida'||status==='mantida')s.lista=s.lista.filter(x=>String(x.id)!==String(id));
 else{const p=s.lista.find(x=>String(x.id)===String(id));if(p)p.status=status}
}
async function marcar(id,acao,atendimento){
 try{
  const r=await rpc('pedido_marcar',{p_id:+id,p_acao:acao,p_atendimento:atendimento||null});
  return!!(r&&r.ok);
 }catch(e){return false}
}
async function conversar(id,q){
 const s=est(),p=s&&s.lista.find(x=>String(x.id)===String(id));if(!p)return;
 App().openWA(App().waURL(p.whatsapp,mensagem(p,q)));     // abre na hora, antes de qualquer espera (iPhone)
 const antes=p.status;
 if(antes==='novo'){marcarLocal(id,'conversando');if(!await marcar(id,'conversando'))marcarLocal(id,'novo')}
 vista={tipo:'lista'};redesenhar();
}
async function descartar(id,el){
 App().armar(el,'Tocar de novo: não fechou',async()=>{
  const ok=await marcar(id,'perdida');
  if(!ok){App().toast('Não consegui agora. Confira a internet.');return}
  marcarLocal(id,'perdida');App().toast('Pedido tirado da lista');redesenhar();refrescarFundo();
 });
}
const refrescarFundo=()=>{const A=App();if(!A.folhaAberta()&&['hoje','agenda'].includes(A.aba()))A.render()};
function agendar(id,q){
 const s=est(),p=s&&s.lista.find(x=>String(x.id)===String(id));if(!p)return;
 const a=area(),d=q===1?p.data1:q===2?p.data2:null,t=q===1?p.turno1:q===2?p.turno2:null;
 const ph=digits(p.whatsapp).slice(-10);
 const ja=App().clientes().find(c=>digits(c.phone).slice(-10)===ph);
 const tel=digits(p.whatsapp),telApp=tel.length>=12&&tel.startsWith('55')?tel.slice(2):tel;   // o app guarda sem o 55
 const pre={pedido:p.id,kind:p.servico,name:nomeCompleto(p),phone:telApp,notes:p.obs?'Pedido pelo link: '+p.obs:''};
 if(ja)pre.cid=ja.id;
 if(d){pre.date=d;if(HORA[t])pre.time=HORA[t]}
 App().closeSheet();
 setTimeout(()=>App().novoAtendimento(null,pre),180);
}
/* o app avisa quando salvou o atendimento que veio de um pedido */
async function fechou(id,atendimento){
 const s=est();
 if(await marcar(id,'mantida',atendimento)){marcarLocal(id,'mantida');}
 else if(s){App().toast('Atendimento salvo, mas o pedido continua na lista. Toque em Fechou de novo quando tiver internet.')}
 refrescar();
}

/* ---------- folha do link (só o link, fora dos Ajustes) ---------- */
function linkHTML(){
 const a=area(),A=AR(a),s=est(a),m=s&&s.meu;
 const topo=`<h2>🔗 Link de agendamento · ${A.icone} ${A.nome}</h2>`;
 if(!s)return topo+'<div class="hint">Carregando…</div>';
 if(App().semAcesso()===true)return topo+'<div class="hint">Libere este sisteminha pra criar o link de agendamento.</div>';
 if(!m)return topo+`<div class="hint">Não consegui carregar agora. Confira a internet e abra de novo.</div>`;
 const intro=`A cliente abre o link, escolhe o serviço e duas datas e o pedido cai na sua Agenda, com mensagem pronta pra você responder. Ela vê só o nome do seu studio e o seu primeiro nome.`;
 if(!m.existe)return topo+`<div class="hint">${intro}</div><div class="actions" style="margin-top:8px"><button type="button" class="btn" data-ped="criar">🔗 Criar meu link de ${esc(A.nome.toLowerCase())}</button></div>`;
 const chave=CHAVE_OK.test(m.chave||'')?m.chave:'';
 const usados=+m.usados||0,lim=m.limite==null?null:+m.limite;
 const cheio=lim!=null&&usados>=lim;
 const uso=m.vip?`<div class="hint">👑 Com o VIP de ${esc(A.nome)}, os pedidos não têm limite.</div>`
  :`<div class="hint">${usados} de ${lim} pedidos neste mês${cheio?'. <b>Chegou no limite: novos pedidos não entram até o mês virar.</b> O VIP deste sisteminha libera sem limite.':'. O VIP libera sem limite.'}</div>${cheio?'<div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-vip="abrir">👑 Ver o VIP</button></div>':''}`;
 const barrados=!m.vip&&+m.barrados>0?`<div class="hint"><b>${+m.barrados===1?'1 pessoa abriu':+m.barrados+' pessoas abriram'} seu link depois do limite</b> e não conseguiram pedir horário.</div>`:'';
 return topo+`<div class="hint">${intro}</div>
  <div class="ped-link${m.ativo?'':' pausado'}"><div class="ped-url" id="ped-url">${chave?esc(urlDe(chave).replace(/^https?:\/\//,'')):'—'}</div><span class="badge ${m.ativo?'ok':'warn'}">${m.ativo?'recebendo pedidos':'pausado'}</span></div>
  <div class="actions" style="margin-top:8px"><button type="button" class="btn" data-ped="copiar">📋 Copiar link</button><button type="button" class="btn ghost" data-ped="enviar">💬 Mandar no WhatsApp</button></div>
  <div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-ped="${m.ativo?'pausar':'ativar'}">${m.ativo?'⏸️ Pausar pedidos':'▶️ Voltar a receber'}</button><button type="button" class="btn ghost" data-ped="trocar">🔄 Trocar o link</button></div>
  <div class="hint">Trocar o link faz o link antigo parar de funcionar (útil se ele foi parar onde não devia). Pausar não apaga nada.</div>
  ${uso}${barrados}`;
}
function abrirLink(){
 if(!est())carregar(area());
 App().openSheet('<div id="ped-link-folha">'+linkHTML()+'</div>');
}
async function acaoLink(acao,el){
 const a=area();
 const fazer=async()=>{
  try{
   const r=await rpc('agendar_link',{p_area:a,p_acao:acao});
   if(r&&r.ok){S[a]=S[a]||{lista:[],em:Date.now()};S[a].meu=r;redesenhar();if(['hoje','agenda'].includes(App().aba()))App().render();
    App().toast(acao==='criar'?'Link criado ✓':acao==='trocar'?'Link novo criado. O antigo parou de funcionar.':acao==='pausar'?'Pedidos pausados':'Pedidos liberados ✓');
    if(acao==='criar')setTimeout(()=>{const u=$('#ped-url');if(u&&u.scrollIntoView)u.scrollIntoView({block:'center',behavior:'smooth'})},150);
   }else App().toast(r&&r.erro==='sem_acesso'?'Libere este sisteminha pra criar o link.':'Não consegui agora. Tente de novo.');
  }catch(e){App().toast('Sem conexão. Tente de novo.')}
 };
 if(acao==='trocar')return App().armar(el,'Tocar de novo: trocar o link',fazer);
 return fazer();
}

/* ---------- cliques ---------- */
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-ped]');if(!el||el.disabled)return;
 const k=el.dataset.ped,id=el.dataset.id,s=est(),m=s&&s.meu,chave=m&&CHAVE_OK.test(m.chave||'')?m.chave:'';
 switch(k){
  case'abrir':App().som('tap');abrir();break;
  case'voltar':vista={tipo:'lista'};redesenhar();break;
  case'zap':vista={tipo:'zap',id};redesenhar();break;
  case'fechou':vista={tipo:'fechou',id};redesenhar();break;
  case'msg':conversar(id,+el.dataset.q);break;
  case'agendar':agendar(id,+el.dataset.q);break;
  case'perdida':descartar(id,el);break;
  case'dispensar':try{localStorage.setItem(DICA_K,'1')}catch(_){}App().render();break;
  case'abrirlink':App().som('tap');abrirLink();break;
  case'criar':case'pausar':case'ativar':case'trocar':acaoLink(k,el);break;
  case'copiar':if(chave){const ok=await App().copiar(urlDe(chave));App().toast(ok?'Link copiado ✓':'Não consegui copiar. Segure no link pra copiar.')}break;
  case'enviar':if(chave)App().openWA(App().waURL('',msgLink(chave)));break;
 }
});
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.ped-card,.ped-lk')){e.preventDefault();e.target.matches('.ped-lk')?abrirLink():abrir()}
});

/* ---------- ciclo de vida ---------- */
function aoEntrar(){S={};voando={};ultimo=0;carregar(area())}
function sair(){S={};voando={};ultimo=0}
function checar(){
 if(!MK.session()||Date.now()-ultimo<30000)return;
 ultimo=Date.now();
 carregar(area());
}
window.Ped={cartao,cartaoLink,abrirLink,aoEntrar,sair,checar,fechou,estado:()=>S};
})();
