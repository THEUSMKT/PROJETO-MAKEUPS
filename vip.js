/* vip.js — convite, sisteminhas liberados, planos, Área VIP de cada um e as novidades VIP da maquiagem:
   orçamento em imagem, mensagens do seu jeito, relatório do mês e temas.
   Quem decide o que a conta tem é o banco (função meu_vip). */
(()=>{'use strict';
const MK=window.MK,{esc,brl,pad,parsePrice,MESES,hhmm}=MK.u;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const App=()=>MK.app;
const DIA=86400000;
const {AREAS,ORDEM,PRECOS,ZAP_DEV}=MK.areas;
const areaAtual=()=>(App()&&App().area)?App().area():'make';
const reais=v=>'R$ '+v.toFixed(2).replace('.',',');

/* ---------- convite e presente que chegaram pelo link ---------- */
const CHAVE='make-convite',CHAVE_P='make-presente';
const codigoOk=c=>/^[a-z0-9]{6,16}$/.test(c);
let areaDoLink='',linkNovo=false; // linkNovo: chegou pelo link do painel pra quem vai criar a conta
(function capturar(){
 try{
  const u=new URL(location.href);let mexeu=false;
  if(u.searchParams.has('s')){
   const v=(u.searchParams.get('s')||'').trim().toLowerCase();
   areaDoLink={make:'make',maquiagem:'make',cabelo:'cabelo',unhas:'unhas',unha:'unhas'}[v]||'';
   u.searchParams.delete('s');mexeu=true;
  }
  if(u.searchParams.has('novo')){linkNovo=true;u.searchParams.delete('novo');mexeu=true}
  for(const [param,chave] of [['convite',CHAVE],['presente',CHAVE_P]]){
   if(!u.searchParams.has(param))continue;
   const c=(u.searchParams.get(param)||'').trim().toLowerCase();
   if(codigoOk(c))localStorage.setItem(chave,c);
   u.searchParams.delete(param);mexeu=true;
  }
  if(mexeu)history.replaceState(null,'',u.pathname+u.search+u.hash);
 }catch(e){}
})();
const codigoGuardado=chave=>({
 ler(){try{const c=localStorage.getItem(chave)||'';return codigoOk(c)?c:''}catch(e){return''}},
 limpar(){try{localStorage.removeItem(chave)}catch(e){}}
});
const convite=codigoGuardado(CHAVE),presente=codigoGuardado(CHAVE_P);
/* que presente é esse: 'vip', 'semana' ou 'mes' (os 3 sisteminhas), ou 'vipmes:make,cabelo' (1 mês de VIP).
   null = o banco disse que não vale mais; '' = não deu pra saber */
presente.tipo=async()=>{
 const c=presente.ler();if(!c)return'';
 try{
  const t=await MK.http('/rest/v1/rpc/presente_tipo',{method:'POST',body:{codigo_presente:c},auth:false});
  if(t===null){presente.limpar();return null}
  return['vip','semana','mes'].includes(t)||/^vipmes:(make|cabelo|unhas)(,(make|cabelo|unhas)){0,2}$/.test(t)?t:'';
 }catch(e){return''}
};
/* já logada com um código guardado: o dos 3 sisteminhas vale também pra quem já tem conta */
async function resgatar(){
 const c=presente.ler();if(!c)return;
 try{
  const r=await MK.http('/rest/v1/rpc/resgatar_presente',{method:'POST',body:{codigo_presente:c}});
  presente.limpar();
  if(r&&r.ok===false&&r.motivo==='usado')App().toast('Esse presente já foi usado 🥺');
  else if(r&&r.ok===false&&r.motivo==='conta_nova')App().toast('O presente de VIP é só pra conta nova 💗');
 }catch(e){if(e&&e.status===404)presente.limpar()} // sem internet: tenta de novo na próxima vez
}

/* ---------- situação da conta ---------- */
let dados=null,disponivel=false,buscando=null,buscandoDe='',ultima=0;
const uid=()=>{const s=MK.session();return(s&&s.user&&s.user.id)||''};
const chaveCache=()=>'make-vip-'+uid();
const futuro=d=>!!d&&new Date(d)>new Date();
const info=a=>(dados&&dados.areas&&dados.areas[a])||null;
const vipAte=a=>{if(!dados)return null;const i=info(a);return i?i.vip_ate:(!dados.areas&&a==='make'?dados.vip_ate:null)};
const ativo=a=>!!(disponivel&&futuro(vipAte(a||areaAtual())));
const gratis=()=>disponivel&&dados&&AREAS[dados.area_gratis]?dados.area_gratis:'';
/* true/false pelo que o banco disse; null = ainda não sei (sem internet na primeira vez) */
const acesso=a=>{
 if(!disponivel||!dados)return null;
 if(!dados.areas)return a==='make';
 if(a===dados.area_gratis)return true;
 const i=info(a);return!!(i&&futuro(i.acesso_ate));
};
const porExtenso=iso=>{const d=new Date(iso);return d.getDate()+' de '+MESES[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?' de '+d.getFullYear():'')};

function pintarBotao(){
 const b=$('#btn-vip');if(!b)return;
 b.hidden=!disponivel;b.classList.toggle('on',ativo());b.innerHTML=COROA;
}
let assinatura='';
function aplicar(){
 pintarBotao();if(!App().ajustesAbertos())App().aplicarMarca(); // não desfaz a prévia de cor nos Ajustes
 const a=areaAtual(),nova=[disponivel,a,ativo(a),acesso(a)].join('|'),campo=document.activeElement;
 // só redesenha a tela quando algo muda, e nunca por cima de quem está escrevendo as anotações
 if(nova!==assinatura&&!(campo&&campo.id==='wn')){assinatura=nova;App().render()}
}
/* o que ela ganhou desde a última olhada: avisa com festa */
function novidades(antes){
 if(!antes)return;
 const quando=(d,a,campo)=>{const i=d&&d.areas&&d.areas[a];const v=i?i[campo]:(campo==='vip_ate'&&a==='make'&&d?d.vip_ate:null);return Date.parse(v||'')||0};
 for(const [campo,texto] of [['vip_ate',a=>'Você ganhou VIP '+AREAS[a].nome+'! 👑'],['acesso_ate',a=>AREAS[a].nome+' liberado! '+AREAS[a].icone]]){
  const a=ORDEM.find(x=>{const v=quando(dados,x,campo);return v>Date.now()&&v>quando(antes,x,campo)});
  if(a){App().toast(texto(a));App().som('done');window.Nuvi&&Nuvi.confete(40);return}
 }
}

async function carregar(forcar){
 if(!uid())return;
 const quem=uid();
 if(buscando&&buscandoDe===quem&&!forcar)return buscando;
 buscandoDe=quem;
 let guardado=null;try{guardado=JSON.parse(localStorage.getItem(chaveCache())||'null')}catch(e){}
 if(guardado&&!dados){dados=guardado;disponivel=true;aplicar()}
 const pedido=(async()=>{
  try{
   const r=await MK.http('/rest/v1/rpc/meu_vip',{method:'POST',body:{}});
   if(quem!==uid())return;
   if(!r||!r.codigo){disponivel=false;dados=null;aplicar();return}
   dados=r;disponivel=true;ultima=Date.now();
   try{localStorage.setItem(chaveCache(),JSON.stringify(r))}catch(e){}
   aplicar();
   novidades(guardado);
  }catch(e){
   // 404: o banco ainda não tem o VIP. Sem internet: fica com o que o aparelho guardou.
   if(e&&e.status===404){disponivel=false;dados=null;aplicar()}
  }
 })().finally(()=>{if(buscando===pedido)buscando=null});
 return buscando=pedido;
}
function sair(){dados=null;disponivel=false;assinatura='';pintarBotao()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&uid()&&Date.now()-ultima>60000)carregar()});

