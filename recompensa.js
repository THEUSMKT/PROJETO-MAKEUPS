/* recompensa.js — comemoração do dinheiro que entra, ronda do dia e imagem do mês.
   Não guarda nada nem fala com o banco: o ui.js entrega os números prontos. */
(()=>{'use strict';
const {brl,esc}=window.MK.u;
const reduz=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FALAS=['Mais um pro pote! 💗','Que orgulho de você ✨','Seu trabalho vale ouro 👑','Isso aí, chefe! 💅'];
const RARA='Fala rara: a Nuvi deu três pulinhos por você 🌈';

/* "faltam 4 atendimentos pra meta" (pelo valor médio do mês) */
function falta(recebido,meta,ticket){
 if(!(meta>0))return'';
 if(recebido>=meta)return'Meta do mês batida! 🏆';
 const resto=meta-recebido;
 if(!(ticket>0))return`Faltam ${brl(resto)} pra meta`;
 const n=Math.ceil(resto/ticket);
 return`${n===1?'Falta cerca de 1 atendimento':'Faltam cerca de '+n+' atendimentos'} pra bater a meta ✨`;
}

let fechaT=0;
function fechar(){clearTimeout(fechaT);const e=document.getElementById('plim');if(e)e.remove()}
function plim({ganho,recebido,antes,meta,ticket,vib,som}){
 fechar();
 const pct=v=>meta>0?Math.min(100,v/meta*100):100;
 const cruzou=meta>0&&[100,75,50,25].find(m=>antes<meta*m/100&&recebido>=meta*m/100);
 const fala=Math.random()<.08?RARA:FALAS[Math.floor(Math.random()*FALAS.length)];
 const el=document.createElement('div');el.id='plim';el.className='plim';el.setAttribute('role','status');
 el.innerHTML=`<div class="plim-caixa">
  <div class="plim-fala">${fala}</div>
  <div class="plim-ganho">+ ${brl(ganho)}</div>
  <div class="plim-pote" aria-hidden="true"><i style="height:${pct(antes)}%"></i></div>
  <div class="plim-total">${brl(recebido)} <span>recebidos no mês</span></div>
  ${cruzou?`<div class="plim-marco">${cruzou===100?'🏆 Meta do mês batida!':'🎯 Você passou de '+cruzou+'% da meta!'}</div>`:''}
  <div class="plim-falta">${meta>0?falta(recebido,meta,ticket):'Defina uma meta em Ajustes pra encher o pote'}</div>
  <button type="button" class="btn">Continuar</button></div>`;
 el.addEventListener('click',e=>{if(e.target===el||e.target.closest('button'))fechar()});
 document.body.appendChild(el);
 if(som)som();if(vib)vib([20,40,20,40,60]);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const i=el.querySelector('.plim-pote i');if(i)i.style.height=pct(recebido)+'%'}));
 if(!reduz){
  for(let n=0;n<18;n++){const m=document.createElement('b');m.className='plim-moeda';m.style.left=(4+Math.random()*90)+'%';m.style.animationDelay=(n*60)+'ms';el.appendChild(m)}
  if(cruzou&&window.Nuvi&&Nuvi.confete)Nuvi.confete(cruzou===100?140:70);
 }
 fechaT=setTimeout(fechar,7000);
}

/* ronda: uma mensagem por vez, até zerar */
let R=null;
function passo(){
 const it=R.itens[R.i];
 if(!it){
  R.d.abrir(`<div id="ronda" class="ronda"><h2>${R.mandadas?'Tudo em dia ✨':'Ronda encerrada'}</h2><div class="sub">${R.mandadas?`Você mandou ${R.mandadas} ${R.mandadas===1?'mensagem':'mensagens'}. Agenda bem cuidada!`:'O que você pulou continua na tela Hoje.'}</div><div class="actions"><button type="button" class="btn" data-act="close">Fechar</button></div></div>`);
  if(R.mandadas){R.d.som('done');if(!reduz&&window.Nuvi&&Nuvi.confete)Nuvi.confete(90)}
  return;
 }
 R.d.abrir(`<div id="ronda" class="ronda"><h2>Ronda do dia ☀️</h2>
  <div class="ronda-barra"><i style="width:${R.i/R.itens.length*100}%"></i></div>
  <div class="sub">${R.i+1} de ${R.itens.length}</div>
  <div class="card accent"><div class="sub">${esc(it.tipo)}</div><b class="ronda-nome">${esc(it.nome)}</b><div class="sub">${esc(it.sub)}</div><p class="ronda-msg">${esc(it.texto())}</p></div>
  <div class="actions"><button type="button" class="btn zap" data-rec="mandar">Mandar no WhatsApp</button><button type="button" class="btn ghost" data-rec="pular">Pular</button></div></div>`);
}
function ronda(itens,d){if(!itens.length)return;R={itens,d,i:0,mandadas:0};passo()}

/* imagem do mês pros stories (sem valores em dinheiro) */
function desenhar({mes,atendimentos,clientes,marca},nuvi){
 const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,1080,1920);g.addColorStop(0,'#5a0b36');g.addColorStop(.5,'#14030d');g.addColorStop(1,'#3a0723');
 x.fillStyle=g;x.fillRect(0,0,1080,1920);x.textAlign='center';
 const t=(s,y,tam,cor,serif)=>{x.fillStyle=cor;let n=tam;do{x.font=`700 ${n}px ${serif?'Georgia,serif':'system-ui,sans-serif'}`;n-=4}while(x.measureText(s).width>960&&n>24);x.fillText(s,540,y)};
 if(nuvi&&nuvi.naturalWidth){const w=360,h=w*nuvi.naturalHeight/nuvi.naturalWidth;x.drawImage(nuvi,540-w/2,220,w,h)}
 t('Meu '+mes,760,84,'#f6d29b',true);
 t(String(atendimentos),1070,300,'#fff4fa',true);
 t(atendimentos===1?'atendimento feito':'atendimentos feitos',1170,60,'#ff6db5');
 t(clientes===1?'1 cliente cuidada com carinho':clientes+' clientes cuidadas com carinho',1340,52,'#fff4fa');
 t(marca,1620,64,'#f6d29b',true);
 t('Painel da Beleza',1800,36,'#d3a6c0');
 return c;
}
function retro(o){
 const img=new Image();
 const pronto=()=>{
  const c=desenhar(o,img);
  o.abrir(`<div id="retro"><h2>Seu mês em imagem ✨</h2><img class="retro-img" src="${c.toDataURL('image/png')}" alt="Resumo do mês: ${o.atendimentos} atendimentos"><div class="actions"><button type="button" class="btn" data-rec="compartilhar">Compartilhar</button></div><div class="hint">Se não abrir o compartilhamento, segure a imagem pra salvar.</div></div>`);
  c.toBlob(b=>{retro.arquivo=b&&new File([b],'meu-mes.png',{type:'image/png'});retro.toast=o.toast},'image/png');
 };
 img.onload=pronto;img.onerror=pronto;img.src='img/nuvi-inteiro.webp';
}

document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-rec]');if(!el)return;
 const k=el.dataset.rec;
 if(k==='mandar'&&R){const it=R.itens[R.i];if(!it)return;R.d.mandar(it);R.mandadas++;R.i++;passo()}
 else if(k==='pular'&&R){R.d.som('tap');R.i++;passo()}
 else if(k==='compartilhar'){
  const f=retro.arquivo;
  try{if(f&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(err){if(err&&err.name==='AbortError')return}
  if(retro.toast)retro.toast('Segure a imagem pra salvar 📲');
 }
});

window.Rec={plim,falta,ronda,retro,fechar};
})();
