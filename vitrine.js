/* vitrine.js — Vitrine da Beleza: placar das profissionais (Nuvi com a roupinha de agora, negócio, dona, sequência),
   chamar no WhatsApp, denunciar e o cartão público. O banco decide quem aparece e quanto cada uma enxerga (funções vitrine_*).
   O número do WhatsApp nunca vem na lista: só sai quando alguém aperta "Chamar". */
(()=>{'use strict';
const MK=window.MK,{esc,first,fmtPhone}=MK.u;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const App=()=>MK.app;
const rpc=(fn,body)=>MK.http('/rest/v1/rpc/'+fn,{method:'POST',body:body||{}});
const uidAtual=()=>{const s=MK.session();return(s&&s.user&&s.user.id)||''};
const AREAS=()=>MK.areas.AREAS,ORDEM=()=>MK.areas.ORDEM;
const UFS=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const SLUG_OK=s=>/^[a-z0-9-]{3,40}$/.test(String(s||''));
const ZAP_OK=s=>/^55[1-9][1-9]\d{8,9}$/.test(String(s||''));
const IG_OK=s=>/^[a-z0-9._]{1,30}$/.test(String(s||''));
const POR_PAGINA=30;

let M=null;            // meu cadastro (vitrine_meu); null = ainda não chegou
let D=null;            // o placar do filtro de agora
let dono='';           // de quem é o que está em M e D
let filtro={uf:'',area:''};
let carregando=false,falhou=false,quando=0,tentou=0,mostrar=POR_PAGINA;
const memo={};         // placar por filtro, para trocar de chip sem esperar
let linhas=[];         // as linhas desenhadas agora (a Nuvi de cada uma monta pelo índice)
let vivas=[];          // nuvinhas montadas
let io=null;

/* ---------- guardado no aparelho (abre rápido e mostra algo mesmo sem internet) ---------- */
const chave=u=>'make-vitrine-'+u;
const guardar=()=>{try{if(dono&&M&&D&&!filtro.uf&&!filtro.area)localStorage.setItem(chave(dono),JSON.stringify({M,D}))}catch(e){}};
const lerGuardado=u=>{try{const o=JSON.parse(localStorage.getItem(chave(u))||'null');return o&&o.D&&Array.isArray(o.D.lista)?o:null}catch(e){return null}};

/* ---------- pedaços ---------- */
const item=id=>(window.Nuvi&&Nuvi.roupa)?Nuvi.roupa(id):null;
const roupaLimpa=v=>{const o={};for(const k of ['cabeca','rosto','pescoco','efeito']){const it=v&&typeof v[k]==='string'&&item(v[k]);if(it&&it.slot===k)o[k]=it.id}return o};
const iconeArea=a=>(AREAS()[a]&&AREAS()[a].icone)||'';
const nomeArea=a=>(AREAS()[a]&&AREAS()[a].nome)||'';
const iconesAreas=l=>(l||[]).filter(a=>AREAS()[a]).map(iconeArea).join(' ');
const CHAVE_OK=c=>typeof c==='string'&&/^(?:[a-f0-9]{10}|[a-f0-9]{16})$/.test(c);
const cartaoURL=chave=>MK.appURL()+'c?c='+encodeURIComponent(chave);
const eu=()=>{const p=App().perfil()||{};return{nome:(M&&M.existe&&M.nome)||p.display_name||'',negocio:(M&&M.existe&&M.negocio)||p.brand_name||''}};
const aqui=()=>App().aba()==='vitrine'&&!$('#app').hidden;
const dias=n=>n+(n===1?' dia':' dias');
const ehVip=r=>!!r&&r.vip===true;
const coroa=r=>ehVip(r)?'<span class="vt-vip" aria-hidden="true" title="VIP">👑</span>':'';
const lugarAria=r=>`${r.negocio}, ${r.pos}º lugar${ehVip(r)?', VIP':''}, sequência de ${dias(r.sequencia)}`;

/* a Nuvi de cada linha: monta quando chega perto da tela (muitas Nuvis de uma vez pesam) */
function montarNuvi(el,r,grande){
 if(!window.Nuvi||!el||el.dataset.pronta)return;
 el.dataset.pronta='1';
 try{
  const n=Nuvi.nuvem(el,{humor:grande?'sorrindo':(r.sequencia>=7?'sorrindo':'feliz'),toque:false,cena:false,falar:false,roupa:false,rotulo:'Nuvi de '+(r.negocio||'profissional')});
  n.vestir(roupaLimpa(r.vestida));vivas.push(n);
 }catch(e){}
}
function desmontar(){
 vivas.forEach(n=>{try{n.destruir()}catch(e){}});vivas=[];
 if(io){io.disconnect();io=null}
}
function montarTodas(sc){
 const els=$$('.vt-nuvi[data-n],.vt-nuvi-g[data-n]',sc);
 const get=el=>{const r=linhas[+el.dataset.n];return r?[r,el.classList.contains('vt-nuvi-g')]:null};
 if(!('IntersectionObserver' in window)){els.forEach(el=>{const g=get(el);if(g)montarNuvi(el,g[0],g[1])});return}
 io=new IntersectionObserver(es=>es.forEach(x=>{if(!x.isIntersecting)return;io.unobserve(x.target);const g=get(x.target);if(g)montarNuvi(x.target,g[0],g[1])}),{root:$('#s-vitrine'),rootMargin:'160px'});
 els.forEach(el=>io.observe(el));
}

/* ---------- carregar ---------- */
const chaveFiltro=()=>filtro.uf+'|'+filtro.area;
let filtroD={uf:'',area:''}; // filtro do placar que está na tela (para voltar se a internet falhar)
async function carregar(forcar){
 const u=uidAtual();if(!u||carregando)return;
 if(!forcar&&D&&Date.now()-quando<45000)return;
 carregando=true;falhou=false;tentou=Date.now();repintar();
 const k=chaveFiltro(),pedido={p_estado:filtro.uf||null,p_area:filtro.area||null,p_limite:200};
 let deu=false;
 try{
  const [m,d]=await Promise.all([rpc('vitrine_meu'),rpc('vitrine_listar',pedido)]);
  if(uidAtual()!==u){carregando=false;return}
  M=m;dono=u;memo[k]={D:d,em:Date.now()};
  if(k===chaveFiltro()){D=d;quando=Date.now();filtroD=Object.assign({},filtro)}
  guardar();deu=true;
 }catch(e){
  if(D){filtro=Object.assign({},filtroD);App().toast(e&&e.offline?'Sem internet. Mostrando o último placar.':'Não consegui atualizar agora.')}
  else falhou=true;
 }
 carregando=false;
 if(deu&&chaveFiltro()!==k){ // ela trocou de filtro enquanto carregava
  const c=memo[chaveFiltro()];
  if(c){D=c.D;quando=c.em;filtroD=Object.assign({},filtro)}else{carregar(true);return}
 }
 repintar();
}
function trocarFiltro(novo){
 filtro=Object.assign({},filtro,novo);mostrar=POR_PAGINA;
 const c=memo[chaveFiltro()];
 if(c&&Date.now()-c.em<30000){D=c.D;quando=c.em;filtroD=Object.assign({},filtro);repintar();return}
 quando=0;repintar();carregar(true);
}

/* ---------- a aba ---------- */
function skeleton(){return `<div class="vt-sk" aria-hidden="true">${'<i></i>'.repeat(4)}</div>`}

function meuCartao(){
 if(!M)return `<div class="card vt-eu"><div class="vt-sk" aria-hidden="true"><i></i></div></div>`;
 if(!M.existe){
  const vest=(window.Seq&&Seq.estado()&&Seq.estado().vestida)||{};
  return `<div class="card vt-eu vt-convite">
   <div class="vt-nuvi-eu" id="vt-eu-nuvi" data-roupa='${esc(JSON.stringify(roupaLimpa(vest)))}'></div>
   <div class="vt-eu-txt"><b>Apareça na Vitrine</b><div class="sub">Mostre seu negócio pra outras profissionais, ganhe contatos e feche parcerias. Só aparece se você quiser.</div>
   <button type="button" class="btn sm" data-vt="form">✨ Criar meu cartão</button></div></div>`;
 }
 const vis=M.na_vitrine,pub=M.cartao_publico;
 if(M.oculto)return `<div class="card vt-eu vt-alerta"><div class="vt-eu-txt"><b>Seu perfil está escondido 🙈</b><div class="sub">Recebemos denúncias e estamos olhando. Fale com a gente se achar que foi engano.</div>
  <div class="actions" style="margin-top:10px"><button type="button" class="btn ghost sm" data-vt="falar-suporte">Falar com o suporte</button></div></div></div>`;
 if(!vis&&!pub)return `<div class="card vt-eu vt-convite">
   <div class="vt-nuvi-eu" id="vt-eu-nuvi" data-roupa='${esc(JSON.stringify(roupaLimpa(M.vestida)))}'></div>
   <div class="vt-eu-txt"><b>${esc(M.negocio)}</b><div class="sub">Seu cadastro está salvo, mas você não aparece pra ninguém.</div>
   <div class="actions" style="margin-top:10px"><button type="button" class="btn sm" data-vt="form">Entrar na Vitrine</button></div></div></div>`;
 const cham=+M.chamadas_7d||0;
 return `<div class="card vt-eu">
  <div class="vt-eu-topo"><div class="vt-nuvi-eu" id="vt-eu-nuvi" data-roupa='${esc(JSON.stringify(roupaLimpa(M.vestida)))}'></div>
   <div class="vt-eu-txt"><b>${esc(M.negocio)}</b><div class="sub">${esc(M.nome)} · ${esc(M.cidade)}/${esc(M.estado)}</div>
    <div class="badges">${ehVip(M)?'<span class="badge vip">👑 VIP</span>':''}<span class="badge ${vis?'ok':''}">${vis?'✓ Na Vitrine':'Fora da Vitrine'}</span><span class="badge ${pub?'ok':''}">${pub?'✓ Cartão público':'Cartão desligado'}</span>${M.sequencia>0?`<span class="badge acc">🔥 ${dias(M.sequencia)}</span>`:''}</div></div></div>
  ${cham>0?`<div class="vt-cham">💬 <b>${cham}</b> ${cham===1?'pessoa te chamou':'pessoas te chamaram'} no WhatsApp nos últimos 7 dias</div>`:''}
  <div class="actions" style="margin-top:10px"><button type="button" class="btn ghost sm" data-vt="form">Editar</button>${pub?`<button type="button" class="btn sm" data-vt="compartilhar">🔗 Compartilhar cartão</button>`:''}</div></div>`;
}

function filtros(){
 if(!D)return '';
 const ufs=(D.estados||[]).filter(e=>UFS.includes(e.estado));
 const ars=D.areas||{};
 const uf=ufs.length?`<div class="vt-chips" role="group" aria-label="Filtrar por estado"><button type="button" class="chip${filtro.uf?'':' on'}" data-vt="uf" data-v="">Brasil todo</button>${ufs.map(e=>`<button type="button" class="chip${filtro.uf===e.estado?' on':''}" data-vt="uf" data-v="${esc(e.estado)}">${esc(e.estado)} <i>${+e.n}</i></button>`).join('')}</div>`:'';
 const ar=`<div class="vt-chips" role="group" aria-label="Filtrar por sisteminha"><button type="button" class="chip${filtro.area?'':' on'}" data-vt="area" data-v="">Todos os sisteminhas</button>${ORDEM().map(a=>`<button type="button" class="chip${filtro.area===a?' on':''}" data-vt="area" data-v="${esc(a)}">${iconeArea(a)} ${esc(nomeArea(a))} <i>${+ars[a]||0}</i></button>`).join('')}</div>`;
 return `<div class="vt-filtros">${uf}${ar}</div>`;
}

const fogo=r=>`<span class="vt-fogo${r.sequencia>0?'':' off'}" aria-label="Sequência de ${dias(r.sequencia)}"><i aria-hidden="true">🔥</i><b>${+r.sequencia||0}</b></span>`;

function podio(top){
 const ordem=[top[1],top[0],top[2]];
 return `<div class="vt-pod">${ordem.map(r=>{
  const i=linhas.indexOf(r),medalha=['🥇','🥈','🥉'][r.pos-1]||'';
  return `<div class="vt-pc p${r.pos}${r.eu?' eu':''}${ehVip(r)?' vip':''}">
   <button type="button" class="vt-ver" data-vt="ver" data-slug="${esc(r.slug)}" aria-label="${esc(lugarAria(r))}">
    <span class="vt-med" aria-hidden="true">${medalha}</span>
    <span class="vt-nuvi-g" data-n="${i}"></span>
    <b class="vt-neg">${coroa(r)}${esc(r.negocio)}</b><small>${esc(r.nome)}</small><small class="vt-cid">${esc(r.cidade)}/${esc(r.estado)}</small>
    ${fogo(r)}</button>
   ${r.eu?'<span class="badge acc">Você</span>':`<button type="button" class="btn ok sm vt-wa" data-vt="chamar" data-slug="${esc(r.slug)}">💬 Chamar</button>`}</div>`}).join('')}</div>`;
}
function linha(r){
 const i=linhas.indexOf(r);
 return `<div class="vt-row${r.eu?' eu':''}${ehVip(r)?' vip':''}">
  <button type="button" class="vt-ver" data-vt="ver" data-slug="${esc(r.slug)}" aria-label="${esc(lugarAria(r))}">
   <span class="vt-pos" aria-hidden="true">${r.pos}</span>
   <span class="vt-nuvi" data-n="${i}"></span>
   <span class="vt-info"><b>${coroa(r)}${esc(r.negocio)}</b><small>${esc(r.nome)} · ${esc(r.cidade)}/${esc(r.estado)}</small><small class="vt-ar">${iconesAreas(r.areas)}${r.hoje?' <em>abriu hoje</em>':''}</small></span>
   ${fogo(r)}</button>
  ${r.eu?'<span class="badge acc">Você</span>':`<button type="button" class="btn ok sm vt-wa vt-wa-i" data-vt="chamar" data-slug="${esc(r.slug)}" aria-label="Chamar ${esc(r.negocio)} no WhatsApp"><span aria-hidden="true">💬</span></button>`}</div>`;
}

function placar(){
 if(!D)return falhou?erroBox():skeleton();
 const L=(D.lista||[]).filter(r=>SLUG_OK(r.slug)).map(r=>Object.assign(r,{pos:+r.pos||0,sequencia:+r.sequencia||0,melhor:+r.melhor||0}));
 linhas=L;
 if(!L.length){
  const filtrado=filtro.uf||filtro.area;
  return `<div class="empty vt-vazio"><div class="vt-vazio-e" aria-hidden="true">🌟</div><b>${filtrado?'Ninguém nesse filtro ainda':'Ninguém na Vitrine ainda'}</b><div class="sub">${filtrado?'Tente outro estado ou sisteminha.':'Seja a primeira a aparecer aqui!'}</div>${filtrado?'<button type="button" class="btn ghost sm" data-vt="limpar">Limpar filtros</button>':''}</div>`;
 }
 const top=L.length>=3?L.slice(0,3):[];
 const resto=L.slice(top.length);
 const vis=resto.slice(0,mostrar);
 return `${top.length?podio(top):''}<div class="vt-lista">${vis.map(linha).join('')}</div>
  ${resto.length>vis.length?`<div class="actions" style="margin-top:6px"><button type="button" class="btn ghost" data-vt="mais">Ver mais (${resto.length-vis.length})</button></div>`:''}
  <div class="hint vt-rodape">${D.total>L.length?`Mostrando ${L.length} de ${D.total}. `:''}Só aparece quem escolheu aparecer. A ordem é pela sequência de dias seguidos na Nuvi 🔥</div>`;
}
const erroBox=()=>`<div class="empty vt-vazio"><div class="vt-vazio-e" aria-hidden="true">📡</div><b>Não consegui abrir a Vitrine</b><div class="sub">Confira a internet e tente de novo.</div><button type="button" class="btn ghost sm" data-vt="atualizar">Tentar de novo</button></div>`;

function render(){
 const u=uidAtual();
 if(u&&dono!==u){
  const g=lerGuardado(u);M=g?g.M:null;D=g?g.D:null;dono=u;quando=0;filtro={uf:'',area:''};filtroD={uf:'',area:''};falhou=false;tentou=0;
 }
 // abre sozinha só se faz tempo que não tentou (se falhou, quem manda é o botão "tentar de novo": nada de martelar o banco)
 if(u&&!carregando&&!falhou&&Date.now()-tentou>15000&&(!D||Date.now()-quando>45000))setTimeout(()=>{if(aqui())carregar(false)},0);
 const velho=D&&carregando?' vt-recarrega':'';
 return `<div class="vt${velho}">
  <p class="vt-lead">Profissionais que usam o Painel da Beleza. Chame uma colega pra tirar dúvida ou fechar parceria 🤝</p>
  ${meuCartao()}
  ${filtros()}
  <div class="vt-placar" id="vt-placar" aria-busy="${carregando}">${placar()}</div>
  <div class="vt-fim"><button type="button" class="link" data-vt="atualizar">↻ Atualizar placar</button></div></div>`;
}
/* depois que o HTML entrou na tela: monta as Nuvis */
function depois(sc){
 desmontar();
 const eu_=$('#vt-eu-nuvi',sc);
 if(eu_&&window.Nuvi){
  let roupa={};try{roupa=JSON.parse(eu_.dataset.roupa||'{}')}catch(e){}
  try{const n=Nuvi.nuvem(eu_,{humor:'feliz',toque:false,cena:false,falar:false,roupa:false,rotulo:'Sua Nuvi'});n.vestir(roupaLimpa(roupa));vivas.push(n)}catch(e){}
 }
 montarTodas(sc);
}
function repintar(){
 if(!aqui())return;
 const sc=$('#s-vitrine');if(!sc)return;
 const y=sc.scrollTop,foco=document.activeElement&&sc.contains(document.activeElement)?document.activeElement.dataset&&document.activeElement.dataset.vt:null;
 sc.innerHTML=render();depois(sc);sc.scrollTop=y;
 void foco;
}

/* ---------- perfil de uma profissional ---------- */
let abertoSlug='';
function abrirPerfil(slug){
 const r=(D&&D.lista||[]).find(x=>x.slug===slug);if(!r)return;
 abertoSlug=slug;
 const i=linhas.indexOf(r);void i;
 const ig=IG_OK(r.instagram)?r.instagram:'';
 App().openSheet(`<div class="vtf"><h2>${esc(r.negocio)}</h2>
  <div class="vt-perfil"><div class="vt-nuvi-g vt-perfil-n" id="vt-perfil-n"></div>
   <div class="vt-perfil-t"><div class="nm"><b>${esc(r.nome)}</b></div><div class="sub">📍 ${esc(r.cidade)}/${esc(r.estado)}</div>
    <div class="badges">${ehVip(r)?'<span class="badge vip">👑 VIP</span>':''}<span class="badge acc">${r.pos}º lugar</span><span class="badge${r.sequencia>0?' warn':''}">🔥 ${dias(r.sequencia)}</span><span class="badge">Recorde ${dias(r.melhor)}</span></div>
    <div class="vt-ar2">${(r.areas||[]).filter(a=>AREAS()[a]).map(a=>`<span class="badge">${iconeArea(a)} ${esc(nomeArea(a))}</span>`).join('')}</div></div></div>
  ${r.bio?`<p class="vt-bio">${esc(r.bio)}</p>`:''}
  <div class="actions">${r.eu?`<button type="button" class="btn ghost" data-vt="form">Editar meu cartão</button>`:`<button type="button" class="btn ok" data-vt="chamar" data-slug="${esc(r.slug)}">💬 Chamar no WhatsApp</button>`}</div>
  <div id="vt-fallback" class="hint" aria-live="polite"></div>
  ${ig?`<div class="actions" style="margin-top:8px"><a class="btn ghost vt-ig" href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener noreferrer">📷 @${esc(ig)} no Instagram</a></div>`:''}
  ${r.eu?'':`<div class="vt-denuncia"><button type="button" class="link" data-vt="denunciar" data-slug="${esc(r.slug)}">Denunciar este perfil</button></div>`}</div>`);
 const el=$('#vt-perfil-n');
 if(el&&window.Nuvi){try{const n=Nuvi.nuvem(el,{humor:'sorrindo',toque:false,cena:false,falar:false,roupa:false,rotulo:'Nuvi de '+r.negocio});n.vestir(roupaLimpa(r.vestida));setTimeout(()=>{try{n.reagir('acenar')}catch(e){}},500)}catch(e){}}
}

/* ---------- chamar no WhatsApp ---------- */
let chamando=false;
function mensagemPara(r){
 const e=eu(),oi='Oi, '+first(r.nome)+'!';
 const quem=e.nome?` Aqui é ${first(e.nome)}${e.negocio?' do '+e.negocio:''}.`:'';
 return `${oi}${quem} Te achei na Vitrine do Painel da Beleza 💖 Podemos trocar uma ideia?`;
}
async function chamar(slug,btn){
 if(chamando||!SLUG_OK(slug))return;
 chamando=true;
 const html=btn&&btn.innerHTML;if(btn){btn.disabled=true;btn.innerHTML=btn.classList.contains('vt-wa-i')?'<span aria-hidden="true">…</span>':'Abrindo…'}
 try{
  const r=await rpc('vitrine_contato',{p_slug:slug});
  if(r&&r.ok&&ZAP_OK(r.whatsapp)){
   const url=App().waURL(r.whatsapp,mensagemPara(r));
   App().som('tap');App().openWA(url);
   App().toast('Abrindo o WhatsApp de '+first(r.nome)+' 💬');
   const fb=$('#vt-fallback');
   if(fb){fb.innerHTML=`Se o WhatsApp não abriu, <a class="vt-ig-l" href="${esc(url)}" target="_blank" rel="noopener noreferrer">toque aqui</a>.`}
  }else if(r&&r.erro==='limite'){App().toast('Você já chamou 20 pessoas hoje. Amanhã tem mais 💖')}
  else{App().toast('Esse perfil não está mais disponível.');quando=0;carregar(true)}
 }catch(e){App().toast(e&&e.offline?'Sem internet. Tente de novo.':'Não consegui agora. Tente de novo.')}
 chamando=false;if(btn&&btn.isConnected){btn.disabled=false;btn.innerHTML=html}
}

/* ---------- denunciar ---------- */
function folhaDenuncia(slug){
 const r=(D&&D.lista||[]).find(x=>x.slug===slug);if(!r)return;
 App().openSheet(`<div class="vtf"><h2>Denunciar ${esc(r.negocio)}</h2><div class="sub">Você não vai mais ver esse perfil. Se várias pessoas denunciarem, a gente esconde pra todo mundo e dá uma olhada.</div>
  <div class="vt-motivos">
   <button type="button" class="btn ghost" data-vt="enviar-denuncia" data-slug="${esc(slug)}" data-m="falso">🎭 Perfil falso ou dados errados</button>
   <button type="button" class="btn ghost" data-vt="enviar-denuncia" data-slug="${esc(slug)}" data-m="spam">📢 Spam ou propaganda</button>
   <button type="button" class="btn ghost" data-vt="enviar-denuncia" data-slug="${esc(slug)}" data-m="ofensivo">🚫 Conteúdo ofensivo</button>
   <button type="button" class="btn ghost" data-vt="enviar-denuncia" data-slug="${esc(slug)}" data-m="outro">Outro motivo</button></div>
  <div class="actions" style="margin-top:10px"><button type="button" class="btn ghost" data-act="close">Cancelar</button></div></div>`);
}
async function denunciar(slug,motivo,btn){
 if(!SLUG_OK(slug))return;
 if(btn)btn.disabled=true;
 try{
  const r=await rpc('vitrine_denunciar',{p_slug:slug,p_motivo:motivo});
  if(r&&r.ok){
   if(D&&D.lista){D.lista=D.lista.filter(x=>x.slug!==slug);D.total=Math.max(0,(D.total||1)-1)}
   Object.keys(memo).forEach(k=>delete memo[k]);
   App().closeSheet();App().toast('Denúncia enviada. Você não verá mais esse perfil ✓');repintar();
  }else if(r&&r.erro==='limite'){App().toast('Muitas denúncias hoje. Tente amanhã.');if(btn)btn.disabled=false}
  else{App().toast('Esse perfil já não está aqui.');App().closeSheet();quando=0;carregar(true)}
 }catch(e){if(btn)btn.disabled=false;App().toast(e&&e.offline?'Sem internet. Tente de novo.':'Não consegui enviar. Tente de novo.')}
}

/* ---------- meu cartão (cadastro) ---------- */
let FM=null; // {areas:Set, vit, car}
const MSG={
 nome:'Escreva seu nome (pelo menos 2 letras).',negocio:'Escreva o nome do seu negócio.',cidade:'Escreva sua cidade.',estado:'Escolha o estado.',
 areas:'Marque pelo menos um sisteminha.',whatsapp:'Confira o WhatsApp: com DDD, tipo (51) 99999-9999.',instagram:'Instagram: só letras, números, ponto e _ (sem espaço).',
 bio:'Escreva uma frase curta.'
};
const FALTA={instagram:'Coloque o @ do Instagram do seu negócio.',bio:'Escreva uma descrição do seu trabalho (mínimo de 10 letras).'};
const CAMPO={nome:'vt-nome',negocio:'vt-neg',cidade:'vt-cid',estado:'vt-uf',whatsapp:'vt-zap',instagram:'vt-ig',bio:'vt-bio'};
function folhaForm(){
 const m=M&&M.existe?M:null,pre=(M&&M.prefill)||{},p=App().perfil()||{};
 const areaAtual=App().area();
 FM={areas:new Set(m?m.areas:[areaAtual]),vit:m?!!m.na_vitrine:true,car:m?!!m.cartao_publico:false};
 const zap=m?m.whatsapp:(pre.whatsapp||'');
 App().openSheet(`<div class="vtf"><h2>${m?'Meu cartão da Vitrine':'Entrar na Vitrine ✨'}</h2>
  <div class="sub">${m?'Edite quando quiser. Você pode desligar ou apagar tudo a qualquer hora.':'Conte um pouquinho sobre você. Outras profissionais do app vão te encontrar e chamar no WhatsApp.'}</div>
  <label for="vt-nome">Seu nome</label><input id="vt-nome" maxlength="60" autocomplete="name" value="${esc(m?m.nome:(pre.nome||p.display_name||''))}" placeholder="Ex.: Julia Cardoso">
  <label for="vt-neg">Nome do negócio</label><input id="vt-neg" maxlength="60" value="${esc(m?m.negocio:(pre.negocio||p.brand_name||''))}" placeholder="Ex.: Julia Studio Makeup">
  <div class="row2"><div><label for="vt-cid">Cidade</label><input id="vt-cid" maxlength="60" autocomplete="address-level2" value="${esc(m?m.cidade:'')}" placeholder="Ex.: Porto Alegre"></div>
   <div><label for="vt-uf">Estado</label><select id="vt-uf"><option value="">UF</option>${UFS.map(u=>`<option${m&&m.estado===u?' selected':''}>${u}</option>`).join('')}</select></div></div>
  <label>O que você faz</label><div class="chips" id="vt-areas">${ORDEM().map(a=>`<button type="button" class="chip${FM.areas.has(a)?' on':''}" data-vt="area-f" data-a="${esc(a)}" aria-pressed="${FM.areas.has(a)}">${iconeArea(a)} ${esc(nomeArea(a))}</button>`).join('')}</div>
  <label for="vt-zap">WhatsApp (com DDD)</label><input id="vt-zap" type="tel" inputmode="tel" autocomplete="tel" value="${esc(zap?fmtPhone(zap):'')}" placeholder="(51) 99999-9999">
  <label for="vt-ig">Instagram do seu negócio</label><input id="vt-ig" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" value="${esc(m&&m.instagram?'@'+m.instagram:'')}" placeholder="@seuperfil">
  <label for="vt-bio">Descrição do seu trabalho</label><textarea id="vt-bio" maxlength="140" rows="2" placeholder="Ex.: Maquiadora de noivas e eventos em Porto Alegre ✨">${esc(m&&m.bio?m.bio:'')}</textarea>
  <div class="hint"><span id="vt-cont">${(m&&m.bio?m.bio.length:0)}</span>/140 · mínimo de 10 letras · sem links, e-mail nem telefone</div>
  <div class="sec2">Quem pode te ver</div>
  <div class="hint" style="margin:-2px 0 8px">Pra aparecer na Vitrine ou ter o cartão público, o Instagram do negócio e a descrição são obrigatórios.</div>
  <div class="mod"><div><b>Aparecer na Vitrine</b><span>Outras profissionais do app veem seu negócio, nome, cidade e a sua Nuvi, e podem te chamar no WhatsApp. Seu número só aparece quando alguém aperta “Chamar”.</span></div><button type="button" class="sw${FM.vit?' on':''}" id="vt-sw-vit" data-vt="sw" data-k="vit" aria-pressed="${FM.vit}" aria-label="Aparecer na Vitrine"></button></div>
  <div class="mod"><div><b>Cartão público</b><span>Cria um link que qualquer pessoa abre, sem entrar no app (bom pra colocar na bio do Instagram). Aparecem seu nome, negócio, cidade, a sua Nuvi (com a sequência e o selo VIP, se tiver) e o seu WhatsApp.</span></div><button type="button" class="sw${FM.car?' on':''}" id="vt-sw-car" data-vt="sw" data-k="car" aria-pressed="${FM.car}" aria-label="Cartão público"></button></div>
  <div class="err" id="vt-err" role="alert"></div>
  <div class="actions"><button type="button" class="btn" id="vt-salvar" data-vt="salvar">Salvar</button></div>
  ${m?`<div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-vt="apagar">Sair da Vitrine e apagar meus dados</button></div>`:''}
  <div class="hint" style="margin-top:10px">Seus dados da Vitrine ficam separados da sua agenda e das suas clientes. Nada disso aparece lá.</div></div>`);
}
function marcarErro(campo,msg){
 const el=$('#'+(CAMPO[campo]||''));
 if(el){el.classList.add('bad');el.focus();setTimeout(()=>el.classList.remove('bad'),700)}
 const e=$('#vt-err');if(e)e.textContent=msg;
 App().som('warn');
}
async function salvar(btn){
 const g=id=>($('#'+id)||{}).value||'';
 const corpo={p_nome:g('vt-nome').trim(),p_negocio:g('vt-neg').trim(),p_cidade:g('vt-cid').trim(),p_estado:g('vt-uf'),p_areas:ORDEM().filter(a=>FM.areas.has(a)),
  p_whatsapp:g('vt-zap'),p_instagram:g('vt-ig').trim()||null,p_bio:g('vt-bio').trim()||null,p_na_vitrine:!!FM.vit,p_cartao:!!FM.car};
 const e=$('#vt-err');if(e)e.textContent='';
 for(const [campo,ok] of [['nome',corpo.p_nome.length>=2],['negocio',corpo.p_negocio.length>=2],['cidade',corpo.p_cidade.length>=2],['estado',!!corpo.p_estado],['whatsapp',corpo.p_whatsapp.replace(/\D/g,'').length>=10]]){
  if(!ok){marcarErro(campo,MSG[campo]);return}
 }
 if(corpo.p_na_vitrine||corpo.p_cartao){
  const ig=(corpo.p_instagram||'').replace(/^@/,'');
  if(!ig){marcarErro('instagram',FALTA.instagram);return}
  if(!/^[A-Za-z0-9._]{1,30}$/.test(ig)){marcarErro('instagram',MSG.instagram);return}
  if(((corpo.p_bio||'').match(/[\p{L}\p{N}]/gu)||[]).length<10){marcarErro('bio',FALTA.bio);return}
 }
 if(!corpo.p_areas.length){marcarErro('areas',MSG.areas);return}
 btn.disabled=true;const txt=btn.textContent;btn.textContent='Salvando…';
 try{
  const r=await rpc('vitrine_salvar',corpo);
  if(!r||!r.ok){btn.disabled=false;btn.textContent=txt;const motivo=r&&r.motivo==='link'?'Sem link, e-mail nem telefone nesse campo.':(r&&r.motivo==='falta'&&FALTA[r.erro])||MSG[r&&r.erro]||'Confira os dados.';marcarErro(r&&r.erro,motivo);return}
  const {ok,...resto}=r;void ok;
  M=resto;dono=uidAtual();quando=0;Object.keys(memo).forEach(k=>delete memo[k]);
  App().closeSheet();App().som('save');
  App().toast(M.na_vitrine?'Você está na Vitrine ✓':'Cartão salvo ✓');
  carregar(true);
 }catch(err){btn.disabled=false;btn.textContent=txt;if(e)e.textContent=err&&err.offline?'Sem internet. Tente de novo.':'Não consegui salvar agora. Tente de novo.'}
}
async function apagar(btn){
 try{
  await rpc('vitrine_apagar');
  M={existe:false,prefill:(M&&M.prefill)||{}};quando=0;Object.keys(memo).forEach(k=>delete memo[k]);
  App().closeSheet();App().toast('Você saiu da Vitrine e seus dados foram apagados ✓');carregar(true);
 }catch(e){App().toast('Sem internet. Tente de novo.')}
 void btn;
}
async function compartilhar(){
 const c=M&&M.cartao_chave;if(!CHAVE_OK(c))return;
 const url=cartaoURL(c),neg=(M&&M.negocio)||'';
 if(navigator.share){try{await navigator.share({title:neg||'Meu cartão',text:neg?'Conheça o cartão de '+neg+' 💖':'Meu cartão da Vitrine 💖',url});return}catch(e){if(e&&e.name==='AbortError')return}}
 const ok=await App().copiar(url);
 App().toast(ok?'Link do cartão copiado ✓':'Não consegui copiar. O link é: '+url);
}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-vt]');if(!el||el.disabled)return;
 const k=el.dataset.vt;
 switch(k){
  case 'ver':App().som('tap');abrirPerfil(el.dataset.slug);break;
  case 'chamar':chamar(el.dataset.slug,el);break;
  case 'form':App().som('tap');folhaForm();break;
  case 'uf':App().som('tap');trocarFiltro({uf:el.dataset.v||''});break;
  case 'area':App().som('tap');trocarFiltro({area:el.dataset.v||''});break;
  case 'limpar':trocarFiltro({uf:'',area:''});break;
  case 'mais':mostrar+=POR_PAGINA;repintar();break;
  case 'atualizar':App().som('tap');quando=0;Object.keys(memo).forEach(x=>delete memo[x]);carregar(true);break;
  case 'denunciar':folhaDenuncia(el.dataset.slug);break;
  case 'enviar-denuncia':denunciar(el.dataset.slug,el.dataset.m,el);break;
  case 'area-f':{const a=el.dataset.a;if(!FM)break;if(FM.areas.has(a))FM.areas.delete(a);else FM.areas.add(a);el.classList.toggle('on',FM.areas.has(a));el.setAttribute('aria-pressed',String(FM.areas.has(a)));App().som('tap');break}
  case 'sw':{if(!FM)break;const kk=el.dataset.k;FM[kk]=!FM[kk];el.classList.toggle('on',FM[kk]);el.setAttribute('aria-pressed',String(FM[kk]));App().som('tap');break}
  case 'salvar':salvar(el);break;
  case 'apagar':App().armar(el,'Toque de novo: apaga seu cartão',()=>apagar(el));break;
  case 'compartilhar':compartilhar();break;
  case 'falar-suporte':{const z=MK.areas.ZAP_DEV;App().openWA(App().waURL(z,'Oi! Meu perfil da Vitrine do Painel da Beleza foi escondido e queria entender 💬'));break}
 }
});
document.addEventListener('input',e=>{
 if(e.target&&e.target.id==='vt-bio'){const c=$('#vt-cont');if(c)c.textContent=String(e.target.value.length)}
});

/* ---------- ponte com o app ---------- */
function sair(){desmontar();try{if(dono)localStorage.removeItem(chave(dono))}catch(e){}M=null;D=null;dono='';quando=0;tentou=0;filtro={uf:'',area:''};filtroD={uf:'',area:''};falhou=false;carregando=false;mostrar=POR_PAGINA;Object.keys(memo).forEach(k=>delete memo[k])}
window.Vitrine={render,depois,sair,carregar:()=>carregar(true),meu:()=>M};
})();