/* ---------- link de convite ---------- */
const linkConvite=()=>MK.appURL()+'?convite='+dados.codigo;
/* central de indicação: um link por sisteminha (cada um com a sua prévia bonita nos apps de mensagem) */
const IND={
 make:{ativ:'maquiagem',sub:'A agenda das maquiadoras 💄',msg:'clientes, noivas, Pix do sinal e lembretes',itens:['Pix do sinal na hora','Noivas e clientes no lugar','Lembrete no celular']},
 cabelo:{ativ:'cabelo',sub:'A agenda de quem faz cabelo ✂️',msg:'fórmulas, retoque de raiz, Pix e lembretes',itens:['Fórmula de cada cliente','Aviso na hora do retoque','Pix e agenda no celular']},
 unhas:{ativ:'unhas',sub:'A agenda de quem faz unhas 💅',msg:'manutenção das clientes, fidelidade, Pix e lembretes',itens:['Manutenção de cada cliente','Cartão fidelidade','Esmaltes e Pix']}
};
let indArea='',arteBlob=null,arteTimer=0,nuviImg=null;
const areaInd=()=>IND[indArea]?indArea:(IND[areaAtual()]?areaAtual():'make');
const linkIndica=a=>MK.appURL()+'convite-'+a+'?c='+dados.codigo;
const primeiroNome=()=>{const p=App().perfil();return String((p&&p.display_name)||'').trim().split(/\s+/)[0]||''};
const msgIndica=a=>{const n=primeiroNome();
 return 'Oi, amiga! 💗 Tô usando o Painel da Beleza pra organizar minha agenda de '+IND[a].ativ+': '+IND[a].msg+'. O primeiro sisteminha é grátis! Cria a tua conta por aqui:\n'+linkIndica(a)+'\n\n(Se pedir código de convite: '+dados.codigo+')'+(n?'\n— '+n:'');
};
const msgAtual=()=>{const t=$('#ind-msg');return(t&&t.value.trim())||msgIndica(areaInd())};
async function copiar(texto,campo){
 try{await navigator.clipboard.writeText(texto);return true}catch(e){}
 try{campo.focus();campo.select();return document.execCommand('copy')}catch(e){return false}
}

const COROA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8l4 4 4-6 4 6 4-4-1.6 9H5.6z"/><path d="M6 20h12"/></svg>';

/* ---------- Área VIP (uma por sisteminha) ---------- */
const DEGRAUS=[[2,1],[5,2],[10,3]]; // [convidadas confirmadas, meses somados]
/* tudo é pago no combinado: ela pede no WhatsApp e os sócios liberam pelo painel */
function zapPedido(frase){
 const s=MK.session(),p=App().perfil(),email=(s&&s.user&&s.user.email)||'',nome=String((p&&p.display_name)||'').trim();
 const t=`Oi, Mateus! ${frase}`+(nome?`\nMeu nome: ${nome}`:'')+(email?`\nMeu e-mail no app: ${email}`:'');
 return'https://wa.me/'+ZAP_DEV+'?text='+encodeURIComponent(t);
}
function linkPedido(tipo,a){
 const n=a&&AREAS[a].nome;
 if(tipo==='vip')return zapPedido(`👑 Tenho interesse em obter o VIP ${n} do Painel da Beleza (${reais(PRECOS.vip[a])} por mês).`+(acesso(a)===false?`\nQuero liberar o sisteminha de ${n} junto.`:''));
 if(tipo==='um')return zapPedido(`Quero liberar o sisteminha de ${n} no Painel da Beleza (mais ${reais(PRECOS.maisUm)} por mês).`);
 if(tipo==='tres')return zapPedido(`Quero ter acesso aos 3 sisteminhas do Painel da Beleza (${reais(PRECOS.osTres)} por mês).`);
 return zapPedido(`Quero o Tudo Liberado do Painel da Beleza: os 3 sisteminhas com VIP (${reais(PRECOS.tudo)} por mês).`);
}
const botaoPlano=(tipo,a,titulo,sub,preco,forte)=>`<button type="button" class="plano${forte?' forte':''}" data-vip="pedir" data-tipo="${tipo}" data-a="${a||''}"><span><b>${titulo}</b><small>${sub}</small></span><em>${reais(preco)}<i>/mês</i></em></button>`;
const trocarBtn=(a,texto,cls)=>`<button type="button" class="btn sm${cls?' '+cls:''}" data-act="area" data-area="${a}">${texto}</button>`;

function semVip(){App().toast('Ainda não consegui ver seus planos. Confira a internet.');carregar(true)}

/* os três, com o que ela tem em cada um */
function sisteminhas(){
 if(!disponivel){semVip();return}
 const g=gratis()||'make',atual=areaAtual();
 const ordem=[g,...ORDEM.filter(a=>a!==g)];
 App().openSheet(`<div id="vip"><h2>Meus sisteminhas</h2>
  <div class="hint">A mesma conta, cada trabalho no seu cantinho: clientes e agenda separadas.</div>
  ${ordem.map(a=>{
   const A=AREAS[a],tem=acesso(a),i=info(a);
   const situacao=a===g?'Grátis pra sempre ✓':tem?'Liberado até '+porExtenso(i.acesso_ate):'Não liberado · '+reais(PRECOS.maisUm)+'/mês';
   const vip=ativo(a)?'👑 VIP até '+porExtenso(vipAte(a)):'VIP '+reais(PRECOS.vip[a])+'/mês';
   const botoes=a===atual?`<span class="aqui">Aberto agora</span>`:tem?trocarBtn(a,'Abrir'):`<button type="button" class="btn sm" data-vip="oferta" data-a="${a}">Liberar</button>${trocarBtn(a,'Ver','ghost')}`;
   return`<div class="sist${a===atual?' on':''}" data-s="${a}"><i>${A.icone}</i><div><b>${A.nome}</b><small>${situacao}</small><small class="v">${vip}</small></div><div class="sist-b">${botoes}</div></div>`}).join('')}
  <div class="actions"><button type="button" class="btn ghost" data-vip="planos">💳 Ver planos e preços</button></div>
 </div>`);
}
/* ela quis abrir um que não está liberado */
function oferta(a){
 if(!disponivel){semVip();return}
 const A=AREAS[a],outros=ORDEM.filter(x=>x!==gratis()&&x!==a&&acesso(x));
 App().openSheet(`<div id="vip"><h2>Liberar ${A.nome} ${A.icone}</h2>
  <div class="vip-trava">🔒 O seu sisteminha grátis é o de <b>${AREAS[gratis()||'make'].nome}</b>. Pra usar o de ${A.nome} é só liberar.</div>
  <div class="sec2">Escolha como quer</div>
  ${botaoPlano('um',a,'Só '+A.nome,'Mais um sisteminha',PRECOS.maisUm,true)}
  ${botaoPlano('tres','','Os 3 sisteminhas',outros.length?'Você fica com todos':'Maquiagem, cabelo e unhas',PRECOS.osTres)}
  ${botaoPlano('tudo','','Tudo Liberado 👑','Os 3 sisteminhas + os 3 VIPs',PRECOS.tudo)}
  <div class="hint">Por mês, sem cobrança automática: você pede no WhatsApp, paga e a gente libera.</div>
  <div class="actions"><button type="button" class="btn ghost" data-vip="sisteminhas">Voltar</button>${areaAtual()===a?'':trocarBtn(a,'Só dar uma olhada','ghost')}</div>
 </div>`);
}
function planos(){
 if(!disponivel){semVip();return}
 const g=gratis()||'make',faltam=ORDEM.filter(a=>a!==g&&!acesso(a));
 App().openSheet(`<div id="vip"><h2>Planos 💳</h2>
  <div class="card accent vip-status"><b>${AREAS[g].icone} ${AREAS[g].nome} é grátis pra você</b><div class="sub">Pra sempre. Os planos abaixo são opcionais.</div></div>
  <div class="sec2">Mais sisteminhas</div>
  ${ORDEM.filter(a=>a!==g).map(a=>botaoPlano('um',a,'+ '+AREAS[a].nome,acesso(a)?'Renovar mais 1 mês':'Um sisteminha a mais',PRECOS.maisUm)).join('')}
  ${botaoPlano('tres','','Os 3 sisteminhas',faltam.length>1?'Sai mais em conta que um por um':'Maquiagem, cabelo e unhas',PRECOS.osTres)}
  <div class="sec2">VIP de cada um 👑</div>
  ${ORDEM.map(a=>botaoPlano('vip',a,'VIP '+AREAS[a].nome,AREAS[a].vip.map(v=>v.n).join(' · '),PRECOS.vip[a])).join('')}
  <div class="sec2">Tudo de uma vez</div>
  ${botaoPlano('tudo','','Tudo Liberado 👑','Os 3 sisteminhas + os 3 VIPs',PRECOS.tudo,true)}
  <div class="hint">Por mês, sem cobrança automática: você pede no WhatsApp, paga e a gente libera. O VIP de um sisteminha não vale nos outros.</div>
  <div class="actions"><button type="button" class="btn ghost" data-vip="sisteminhas">Meus sisteminhas</button></div>
 </div>`);
}

