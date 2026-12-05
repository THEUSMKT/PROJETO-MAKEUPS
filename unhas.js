/* unhas.js — o que só o sisteminha de unhas tem: esmaltes da maleta, cor e formato de cada cliente,
   cartão fidelidade digital (VIP) e tabela de preços em imagem (VIP). */
(()=>{'use strict';
const MK=window.MK,{esc,brl,pad,parsePrice,first,uuid}=MK.u;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const App=()=>MK.app;
const meu=()=>App().area()==='unhas';
const FORMATOS=['Quadrada','Redonda','Oval','Amendoada','Bailarina','Stiletto'];
const TIPOS=['Esmalte','Gel','Esmalte em gel','Base/Top','Decoração','Outro'];
const DE_PINTAR=['Esmalte','Gel','Esmalte em gel'];
const SITUACOES=[['ok','Tem'],['acabando','Acabando'],['acabou','Acabou']];
const eVip=()=>!!(window.Vip&&Vip.ativo('unhas'));
const temVip=()=>!!(window.Vip&&Vip.disponivel);
const chips=(grupo,lista,sel)=>`<div class="chips" data-grupo="${grupo}">${lista.map(v=>`<button type="button" class="chip${sel===v?' on':''}" data-un="chip" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>`;
const hex=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'';
const bolinha=c=>`<i class="cor-bola${hex(c)?'':' sem'}"${hex(c)?` style="background:${c}"`:''}></i>`;
const val=id=>{const e=$('#'+id);return e?e.value.trim():''};

/* ---------- atendimento: formato, cor e decoração ---------- */
const resumo=d=>[d.formato,d.cor,d.decor,d.obs].filter(Boolean).join(' · ');
function formAppt(a){
 const d=(a&&a.detalhes)||{},cores=App().produtos().filter(p=>DE_PINTAR.includes(p.tipo));
 return`<label>Formato</label>${chips('formato',FORMATOS,d.formato)}
  <label for="f-cor">Cor / esmalte</label><input id="f-cor" list="l-cores" maxlength="80" value="${esc(d.cor||'')}" placeholder="Ex.: Vermelho Rubi" autocomplete="off">
  <datalist id="l-cores">${cores.map(p=>`<option value="${esc(p.nome+(p.marca?' '+p.marca:''))}">`).join('')}</datalist>
  <label for="f-decor">Decoração</label><input id="f-decor" maxlength="120" value="${esc(d.decor||'')}" placeholder="Ex.: francesinha, pedraria no anelar">
  <label for="f-obs">Anotações da unha</label><textarea id="f-obs" maxlength="600" placeholder="Ex.: unha fraca, usar fortalecedor">${esc(d.obs||(a&&!d.formato&&!d.cor&&!d.decor?a.recipe||'':''))}</textarea>
  <div class="chips"><button type="button" class="chip" data-un="repetir">Repetir o último dela</button></div>`;
}
function lerAppt(){
 const F=App().form(),det={...(F.det||{}),cor:val('f-cor'),decor:val('f-decor'),obs:val('f-obs')};
 Object.keys(det).forEach(k=>{if(!det[k])delete det[k]});
 return{detalhes:det,recipe:resumo(det)||null};
}
function repetir(){
 const A=App(),F=A.form(),c=A.acharCliente($('#f-client').value,$('#f-phone').value),u=c&&A.ultimoComReceita(c.id);
 if(!u){A.toast('Ainda não tem nada anotado dela.');return}
 const d=u.detalhes||{};
 F.det={...(F.det||{}),formato:d.formato||''};
 $$('[data-grupo="formato"] .chip').forEach(b=>b.classList.toggle('on',b.dataset.v===d.formato));
 $('#f-cor').value=d.cor||'';$('#f-decor').value=d.decor||'';$('#f-obs').value=d.obs||(d.formato||d.cor||d.decor?'':u.recipe||'');
 A.toast('Copiei o de '+A.diaCurto(A.inicio(u))+' ✓');
}
const badges=a=>{const c=a.detalhes&&a.detalhes.cor;return c&&App().mod('receita')?`<span class="badge">🎨 ${esc(c.slice(0,28))}</span>`:''};
const botoesAppt=a=>a.client_id&&temVip()?`<div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-un="cartao" data-cid="${esc(a.client_id)}">🎟️ Cartão fidelidade</button></div>`:'';

/* ---------- cartão fidelidade ---------- */
const metaF=()=>Math.min(30,Math.max(2,parseInt(App().cfg().fid_meta)||10));
const premio=()=>String(App().cfg().fid_premio||'1 manicure grátis');
const carimbos=c=>{
 const usados=+(c.ficha&&c.ficha.fid_usados)||0;
 return Math.max(0,App().atendimentos().filter(a=>a.client_id===c.id&&a.status==='concluido').length-usados);
};
const completos=()=>App().clientes().filter(c=>carimbos(c)>=metaF());
const seloCliente=c=>{if(!eVip())return'';const n=carimbos(c),m=metaF();return n?` <span class="badge ${n>=m?'ok':'acc'}">★ ${Math.min(n,m)}/${m}</span>`:''};
function clienteExtra(c){
 if(!temVip())return'';
 if(!eVip())return`<button type="button" class="vip-item" data-un="cartao" data-cid="${esc(c.id)}"><i>🎟️</i><span><b>Cartão fidelidade digital</b><small>Conta os carimbos dela sozinho</small></span><em>🔒</em></button>`;
 const n=carimbos(c),m=metaF();
 return`<button type="button" class="vip-item" data-un="cartao" data-cid="${esc(c.id)}"><i>🎟️</i><span><b>Cartão fidelidade: ${Math.min(n,m)} de ${m}</b><small>${n>=m?'Prêmio liberado: '+esc(premio()):'Faltam '+(m-n)+' pra ganhar '+esc(premio())}</small></span><em>›</em></button>`;
}

/* ---------- ficha da cliente ---------- */
function formCliente(c){
 const f=(c&&c.ficha)||{};
 return`<label>Formato preferido</label>${chips('cli-formato',FORMATOS,f.formato)}
  <label for="c-cores">Cores favoritas</label><input id="c-cores" maxlength="140" value="${esc(f.cores||'')}" placeholder="Ex.: nude, vermelho, glitter">
  <label for="c-all">Alergias e sensibilidades</label><input id="c-all" value="${esc(c?c.allergies||'':'')}" placeholder="Ex.: acrílico, unha encravada">
  <label for="c-dias">Chamar pra manutenção após (dias)</label><input id="c-dias" type="number" inputmode="numeric" min="5" max="120" value="${esc(f.retorno_dias||'')}" placeholder="Padrão: ${esc(App().cfg().retorno_dias)}">`;
}
function lerCliente(){
 const F=App().form(),f={...(F.ficha||{}),cores:val('c-cores')},d=parseInt(val('c-dias'));
 if(d)f.retorno_dias=Math.min(120,Math.max(5,d));else delete f.retorno_dias;
 if(!f.cores)delete f.cores;if(!f.formato)delete f.formato;
 return{ficha:f};
}

/* ---------- avisos da tela Hoje ---------- */
function atencao(){
 const out=[],A=App();
 if(eVip())completos().slice(0,3).forEach(c=>out.push(`<div class="card cli"><div><div class="nm" style="font-weight:650">🎁 ${esc(c.name)}</div><div class="sub">Completou o cartão fidelidade</div></div><button type="button" class="btn sm" data-un="cartao" data-cid="${esc(c.id)}">Avisar</button></div>`));
 const falta=A.produtos().filter(p=>p.situacao!=='ok');
 if(falta.length)out.push(`<div class="card cli" data-act="tab" data-tab="studio"><div><div class="nm" style="font-weight:650">🧴 ${falta.length===1?'1 item pra repor':falta.length+' itens pra repor'}</div><div class="sub">${esc(falta.slice(0,3).map(p=>p.nome).join(', '))}${falta.length>3?'…':''}</div></div><button type="button" class="btn sm" data-act="tab" data-tab="studio">Ver</button></div>`);
 return out;
}
/* Números: o que mais saiu no mês */
function numeros(doMes){
 const m=new Map();doMes.forEach(a=>{const c=a.detalhes&&a.detalhes.cor;if(c){const k=c.trim().toLowerCase(),x=m.get(k)||{n:0,nome:c.trim()};x.n++;m.set(k,x)}});
 const top=[...m.values()].sort((a,b)=>b.n-a.n).slice(0,3);
 return top.length?`<h3 class="sec">Cores mais pedidas no mês</h3><div class="card">${top.map(x=>`<div style="display:flex;justify-content:space-between;padding:5px 0"><span>💅 ${esc(x.nome)}</span><b>${x.n}×</b></div>`).join('')}</div>`:'';
}

/* ---------- aba Esmaltes ---------- */
let busca='';
const ordenar=l=>l.sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
function render(){
 const todos=App().produtos(),q=busca.trim().toLowerCase();
 const lista=ordenar(todos.filter(p=>!q||[p.nome,p.marca,p.tipo].join(' ').toLowerCase().includes(q)));
 let h=temVip()?`<div class="actions atalhos"><button type="button" class="btn ghost" data-vip="fidelidade">🎟️ Cartão fidelidade${eVip()?'':' 🔒'}</button><button type="button" class="btn ghost" data-vip="tabela">🏷️ Tabela de preços${eVip()?'':' 🔒'}</button></div>`:'';
 if(!todos.length)h+=`<div class="card empty"><div>Anote seus esmaltes e géis e saiba o que tem na maleta e o que precisa comprar. 💅</div>${App().semAcesso()?'':'<button type="button" class="btn" data-un="novo">Adicionar o primeiro</button>'}</div>`;
 else{
  const repor=todos.filter(p=>p.situacao!=='ok');
  h+=`<input id="q-prod" class="search" type="search" placeholder="Buscar esmalte, marca ou tipo" value="${esc(busca)}" aria-label="Buscar">`;
  if(repor.length)h+=`<div class="actions" style="margin-bottom:6px"><button type="button" class="btn ghost" data-un="compras">🛒 Mandar lista de compras (${repor.length})</button></div>`;
  for(const [sit,titulo] of [['acabou','Acabou'],['acabando','Acabando'],['ok','Na maleta']]){
   const g=lista.filter(p=>(p.situacao||'ok')===sit);if(!g.length)continue;
   h+=`<h3 class="sec">${titulo} · ${g.length}</h3>`+g.map(p=>`<div class="card prod" data-un="editar" data-id="${esc(p.id)}">${bolinha(p.cor)}<div class="prod-m"><b>${esc(p.nome)}</b><small>${esc([p.marca,p.tipo].filter(Boolean).join(' · '))}</small></div><button type="button" class="badge ${sit==='acabou'?'bad':sit==='acabando'?'warn':'ok'}" data-un="girar" data-id="${esc(p.id)}" aria-label="Mudar situação de ${esc(p.nome)}">${SITUACOES.find(s=>s[0]===sit)[1]}</button></div>`).join('');
  }
  if(!lista.length)h+='<div class="hint">Nada com esse nome.</div>';
  else h+='<div class="hint">Toque na etiqueta pra marcar o que está acabando.</div>';
 }
 return h;
}
function listaDeCompras(){
 const l=ordenar(App().produtos().filter(p=>p.situacao!=='ok'));if(!l.length)return;
 const t='🛒 Lista de compras\n'+l.map(p=>`• ${p.nome}${p.marca?' ('+p.marca+')':''}${p.situacao==='acabou'?' — acabou':' — acabando'}`).join('\n');
 if(navigator.share){navigator.share({text:t}).catch(()=>{});return}
 App().openWA('https://wa.me/?text='+encodeURIComponent(t));
}

/* ---------- editar um esmalte ---------- */
let editando=null;
function editor(id){
 const p=id?App().produtos().find(x=>x.id===id):null;if(id&&!p)return;
 if(!p&&App().barrado())return;
 editando={id:p?p.id:null,tipo:p?p.tipo:'Esmalte',situacao:p?p.situacao:'ok',cor:p?hex(p.cor):''};
 App().openSheet(`<div id="un"><h2>${p?'Editar item':'Novo item'}</h2>
  <label for="p-nome">Nome ou cor</label><input id="p-nome" maxlength="120" value="${esc(p?p.nome:'')}" placeholder="Ex.: Vermelho Rubi">
  <label for="p-marca">Marca</label><input id="p-marca" maxlength="80" value="${esc(p?p.marca||'':'')}" placeholder="Opcional">
  <label>Tipo</label>${chips('p-tipo',TIPOS,editando.tipo)}
  <label for="p-cor">Cor</label><div class="cor-linha"><input id="p-cor" type="color" value="${editando.cor||'#d6336c'}"><button type="button" class="chip${editando.cor?'':' on'}" data-un="sem-cor">Sem cor</button></div>
  <label>Situação</label><div class="chips" data-grupo="p-sit">${SITUACOES.map(([v,n])=>`<button type="button" class="chip${editando.situacao===v?' on':''}" data-un="chip" data-v="${v}">${n}</button>`).join('')}</div>
  <div class="actions"><button type="button" class="btn" data-un="salvar-item">Salvar</button></div>
  ${p?'<div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-un="apagar-item">Apagar</button></div>':''}</div>`);
}
async function salvarItem(){
 if(App().barrado())return;
 const nome=val('p-nome');
 if(!nome){const e=$('#p-nome');e.classList.add('bad');setTimeout(()=>e.classList.remove('bad'),600);return}
 const A=App(),old=editando.id?A.produtos().find(x=>x.id===editando.id):null;
 const row={id:editando.id||uuid(),area:'unhas',nome,marca:val('p-marca')||null,tipo:editando.tipo||null,cor:editando.cor||null,situacao:editando.situacao,demo:old?old.demo:false};
 const ok=await A.mut(()=>{const l=A.produtos(),i=l.findIndex(x=>x.id===row.id);if(i>=0)l[i]={...l[i],...row};else l.push({...row,preco:0,tamanho:0})},
  ()=>old?MK.db.upd('produtos',row.id,row):MK.db.ins('produtos',row));
 if(ok===false)return;
 A.closeSheet();A.som('save');A.toast('Salvo ✓');
}
async function apagarItem(el){
 const A=App(),id=editando.id;
 A.armar(el,'Toque de novo pra apagar',async()=>{
  const ok=await A.mut(()=>{A.setLista('PR',A.produtos().filter(x=>x.id!==id))},()=>MK.db.del('produtos',id));
  if(ok!==false){A.closeSheet();A.toast('Apagado')}
 });
}
async function girar(id){
 const A=App(),p=A.produtos().find(x=>x.id===id);if(!p||A.barrado())return;
 const prox={ok:'acabando',acabando:'acabou',acabou:'ok'}[p.situacao||'ok'];
 A.som('tap');
 await A.mut(()=>{const x=A.produtos().find(y=>y.id===id);if(x)x.situacao=prox},()=>MK.db.upd('produtos',id,{situacao:prox}));
}

/* ---------- imagens (cartão e tabela) ---------- */
const OURO='#f6d29b',SERIF='Georgia, "Times New Roman", serif',SANS='system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
function tela(alto){
 const p=App().perfil(),cor=p.brand_color||'#ff1f8f',W=1080;
 const c=document.createElement('canvas');c.width=W;c.height=alto;const g=c.getContext('2d');
 g.fillStyle='#14030d';g.fillRect(0,0,W,alto);
 const fx=g.createLinearGradient(0,0,W,alto);fx.addColorStop(0,cor);fx.addColorStop(.48,'#14030d');fx.addColorStop(1,'#14030d');
 g.globalAlpha=.75;g.fillStyle=fx;g.fillRect(0,0,W,alto);g.globalAlpha=1;
 g.strokeStyle=OURO;g.lineWidth=3;g.strokeRect(40,40,W-80,alto-80);g.lineWidth=1;g.strokeRect(54,54,W-108,alto-108);
 return{c,g,cor,W,studio:p.brand_name||'Meu studio'};
}
const texto=(g,t,x,y,fonte,tinta,alinha='center')=>{g.font=fonte;g.fillStyle=tinta;g.textAlign=alinha;g.fillText(t,x,y)};
function paragrafo(g,t,x,y,fonte,tinta,max,passo){g.font=fonte;for(const l of Vip.quebrar(g,t,max)){texto(g,l,x,y,fonte,tinta);y+=passo}return y}

function pintarCartao(cli,n,m){
 const linhas=Math.ceil(m/5),{c,g,cor,W,studio}=tela(Math.max(1350,860+linhas*180));
 let y=paragrafo(g,studio,W/2,170,'700 66px '+SERIF,'#fff',880,76);
 texto(g,'✦  C A R T Ã O   F I D E L I D A D E  ✦',W/2,y+10,'600 28px '+SANS,OURO);y+=100;
 y=paragrafo(g,cli,W/2,y,'italic 52px '+SERIF,'#fff',880,62)+70;
 const cheios=Math.min(n,m);
 for(let i=0;i<m;i++){
  const noLinha=Math.min(5,m-Math.floor(i/5)*5),x=W/2+(i%5-(noLinha-1)/2)*172,cy=y+Math.floor(i/5)*180;
  g.beginPath();g.arc(x,cy,70,0,Math.PI*2);
  if(i<cheios){g.fillStyle=cor;g.fill();g.strokeStyle=OURO;g.lineWidth=5;g.stroke();texto(g,'💅',x,cy+22,'62px '+SANS,'#fff')}
  else{g.fillStyle='rgba(255,255,255,.06)';g.fill();g.strokeStyle='rgba(246,210,155,.55)';g.lineWidth=3;g.stroke();texto(g,String(i+1),x,cy+14,'600 40px '+SANS,'rgba(255,255,255,.45)')}
 }
 y+=(linhas-1)*180+170;
 texto(g,n>=m?'🎁 Prêmio liberado!':`Faltam ${m-n} pra ganhar`,W/2,y,'700 50px '+SERIF,OURO);
 y=paragrafo(g,premio(),W/2,y+72,'46px '+SANS,'#fff',860,58);
 texto(g,'Com carinho 💗',W/2,c.height-110,'italic 38px '+SERIF,'#fff');
 return c;
}
let figura=null,figuraNome='';
function mostrar(c,nome){
 figura=null;figuraNome=nome;
 const img=$('#un-previa');if(img)img.src=c.toDataURL('image/png');
 c.toBlob(b=>{figura=b},'image/png');
}
const botoesImagem=`<img id="un-previa" class="previa" alt="Prévia da imagem"><div class="actions"><button type="button" class="btn" data-un="enviar">Compartilhar imagem</button><button type="button" class="btn ghost" data-un="baixar">Baixar</button></div>`;

function cartao(cid){
 if(!Vip.exigir('Cartão fidelidade digital'))return;
 const A=App(),c=A.cliente(cid);if(!c)return;
 const n=carimbos(c),m=metaF();
 A.openSheet(`<div id="un"><h2>Cartão de ${esc(first(c.name))} 🎟️</h2>
  <div class="hint">${n>=m?'Ela completou! Entregue o prêmio e comece um cartão novo.':`${n} de ${m} carimbos. Cada atendimento concluído vale 1.`}</div>
  ${botoesImagem}
  <div class="actions" style="margin-top:8px"><button type="button" class="btn zap" data-un="avisar" data-cid="${esc(c.id)}">Chamar ela no WhatsApp</button></div>
  ${n>=m?`<div class="actions" style="margin-top:8px"><button type="button" class="btn ok" data-un="resgatar" data-cid="${esc(c.id)}">Entreguei o prêmio ✓</button></div>`:''}
  <div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-vip="fidelidade">Ajustar o cartão</button></div></div>`);
 mostrar(pintarCartao(c.name,n,m),'cartao-fidelidade.png');
}
function avisar(cid){
 const A=App(),c=A.cliente(cid);if(!c)return;
 const n=carimbos(c),m=metaF();
 A.openWA(A.waURL(c.phone,n>=m?`Oi, ${first(c.name)}! Aqui é ${A.marca()} 💅 Você completou o cartão fidelidade e ganhou: ${premio()}! Bora marcar?`
  :`Oi, ${first(c.name)}! Aqui é ${A.marca()} 💅 Seu cartão fidelidade está com ${n} de ${m}. Faltam só ${m-n} pra ganhar ${premio()} 💗`));
}
async function resgatar(el,cid){
 const A=App();
 A.armar(el,'Toque de novo: zerar o cartão',async()=>{
  const c=A.cliente(cid);if(!c||A.barrado())return;
  const ficha={...(c.ficha||{}),fid_usados:(+(c.ficha&&c.ficha.fid_usados)||0)+metaF()};
  const ok=await A.mut(()=>{c.ficha=ficha},()=>MK.db.upd('clients',c.id,{ficha}));
  if(ok!==false){A.som('done');window.Nuvi&&Nuvi.confete(30);cartao(cid)}
 });
}
function fidelidade(){
 if(!Vip.exigir('Cartão fidelidade digital'))return;
 const A=App(),m=metaF();
 const l=A.clientes().map(c=>({c,n:carimbos(c)})).filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,20);
 A.openSheet(`<div id="un"><h2>Cartão fidelidade 🎟️</h2>
  <div class="hint">Cada atendimento concluído vira um carimbo, sozinho.</div>
  <div class="row2"><div><label for="fd-meta">Carimbos pra ganhar</label><input id="fd-meta" type="number" inputmode="numeric" min="2" max="30" value="${m}"></div><div><label for="fd-premio">Prêmio</label><input id="fd-premio" maxlength="60" value="${esc(premio())}"></div></div>
  <div class="actions"><button type="button" class="btn" data-un="salvar-fid">Salvar o cartão</button></div>
  <div class="sec2">Carimbos das clientes</div>
  ${l.length?l.map(({c,n})=>`<button type="button" class="vip-item" data-un="cartao" data-cid="${esc(c.id)}"><i>${n>=m?'🎁':'🎟️'}</i><span><b>${esc(c.name)}</b><small>${Math.min(n,m)} de ${m}</small></span><em>›</em></button>`).join(''):'<div class="hint">Os carimbos aparecem quando você marcar atendimentos como concluídos.</div>'}</div>`);
}
async function salvarFid(){
 const A=App(),fid_meta=Math.min(30,Math.max(2,parseInt(val('fd-meta'))||10)),fid_premio=val('fd-premio')||'1 manicure grátis';
 if(await A.salvarCfg({fid_meta,fid_premio})){A.som('save');A.toast('Cartão salvo ✓');fidelidade()}
}

/* ---------- tabela de preços ---------- */
const SUGESTAO=['Manicure','Pedicure','Mão e pé','Esmaltação em gel','Alongamento','Manutenção','Remoção'];
const linhaPreco=(n='',p='')=>`<div class="o-item t-item"><input class="t-n" maxlength="40" placeholder="Serviço" value="${esc(n)}" aria-label="Serviço"><input class="t-p" inputmode="decimal" placeholder="R$" value="${esc(p)}" aria-label="Preço"><button type="button" class="x" data-un="tirar" aria-label="Tirar">×</button></div>`;
let timer=null;
function lerTabela(){
 return{titulo:val('t-titulo')||'Tabela de preços',obs:val('t-obs'),
  itens:$$('.t-item').map(l=>({n:$('.t-n',l).value.trim(),p:parsePrice($('.t-p',l).value)})).filter(i=>i.n)};
}
function pintarTabela(d){
 const comPreco=d.itens.filter(i=>i.p>0),itens=comPreco.length?comPreco:d.itens;
 const {c,g,W,studio}=tela(Math.max(1350,620+itens.length*104+(d.obs?130:0)));
 let y=paragrafo(g,studio,W/2,170,'700 66px '+SERIF,'#fff',880,76);
 y=paragrafo(g,d.titulo,W/2,y+14,'italic 46px '+SERIF,OURO,880,56)+80;
 y+=Math.max(0,(c.height-y-(itens.length*104)-(d.obs?130:0)-200)/2);
 for(const i of itens){
  const valor=i.p?brl(i.p):'';g.font='600 42px '+SANS;const lv=g.measureText(valor).width;
  let nome=i.n;g.font='42px '+SANS;while(g.measureText(nome).width>W-250-lv&&nome.length>4)nome=nome.slice(0,-2)+'…';
  texto(g,nome,110,y,'42px '+SANS,'#fff','left');texto(g,valor,W-110,y,'700 42px '+SANS,OURO,'right');
  g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=2;g.beginPath();g.moveTo(110,y+34);g.lineTo(W-110,y+34);g.stroke();y+=104;
 }
 if(d.obs)paragrafo(g,d.obs,W/2,y+30,'34px '+SANS,'rgba(255,255,255,.86)',860,46);
 texto(g,'Agende o seu horário 💅',W/2,c.height-110,'italic 38px '+SERIF,'#fff');
 return c;
}
function redesenhar(){
 clearTimeout(timer);figura=null;
 timer=setTimeout(()=>{if($('#t-titulo'))mostrar(pintarTabela(lerTabela()),'tabela-de-precos.png')},220);
}
function tabela(){
 if(!Vip.exigir('Tabela de preços em imagem'))return;
 const A=App(),t=A.cfg().tabela||{},itens=(t.itens&&t.itens.length)?t.itens:SUGESTAO.map(n=>({n,p:0}));
 A.openSheet(`<div id="un"><h2>Tabela de preços 🏷️</h2>
  <label for="t-titulo">Título</label><input id="t-titulo" maxlength="40" value="${esc(t.titulo||'Tabela de preços')}">
  <label>Serviços e preços</label><div id="t-itens">${itens.map(i=>linhaPreco(i.n,i.p?String(i.p).replace('.',','):'')).join('')}</div>
  <button type="button" class="chip" data-un="mais">+ outro serviço</button>
  <div class="hint">Na imagem só aparecem os que têm preço.</div>
  <label for="t-obs">Recado no rodapé</label><input id="t-obs" maxlength="100" value="${esc(t.obs||'')}" placeholder="Ex.: sinal de 30% pra reservar">
  <div class="actions"><button type="button" class="btn ghost" data-un="salvar-tabela">Salvar</button></div>
  ${botoesImagem}</div>`);
 redesenhar();
}
const guardarTabela=()=>App().salvarCfg({tabela:lerTabela()});

/* ---------- dados de exemplo ---------- */
function exemplo({at,mkC,ap,mkP,bd}){
 const c=[mkC('Ana Paula Ribeiro','55199990011',{ficha:{formato:'Amendoada',cores:'nude e vermelho'}}),mkC('Bruna Siqueira','55199990012',{birthday:bd,ficha:{formato:'Quadrada'}}),mkC('Carla Mendes','55199990013',{allergies:'acrílico',ficha:{formato:'Bailarina'}}),mkC('Daniela Souza','55199990014'),mkC('Elisa Ramos','55199990015')];
 const det=(formato,cor,decor)=>({detalhes:{formato,cor,...(decor?{decor}:{})},recipe:[formato,cor,decor].filter(Boolean).join(' · ')});
 const feito={status:'concluido',paid:true};
 const a=[
  ap(c[0],0,14,0,'manutencao',90,110,{...det('Amendoada','Nude Rosé','francesinha'),location:'Studio',reminded_at:new Date().toISOString()}),
  ap(c[3],0,17,0,'maos_pes',90,75,{location:'Studio'}),
  ap(c[1],1,10,0,'esmaltacao_gel',60,70,{status:'pendente',deposit:20}),
  ap(c[4],3,15,30,'alongamento',150,180,{deposit:60,deposit_paid:true,notes:'Primeira vez com alongamento'}),
  ap(c[2],-19,9,0,'alongamento',150,170,{...feito,...det('Bailarina','Vermelho Rubi','pedraria no anelar')}),
  ap(c[1],-34,11,0,'manicure',45,40,{...feito,...det('Quadrada','Branco Renda')}),
  ap(c[4],-6,16,0,'pedicure',45,45,{status:'concluido',paid:false})
 ];
 for(let i=1;i<=7;i++)a.push(ap(c[0],-20*i,14,0,i%3?'manutencao':'manicure',i%3?90:45,i%3?110:40,{...feito,...det('Amendoada',i%2?'Nude Rosé':'Vermelho Rubi')}));
 const p=[
  mkP('Vermelho Rubi',{tipo:'Esmalte',cor:'#b3062f'}),mkP('Nude Rosé',{tipo:'Esmalte em gel',cor:'#d89c8c',situacao:'acabando'}),
  mkP('Branco Renda',{tipo:'Esmalte',cor:'#f3ece4'}),mkP('Top coat brilho',{tipo:'Base/Top',situacao:'acabou'}),
  mkP('Gel construtor rosa',{tipo:'Gel',cor:'#efc3cd'}),mkP('Pedrarias douradas',{tipo:'Decoração',cor:'#d8b25c'})
 ];
 return{clientes:c,atendimentos:a,produtos:p};
}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-un]');if(!el||el.disabled||!meu())return;
 const k=el.dataset.un,A=App(),F=A.form();
 switch(k){
  case'chip':{
   const g=el.closest('[data-grupo]').dataset.grupo,v=el.dataset.v,estava=el.classList.contains('on'),opcional=g==='formato'||g==='cli-formato';
   $$('.chip',el.parentNode).forEach(b=>b.classList.remove('on'));
   if(!(estava&&opcional))el.classList.add('on');
   const novo=el.classList.contains('on')?v:'';
   if(g==='formato'&&F)F.det={...(F.det||{}),formato:novo};
   else if(g==='cli-formato'&&F)F.ficha={...(F.ficha||{}),formato:novo};
   else if(g==='p-tipo'&&editando)editando.tipo=v;
   else if(g==='p-sit'&&editando)editando.situacao=v;
   A.som('tap');break;
  }
  case'repetir':repetir();break;
  case'novo':editor(null);break;
  case'editar':editor(el.dataset.id);break;
  case'girar':e.stopPropagation();girar(el.dataset.id);break;
  case'compras':listaDeCompras();break;
  case'sem-cor':editando.cor='';el.classList.add('on');break;
  case'salvar-item':salvarItem();break;
  case'apagar-item':apagarItem(el);break;
  case'cartao':A.som('tap');cartao(el.dataset.cid);break;
  case'avisar':avisar(el.dataset.cid);break;
  case'resgatar':resgatar(el,el.dataset.cid);break;
  case'salvar-fid':salvarFid();break;
  case'mais':if($$('.t-item').length<14){$('#t-itens').insertAdjacentHTML('beforeend',linhaPreco());redesenhar()}break;
  case'tirar':if($$('.t-item').length>1){el.closest('.t-item').remove();redesenhar()}break;
  case'salvar-tabela':guardarTabela().then(ok=>{if(ok){A.som('save');A.toast('Tabela salva ✓')}});break;
  case'enviar':case'baixar':Vip.mandarImagem(figura,figuraNome,k==='enviar');if($('#t-titulo'))guardarTabela();break;
 }
});
document.addEventListener('input',e=>{
 if(!meu())return;
 const t=e.target;
 if(t.id==='q-prod'){busca=t.value;App().rota()}
 else if(t.id==='p-cor'&&editando){editando.cor=t.value;const b=$('[data-un="sem-cor"]');if(b)b.classList.remove('on')}
 else if(t.closest&&t.closest('#un')&&$('#t-titulo'))redesenhar();
});

MK.extras.unhas={
 formAppt,lerAppt,badges,botoesAppt,formCliente,lerCliente,clienteExtra,seloCliente,atencao,numeros,render,
 fab:()=>editor(null),exemplo,
 vip:{fidelidade:()=>fidelidade(),tabela:()=>tabela()}
};
})();
