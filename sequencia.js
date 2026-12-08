/* sequencia.js — sequência diária da Nuvi, baú de roupinhas e guarda-roupa.
   O banco decide tudo (funções nuvi_*): a sequência, quando vem baú e qual roupinha sai no sorteio.
   A arte das roupinhas e do baú fica em nuvi-roupas.js (window.NuviRoupasArte e window.NuviBauArte). */
(()=>{'use strict';
const MK=window.MK,{esc,dayKey}=MK.u;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const App=()=>MK.app;
const LUGARES=[['cabeca','Na cabeça'],['rosto','No rosto'],['pescoco','No pescoço'],['efeito','Efeitos']];
const RARIDADE={comum:'Comum',raro:'Raro',epico:'Épico'};
const rpc=(fn,body)=>MK.http('/rest/v1/rpc/'+fn,{method:'POST',body:body||{}});
const uidAtual=()=>{const s=MK.session();return(s&&s.user&&s.user.id)||''};
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const reduz=matchMedia('(prefers-reduced-motion: reduce)').matches;

let S=null,dono='';   // retrato da conta, do jeito que o banco devolveu
let feito='';         // 'conta|dia' do último check-in que deu certo
let abrindo=false;    // um baú de cada vez

/* ---------- guardado no aparelho: a roupa e a sequência aparecem mesmo sem internet ---------- */
const chave=u=>'make-nuvi-seq-'+u;
const guardar=()=>{try{if(S&&dono)localStorage.setItem(chave(dono),JSON.stringify(S))}catch(e){}};
const lerGuardado=u=>{try{const o=JSON.parse(localStorage.getItem(chave(u))||'null');return o&&typeof o==='object'&&Array.isArray(o.tem)?o:null}catch(e){return null}};

/* ---------- catálogo (arte) ---------- */
const item=id=>(window.Nuvi&&Nuvi.roupa)?Nuvi.roupa(id):null;
const itens=()=>(window.Nuvi&&Nuvi.catalogo)?Nuvi.catalogo():[];
const roupaLimpa=v=>{const o={};for(const k of ['cabeca','rosto','pescoco','efeito']){const it=v&&v[k]&&item(v[k]);if(it&&it.slot===k)o[k]=it.id}return o};
const aplicarRoupa=()=>{if(window.Nuvi&&Nuvi.definirRoupa)Nuvi.definirRoupa(S?roupaLimpa(S.vestida):{})};
const tem=id=>!!(S&&S.tem.includes(id));

function definir(r){
 const {novo_dia,ganhou_bau,ok,erro,item:_i,...resto}=r;
 S=resto;dono=uidAtual()||dono;guardar();aplicarRoupa();pintarCartao();
}

/* ---------- marcar o dia ---------- */
async function checkin(){
 const u=uidAtual();if(!u)return null;
 const k=u+'|'+dayKey(new Date());
 if(k===feito)return null;
 feito=k;
 try{const r=await rpc('nuvi_checkin');definir(r);return r}
 catch(e){feito='';return null} // sem internet: tenta de novo da próxima vez que abrir
}
const livre=()=>!App().folhaAberta()&&!document.body.classList.contains('tut-on')&&!$('#auth').classList.contains('on');
function celebrar(r){
 if(r.ganhou_bau&&livre()){setTimeout(()=>{if(livre())folhaBau(true)},900);return}
 if(r.novo_dia&&r.sequencia>=2&&livre())App().toast('🔥 Sequência de '+r.sequencia+' dias!');
}
async function aoEntrar(){
 const u=uidAtual();if(!u)return;
 if(dono!==u){S=lerGuardado(u);dono=u;feito=''} // já mostra a roupa e a sequência da última vez
 aplicarRoupa();pintarCartao();
 const r=await checkin();
 if(r)celebrar(r);
}
function sair(){S=null;dono='';feito='';abrindo=false;if(window.Nuvi&&Nuvi.definirRoupa)Nuvi.definirRoupa({})}

/* ---------- cartão do "Hoje" ---------- */
function bolinhas(){
 const n=S.sequencia,prox=S.proximo_bau,ant=prox>2?prox-3:0,passos=prox-ant,cheio=Math.max(0,Math.min(passos,n-ant));
 let h='';
 for(let i=1;i<=passos;i++)h+=i===passos?`<i class="seq-p bau${cheio>=i?' ok':''}" aria-hidden="true">🎁</i>`:`<i class="seq-p${cheio>=i?' ok':''}" aria-hidden="true"></i>`;
 return `<div class="seq-bol" aria-hidden="true">${h}</div>`;
}
function cartao(){
 if(!S)return '';
 const n=S.sequencia,falta=S.proximo_bau-n,completo=S.tem.length>=S.total;
 let linha;
 if(S.baus>0)linha=S.baus===1?'Tem um baú esperando você 🎁':`Tem ${S.baus} baús esperando você 🎁`;
 else if(completo)linha='Guarda-roupa completo! A Nuvi tá toda chique 🌈';
 else if(falta<=1)linha=S.hoje_feito?'Volte amanhã: vem baú de roupinha 🎁':'Abra hoje e ganhe um baú 🎁';
 else linha=`Mais ${falta} dias seguidos e ganha um baú 🎁`;
 const titulo=n>=1?`Sequência de ${n} ${n===1?'dia':'dias'}`:'Comece sua sequência';
 return `<div class="card seq" id="seq-card">
  <div class="seq-fogo${S.hoje_feito?' on':''}" aria-hidden="true"><span>🔥</span><b>${n}</b></div>
  <div class="seq-txt"><b>${titulo}</b><div class="sub">${linha}</div>${completo&&!S.baus?'':bolinhas()}</div>
  ${S.baus>0?`<button type="button" class="btn sm seq-abre" data-seq="bau">🎁 Abrir${S.baus>1?' ('+S.baus+')':''}</button>`:`<button type="button" class="btn ghost sm" data-seq="roupas" aria-label="Guarda-roupa da Nuvi">👗 Roupas</button>`}
 </div>`;
}
function pintarCartao(){
 const el=$('#seq-card'),h=cartao();
 if(el){if(h)el.outerHTML=h;else el.remove();return}
 // ainda não tinha cartão (primeira vez que chega o retrato): redesenha o "Hoje" se não atrapalhar nada
 if(h&&App().aba()==='hoje'&&!App().folhaAberta()&&!$('#app').hidden)App().render();
}

/* o primeiro atendimento de verdade vale um baú (o banco confere e dá uma vez só) */
let pedindo=false;
async function primeiraVitoria(){
 if(pedindo||!S||S.primeira!==false)return;
 pedindo=true;
 try{
  const r=await rpc('nuvi_primeira_vitoria');definir(r);
  if(r&&r.ganhou_bau){App().render();setTimeout(()=>{if(livre())folhaBau(false);else App().toast('🎁 Você ganhou um baú pelo primeiro atendimento!')},1200)}
 }catch(e){}
 pedindo=false;
}

/* ---------- Ajustes ---------- */
function ajustes(){
 if(!S)return '';
 return `<div class="sec2">Nuvi 🔥</div>
 <div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-seq="roupas">👗 Guarda-roupa da Nuvi · ${S.tem.length}/${S.total}</button></div>
 ${Array.isArray(S.folgas)?`<div class="mod seq-folga"><div><b>Meus dias de folga</b><span>Nesses dias a sequência não zera. Até 3.</span><div class="chips">${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((d,i)=>`<button type="button" class="chip${S.folgas.includes(i)?' on':''}" data-seq="folga" data-dia="${i}" aria-pressed="${S.folgas.includes(i)}">${d}</button>`).join('')}</div></div></div>`:''}
 <div class="mod"><div><b>Lembrete da sequência</b><span>Aviso às 18h se você ainda não abriu o app no dia. Precisa dos avisos ligados neste aparelho.</span></div><button type="button" class="sw${S.lembrete?' on':''}" data-seq="lembrete" aria-pressed="${!!S.lembrete}" aria-label="Lembrete da sequência"></button></div>`;
}
async function alternarLembrete(el){
 if(!S)return;
 const novo=!S.lembrete;
 el.classList.toggle('on',novo);el.setAttribute('aria-pressed',String(novo));
 try{const r=await rpc('nuvi_lembrete',{ligado:novo});S.lembrete=r.lembrete;guardar();App().som('tap');App().toast(novo?'Lembrete das 18h ligado ✓':'Lembrete das 18h desligado')}
 catch(e){el.classList.toggle('on',!novo);el.setAttribute('aria-pressed',String(!novo));App().toast('Sem conexão. Tente de novo.')}
}

let salvandoFolga=false;
async function alternarFolga(el){
 if(!S||!Array.isArray(S.folgas)||salvandoFolga)return;
 const d=+el.dataset.dia,tinha=S.folgas.includes(d);
 if(!tinha&&S.folgas.length>=3){App().toast('Dá pra escolher até 3 dias de folga.');return}
 salvandoFolga=true;
 try{
  const r=await rpc('nuvi_folgas',{dias:tinha?S.folgas.filter(x=>x!==d):[...S.folgas,d]});definir(r);
  el.classList.toggle('on',!tinha);el.setAttribute('aria-pressed',String(!tinha));App().som('tap');
 }catch(e){App().toast('Sem conexão. Tente de novo.')}
 salvandoFolga=false;
}

/* ---------- uma nuvinha de prévia dentro da folha ---------- */
function nuvinha(sel,roupa,humor){
 if(!window.Nuvi)return null;
 const el=$(sel);if(!el)return null;
 const n=Nuvi.nuvem(el,{humor:humor||'feliz',cena:false,falar:false,roupa:false,rotulo:'Nuvi, a mascote'});
 n.vestir(roupa||{});
 return n;
}
const miniatura=(it,travada)=>{
 const vb=esc(it.vb||'-1.3 0 2.6 2.3');
 return `<svg class="gr-th${travada?' trava':''}" viewBox="${vb}" aria-hidden="true" focusable="false"><g class="nvr nvr-${esc(it.id)}">${it.svg}</g></svg>`;
};

/* ---------- baú ---------- */
const arteBau=()=>window.NuviBauArte||null;
function folhaBau(ganhou){
 if(!S||S.baus<1){if(S&&S.baus<1){App().toast('Nenhum baú esperando agora.')}return}
 const A=arteBau();
 if(window.Nuvi&&Nuvi.injetarCssRoupas)Nuvi.injetarCssRoupas();
 App().openSheet(`<div id="seq-bau" class="seqf"><h2>Baú da Nuvi 🎁</h2>
  <div class="bau-cena"><div class="bau-art" id="bau-art">${A?A.fechado:'<span class="bau-emoji">🎁</span>'}</div></div>
  <div class="bau-txt" id="bau-txt"><b>${ganhou?(S.sequencia>=2?`${S.sequencia} dias seguidos! Você ganhou um baú`:'Você ganhou um baú'):'Um baú pra você'}</b><div class="sub">Toque pra abrir e descobrir qual roupinha veio dentro${S.baus>1?` · você tem ${S.baus} baús`:''}.</div></div>
  <div class="actions" id="bau-acoes"><button type="button" class="btn" data-seq="abrir">Abrir baú</button><button type="button" class="btn ghost" data-act="close">Depois</button></div></div>`);
 if(A){const s=$('#bau-art svg');if(s)s.classList.add('nvb-treme')}
}
async function abrirBau(){
 if(abrindo||!S)return;
 abrindo=true;
 const art=$('#bau-art'),acoes=$('#bau-acoes'),txt=$('#bau-txt');
 if(acoes)acoes.innerHTML='';
 if(art)art.classList.add('sacode');
 let r=null,falhou=false;
 try{[r]=await Promise.all([rpc('nuvi_abrir_bau'),espera(reduz?200:900)])}catch(e){falhou=true}
 abrindo=false;
 if(r&&!falhou)definir(r); // o prêmio já está guardado no banco, mesmo se ela fechou a folha
 if(!$('#seq-bau'))return;
 if(falhou||!r){
  if(art)art.classList.remove('sacode');
  if(txt)txt.innerHTML='<b>Não deu pra abrir agora</b><div class="sub">Confira a internet e tente de novo. O baú continua te esperando.</div>';
  if(acoes)acoes.innerHTML='<button type="button" class="btn" data-seq="abrir">Tentar de novo</button><button type="button" class="btn ghost" data-act="close">Fechar</button>';
  return;
 }
 if(!r.ok){App().toast('Esse baú já foi aberto.');App().closeSheet();return}
 const A=arteBau();
 if(art){art.classList.remove('sacode');if(A)art.innerHTML=A.aberto;art.classList.add('aberto')}
 App().som('brilho');setTimeout(()=>App().som('done'),260);
 if(window.Nuvi)Nuvi.confete(r.item&&r.item.raridade==='epico'?140:70);
 if(!r.item){
  if(txt)txt.innerHTML='<b>Você já tem todas as roupinhas! 🌈</b><div class="sub">Esse baú veio vazio, mas a Nuvi tá linda demais.</div>';
  if(acoes)acoes.innerHTML='<button type="button" class="btn" data-seq="roupas">Ver guarda-roupa</button>';
  return;
 }
 mostrarPremio(r.item);
}
function mostrarPremio(it){
 const info=item(it.id),nome=info?info.nome:'Roupinha nova';
 const cena=$('#seq-bau .bau-cena');
 if(cena)cena.insertAdjacentHTML('beforeend',`<div class="bau-premio r-${esc(it.raridade)}"><div class="bau-nuvi" id="bau-nuvi"></div></div>`);
 const roupa={[it.slot]:it.id};
 const n=nuvinha('#bau-nuvi',roupa,'feliz');
 if(n)setTimeout(()=>n.reagir('pular'),350);
 const txt=$('#bau-txt');
 if(txt)txt.innerHTML=`<span class="gr-rar r-${esc(it.raridade)}">${RARIDADE[it.raridade]||''}${it.raridade==='epico'?' ✨':''}</span><b>${esc(nome)}</b><div class="sub">Nova roupinha pro guarda-roupa da Nuvi!</div>`;
 const acoes=$('#bau-acoes');
 if(acoes)acoes.innerHTML=`<button type="button" class="btn" data-seq="vestir-novo" data-slot="${esc(it.slot)}" data-id="${esc(it.id)}">Vestir agora</button>
  ${S.baus>0?`<button type="button" class="btn ghost" data-seq="bau-outro">Abrir outro (${S.baus})</button>`:`<button type="button" class="btn ghost" data-seq="roupas">Guarda-roupa</button>`}`;
}

/* ---------- guarda-roupa ---------- */
let gr=null; // nuvinha de prévia do guarda-roupa
function folhaRoupas(){
 if(!S){App().toast('Conecte na internet pra abrir o guarda-roupa.');return}
 if(window.Nuvi&&Nuvi.injetarCssRoupas)Nuvi.injetarCssRoupas();
 // peça de coleção só aparece na época dela ou se já é dela
 const todos=itens().filter(x=>!x.temporada||tem(x.id)||(S.temporada||[]).includes(x.id)),v=S.vestida||{};
 const grade=LUGARES.map(([lug,rot])=>{
  const lista=todos.filter(x=>x.slot===lug);if(!lista.length)return '';
  return `<div class="sec2">${rot}</div><div class="gr-grade">${lista.map(x=>{
   const meu=tem(x.id),on=v[lug]===x.id;
   return `<button type="button" class="gr-it r-${esc(x.raridade)}${meu?'':' trava'}${on?' on':''}" data-seq="vestir" data-slot="${esc(x.slot)}" data-id="${esc(x.id)}" ${meu?'':'disabled'} aria-pressed="${on}" aria-label="${meu?esc(x.nome):'Roupinha ainda não ganha'}">
    ${miniatura(x,!meu)}<span class="gr-n">${meu?esc(x.nome):'???'}</span><em class="gr-rar r-${esc(x.raridade)}">${RARIDADE[x.raridade]||''}</em>${meu?'':'<u aria-hidden="true">🔒</u>'}
    </button>`}).join('')}</div>`;
 }).join('');
 const falta=S.proximo_bau-S.sequencia,completo=S.tem.length>=S.total;
 const baus=S.baus>0?`<button type="button" class="btn sm" data-seq="bau">🎁 Abrir baú${S.baus>1?' ('+S.baus+')':''}</button>`:
  `<div class="sub">${completo?'Coleção completa! 🌈':falta<=1&&S.hoje_feito?'Volte amanhã: vem baú 🎁':`Próximo baú em ${Math.max(1,falta)} ${Math.max(1,falta)===1?'dia':'dias'} seguidos 🎁`}</div>`;
 App().openSheet(`<div id="seq-gr" class="seqf"><h2>Guarda-roupa da Nuvi 👗</h2>
  <div class="gr-topo"><div class="gr-nuvi" id="gr-nuvi"></div>
   <div class="gr-info"><b id="gr-cont">${S.tem.length} de ${S.total} roupinhas</b>${baus}<div class="sub">Sequência: ${S.sequencia} ${S.sequencia===1?'dia':'dias'} · recorde ${S.melhor}</div></div></div>
  ${grade}
  <div class="hint">Toque numa roupinha pra vestir a Nuvi. Toque de novo pra tirar. As roupinhas ficam suas pra sempre, mesmo se a sequência zerar.</div></div>`);
 gr=nuvinha('#gr-nuvi',roupaLimpa(v),'feliz');
}
let trocando=false;
async function vestir(lug,id,botao){
 if(!S||trocando||!tem(id))return;
 const atual=(S.vestida||{})[lug]===id;
 const peca=atual?null:id;
 const antes=Object.assign({},S.vestida);
 S.vestida=Object.assign({},S.vestida,{[lug]:peca});
 guardar();aplicarRoupa();
 if(gr)gr.vestir(roupaLimpa(S.vestida));
 $$('#seq-gr .gr-it').forEach(b=>{if(b.dataset.slot===lug){const on=b.dataset.id===peca;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}});
 App().som(peca?'save':'tap');
 if(gr&&peca)gr.reagir('pular');
 trocando=true;
 try{const r=await rpc('nuvi_equipar',{lugar:lug,peca:peca});if(r&&r.vestida)S.vestida=r.vestida;guardar()}
 catch(e){
  S.vestida=antes;guardar();aplicarRoupa();
  if(gr)gr.vestir(roupaLimpa(S.vestida));
  $$('#seq-gr .gr-it').forEach(b=>{if(b.dataset.slot===lug){const on=b.dataset.id===antes[lug];b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}});
  App().toast('Sem conexão: não consegui trocar a roupinha.');
 }
 trocando=false;
}
async function vestirNovo(lug,id){
 await vestir(lug,id);
 App().closeSheet();
 App().toast('A Nuvi vestiu ✓');
}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-seq]');if(!el||el.disabled)return;
 const k=el.dataset.seq;
 if(k==='bau'){App().som('tap');folhaBau(false)}
 else if(k==='bau-outro'){App().som('tap');folhaBau(false)}
 else if(k==='abrir')abrirBau();
 else if(k==='roupas'){App().som('tap');folhaRoupas()}
 else if(k==='vestir')vestir(el.dataset.slot,el.dataset.id,el);
 else if(k==='vestir-novo')vestirNovo(el.dataset.slot,el.dataset.id);
 else if(k==='lembrete')alternarLembrete(el);
 else if(k==='folga')alternarFolga(el);
});

window.Seq={primeiraVitoria,aoEntrar,checar:aoEntrar,sair,cartao,ajustes,estado:()=>S,abrirBau:()=>folhaBau(false),abrirRoupas:folhaRoupas};
})();