function abrir(travado){
 if(!disponivel){App().toast('A Área VIP ainda não está disponível. Tente mais tarde.');return}
 // confere de novo no banco: uma amiga pode ter confirmado agora há pouco
 if(Date.now()-ultima>15000){const antes=JSON.stringify(dados);carregar().then(()=>{if(disponivel&&App().folhaAberta()&&$('#central')&&JSON.stringify(dados)!==antes)abrir(travado)})}
 const a=areaAtual(),A=AREAS[a],g=gratis()||'make',emCasa=a===g,eVip=ativo(a),ate=vipAte(a),preco=reais(PRECOS.vip[a]);
 const n=dados.confirmadas||0,prox=DEGRAUS.find(d=>d[0]>n),falta=prox?prox[0]-n:0;
 const faltam=falta===1?'Falta 1':'Faltam '+falta;
 const amigas=falta===1?'amiga':'amigas';
 const situacao=eVip?`<b>Você é VIP ${A.nome} 💗</b><div class="sub">Liberado até ${porExtenso(ate)}.</div>`
  :ate?`<b>Seu VIP ${A.nome} terminou</b><div class="sub">${emCasa&&prox?`${faltam} ${amigas} pra ganhar mais 1 mês.`:`Assine de novo por ${preco}/mês.`}</div>`
  :emCasa?`<b>Ganhe 1 mês VIP de presente</b><div class="sub">${n?`${faltam} ${amigas} pra liberar.`:'É só 2 amigas criarem a conta pelo seu link.'}</div>`
  :`<b>VIP ${A.nome}</b><div class="sub">${preco} por mês, só pra este sisteminha.</div>`;
 App().openSheet(`<div id="vip"><h2>VIP ${A.nome} 👑</h2>
  ${travado?`<div class="vip-trava">🔒 <b>${esc(travado)}</b> é só pra VIP ${A.nome}.${emCasa&&prox?' Convide pelo seu link ou assine e libere!':' Assine e libere!'}</div>`:''}
  <div class="card accent vip-status">${situacao}</div>
  ${eVip?'':App().trouxe()}
  <button type="button" class="btn vip-comprar" data-vip="comprar">👑 ${eVip?'Quero mais 1 mês':'Quero o VIP agora'} · ${preco}</button>
  <div class="hint">${preco} por mês. O pagamento e a liberação são combinados pelo WhatsApp.</div>
  <div class="sec2">O que o VIP ${A.nome} libera</div>
  ${A.vip.map(v=>`<button type="button" class="vip-item" data-vip="${v.k}"><i>${v.ic}</i><span><b>${v.n}</b><small>${v.d}</small></span><em>${eVip?'›':'🔒'}</em></button>`).join('')}
  <div class="sec2" id="central-t">Indique e ganhe VIP</div>
  ${emCasa?'':`<div class="hint">Os meses grátis dos convites valem no seu sisteminha grátis (${AREAS[g].nome}).</div>`}
  ${central()}
  <div class="vip-escada">${DEGRAUS.map(([q,m])=>`<div class="${n>=q?'feito':''}"><b>${q}</b><span>${q===1?'amiga':'amigas'}</span><em>${m} ${m===1?'mês':'meses'}</em></div>`).join('')}</div>
  <div class="hint">${n} confirmada${n===1?'':'s'}${dados.pendentes?` · ${dados.pendentes} esperando confirmar o e-mail`:''}. ${prox?`${faltam} pra chegar em ${prox[1]} ${prox[1]===1?'mês':'meses'}.`:'Você chegou no máximo de meses grátis: 3! 🏆'}</div>
  <div class="hint">Vale quando ela cria a conta pelo seu link e confirma o e-mail, e ela também ganha 7 dias de VIP. Os meses grátis vão somando, até 3 no total, no VIP ${AREAS[g].nome}.</div>
  <div class="actions"><button type="button" class="btn ghost" data-vip="sisteminhas">Meus sisteminhas</button><button type="button" class="btn ghost" data-vip="planos">💳 Planos</button></div>
 </div>`);
}
function central(){
 const a=areaInd();
 setTimeout(prepararArte,60);
 return `<div class="central" id="central">
  <div class="central-q">Qual sisteminha você quer indicar?</div>
  <div class="central-areas">${ORDEM.map(k=>`<button type="button" class="${k===a?'on':''}" data-vip="ind-area" data-a="${k}" aria-pressed="${k===a}">${AREAS[k].icone} ${AREAS[k].nome}</button>`).join('')}</div>
  <div class="central-previa"><img src="img/previa-convite-${a}.jpg" alt="" width="1200" height="630"><div><b>💗 Uma amiga te indicou o Painel da Beleza</b><small>Assim a sua amiga vê o link no WhatsApp</small></div></div>
  <button type="button" class="btn zap" data-vip="ind-zap">Compartilhar no WhatsApp</button>
  <button type="button" class="btn" data-vip="ind-arte">🖼️ Baixar arte de indicação</button>
  <button type="button" class="btn ghost" data-vip="ind-copiar">📋 Copiar mensagem personalizada</button>
  <details class="central-msg"><summary>Ver e editar a mensagem</summary><textarea id="ind-msg" rows="7" maxlength="700" aria-label="Mensagem do convite">${esc(msgIndica(a))}</textarea></details>
 </div>`;
}
function trocarAreaInd(k){
 if(!IND[k])return;indArea=k;const c=$('#central');if(!c)return;
 const aberto=!!c.querySelector('details[open]');
 c.outerHTML=central();if(aberto){const d=$('#central details');if(d)d.open=true}
}
/* QR code (modo bytes, correção M, versões 1 a 10): feito aqui mesmo, sem biblioteca e sem internet */
function qrMatriz(txt){
 const bytes=Array.from(new TextEncoder().encode(txt));
 const ECC=[0,10,16,26,18,24,16,18,22,22,26],BLK=[0,1,1,1,2,2,4,4,4,5,5];
 const raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const q=Math.floor(v/7)+2;r-=(25*q-10)*q-55;if(v>=7)r-=36}return r};
 const capac=v=>Math.floor(raw(v)/8)-ECC[v]*BLK[v];
 let ver=0;
 for(let v=1;v<=10&&!ver;v++)if(4+(v<10?8:16)+bytes.length*8<=capac(v)*8)ver=v;
 if(!ver)return null;
 const bits=[],put=(val,q)=>{for(let i=q-1;i>=0;i--)bits.push((val>>>i)&1)};
 put(4,4);put(bytes.length,ver<10?8:16);bytes.forEach(b=>put(b,8));
 const total=capac(ver)*8;
 put(0,Math.min(4,total-bits.length));
 while(bits.length%8)bits.push(0);
 for(let p=0xEC;bits.length<total;p^=0xEC^0x11)put(p,8);
 const dados=[];
 for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=b<<1|bits[i+j];dados.push(b)}
 const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
 const deg=ECC[ver],div=Array(deg).fill(0);div[deg-1]=1;
 for(let i=0,raiz=1;i<deg;i++){for(let j=0;j<deg;j++){div[j]=mul(div[j],raiz);if(j+1<deg)div[j]^=div[j+1]}raiz=mul(raiz,2)}
 const resto=d=>{const r=Array(deg).fill(0);d.forEach(b=>{const f=b^r.shift();r.push(0);div.forEach((c,i)=>{r[i]^=mul(c,f)})});return r};
 const nb=BLK[ver],rawCw=Math.floor(raw(ver)/8),curtos=nb-rawCw%nb,lenCurto=Math.floor(rawCw/nb),blocos=[];
 for(let i=0,k=0;i<nb;i++){const d=dados.slice(k,k+lenCurto-deg+(i<curtos?0:1));k+=d.length;const e=resto(d);if(i<curtos)d.push(0);blocos.push(d.concat(e))}
 const cw=[];
 for(let i=0;i<blocos[0].length;i++)blocos.forEach((b,j)=>{if(i!==lenCurto-deg||j>=curtos)cw.push(b[i])});
 const n=ver*4+17,m=Array.from({length:n},()=>Array(n).fill(false)),fx=Array.from({length:n},()=>Array(n).fill(false));
 const set=(x,y,v)=>{m[y][x]=v;fx[y][x]=true};
 for(let i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 [[3,3],[n-4,3],[3,n-4]].forEach(([cx,cy])=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<n&&y>=0&&y<n)set(x,y,d!==2&&d!==4)}});
 const na=ver===1?0:Math.floor(ver/7)+2,pos=[];
 if(na){const passo=Math.ceil((ver*4+4)/(na*2-2))*2;pos.push(6);for(let p=n-7;pos.length<na;p-=passo)pos.splice(1,0,p)}
 pos.forEach((x,i)=>pos.forEach((y,j)=>{if((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(x+dx,y+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
 if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=ver<<12|r;for(let i=0;i<18;i++){const v=((b>>>i)&1)===1,a=n-11+i%3,c=Math.floor(i/3);set(a,c,v);set(c,a,v)}}
 const formato=mk=>{let r=mk;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=(mk<<10|r)^0x5412,g=i=>((b>>>i)&1)===1;
  for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
  for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,true)};
 formato(0);
 for(let k=0,r=n-1;r>=1;r-=2){if(r===6)r=5;for(let v=0;v<n;v++)for(let j=0;j<2;j++){const x=r-j,y=((r+1)&2)===0?n-1-v:v;if(!fx[y][x]&&k<cw.length*8){m[y][x]=((cw[k>>>3]>>>(7-(k&7)))&1)===1;k++}}}
 const MASC=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
 const aplica=mk=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!fx[y][x]&&MASC[mk](x,y))m[y][x]=!m[y][x]};
 const P1=[1,0,1,1,1,0,1,0,0,0,0],P2=[0,0,0,0,1,0,1,1,1,0,1];
 const pena=()=>{
  let p=0,esc=0;
  const linha=g=>{let run=1;for(let i=1;i<n;i++){if(g(i)===g(i-1))run++;else{if(run>=5)p+=run-2;run=1}}if(run>=5)p+=run-2;
   for(let i=0;i+11<=n;i++){if(P1.every((v,j)=>(g(i+j)?1:0)===v))p+=40;if(P2.every((v,j)=>(g(i+j)?1:0)===v))p+=40}};
  for(let a=0;a<n;a++){linha(i=>m[a][i]);linha(i=>m[i][a])}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){if(m[y][x])esc++;if(y<n-1&&x<n-1&&m[y][x]===m[y][x+1]&&m[y][x]===m[y+1][x]&&m[y][x]===m[y+1][x+1])p+=3}
  return p+Math.max(0,Math.ceil(Math.abs(esc*20-n*n*10)/(n*n))-1)*10;
 };
 let melhor=0,menor=Infinity;
 for(let mk=0;mk<8;mk++){aplica(mk);formato(mk);const p=pena();if(p<menor){menor=p;melhor=mk}aplica(mk)}
 aplica(melhor);formato(melhor);
 return m;
}
const carregarNuvi=()=>nuviImg||(nuviImg=new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src='img/nuvi-arte.webp'}));
/* arte vertical 1080x1920 (Stories e Status do WhatsApp): Nuvi, o que o sisteminha faz, QR code do link e o código de convite */
async function pintarArte(a){
 const D=IND[a],nome=primeiroNome(),codigo=String(dados.codigo||'').toUpperCase(),qr=qrMatriz(linkIndica(a));
 const W=1080,H=1920,OURO='#f6d29b',SERIF='Georgia, "Times New Roman", serif',SANS='system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const img=await carregarNuvi();
 const glow=(x,y,r,cor)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,cor);f.addColorStop(1,cor.replace(/[\d.]+\)$/,'0)'));g.fillStyle=f;g.fillRect(0,0,W,H)};
 g.fillStyle='#14030d';g.fillRect(0,0,W,H);
 glow(W/2,430,760,'rgba(255,79,169,.85)');glow(0,H,820,'rgba(255,31,143,.5)');glow(W,0,700,'rgba(246,210,155,.28)');
 g.strokeStyle=OURO;g.lineWidth=3;g.strokeRect(40,40,W-80,H-80);g.lineWidth=1;g.strokeRect(54,54,W-108,H-108);
 const t=(txt,x,y,fonte,tinta,al='center')=>{g.font=fonte;g.fillStyle=tinta;g.textAlign=al;g.textBaseline='alphabetic';g.fillText(txt,x,y)};
 const caixa=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
 t('✦  P A I N E L   D A   B E L E Z A  ✦',W/2,150,'600 30px '+SANS,OURO);
 [[150,300,46],[930,280,38],[190,620,34],[915,590,52]].forEach(([x,y,z])=>t('✦',x,y,z+'px '+SANS,'rgba(246,210,155,.9)'));
 if(img){const w=470,h=w*img.height/img.width;g.drawImage(img,(W-w)/2,175,w,h)}
 t('Eu organizo minha agenda',W/2,780,'700 76px '+SERIF,'#fff');
 t('no Painel da Beleza 💗',W/2,864,'700 76px '+SERIF,'#fff');
 t(D.sub,W/2,940,'600 40px '+SANS,'#ffe3f1');
 g.font='40px '+SANS;const larg=Math.max(...D.itens.map(i=>g.measureText(i).width))+64,x0=(W-larg)/2;
 D.itens.forEach((i,k)=>{const y=1030+k*66;t('✓',x0,y,'700 42px '+SANS,OURO,'left');t(i,x0+64,y,'40px '+SANS,'#fff','left')});
 const px=(W-720)/2,pf=g.createLinearGradient(0,1215,0,1305);pf.addColorStop(0,'#fff1d6');pf.addColorStop(1,'#f3c983');
 caixa(px,1215,720,90,45);g.fillStyle=pf;g.fill();
 t('🎁 O 1º sisteminha é grátis',W/2,1275,'800 44px '+SANS,'#6d0b43');
 /* QR code à esquerda (fundo branco com borda de silêncio) e o código digitável à direita */
 let cx=W/2,col=600;
 if(qr){
  const M=8,lado=(qr.length+8)*M,qx=100,qy=1550-lado/2;
  caixa(qx,qy,lado,lado,22);g.fillStyle='#fff';g.fill();
  g.fillStyle='#14030d';
  qr.forEach((lin,y)=>lin.forEach((v,x)=>{if(v)g.fillRect(qx+(x+4)*M,qy+(y+4)*M,M,M)}));
  col=W-100-(qx+lado)-40;cx=qx+lado+40+col/2;
 }
 t(qr?'Aponte a câmera':'No cadastro, digite o meu código:',cx,qr?1468:1580,(qr?'700 44px ':'34px ')+SANS,qr?'#fff':'rgba(255,255,255,.86)');
 if(qr)t('ou digite o meu código:',cx,1516,'32px '+SANS,'rgba(255,255,255,.86)');
 const by=qr?1546:1610,bh=qr?100:116;
 caixa(cx-col/2,by,col,bh,28);g.fillStyle='rgba(255,255,255,.1)';g.fill();g.strokeStyle=OURO;g.lineWidth=2;g.stroke();
 const cod=codigo.split('').join('\u2009');let tam=qr?54:66;g.font='700 '+tam+'px '+SANS;
 const lc=g.measureText(cod).width;if(lc>col-40)tam=Math.floor(tam*(col-40)/lc);
 t(cod,cx,by+bh/2+tam*.35,'700 '+tam+'px '+SANS,'#fff');
 if(nome)t('Indicação de '+nome,W/2,1800,'italic 38px '+SERIF,OURO);
 t(MK.appURL().replace(/^https?:\/\//,'').replace(/\/$/,''),W/2,1840,'28px '+SANS,'rgba(255,255,255,.7)');
 return c;
}
/* a imagem fica pronta antes do toque: o iPhone só deixa compartilhar na hora do toque */
function prepararArte(){
 clearTimeout(arteTimer);arteBlob=null;
 arteTimer=setTimeout(async()=>{
  if(!$('#central')||!dados)return;
  const c=await pintarArte(areaInd());
  c.toBlob(b=>{if($('#central'))arteBlob=b},'image/png');
 },120);
}
function indArte(){
 if(!arteBlob){App().toast('Só um instante, ainda estou desenhando…');return}
 const nome='indicacao-painel-da-beleza-'+areaInd()+'.png',f=new File([arteBlob],nome,{type:'image/png'});
 let copiou=false;
 try{navigator.clipboard.writeText(linkIndica(areaInd())).then(()=>{copiou=true},()=>{})}catch(e){}
 const fim=()=>App().toast(copiou?'Arte pronta ✓ O link foi copiado: cole no adesivo de link do Stories.':'Arte pronta ✓');
 if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(()=>{}).then(()=>setTimeout(fim,250));return}
 baixar(arteBlob,nome);setTimeout(fim,350);
}
const exigir=nome=>{if(ativo())return true;abrir(nome);return false};

