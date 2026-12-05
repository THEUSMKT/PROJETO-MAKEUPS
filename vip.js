/* vip.js — convite, Área VIP e as novidades exclusivas: orçamento em imagem, mensagens do seu jeito,
   relatório do mês e temas. Quem decide se a conta é VIP é o banco (função meu_vip). */
(()=>{'use strict';
const MK=window.MK,{esc,brl,pad,parsePrice,MESES,hhmm}=MK.u;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const App=()=>MK.app;
const DIA=86400000;

/* ---------- convite e presente que chegaram pelo link ---------- */
const CHAVE='make-convite',CHAVE_P='make-presente';
const codigoOk=c=>/^[a-z0-9]{6,16}$/.test(c);
(function capturar(){
 try{
  const u=new URL(location.href);let mexeu=false;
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
/* false só quando o banco diz que o presente não vale mais; sem internet, segue com ele */
presente.valido=async()=>{
 const c=presente.ler();if(!c)return false;
 try{if(await MK.http('/rest/v1/rpc/presente_valido',{method:'POST',body:{codigo_presente:c},auth:false})===false){presente.limpar();return false}}catch(e){}
 return true;
};

/* ---------- situação da conta ---------- */
let dados=null,disponivel=false,buscando=null,buscandoDe='',ultima=0;
const uid=()=>{const s=MK.session();return(s&&s.user&&s.user.id)||''};
const chaveCache=()=>'make-vip-'+uid();
const ativo=()=>!!(disponivel&&dados&&dados.vip_ate&&new Date(dados.vip_ate)>new Date());
const ate=()=>{const d=new Date(dados.vip_ate);return d.getDate()+' de '+MESES[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?' de '+d.getFullYear():'')};

function pintarBotao(){
 const b=$('#btn-vip');if(!b)return;
 b.hidden=!disponivel;b.classList.toggle('on',ativo());b.innerHTML=COROA;
}
let assinatura='';
function aplicar(){
 pintarBotao();if(!App().ajustesAbertos())App().aplicarMarca(); // não desfaz a prévia de cor nos Ajustes
 const nova=disponivel+'|'+ativo(),campo=document.activeElement;
 // só redesenha a tela quando algo muda, e nunca por cima de quem está escrevendo as anotações
 if(nova!==assinatura&&!(campo&&campo.id==='wn')){assinatura=nova;App().render()}
}

async function carregar(){
 if(!uid())return;
 const quem=uid();
 if(buscando&&buscandoDe===quem)return buscando;
 buscandoDe=quem;
 let guardado=null;try{guardado=JSON.parse(localStorage.getItem(chaveCache())||'null')}catch(e){}
 if(guardado&&!dados){dados=guardado;disponivel=true;aplicar()}
 const pedido=(async()=>{
  try{
   const r=await MK.http('/rest/v1/rpc/meu_vip',{method:'POST',body:{}});
   if(quem!==uid())return;
   if(!r||!r.codigo){disponivel=false;dados=null;aplicar();return}
   const antes=guardado?Date.parse(guardado.vip_ate)||0:null;
   dados=r;disponivel=true;ultima=Date.now();
   try{localStorage.setItem(chaveCache(),JSON.stringify(r))}catch(e){}
   aplicar();
   if(antes!==null&&ativo()&&Date.parse(r.vip_ate)>antes){App().toast('Você ganhou VIP! 👑');App().som('done');window.Nuvi&&Nuvi.confete(40)}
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
const textoConvite=()=>'Amiga, tô usando o Painel da Make pra organizar agenda, clientes e Pix 💗 Cria a sua conta por esse link: '+linkConvite()+'\n\n(Se pedir código de convite: '+dados.codigo+')';
async function copiar(texto,campo){
 try{await navigator.clipboard.writeText(texto);return true}catch(e){}
 try{campo.focus();campo.select();return document.execCommand('copy')}catch(e){return false}
}

const COROA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8l4 4 4-6 4 6 4-4-1.6 9H5.6z"/><path d="M6 20h12"/></svg>';

/* ---------- Área VIP ---------- */
const DEGRAUS=[[2,1],[5,2],[10,3]]; // [convidadas confirmadas, meses somados]
/* VIP pago: combina no WhatsApp do desenvolvedor e é liberado pelo painel dos sócios */
const ZAP_DEV='5551981947979',PRECO='R$ 19,90';
function pedidoVip(){
 const s=MK.session(),p=App().perfil(),email=(s&&s.user&&s.user.email)||'',nome=String((p&&p.display_name)||'').trim();
 const t=`Oi, Mateus! 👑 Tenho interesse em obter o VIP do Painel da Make (${PRECO} por mês).`+(nome?`\nMeu nome: ${nome}`:'')+(email?`\nMeu e-mail no app: ${email}`:'');
 return'https://wa.me/'+ZAP_DEV+'?text='+encodeURIComponent(t);
}
const NOVIDADES=[
 {k:'orcamento',ic:'🧾',n:'Orçamento em imagem',d:'Um cartão lindo, com a sua marca, pra mandar no WhatsApp'},
 {k:'mensagens',ic:'💬',n:'Mensagens do seu jeito',d:'Escreva a confirmação, o lembrete, o retorno e o parabéns'},
 {k:'relatorio',ic:'📊',n:'Relatório do mês',d:'O que entrou, melhores clientes e planilha pra baixar'},
 {k:'temas',ic:'🎨',n:'Temas VIP',d:'Ouro rosé, preto e ouro, lilás e vinho'}
];
function abrir(travado){
 if(!disponivel){App().toast('A Área VIP ainda não está disponível. Tente mais tarde.');return}
 // confere de novo no banco: uma amiga pode ter confirmado agora há pouco
 if(Date.now()-ultima>15000){const antes=JSON.stringify(dados);carregar().then(()=>{if(disponivel&&App().folhaAberta()&&$('#vip-link')&&JSON.stringify(dados)!==antes)abrir(travado)})}
 const n=dados.confirmadas||0,prox=DEGRAUS.find(d=>d[0]>n),falta=prox?prox[0]-n:0;
 const faltam=falta===1?'Falta 1':'Faltam '+falta;
 const amigas=falta===1?'amiga':'amigas';
 const situacao=ativo()?`<b>Você é VIP 💗</b><div class="sub">Liberado até ${ate()}.</div>`
  :!dados.vip_ate?`<b>Ganhe 1 mês VIP de presente</b><div class="sub">${n?`${faltam} ${amigas} pra liberar.`:'É só 2 amigas criarem a conta pelo seu link.'}</div>`
  :`<b>Seu VIP terminou</b><div class="sub">${prox?`${faltam} ${amigas} pra ganhar mais 1 mês.`:'Você já ganhou todos os meses de convite.'}</div>`;
 App().openSheet(`<div id="vip"><h2>Área VIP 👑</h2>
  ${travado?`<div class="vip-trava">🔒 <b>${esc(travado)}</b> é só pra VIP.${prox?' Convide pelo seu link ou assine e libere!':' Assine e libere!'}</div>`:''}
  <div class="card accent vip-status">${situacao}</div>
  <button type="button" class="btn vip-comprar" data-vip="comprar">👑 ${ativo()?'Quero mais 1 mês':'Quero o VIP agora'} · ${PRECO}</button>
  <div class="hint">${PRECO} por mês. O pagamento e a liberação são combinados pelo WhatsApp.</div>
  <div class="sec2">Seu link de convite</div>
  <input id="vip-link" readonly value="${esc(linkConvite())}">
  <div class="actions" style="margin-top:8px"><button class="btn zap" data-vip="zap">Mandar no WhatsApp</button><button class="btn ghost" data-vip="copiar">Copiar link</button></div>
  <div class="vip-escada">${DEGRAUS.map(([q,m])=>`<div class="${n>=q?'feito':''}"><b>${q}</b><span>${q===1?'amiga':'amigas'}</span><em>${m} ${m===1?'mês':'meses'}</em></div>`).join('')}</div>
  <div class="hint">${n} confirmada${n===1?'':'s'}${dados.pendentes?` · ${dados.pendentes} esperando confirmar o e-mail`:''}. ${prox?`${faltam} pra chegar em ${prox[1]} ${prox[1]===1?'mês':'meses'}.`:'Você chegou no máximo de meses grátis: 3! 🏆'}</div>
  <div class="hint">Vale quando ela cria a conta pelo seu link e confirma o e-mail. Os meses grátis vão somando, até 3 no total.</div>
  <div class="sec2">O que o VIP libera</div>
  ${NOVIDADES.map(v=>`<button type="button" class="vip-item" data-vip="${v.k}"><i>${v.ic}</i><span><b>${v.n}</b><small>${v.d}</small></span><em>${ativo()?'›':'🔒'}</em></button>`).join('')}
 </div>`);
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
 if(!ativo())return null;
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
const tema=()=>{if(!ativo())return null;const p=App().perfil(),id=p&&p.modules&&p.modules.tema;return(id&&TEMAS.find(t=>t.id===id))||null};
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
function usarImagem(compartilhar){
 const d=lerOrcamento();
 if(!d.itens.length){App().toast('Escreva pelo menos um serviço.');return}
 if(!orcBlob){App().toast('Só um instante, ainda estou desenhando…');return}
 const nome='orcamento.png';
 if(compartilhar){
  const f=new File([orcBlob],nome,{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(()=>{});return}
 }
 baixar(orcBlob,nome);if(!(App().isIOS()&&App().isStandalone()))App().toast('Imagem baixada ✓ Agora é só anexar no WhatsApp.');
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

/* ---------- toques ---------- */
const ABRE={abrir:()=>abrir(),mensagens,temas,relatorio:()=>relatorio(0),orcamento:el=>orcamento(el.dataset.id)};
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-vip]');if(!el||el.disabled)return;
 const k=el.dataset.vip,A=App();
 if(ABRE[k]){A.som('tap');ABRE[k](el)}
 else if(k==='zap')A.openWA('https://wa.me/?text='+encodeURIComponent(textoConvite()));
 else if(k==='comprar')A.openWA(pedidoVip());
 else if(k==='copiar'){const ok=await copiar(linkConvite(),$('#vip-link'));A.toast(ok?'Link copiado ✓':'Segure no link pra copiar.')}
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

window.Vip={convite,presente,carregar,sair,ativo,mensagem,tema,abrir,orcamento,relatorio,
 get disponivel(){return disponivel},get dados(){return dados}};
})();
