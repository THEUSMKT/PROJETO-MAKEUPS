/* agendar.js — formulário público de pedido de horário. Sem login: fala só com o banco (agendar_info / agendar_enviar).
   Todo texto vindo do banco entra na tela com textContent (nunca como HTML). */
(()=>{'use strict';
const CFG=window.MAKE_CFG||{url:'https://xahzkvfpzfyjhtsrecdr.supabase.co',key:'sb_publishable_qjb_K28k-nYSEwNUo0MHdQ_YOo2Yhz1'};
const URL_API=CFG.url,KEY=CFG.key;
/* o formulário muda de acordo com o trabalho: serviços e a frase das datas */
const AREAS={
 make:{ic:'💄',nome:'Maquiagem',coisa:'sua make',
  kinds:[['social','Social'],['noiva','Noiva'],['madrinha','Madrinha/Mãe'],['formatura','Formatura'],['outro','Outro']]},
 cabelo:{ic:'✂️',nome:'Cabelo',coisa:'seu cabelo',
  kinds:[['corte','Corte'],['coloracao','Coloração'],['mechas','Mechas/Luzes'],['quimica','Alisamento'],['tratamento','Tratamento'],['escova','Escova'],['penteado','Penteado'],['outro','Outro']]},
 unhas:{ic:'💅',nome:'Unhas',coisa:'suas unhas',
  kinds:[['manicure','Manicure'],['pedicure','Pedicure'],['maos_pes','Mão e pé'],['esmaltacao_gel','Esmaltação em gel'],['alongamento','Alongamento'],['manutencao','Manutenção'],['remocao','Remoção'],['outro','Outro']]}
};
const TURNOS=[['manha','Manhã'],['tarde','Tarde'],['noite','Noite'],['qualquer','Qualquer']];
const ERROS={
 link:'Esse link não está mais disponível.',
 aceite:'Marque a caixinha de autorização pra poder enviar.',
 nome:'Confira o seu nome: só letras, sem link nem número.',
 sobrenome:'Confira o seu sobrenome: só letras, sem link nem número.',
 whatsapp:'Confira o WhatsApp com DDD, tipo (51) 99999-9999.',
 servico:'Escolha o tipo de serviço.',
 datas:'Confira as datas: de hoje até 120 dias à frente e diferentes uma da outra.',
 obs:'Na observação, sem link nem telefone, tá?',
 repetido:'Você já mandou pedidos pra essa profissional hoje. Aguarde ela te chamar no WhatsApp 💗',
 muitos:'Muitos pedidos seguidos. Tente de novo mais tarde.'
};
const raiz=document.getElementById('raiz');
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const chave=(()=>{const c=new URLSearchParams(location.search).get('c')||'';return /^(?:[a-f0-9]{10}|[a-f0-9]{16})$/.test(c)?c:''})();
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const somaDias=n=>{const d=new Date();d.setDate(d.getDate()+n);return d};
const tela=(...f)=>raiz.replaceChildren(...f);
const nuvi=(alvo,humor,acena)=>{
 try{if(window.Nuvi){const n=Nuvi.nuvem(alvo,{humor,toque:true,cena:false,falar:false,roupa:false,rotulo:'Nuvi, a mascote'});if(acena)setTimeout(()=>{try{n.reagir('acenar')}catch(e){}},500)}}catch(e){}
};
async function rpc(fn,corpo){
 const r=await fetch(URL_API+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify(corpo)});
 if(!r.ok)throw new Error('http '+r.status);
 return r.json();
}
function rodape(){
 const r=el('div','rodape');
 r.append('Quer uma agenda assim? O ');
 const a=el('a',null,'Painel da Beleza');a.href='./';a.rel='noopener';
 r.append(a,' organiza clientes, horários e Pix de quem trabalha com beleza, com a Nuvi de mascote 💗');
 return r;
}
function fechado(titulo,texto){
 const c=el('div','cartao fechado');const n=el('div','nuvi');c.append(n,el('h1',null,titulo),el('p','aviso',texto));
 tela(c,rodape());nuvi(n,'preocupado',false);
}
const indisponivel=()=>fechado('Esse link não está disponível','O link pode estar errado ou a profissional pausou os pedidos. Chame ela direto pelo Instagram ou WhatsApp.');
const semPedidos=()=>fechado('Pedidos pausados por agora','Esse link não está recebendo pedidos neste momento. Chame a profissional direto pelo Instagram ou WhatsApp que ela te atende 💗');
function falhaRede(refazer){
 const c=el('div','cartao fechado');c.append(el('h1',null,'Não consegui abrir agora'),el('p','aviso','Confira a internet e tente de novo.'));
 const b=el('button','btn','Tentar de novo');b.type='button';b.addEventListener('click',refazer);
 const ac=el('div','acoes');ac.append(b);c.append(ac);tela(c);
}

/* WhatsApp: vai formatando enquanto digita */
function mascara(v){
 let d=String(v).replace(/\D/g,'');if(d.startsWith('55')&&d.length>11)d=d.slice(2);d=d.slice(0,11);
 if(d.length<=2)return d?'('+d:'';
 if(d.length<=6)return'('+d.slice(0,2)+') '+d.slice(2);
 if(d.length<=10)return'('+d.slice(0,2)+') '+d.slice(2,6)+'-'+d.slice(6);
 return'('+d.slice(0,2)+') '+d.slice(2,7)+'-'+d.slice(7);
}
const zapOk=v=>{let d=String(v).replace(/\D/g,'').replace(/^0+/,'');if(d.startsWith('55')&&d.length>=12)d=d.slice(2);return/^[1-9][1-9]\d{8,9}$/.test(d)};

function campo(id,rotulo,tipo,extra={}){
 const w=el('div');const l=el('label',null,rotulo);l.htmlFor=id;
 const i=el('input');i.id=id;i.type=tipo;i.name=id;
 Object.entries(extra).forEach(([k,v])=>i.setAttribute(k,v));
 w.append(l,i);return[w,i];
}
function opcoes(nome,lista,padrao){
 const c=el('div','opcoes');c.setAttribute('role','radiogroup');
 lista.forEach(([v,t])=>{
  const id=nome+'-'+v;
  const i=el('input');i.type='radio';i.name=nome;i.id=id;i.value=v;if(v===padrao)i.checked=true;
  const l=el('label',null,t);l.htmlFor=id;
  c.append(i,l);
 });
 return c;
}
const valorDe=nome=>{const x=document.querySelector('input[name="'+nome+'"]:checked');return x?x.value:''};

function formulario(d){
 const A=AREAS[d.area];if(!A)return indisponivel();
 const neg=String(d.negocio||'Agendamento').slice(0,60),pro=String(d.nome||'').slice(0,30);
 if(/^#[0-9a-fA-F]{6}$/.test(d.cor||'')){
  const h=d.cor.slice(1),n=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
  const r=document.documentElement.style;
  r.setProperty('--acc',d.cor);r.setProperty('--acc-rgb',n.join(','));r.setProperty('--accA',d.cor);r.setProperty('--accB',d.cor);
 }
 document.title='Pedir horário · '+neg;
 if(!d.aberto)return semPedidos();

 const f=el('form','cartao form');f.noValidate=true;
 const cab=el('div','cab');const n=el('div','nuvi');
 cab.append(n,el('h1',null,neg),el('p','dona',A.ic+' '+A.nome+(pro?' · por '+pro:'')));
 f.append(cab,el('p','intro','Preencha o pedido e '+(pro||'a profissional')+' te chama no WhatsApp pra confirmar se tem horário 💗'));

 const dois=el('div','dois');
 const [wn,nome]=campo('nome','Seu nome','text',{maxlength:40,autocomplete:'given-name',autocapitalize:'words',required:''});
 const [ws,sob]=campo('sobrenome','Sobrenome','text',{maxlength:60,autocomplete:'family-name',autocapitalize:'words',required:''});
 dois.append(wn,ws);f.append(dois);
 const [wz,zap]=campo('whatsapp','Seu WhatsApp','tel',{inputmode:'tel',autocomplete:'tel-national',maxlength:16,placeholder:'(51) 99999-9999',required:''});
 f.append(wz);zap.addEventListener('input',()=>{zap.value=mascara(zap.value)});

 f.append(el('div','rot','O que você quer fazer?'));
 f.append(opcoes('servico',A.kinds,''));

 f.append(el('div','rot','Cite duas datas que gostaria de fazer '+A.coisa));
 const min=iso(somaDias(0)),max=iso(somaDias(120));
 const datas=[];
 [1,2].forEach(k=>{
  const box=el('div','data');box.append(el('p','tit',k+'ª opção'));
  const di=el('input');di.type='date';di.id='data'+k;di.name='data'+k;di.min=min;di.max=max;di.required=true;di.setAttribute('aria-label','Data da '+k+'ª opção');
  box.append(di,opcoes('turno'+k,TURNOS,'qualquer'));
  f.append(box);datas.push(di);
 });
 f.append(el('div','dica','O turno é só uma ideia: a profissional confirma o horário certinho com você.'));

 const lo=el('label',null,'Alguma observação? (opcional)');lo.htmlFor='obs';
 const obs=el('textarea');obs.id='obs';obs.name='obs';obs.maxLength=200;obs.rows=3;obs.placeholder='Ex.: é pra casamento, tenho pele sensível, quero um look natural…';
 f.append(lo,obs,el('div','dica','Sem links nem telefone aqui, tá?'));

 /* campo-isca: pessoa de verdade não vê; robô que preenche é ignorado pelo banco */
 const isca=el('div','isca');isca.setAttribute('aria-hidden','true');
 const ii=el('input');ii.type='text';ii.name='site';ii.tabIndex=-1;ii.autocomplete='off';isca.append(el('label',null,'Não preencha este campo'),ii);f.append(isca);

 const ac=el('label','aceite');const ck=el('input');ck.type='checkbox';ck.id='aceite';ck.required=true;
 ac.append(ck,el('span',null,'Autorizo '+neg+' a usar meu nome e meu WhatsApp só pra responder este pedido.'));f.append(ac);

 const erro=el('div','erro');erro.hidden=true;erro.setAttribute('role','alert');f.append(erro);
 const btn=el('button','btn','Enviar pedido 💗');btn.type='submit';f.append(btn);
 tela(f,rodape());nuvi(n,'feliz',true);

 const marcar=(campos)=>{[nome,sob,zap,...datas,obs].forEach(x=>x.classList.remove('invalido'));campos.forEach(x=>x&&x.classList.add('invalido'))};
 const falha=(msg,campos=[])=>{erro.textContent=msg;erro.hidden=false;marcar(campos);erro.scrollIntoView({block:'center',behavior:'smooth'})};
 const porErro={nome:[nome],sobrenome:[sob],whatsapp:[zap],datas,obs:[obs]};

 f.addEventListener('submit',async ev=>{
  ev.preventDefault();erro.hidden=true;marcar([]);
  const letras=s=>s.replace(/[^\p{L}]/gu,'').length>=2;
  if(!letras(nome.value))return falha(ERROS.nome,[nome]);
  if(!letras(sob.value))return falha(ERROS.sobrenome,[sob]);
  if(!zapOk(zap.value))return falha(ERROS.whatsapp,[zap]);
  if(!valorDe('servico'))return falha(ERROS.servico);
  if(!datas[0].value||!datas[1].value||datas[0].value<min||datas[1].value<min||datas[0].value>max||datas[1].value>max)return falha(ERROS.datas,datas);
  if(datas[0].value===datas[1].value&&valorDe('turno1')===valorDe('turno2'))return falha('As duas datas estão iguais. Escolha outro dia ou outro turno.',datas);
  if(!ck.checked)return falha(ERROS.aceite);
  btn.disabled=true;btn.textContent='Enviando…';
  try{
   const r=await rpc('agendar_enviar',{p_chave:chave,p_nome:nome.value.trim(),p_sobrenome:sob.value.trim(),p_whatsapp:zap.value,p_servico:valorDe('servico'),
    p_data1:datas[0].value,p_turno1:valorDe('turno1'),p_data2:datas[1].value,p_turno2:valorDe('turno2'),p_obs:obs.value.trim()||null,p_aceite:true,p_isca:ii.value});
   if(r&&r.ok)return enviado(d,{nome:nome.value.trim(),datas:datas.map(x=>x.value),turnos:[valorDe('turno1'),valorDe('turno2')],servico:A.kinds.find(k=>k[0]===valorDe('servico'))});
   btn.disabled=false;btn.textContent='Enviar pedido 💗';
   const e=r&&r.erro;
   if(e==='indisponivel')return semPedidos();
   if(e==='link')return indisponivel();
   falha(ERROS[e]||'Não consegui enviar agora. Confira os campos e tente de novo.',porErro[e]||[]);
  }catch(x){
   btn.disabled=false;btn.textContent='Enviar pedido 💗';
   falha('Não consegui enviar. Confira a internet e toque em enviar de novo (seus dados continuam aí).');
  }
 });
}
const dataBR=s=>{const[a,m,d]=s.split('-');return d+'/'+m};
function enviado(d,x){
 const neg=String(d.negocio||'').slice(0,60),pro=String(d.nome||'').slice(0,30);
 const c=el('div','cartao ok');const n=el('div','nuvi');
 c.append(n,el('h1',null,'Pedido enviado! 🎉'),
  el('p','aviso',(pro||'A profissional')+' vai te chamar no WhatsApp pra confirmar se tem uma dessas datas. É só ficar de olho nas mensagens 💗'));
 const r=el('div','resumo');
 const tn=Object.fromEntries(TURNOS);
 const linha=(t,v)=>{const b=el('b',null,t);r.append(b,' '+v,document.createElement('br'))};
 linha('Serviço:',x.servico?x.servico[1]:'');
 linha('1ª opção:',dataBR(x.datas[0])+' · '+tn[x.turnos[0]].toLowerCase());
 linha('2ª opção:',dataBR(x.datas[1])+' · '+tn[x.turnos[1]].toLowerCase());
 r.lastChild.remove();
 c.append(r);
 document.title='Pedido enviado · '+neg;
 tela(c,rodape());nuvi(n,'animado',true);window.scrollTo(0,0);
}
async function abrir(){
 if(!chave)return indisponivel();
 try{
  const d=await rpc('agendar_info',{p_chave:chave});
  if(d&&d.ok&&AREAS[d.area])formulario(d);else indisponivel();
 }catch(e){falhaRede(()=>{tela(el('div','cartao carregando'));abrir()})}
}
abrir();
})();