/* ---------- mensagens do seu jeito ---------- */
const VAZIAS={nome:'',studio:'',servico:'',data:'',hora:'',quando:'',local:'',sinal:'',dias:''};
const MSGS={
 confirm:{n:'Confirmação',ex:'Oi, {nome}! Aqui é {studio} 💄 Seu horário de {servico} está reservado para {data} às {hora}. Combinado? ✨'},
 remind:{n:'Lembrete',ex:'Oi, {nome}! Passando pra lembrar do seu horário {quando} às {hora}. Vai ficar lindo! ✨'},
 recall:{n:'Chamar de volta',ex:'Oi, {nome}! Aqui é {studio} 💄 Faz {dias} dias desde a sua última make. Quer garantir um horário?'},
 bday:{n:'Aniversário',ex:'Parabéns, {nome}! 🎉 Que seu novo ciclo seja lindo. Quer comemorar com uma make especial? — {studio}'}
};
const meus=()=>{const p=App().perfil();return(p&&p.modules&&p.modules.msgs)||{}};
const preencher=(t,v)=>t.replace(/\{(\w+)\}/g,(x,k)=>Object.prototype.hasOwnProperty.call(VAZIAS,k)?(v[k]||''):x).replace(/ {2,}/g,' ').trim();
/* devolve null quando vale a mensagem padrão do app */
function mensagem(tipo,vars){
 if(areaAtual()!=='make'||!ativo())return null;
 const t=(meus()[tipo]||'').trim();
 return t?preencher(t,vars):null;
}
function mensagens(){
 if(!exigir('Mensagens do seu jeito'))return;
 const m=meus();
 App().openSheet(`<div id="vip"><h2>Mensagens do seu jeito 💬</h2>
  <div class="hint">Deixe em branco pra usar a mensagem padrão. Os códigos entre chaves são trocados sozinhos:<br><b>{nome} {studio} {servico} {data} {hora} {quando} {local} {sinal} {dias}</b></div>
  ${Object.entries(MSGS).map(([k,v])=>`<label for="m-${k}">${v.n}</label><textarea id="m-${k}" maxlength="600" placeholder="${esc(v.ex)}">${esc(m[k]||'')}</textarea><button type="button" class="chip" data-vip="modelo" data-k="${k}">Começar do exemplo</button>`).join('')}
  <div class="actions"><button class="btn ghost" data-vip="abrir">Voltar</button><button class="btn" data-vip="salvar-msgs">Salvar mensagens</button></div></div>`);
}
async function salvarMensagens(){
 const msgs={};Object.keys(MSGS).forEach(k=>{const t=$('#m-'+k).value.trim();if(t)msgs[k]=t});
 if(await App().salvarModulos({msgs})){App().som('save');App().toast('Mensagens salvas ✓');App().closeSheet()}
}

