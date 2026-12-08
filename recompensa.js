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

/* imagem do mês pros stories (1080x1920). Valores em dinheiro só aparecem se a pessoa ligar */
const OURO='#f6d29b',SERIF='Georgia,"Times New Roman",serif',SANS='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const fraseDoMes=n=>n<=3?'Cada atendimento conta ✨':n<=10?'Um passo de cada vez, sempre com carinho 💗':n<=25?'Agenda cheia, coração cheio 💖':'Mês de agenda lotada! 🔥';
const horasTxt=m=>m<60?m+' min':Math.floor(m/60)+'h'+(m%60?String(m%60).padStart(2,'0'):'');
/* a Nuvi da imagem: corpo + rostinho + a roupinha que a profissional deixou equipada no armariozinho (a mesma do app).
   O rosto e as peças são vetores da própria Nuvi (nuvi.js): monto uma Nuvi escondida, pego o desenho dela e pinto no canvas. */
const NV={x0:-1.3,larg:2.6,alto:2.3,topo:2.2,pata:{r:.5,e:[-.18,.336],d:[.618,.401]},vb:[-1.6,-.7,3.2,3]};
function carregar(src){return new Promise(ok=>{const i=new Image();i.onload=()=>ok(i.naturalWidth?i:null);i.onerror=()=>ok(null);i.src=src})}
function nuviVetores(){
 return new Promise(fim=>{
  const N=window.Nuvi;let host=null,api=null,feito=false;
  const sair=v=>{if(feito)return;feito=true;try{api&&api.destruir&&api.destruir()}catch(e){}try{host&&host.remove()}catch(e){}fim(v)};
  try{
   if(!N||!N.nuvem){sair([null,null]);return}
   host=document.createElement('div');host.setAttribute('aria-hidden','true');
   host.style.cssText='position:fixed;left:-9999px;top:0;width:260px;pointer-events:none';
   const el=document.createElement('div');host.appendChild(el);document.body.appendChild(host);
   api=N.nuvem(el,{humor:'feliz',cena:false,toque:false,falar:false,rotulo:'Nuvi'});
   const css=(document.getElementById('nv-roupas-css')||{}).textContent||'';
   const foto=sel=>{
    const e=el.querySelector(sel);if(!e)return null;
    const c=e.cloneNode(true);
    c.setAttribute('viewBox',NV.vb.join(' '));c.setAttribute('width','640');c.setAttribute('height','600');
    const st=document.createElementNS('http://www.w3.org/2000/svg','style');st.textContent=css+'\n*{animation:none!important}';
    c.insertBefore(st,c.firstChild);
    return carregar('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c)));
   };
   /* dá um instante pra Nuvi escondida desenhar o rosto e vestir a roupa */
   setTimeout(()=>{
    try{Promise.all([foto('.nv-rosto'),foto('.nv-enfeite')]).then(sair,()=>sair([null,null]))}catch(e){sair([null,null])}
   },90);
  }catch(e){sair([null,null])}
 });
}
async function nuviDaImagem(){
 const [corpo,pe,pd,arte,v]=await Promise.all([carregar('img/nuvi-corpo.webp'),carregar('img/nuvi-pata-e.webp'),carregar('img/nuvi-pata-d.webp'),carregar('img/nuvi-arte.webp'),nuviVetores()]);
 const rosto=v&&v[0],enfeite=v&&v[1];
 return corpo&&pe&&pd&&rosto&&enfeite?{corpo,pe,pd,rosto,enfeite}:{arte};
}
function desenharNuvi(x,n,cx,topo,h){
 if(!n)return;
 if(n.corpo){
  const w=h*NV.larg/NV.alto,bx=cx-w/2,u=w/NV.larg;
  x.drawImage(n.corpo,bx,topo,w,h);
  x.drawImage(n.rosto,bx+(NV.vb[0]-NV.x0)*u,topo+NV.vb[1]*u,NV.vb[2]*u,NV.vb[3]*u);
  x.drawImage(n.enfeite,bx+(NV.vb[0]-NV.x0)*u,topo+NV.vb[1]*u,NV.vb[2]*u,NV.vb[3]*u);
  [['pe',NV.pata.e],['pd',NV.pata.d]].forEach(([k,[px,py]])=>{
   const r=NV.pata.r;x.drawImage(n[k],bx+(px-r-NV.x0)/NV.larg*w,topo+(NV.topo-(py+r))/NV.alto*h,2*r/NV.larg*w,2*r/NV.alto*h)});
 }else if(n.arte){const w=h*n.arte.naturalWidth/n.arte.naturalHeight;x.drawImage(n.arte,cx-w/2,topo,w,h)}
}
function desenhar(o,nuvi,comValor){
 const W=1080,H=1920,cs=getComputedStyle(document.documentElement);
 const ACC=(cs.getPropertyValue('--acc2')||'').trim()||'#ff6db5',RGB=(cs.getPropertyValue('--acc-rgb')||'').trim()||'255,31,143';
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#5a0b36');g.addColorStop(.5,'#14030d');g.addColorStop(1,'#3a0723');
 x.fillStyle=g;x.fillRect(0,0,W,H);
 const brilho=(cx,cy,r,cor)=>{const f=x.createRadialGradient(cx,cy,0,cx,cy,r);f.addColorStop(0,cor+'.5)');f.addColorStop(1,cor+'0)');x.fillStyle=f;x.fillRect(0,0,W,H)};
 brilho(W/2,330,620,'rgba('+RGB+',');brilho(W,H,700,'rgba('+RGB+',');
 x.strokeStyle=OURO;x.lineWidth=3;x.strokeRect(40,40,W-80,H-80);x.lineWidth=1;x.strokeRect(54,54,W-108,H-108);
 /* texto centrado/alinhado que encolhe até caber */
 const t=(s,px,y,tam,cor,o2={})=>{const al=o2.al||'center',max=o2.max||900;let n=tam;x.textAlign=al;x.textBaseline='alphabetic';x.fillStyle=cor;
  do{x.font=`${o2.peso||700} ${o2.italico?'italic ':''}${n}px ${o2.serif?SERIF:SANS}`;n-=2}while(x.measureText(s).width>max&&n>20);x.fillText(s,px,y)};
 const caixa=(bx,by,w,h,r)=>{x.beginPath();x.moveTo(bx+r,by);x.arcTo(bx+w,by,bx+w,by+h,r);x.arcTo(bx+w,by+h,bx,by+h,r);x.arcTo(bx,by+h,bx,by,r);x.arcTo(bx,by,bx+w,by,r);x.closePath()};
 [[150,330,40],[935,300,34],[175,640,30],[920,610,44]].forEach(([sx,sy,z])=>t('✦',sx,sy,z,'rgba(246,210,155,.85)',{peso:400}));
 desenharNuvi(x,nuvi,W/2,172,285);
 t('Meu '+o.mes,W/2,525,80,OURO,{serif:1});
 t((o.icone?o.icone+' ':'')+o.area+' · '+o.ano,W/2,572,32,'#ffe3f1',{peso:600});
 t(String(o.atendimentos),W/2,786,200,'#fff4fa',{serif:1});
 t(o.atendimentos===1?'atendimento feito':'atendimentos feitos',W/2,846,50,ACC);
 /* três quadradinhos: clientes, novas e que voltaram (os que forem zero somem) */
 const caixas=[[o.clientes,o.clientes===1?'cliente atendida':'clientes atendidas']];
 if(o.novas>0)caixas.push([o.novas,o.novas===1?'cliente nova':'clientes novas']);
 if(o.voltaram>0)caixas.push([o.voltaram,o.voltaram===1?'voltou':'voltaram']);
 const gap=24,cw=Math.min(280,(880-(caixas.length-1)*gap)/caixas.length),x0=W/2-(caixas.length*cw+(caixas.length-1)*gap)/2;
 caixas.forEach(([n,l],k)=>{const bx=x0+k*(cw+gap);caixa(bx,890,cw,132,26);x.fillStyle='rgba(255,255,255,.06)';x.fill();x.strokeStyle='rgba(246,210,155,.5)';x.lineWidth=2;x.stroke();
  t(String(n),bx+cw/2,962,64,'#fff4fa',{serif:1});t(l,bx+cw/2,1004,27,'#ffd6ea',{peso:600,max:cw-24})});
 /* destaques (até 4), em pílulas */
 const L=[];
 if(comValor&&o.recebido>0)L.push('💰 '+brl(o.recebido)+' recebidos');
 if(o.servico)L.push('⭐ Mais pedido: '+(o.servico.nome.length>30?o.servico.nome.slice(0,29).trim()+'…':o.servico.nome)+' ('+o.servico.n+'x)');
 if(o.diaCheio)L.push('📅 Dia mais cheio: '+o.diaCheio.sem+', '+o.diaCheio.dia+' ('+o.diaCheio.n+' atendimentos)');
 if(o.anterior>0&&o.atendimentos>o.anterior)L.push('📈 '+(o.atendimentos-o.anterior)+' a mais que em '+o.mesAnterior);
 if(o.link>0)L.push('🔗 '+(o.link===1?'1 cliente veio pelo meu link':o.link+' clientes vieram pelo meu link'));
 if(o.seguidos>=3)L.push('🔥 '+o.seguidos+' dias seguidos atendendo');
 if(o.minutos>=60)L.push('⏱️ '+horasTxt(o.minutos)+' de atendimento');
 if(L.length<3&&o.primeiro)L.push('🌟 Primeiro atendimento do mês: dia '+o.primeiro);
 const linhas=L.slice(0,4),passo=64;
 linhas.forEach((s,k)=>{const y=1058+k*passo;x.font='600 36px '+SANS;let n=36;while(x.measureText(s).width>840&&n>22){n-=2;x.font='600 '+n+'px '+SANS}
  if(x.measureText(s).width>840){while(s.length>4&&x.measureText(s+'…').width>840)s=s.slice(0,-1);s=s.trim()+'…'}
  const w=Math.min(900,x.measureText(s).width+80);caixa(W/2-w/2,y,w,54,27);x.fillStyle='rgba(255,255,255,.075)';x.fill();
  x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(s,W/2,y+29);x.textBaseline='alphabetic'});
 /* calendário: os dias em que teve atendimento ficam acesos (mais forte quanto mais cheio); fica sempre colado no rodapé */
 const dias=o.dias||[],trab=dias.filter(n=>n>0).length,pitch=104,cx0=W/2-3*pitch,ex=cx0-30,dx=cx0+6*pitch+30;
 const linhasCal=Math.ceil((o.primeiroDow+o.diasNoMes)/7),passoL=linhasCal>5?40:46,ultimo=1651,primeira=ultimo-(linhasCal-1)*passoL;
 t('Dias de atendimento',ex,primeira-94,32,OURO,{al:'left',serif:1,max:520});
 t(trab+(trab===1?' dia':' dias'),dx,primeira-94,32,ACC,{al:'right',max:300});
 'DSTQQSS'.split('').forEach((l,k)=>t(l,cx0+k*pitch,primeira-44,24,'rgba(211,166,192,.9)',{peso:600}));
 for(let d=1;d<=o.diasNoMes;d++){
  const pos=o.primeiroDow+d-1,col=pos%7,lin=Math.floor(pos/7),cx=cx0+col*pitch,cy=primeira+lin*passoL,n=dias[d]||0;
  x.beginPath();x.arc(cx,cy,18,0,Math.PI*2);
  if(n>0){x.fillStyle=ACC;x.globalAlpha=n>=3?1:n===2?.82:.62;x.fill();x.globalAlpha=1;t(String(d),cx,cy+8,22,'#2a0518',{peso:800,max:32})}
  else{x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=2;x.stroke();t(String(d),cx,cy+8,22,d>o.hoje?'rgba(255,255,255,.22)':'rgba(255,255,255,.42)',{peso:600,max:32})}
 }
 t(fraseDoMes(o.atendimentos),W/2,1730,38,'#ffe3f1',{serif:1,italico:1,peso:400,max:860});
 t(o.marca,W/2,1796,58,OURO,{serif:1,max:900});
 t('Painel da Beleza',W/2,1838,28,'#d3a6c0',{peso:600});
 return c;
}
function folhaRetro(url,o,ligado){
 return `<div id="retro"><h2>Seu mês em imagem ✨</h2><img class="retro-img" src="${url}" alt="Resumo do mês: ${o.atendimentos} atendimentos"><div class="actions"><button type="button" class="btn" data-rec="compartilhar">Compartilhar</button></div><div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-rec="valor" aria-pressed="${ligado}">${ligado?'💰 Valores aparecendo · tocar pra esconder':'💰 Mostrar quanto recebi no mês'}</button></div><div class="hint">Se não abrir o compartilhamento, segure a imagem pra salvar.</div></div>`;
}
function pintarRetro(){
 const o=retro.o,c=desenhar(o,retro.nuvi,retro.valor);
 const im=document.querySelector('#retro .retro-img');if(im)im.src=c.toDataURL('image/png');
 c.toBlob(b=>{retro.arquivo=b&&new File([b],'meu-mes.png',{type:'image/png'})},'image/png');
}
function retro(o){
 nuviDaImagem().catch(()=>({})).then(img=>{
  retro.o=o;retro.nuvi=img;retro.valor=false;retro.toast=o.toast;
  const c=desenhar(o,img,false);
  o.abrir(folhaRetro(c.toDataURL('image/png'),o,false));
  c.toBlob(b=>{retro.arquivo=b&&new File([b],'meu-mes.png',{type:'image/png'})},'image/png');
 });
}

document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-rec]');if(!el)return;
 const k=el.dataset.rec;
 if(k==='mandar'&&R){const it=R.itens[R.i];if(!it)return;R.d.mandar(it);R.mandadas++;R.i++;passo()}
 else if(k==='pular'&&R){R.d.som('tap');R.i++;passo()}
 else if(k==='valor'&&retro.o){retro.valor=!retro.valor;pintarRetro();el.setAttribute('aria-pressed',retro.valor);el.textContent=retro.valor?'💰 Valores aparecendo · tocar pra esconder':'💰 Mostrar quanto recebi no mês'}
 else if(k==='compartilhar'){
  const f=retro.arquivo;
  try{if(f&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(err){if(err&&err.name==='AbortError')return}
  if(retro.toast)retro.toast('Segure a imagem pra salvar 📲');
 }
});

window.Rec={plim,falta,ronda,retro,fechar};
})();