/* ---------- temas ---------- */
const TEMAS=[
 {id:'',n:'Rosa choque',cor:'#ff1f8f',fundo:'#14030d'},
 {id:'rose',n:'Ouro rosé',cor:'#d9776a',fundo:'#1a0d0c'},
 {id:'ouro',n:'Preto e ouro',cor:'#b8892f',fundo:'#0b0a08'},
 {id:'lilas',n:'Lilás glam',cor:'#9d4edd',fundo:'#10081a'},
 {id:'vinho',n:'Vinho luxo',cor:'#c0244c',fundo:'#170509'}
];
/* o tema só vale enquanto a conta é VIP; depois disso volta o visual normal (a escolha fica guardada) */
const tema=()=>{if(areaAtual()!=='make'||!ativo())return null;const p=App().perfil(),id=p&&p.modules&&p.modules.tema;return(id&&TEMAS.find(t=>t.id===id))||null};
function temas(){
 if(!exigir('Temas VIP'))return;
 const atual=(tema()||TEMAS[0]).id;
 App().openSheet(`<div id="vip"><h2>Temas VIP 🎨</h2><div class="vip-temas">${TEMAS.map(t=>`<button type="button" data-vip="tema" data-t="${t.id}" class="${t.id===atual?'on':''}" style="--c:${t.cor};--f:${t.fundo}"><i></i><span>${t.n}</span></button>`).join('')}</div>
  <div class="actions"><button class="btn ghost" data-vip="abrir">Voltar</button><button class="btn" data-act="close">Pronto</button></div></div>`);
}
async function escolherTema(id){
 if(!ativo())return;
 if(await App().salvarModulos({tema:id})){
  App().aplicarMarca();App().som('tap');
  $$('#vip .vip-temas button').forEach(b=>b.classList.toggle('on',b.dataset.t===id));
 }
}

/* ---------- imagem do orçamento ---------- */
let orc=null,orcBlob=null,orcTimer=null;
const linhaItem=(d='',v='')=>`<div class="o-item"><input class="o-d" placeholder="Serviço" value="${esc(d)}" aria-label="Serviço"><input class="o-v" inputmode="decimal" placeholder="R$" value="${esc(v)}" aria-label="Valor"><button type="button" class="x" data-vip="o-tirar" aria-label="Tirar item">×</button></div>`;
const num=n=>n?String(n).replace('.',','):'';
function orcamento(id){
 if(!exigir('Orçamento em imagem'))return;
 const a=id?App().atendimentos().find(x=>x.id===id):null;
 App().openSheet(`<div id="vip"><h2>Orçamento 🧾</h2>
  <label for="o-nome">Nome da cliente</label><input id="o-nome" value="${esc(a?a.client_name:'')}" placeholder="Ex.: Mariana">
  <label>Serviços</label><div id="o-itens">${linhaItem(a?(a.service||App().nomeServico(a)):'',a?num(+a.price):'')}</div>
  <button type="button" class="chip" data-vip="o-mais">+ outro serviço</button>
  <div class="row2"><div><label for="o-sinal">Sinal (R$)</label><input id="o-sinal" inputmode="decimal" value="${a?num(+a.deposit):''}"></div><div><label for="o-dias">Vale por (dias)</label><input id="o-dias" type="number" inputmode="numeric" min="1" max="90" value="7"></div></div>
  <label for="o-obs">Observação</label><input id="o-obs" maxlength="140" placeholder="Ex.: inclui cílios">
  <img id="o-previa" alt="Prévia do orçamento">
  <div class="actions"><button class="btn" data-vip="o-enviar">Compartilhar imagem</button><button class="btn ghost" data-vip="o-baixar">Baixar</button></div></div>`);
 desenharOrcamento();
}
function lerOrcamento(){
 return{nome:$('#o-nome').value.trim(),
  itens:$$('#o-itens .o-item').map(l=>({d:$('.o-d',l).value.trim(),v:parsePrice($('.o-v',l).value)})).filter(i=>i.d||i.v),
  sinal:parsePrice($('#o-sinal').value),dias:Math.min(90,Math.max(1,parseInt($('#o-dias').value)||7)),obs:$('#o-obs').value.trim()};
}
function quebrar(g,texto,max){
 const linhas=[];let l='';
 for(const p of String(texto).split(/\s+/)){
  let w=p;while(g.measureText(w).width>max&&w.length>1){let k=w.length;while(k>1&&g.measureText(w.slice(0,k)).width>max)k--;if(l){linhas.push(l);l=''}linhas.push(w.slice(0,k));w=w.slice(k)}
  const t=l?l+' '+w:w;if(g.measureText(t).width>max&&l){linhas.push(l);l=w}else l=t;
 }
 if(l)linhas.push(l);return linhas;
}
function pintarOrcamento(d){
 const p=App().perfil(),cor=(tema()&&tema().cor)||p.brand_color||'#ff1f8f',fundo=(tema()&&tema().fundo)||'#14030d';
 const W=1080,M=100,OURO='#f6d29b',SERIF='Georgia, "Times New Roman", serif',SANS='system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
 const c=document.createElement('canvas');c.width=W;c.height=10;const g=c.getContext('2d');
 // 1ª passada mede a altura; a 2ª desenha
 const passo=desenha=>{
  let y=150;
  const texto=(t,x,fonte,tinta,alinha='center')=>{g.font=fonte;g.fillStyle=tinta;g.textAlign=alinha;if(desenha)g.fillText(t,x,y)};
  g.font='700 66px '+SERIF;quebrar(g,p.brand_name||'Meu studio',W-2*M).forEach(l=>{texto(l,W/2,'700 66px '+SERIF,'#fff');y+=76});
  y+=6;texto('✦  O R Ç A M E N T O  ✦',W/2,'600 30px '+SANS,OURO);y+=84;
  if(d.nome){g.font='italic 44px '+SERIF;quebrar(g,'Feito para '+d.nome,W-2*M).forEach(l=>{texto(l,W/2,'italic 44px '+SERIF,'rgba(255,255,255,.86)');y+=56});y+=34}
  for(const i of d.itens){
   const valor=i.v?brl(i.v):'';g.font='600 38px '+SANS;const lv=g.measureText(valor).width;
   g.font='40px '+SANS;const ls=quebrar(g,i.d||'Serviço',W-2*M-lv-50);
   ls.forEach((l,k)=>{texto(l,M,'40px '+SANS,'#fff','left');if(!k&&valor)texto(valor,W-M,'600 40px '+SANS,'#fff','right');y+=52});
   y+=12;if(desenha){g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=2;g.beginPath();g.moveTo(M,y-22);g.lineTo(W-M,y-22);g.stroke()}y+=34;
  }
  const total=d.itens.reduce((s,i)=>s+i.v,0);
  y+=14;texto('Total',M,'600 46px '+SERIF,OURO,'left');texto(brl(total),W-M,'700 72px '+SERIF,'#fff','right');y+=76;
  if(d.sinal>0){texto('Sinal para reservar',M,'34px '+SANS,'rgba(255,255,255,.8)','left');texto(brl(d.sinal),W-M,'600 36px '+SANS,'rgba(255,255,255,.8)','right');y+=60}
  if(d.obs){y+=20;g.font='34px '+SANS;quebrar(g,d.obs,W-2*M).forEach(l=>{texto(l,W/2,'34px '+SANS,'rgba(255,255,255,.86)');y+=46})}
  y+=60;const v=new Date(Date.now()+d.dias*DIA);
  texto('Válido até '+pad(v.getDate())+'/'+pad(v.getMonth()+1)+'/'+v.getFullYear(),W/2,'32px '+SANS,OURO);y+=70;
  texto('Com carinho 💗',W/2,'italic 38px '+SERIF,'#fff');return y+110;
 };
 const alto=Math.max(1350,passo(false));
 const sobra=(alto-passo(false))/2;
 c.height=alto;
 const fx=g.createLinearGradient(0,0,W,alto);fx.addColorStop(0,cor);fx.addColorStop(.42,fundo);fx.addColorStop(1,fundo);
 g.fillStyle=fundo;g.fillRect(0,0,W,alto);g.globalAlpha=.75;g.fillStyle=fx;g.fillRect(0,0,W,alto);g.globalAlpha=1;
 g.strokeStyle=OURO;g.lineWidth=3;g.strokeRect(40,40,W-80,alto-80);g.lineWidth=1;g.strokeRect(54,54,W-108,alto-108);
 g.translate(0,sobra);passo(true);g.setTransform(1,0,0,1,0,0);
 return c;
}
/* a imagem fica pronta antes do toque: o iPhone só deixa compartilhar na hora do toque */
function desenharOrcamento(){
 clearTimeout(orcTimer);orcBlob=null;
 orcTimer=setTimeout(()=>{
  if(!$('#o-previa'))return;
  orc=lerOrcamento();const c=pintarOrcamento(orc);
  $('#o-previa').src=c.toDataURL('image/png');
  c.toBlob(b=>{orcBlob=b},'image/png');
 },180);
}
/* no iPhone com o app instalado, baixar arquivo trava a tela: lá abre o menu de compartilhar */
function baixar(blob,nome){
 if(App().isIOS()&&App().isStandalone()&&navigator.canShare){
  const f=new File([blob],nome,{type:blob.type});
  if(navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(()=>{});return}
 }const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function mandarImagem(blob,nome,compartilhar){
 if(!blob){App().toast('Só um instante, ainda estou desenhando…');return}
 if(compartilhar){
  const f=new File([blob],nome,{type:blob.type});
  if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(()=>{});return}
 }
 baixar(blob,nome);if(!(App().isIOS()&&App().isStandalone()))App().toast('Imagem baixada ✓ Agora é só anexar no WhatsApp.');
}
function usarImagem(compartilhar){
 const d=lerOrcamento();
 if(!d.itens.length){App().toast('Escreva pelo menos um serviço.');return}
 mandarImagem(orcBlob,'orcamento.png',compartilhar);
}

/* ---------- relatório do mês ---------- */
let mesRel=0;
const recebido=a=>a.paid?+a.price||0:a.deposit_paid?+a.deposit||0:0;
function doMes(k){
 const n=new Date(),ini=new Date(n.getFullYear(),n.getMonth()+k,1),fim=new Date(n.getFullYear(),n.getMonth()+k+1,1);
 const L=App().atendimentos().filter(a=>a.status!=='cancelado'&&new Date(a.starts_at)>=ini&&new Date(a.starts_at)<fim).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
 const soma=f=>L.reduce((s,a)=>s+f(a),0);
 return{ini,L,previsto:soma(a=>+a.price||0),recebido:soma(recebido),falta:soma(a=>a.paid?0:Math.max(0,(+a.price||0)-recebido(a)))};
}
const ranking=(L,chave)=>{const m=new Map();L.forEach(a=>{const k=chave(a),x=m.get(k)||{n:0,v:0};x.n++;x.v+=+a.price||0;m.set(k,x)});return[...m].sort((a,b)=>b[1].v-a[1].v||b[1].n-a[1].n).slice(0,5)};
function relatorio(k){
 if(!exigir('Relatório do mês'))return;
 mesRel=Math.min(12,k||0);
 const r=doMes(mesRel),ant=doMes(mesRel-1),n=r.L.length;
 const dif=ant.previsto?Math.round((r.previsto-ant.previsto)/ant.previsto*100):null;
 const lista=(t,itens)=>itens.length?`<div class="sec2">${t}</div><div class="card">${itens.map(([nome,x])=>`<div class="vip-linha"><span>${esc(nome)} <small>${x.n}×</small></span><b>${brl(x.v)}</b></div>`).join('')}</div>`:'';
 const nomeMes=MESES[r.ini.getMonth()],titulo=nomeMes[0].toUpperCase()+nomeMes.slice(1)+' de '+r.ini.getFullYear();
 App().openSheet(`<div id="vip"><h2>Relatório do mês 📊</h2>
  <div class="vip-mes"><button type="button" class="ibtn" data-vip="mes" data-k="${mesRel-1}" aria-label="Mês anterior">‹</button><b>${titulo}</b><button type="button" class="ibtn" data-vip="mes" data-k="${mesRel+1}" aria-label="Próximo mês"${mesRel>=12?' disabled':''}>›</button></div>
  <div class="card accent"><div class="sub">Recebido</div><div class="big">${brl(r.recebido)}</div>
  <div class="kpis"><div class="kpi"><b>${brl(r.previsto)}</b><span>previsto</span></div><div class="kpi"><b>${brl(r.falta)}</b><span>falta receber</span></div><div class="kpi"><b>${n}</b><span>atendimentos</span></div><div class="kpi"><b>${brl(n?r.previsto/n:0)}</b><span>ticket médio</span></div></div>
  <div class="hint">${dif===null?'Sem mês anterior pra comparar.':dif===0?'Igual ao mês anterior.':`${dif>0?'▲':'▼'} ${Math.abs(dif)}% ${dif>0?'a mais':'a menos'} que o mês anterior (no previsto).`}</div></div>
  ${lista('Serviços que mais renderam',ranking(r.L,a=>a.service||App().nomeServico(a)))}
  ${lista('Melhores clientes',ranking(r.L,a=>a.client_name))}
  ${n?'':'<div class="hint">Nenhum atendimento nesse mês.</div>'}
  <div class="actions"><button class="btn ghost" data-vip="abrir">Voltar</button><button class="btn" data-vip="csv"${n?'':' disabled'}>Baixar planilha</button></div></div>`);
}
const SITUACAO={pendente:'Aguardando',confirmado:'Confirmado',concluido:'Concluído'};
/* célula que começa com = + - @ viraria fórmula no Excel */
const celula=v=>{let s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
function csv(){
 const r=doMes(mesRel),din=v=>(+v||0).toFixed(2).replace('.',',');
 const linhas=[['Data','Hora','Cliente','Serviço','Valor','Recebido','Situação']].concat(r.L.map(a=>{const d=new Date(a.starts_at);return[pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear(),hhmm(d),a.client_name,a.service||App().nomeServico(a),din(a.price),din(recebido(a)),SITUACAO[a.status]||a.status]}));
 const nome='relatorio-'+r.ini.getFullYear()+'-'+pad(r.ini.getMonth()+1)+'.csv';
 baixar(new Blob(['﻿'+linhas.map(l=>l.map(celula).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}),nome);
 if(!(App().isIOS()&&App().isStandalone()))App().toast('Planilha baixada ✓');
}

/* ---------- tela VANTAGENS VIP: o que está ativo e o que dá pra ativar ---------- */
const COROA_G='<svg class="vant-coroa" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="vant-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6dc"/><stop offset=".45" stop-color="#f6d29b"/><stop offset="1" stop-color="#c8913a"/></linearGradient></defs><path d="M8 22l12 12 12-18 12 18 12-12-4.5 27H12.5z" fill="url(#vant-g)" stroke="#fff1c9" stroke-width="1.5" stroke-linejoin="round"/><rect x="13" y="51" width="38" height="5" rx="2.5" fill="url(#vant-g)"/><circle cx="8" cy="22" r="3.2" fill="#fff6dc"/><circle cx="32" cy="14" r="3.8" fill="#fff6dc"/><circle cx="56" cy="22" r="3.2" fill="#fff6dc"/></svg>';
const itemVant=(v,a,tem,toque)=>{
 const miolo=`<i>${v.ic}</i><span><b>${v.n}</b><small>${v.d}</small></span><em class="tag">${tem?'✓ Ativa':'🔒 Com VIP'}</em>`;
 return toque?`<button type="button" class="vant-item ${tem?'ativa':'trava'}" data-vip="${v.k}">${miolo}</button>`
  :`<div class="vant-item ${tem?'ativa':'trava'}">${miolo}</div>`;
};
function vantagens(){
 if(!disponivel||!dados)return`<div class="card vant-vazio"><b>Não consegui ver o seu VIP agora</b><div class="sub">Confira a internet e tente de novo.</div><div class="actions"><button type="button" class="btn sm" data-vip="recarregar">Tentar de novo</button></div></div>`;
 const atual=areaAtual(),A=AREAS[atual],eVip=ativo(atual),ate=vipAte(atual),preco=reais(PRECOS.vip[atual]);
 const resumo=ORDEM.map(a=>`<div class="${ativo(a)?'ok':''}"><i>${AREAS[a].icone}</i><b>${AREAS[a].nome}</b><span>${ativo(a)?'👑 VIP ativo':'🔒 sem VIP'}</span></div>`).join('');
 const sit=eVip?'👑 VIP ativo até '+porExtenso(ate):ate?'Seu VIP '+A.nome+' terminou em '+porExtenso(ate):'Você ainda não é VIP '+A.nome;
 const outros=ORDEM.filter(a=>a!==atual).map(a=>{
  const B=AREAS[a],tem=ativo(a);
  return`<div class="vant-outro"><h3>${B.icone} VIP ${B.nome}</h3><div class="sub">${tem?'👑 Ativo até '+porExtenso(vipAte(a)):'Sem VIP · '+reais(PRECOS.vip[a])+'/mês'}</div>
   ${B.vip.map(v=>itemVant(v,a,tem,false)).join('')}
   ${tem?trocarBtn(a,'Abrir '+B.nome,'ghost'):`<button type="button" class="btn sm" data-vip="pedir" data-tipo="vip" data-a="${a}">👑 Quero o VIP ${B.nome} · ${reais(PRECOS.vip[a])}/mês</button>`}</div>`;
 }).join('');
 const faltaAlgum=ORDEM.some(a=>!ativo(a));
 return`<div class="vant">
  <div class="vant-hero"><span class="vant-faisca" aria-hidden="true">✦</span><span class="vant-faisca" aria-hidden="true">✦</span><span class="vant-faisca" aria-hidden="true">✦</span>
   ${COROA_G}<h2>VANTAGENS VIP</h2>
   <p>${eVip?'Tudo o que você já tem no VIP '+A.nome:'Tudo o que o VIP '+A.nome+' libera pra você'}</p>
   <div class="vant-sit${eVip?' ok':''}">${sit}</div></div>
  <button type="button" class="btn vant-comprar" data-vip="comprar">👑 ${eVip?'Quero mais 1 mês':'Quero o VIP agora'} · ${preco}/mês</button>
  <div class="hint">O pagamento e a liberação são combinados pelo WhatsApp.</div>
  <div class="vant-resumo">${resumo}</div>
  <div class="vant-grupo${eVip?' ok':''}">${eVip?'✅ Ativas no seu VIP '+A.nome:'🔓 Podem ser ativadas com o VIP '+A.nome}</div>
  ${A.vip.map(v=>itemVant(v,atual,eVip,true)).join('')}
  ${outros}
  ${faltaAlgum?`<div class="vant-outro"><h3>👑 Tudo Liberado</h3><div class="sub">Os 3 sisteminhas + os 3 VIPs</div><button type="button" class="btn" data-vip="pedir" data-tipo="tudo">Quero tudo · ${reais(PRECOS.tudo)}/mês</button></div>`:''}
  <div class="vant-acoes"><button type="button" class="btn ghost" data-vip="convidar">🎁 Convidar amigas e ganhar VIP de graça</button><button type="button" class="btn ghost" data-vip="planos">💳 Ver todos os planos</button></div>
 </div>`;
}

/* ---------- toques ---------- */
const ABRE={abrir:()=>abrir(),convidar:()=>{abrir();setTimeout(()=>{const c=$('#central-t');if(c)c.scrollIntoView({block:'start'})},120)},vantagens:()=>{if(!disponivel){App().toast('A Área VIP ainda não está disponível. Tente mais tarde.');return}App().go('vantagens')},
 recarregar:()=>carregar(true).then(()=>App().render()),sisteminhas,planos,oferta:el=>oferta(el.dataset.a),mensagens,temas,relatorio:()=>relatorio(0),orcamento:el=>orcamento(el.dataset.id)};
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-vip]');if(!el||el.disabled)return;
 const k=el.dataset.vip,A=App(),extra=MK.extras[A.area()];
 if(ABRE[k]){A.som('tap');ABRE[k](el)}
 else if(extra&&extra.vip&&extra.vip[k]){A.som('tap');extra.vip[k](el)}
 else if(k==='pedir')A.openWA(linkPedido(el.dataset.tipo,el.dataset.a));
 else if(k==='ind-zap')A.openWA('https://wa.me/?text='+encodeURIComponent(msgAtual()));
 else if(k==='ind-area'){A.som('tap');trocarAreaInd(el.dataset.a)}
 else if(k==='ind-arte'){A.som('tap');indArte()}
 else if(k==='comprar')A.openWA(linkPedido('vip',A.area()));
 else if(k==='ind-copiar'){const ok=await copiar(msgAtual(),$('#ind-msg'));A.toast(ok?'Mensagem copiada ✓ Agora é só colar na conversa.':'Segure na mensagem pra copiar.')}
 else if(k==='modelo'){const t=$('#m-'+el.dataset.k);if(!t.value.trim())t.value=MSGS[el.dataset.k].ex;t.focus()}
 else if(k==='salvar-msgs')salvarMensagens();
 else if(k==='tema')escolherTema(el.dataset.t);
 else if(k==='o-mais'){if($$('#o-itens .o-item').length<8){$('#o-itens').insertAdjacentHTML('beforeend',linhaItem());desenharOrcamento()}}
 else if(k==='o-tirar'){if($$('#o-itens .o-item').length>1){el.closest('.o-item').remove();desenharOrcamento()}}
 else if(k==='o-enviar')usarImagem(true);
 else if(k==='o-baixar')usarImagem(false);
 else if(k==='mes')relatorio(+el.dataset.k);
 else if(k==='csv')csv();
});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#o-previa,#vip')&&$('#o-previa'))desenharOrcamento()});

window.Vip={linkNovo:()=>linkNovo,convite,presente,resgatar,carregar,sair,ativo,acesso,gratis,vipAte,aplicar,mensagem,tema,abrir,vantagens,exigir,sisteminhas,planos,oferta,orcamento,relatorio,
 quebrar,baixar,mandarImagem,areaDoLink:()=>areaDoLink,
 get disponivel(){return disponivel},get dados(){return dados}};
})();
