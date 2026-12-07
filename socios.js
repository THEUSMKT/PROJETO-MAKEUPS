/* socios.js — painel dos sócios. A senha é conferida no banco a cada chamada; nada aqui libera dados sozinho. */
(()=>{'use strict';
const BASE='https://xahzkvfpzfyjhtsrecdr.supabase.co',CHAVE='sb_publishable_qjb_K28k-nYSEwNUo0MHdQ_YOo2Yhz1';
const APP=location.origin+location.pathname.replace(/[^/]*$/,'');
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digitos=s=>String(s||'').replace(/\D/g,'');
const dia=n=>n===1?'1 dia':n+' dias';
const fone=p=>{let d=digitos(p);if(d.startsWith('55')&&d.length>=12)d=d.slice(2);return d.length===11?`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`:d.length===10?`(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`:d};
const zapURL=(num,texto)=>{let d=digitos(num);if(d.length===10||d.length===11)d='55'+d;return'https://wa.me/'+d+'?text='+encodeURIComponent(texto)};
const guarda={ler:(s,k)=>{try{return s().getItem(k)||''}catch(e){return''}},por:(s,k,v)=>{try{v?s().setItem(k,v):s().removeItem(k)}catch(e){}}};
const SESSAO=()=>sessionStorage,LOCAL=()=>localStorage;

/* os três sisteminhas e os preços por mês (os mesmos do app) */
const AREAS={make:{n:'Maquiagem',i:'💄',coisa:'make',vip:'19,90'},cabelo:{n:'Cabelo',i:'✂️',coisa:'cabelo',vip:'24,90'},unhas:{n:'Unhas',i:'💅',coisa:'unhas',vip:'14,90'}};
const ORDEM=['make','cabelo','unhas'];
const VENCENDO=3; // dias

/* ---------- mensagens prontas: {nome} {quem} {dias} {link} {coisa} {icone} {itens} ---------- */
const MODELOS={
 confirmar:['Falta confirmar o e-mail',[
  ['Olhar a caixa de entrada','Oi, {nome}! 💗 Aqui é {quem} do Painel da Beleza. Vi que faltou confirmar o seu e-mail. Dá uma olhada na caixa de entrada e no spam. Se não achar, me avisa que eu te ajudo 😉'],
  ['Conta quase pronta','Oi, {nome}! Sua conta no Painel da Beleza está quase pronta ✨ Só falta tocar no link que chegou no seu e-mail. Depois é entrar aqui: {link}']]],
 nunca:['Criou a conta e não entrou',[
  ['Oferecer ajuda pra começar','Oi, {nome}! 💗 Aqui é {quem} do Painel da Beleza. Vi que sua conta está criada, mas você ainda não entrou. Quer uma mãozinha pra começar? É rapidinho: {link}'],
  ['Agenda te esperando','Oi, {nome}! Sua agenda de {coisa} está te esperando ✨ Entre com o seu e-mail aqui: {link}\nSe travar em alguma coisa, me chama que eu te ajudo.']]],
 leve:['Parada há 2 ou 3 dias',[
  ['Anotar a semana','Oi, {nome}! 💗 Aqui é {quem} do Painel da Beleza. Tudo certo por aí? Já anotou os atendimentos desta semana? {link}'],
  ['Conferir amanhã','{nome}, tira 1 minutinho hoje pra conferir a agenda de amanhã no app ✨ {link}'],
  ['Confirmar cliente','Oi, {nome}! Tem cliente pra confirmar esses dias? No app você manda a mensagem de confirmação em um toque 😉 {link}']]],
 media:['Parada há 4 a 7 dias',[
  ['Ficou com dúvida?','Oi, {nome}! Aqui é {quem} do Painel da Beleza. Faz {dias} dias que você não aparece por lá 👀 Ficou alguma dúvida? Me conta que eu te ajudo.'],
  ['Organizar a semana','{nome}, bora organizar a semana? Anote os próximos atendimentos e deixe tudo num lugar só {icone} {link}'],
  ['Pix do sinal','Oi, {nome}! Você já testou o Pix do sinal no app? Ajuda um monte contra furo de cliente 💸 {link}']]],
 longa:['Parada há 8 a 14 dias',[
  ['O que faltou?','Oi, {nome}! Aqui é {quem} do Painel da Beleza. Faz {dias} dias que não te vejo por lá 🥹 O que faltou no app pra te ajudar de verdade? Sua opinião vale ouro.'],
  ['Voltar hoje','Oi, {nome}! Que tal voltar hoje? Cadastre só o seu próximo atendimento e vá no seu ritmo ✨ {link}']]],
 sumida:['Parada há 15 dias ou mais',[
  ['Mostrar de novo','Oi, {nome}! 💗 Aqui é {quem} do Painel da Beleza. Faz um tempinho que você não entra. Quer que eu te mostre de novo, em 5 minutinhos, como ele pode te poupar trabalho?'],
  ['Por que parou?','{nome}, tudo bem? Estou melhorando o Painel da Beleza e queria te ouvir: o que fez você parar de usar? Pode ser bem sincera 🙏']]],
 renovar:['Plano acabando',[
  ['Lembrar de renovar','Oi, {nome}! 💗 Aqui é {quem} do Painel da Beleza. Passando pra avisar: {itens}. Quer renovar por mais 1 mês? É só me responder por aqui 😉']]]
};
const faixa=p=>!p.confirmada?'confirmar':!p.ultimo?'nunca':p.parada<=3?'leve':p.parada<=7?'media':p.parada<=14?'longa':'sumida';
const primeiro=n=>String(n||'').trim().split(/\s+/)[0];
function preencher(modelo,p,eu){
 const nome=primeiro(p.nome),g=AREAS[p.area_gratis]||AREAS.make,v={nome,dias:String(p.parada),link:APP,quem:eu?eu+',':'a equipe',coisa:g.coisa,icone:g.i,itens:listaVencendo(p)};
 let t=modelo;
 if(!nome)t=t.replace(/, \{nome\}/g,'').replace(/^\{nome\}, (.)/,(m,l)=>l.toUpperCase());
 return t.replace(/\{(nome|dias|link|quem|coisa|icone|itens)\}/g,(m,k)=>v[k]);
}

/* ---------- banco ---------- */
const ERROS={gratis:'Esse é o sisteminha grátis dela: não precisa de acesso.',item:'O banco não reconheceu o pedido. Atualize a página.',senha:'Senha errada. Confira as letras maiúsculas.',espere:'Muitas tentativas erradas. Espere uns 15 minutos.',whatsapp:'Número inválido. Use DDD + número.',pessoa:'Essa conta não existe mais.',confirma:'O e-mail não bateu. Feche e toque em Atualizar.'};
let senha='',pessoas=[],hoje='',filtro='todas',lidoEm=0,atual=null;
async function chamar(fn,corpo){
 let r;
 try{r=await fetch(BASE+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:CHAVE,Authorization:'Bearer '+CHAVE,'Content-Type':'application/json'},body:JSON.stringify(corpo),cache:'no-store'})}
 catch(e){throw new Error('Sem conexão com a internet.')}
 if(!r.ok)throw new Error(r.status===404?'O painel ainda não foi ligado no banco de dados.':'Não consegui falar com o banco (erro '+r.status+').');
 const d=await r.json();
 if(!d||!d.ok)throw Object.assign(new Error(ERROS[d&&d.erro]||'Não deu certo.'),{codigo:d&&d.erro});
 return d;
}
async function carregar(){
 const d=await chamar('socios_painel',{senha});
 pessoas=d.pessoas||[];hoje=d.hoje;lidoEm=Date.now();desenhar();
}

/* ---------- tela ---------- */
const curta=d=>d.slice(8,10)+'/'+d.slice(5,7)+(d.slice(0,4)===hoje.slice(0,4)?'':'/'+d.slice(2,4));
const falta=d=>Math.round((Date.parse(d)-Date.parse(hoje))/864e5);
const diasDe=data=>Math.max(0,Math.round((Date.parse(hoje)-Date.parse(data))/864e5));
const parada=p=>p.parada>=2;
const plano=(p,a)=>(p.planos&&p.planos[a])||{};
const temAcesso=(p,a)=>p.area_gratis===a||!!plano(p,a).acesso_ate;
const quantos=p=>ORDEM.filter(a=>temAcesso(p,a)).length;
const temVip=p=>ORDEM.some(a=>plano(p,a).vip_ate);
/* o que está pra acabar (acesso pago ou VIP), do mais urgente pro menos */
const vencendo=p=>ORDEM.flatMap(a=>{const x=plano(p,a),l=[];
 if(a!==p.area_gratis&&x.acesso_ate&&falta(x.acesso_ate)<=VENCENDO)l.push({a,tipo:'acesso',ate:x.acesso_ate});
 if(x.vip_ate&&falta(x.vip_ate)<=VENCENDO)l.push({a,tipo:'vip',ate:x.vip_ate});return l}).sort((x,y)=>falta(x.ate)-falta(y.ate));
const quandoAcaba=d=>{const r=falta(d);return r<=0?'acaba hoje':r===1?'acaba amanhã':'acaba em '+r+' dias'};
const listaVencendo=p=>vencendo(p).map(v=>(v.tipo==='vip'?'seu VIP '+AREAS[v.a].n:'seu acesso a '+AREAS[v.a].n)+' '+quandoAcaba(v.ate)).join(' e ');
const prazo=(ate,desde)=>{const r=falta(ate),n=desde?diasDe(desde):null;
 return(r<=0?'acaba hoje':r===1?'falta 1 dia':'faltam '+r+' dias')+' (até '+curta(ate)+')'+(n===null?'':n===0?' · começou hoje':' · ativo há '+dia(n))};
const primeiroFim=(p,f)=>Math.min(...f(p).map(falta),9999);
const fimVip=p=>ORDEM.map(a=>plano(p,a).vip_ate).filter(Boolean);
const FILTROS=[['todas','Todas',()=>true],['paradas','Paradas 2+ dias',parada],['ativas','Ativas',p=>!parada(p)&&!!p.ultimo],['vip','👑 VIP',temVip],['vencendo','⏳ Acabando',p=>vencendo(p).length>0],
 ...ORDEM.map(a=>[a,AREAS[a].i+' '+AREAS[a].n,p=>temAcesso(p,a)])];
function selo(p){
 const c=p.parada>=8?'bad':p.parada>=2?'warn':'ok';
 const t=!p.ultimo?'Nunca entrou':p.parada===0?'Acessou hoje':p.parada===1?'Acessou ontem':'Parada há '+dia(p.parada);
 return`<span class="selo ${!p.ultimo&&c==='ok'?'warn':c}">${t}</span>`;
}
function linhaArea(p,a){
 const x=plano(p,a),ac=temAcesso(p,a);
 const acesso=p.area_gratis===a?'<span class="tag gratis">Grátis dela</span>'
  :x.acesso_ate?`<span class="tag ${falta(x.acesso_ate)<=VENCENDO?'alerta':'gratis'}">Acesso: ${esc(prazo(x.acesso_ate,x.acesso_desde))}</span>`
  :'<span class="tag">Sem acesso</span>';
 const vip=x.vip_ate?`<span class="tag ${falta(x.vip_ate)<=VENCENDO?'alerta':'fogo'}">👑 VIP: ${esc(prazo(x.vip_ate,x.vip_desde))}</span>`:'';
 const aviso=x.vip_ate&&!ac?'<span class="tag alerta">⚠️ VIP sem acesso: libere o acesso</span>':'';
 return`<div class="sis${ac?'':' fechado'}" data-sis="${a}"><b>${AREAS[a].i} ${AREAS[a].n}</b><div class="tags">${acesso}${vip}${aviso}</div></div>`;
}
function cartao(p){
 const desde=diasDe(p.desde),tags=[];
 tags.push(`<span class="tag">${p.ultimo?(desde===0?'Começou hoje':'Usa há '+dia(desde)):'Conta criada '+(desde===0?'hoje':'há '+dia(desde))}</span>`);
 tags.push(`<span class="tag${p.sequencia>0?' fogo':''}">${p.sequencia>0?'🔥 Sequência: '+dia(p.sequencia):'Sem sequência'}</span>`);
 if(p.dias>0)tags.push(`<span class="tag">Abriu em ${dia(p.dias)}</span>`);
 if(!p.confirmada)tags.push('<span class="tag alerta">E-mail não confirmado</span>');
 if(p.contatada){const n=diasDe(p.contatada);tags.push(`<span class="tag">✓ Chamada ${n===0?'hoje':'há '+dia(n)}</span>`)}
 return`<article class="card" data-id="${esc(p.id)}">
  <div class="topo"><div class="quem"><div class="nome">${esc(p.nome||'Sem nome')}</div>
   <div class="sub">${p.studio?esc(p.studio)+' · ':''}${esc(p.email)}</div>
   <div class="sub">${p.whatsapp?'WhatsApp: '+esc(fone(p.whatsapp)):'Sem WhatsApp salvo'}</div></div>${selo(p)}</div>
  <div class="tags">${tags.join('')}</div>
  <div class="sistemas"><div class="sub">Sisteminhas liberados: <strong>${quantos(p)} de 3</strong></div>${ORDEM.map(a=>linhaArea(p,a)).join('')}</div>
  <div class="acoes">${parada(p)?'<button type="button" class="btn" data-faz="msg">💬 Chamar no WhatsApp</button>':''}${vencendo(p).length?'<button type="button" class="btn ouro" data-faz="renovar">⏳ Lembrar de renovar</button>':''}<button type="button" class="mini" data-faz="planos">💳 Liberar planos</button><button type="button" class="mini" data-faz="ficha">Editar contato</button></div>
 </article>`;
}
function desenhar(){
 $('#porta').hidden=true;$('#painel').hidden=false;
 $('#atualizado').textContent='Atualizado às '+new Date(lidoEm).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
 const n=f=>pessoas.filter(f).length;
 $('#nums').innerHTML=[[pessoas.length,'contas'],[n(p=>p.ultimo&&p.parada===0),'hoje'],[n(parada),'paradas 2+'],[n(p=>!p.ultimo),'nunca entrou']].map(([v,t])=>`<div class="num"><b>${v}</b><span>${t}</span></div>`).join('');
 $('#porarea').textContent=ORDEM.map(a=>`${AREAS[a].i} ${n(p=>temAcesso(p,a))}`).join('   ')+`   👑 ${n(temVip)} com VIP   ➕ ${n(p=>quantos(p)>1)} com 2 ou mais`;
 $('#filtros').innerHTML=FILTROS.map(([k,t,f])=>`<button type="button" data-filtro="${k}" class="${k===filtro?'on':''}">${t} (${n(f)})</button>`).join('');
 listar();
}
function listar(){
 const q=$('#busca').value.trim().toLowerCase(),qd=digitos(q);
 const f=FILTROS.find(x=>x[0]===filtro)[2];
 const L=pessoas.filter(p=>f(p)&&(!q||[p.nome,p.studio,p.email].some(v=>String(v||'').toLowerCase().includes(q))||(qd.length>=4&&digitos(p.whatsapp).includes(qd))));
 const chamadaHoje=p=>p.contatada===hoje?1:0;
 L.sort(filtro==='vip'?(a,b)=>primeiroFim(a,fimVip)-primeiroFim(b,fimVip)
  :filtro==='vencendo'?(a,b)=>chamadaHoje(a)-chamadaHoje(b)||falta(vencendo(a)[0].ate)-falta(vencendo(b)[0].ate)
  :filtro==='paradas'?(a,b)=>chamadaHoje(a)-chamadaHoje(b)||a.parada-b.parada
  :(a,b)=>a.parada-b.parada||b.sequencia-a.sequencia);
 const nada={paradas:'Ninguém parada há 2 dias ou mais 🎉',vip:'Ninguém com VIP ativo agora.',vencendo:'Nada acabando nos próximos '+VENCENDO+' dias 🎉'};
 $('#lista').innerHTML=L.length?L.map(cartao).join(''):`<div class="vazio">${q?'Ninguém com essa busca.':nada[filtro]||(AREAS[filtro]?'Ninguém com esse sisteminha ainda.':'Nenhuma conta por aqui ainda.')}</div>`;
}

/* ---------- mensagem de follow-up ---------- */
function ligarZap(){
 const a=$('#zap');a.href=zapURL(atual.whatsapp,$('#texto').value);
 a.textContent=atual.whatsapp?'Abrir no WhatsApp':'Escolher o contato no WhatsApp';
}
function escreverMsg(){
 const [k,i]=$('#modelo').value.split(':');
 $('#texto').value=preencher(MODELOS[k][1][+i][1],atual,$('#assina').value.trim());ligarZap();
}
function abrirMsg(p,renovar){
 atual=p;
 const acabando=vencendo(p).length>0;
 $('#msg-t').textContent=(renovar?'Renovar: ':'Chamar ')+(primeiro(p.nome)||p.email);
 $('#msg-sub').textContent=(renovar?listaVencendo(p):!p.ultimo?'Ainda não entrou no app':p.parada===0?'Acessou hoje':p.parada===1?'Acessou ontem':'Parada há '+dia(p.parada))+(p.whatsapp?' · '+fone(p.whatsapp):' · sem WhatsApp salvo');
 $('#assina').value=guarda.ler(LOCAL,'make-socios-assina');
 const sugerida=renovar&&acabando?'renovar':faixa(p),ordem=[sugerida,...Object.keys(MODELOS).filter(k=>k!==sugerida&&(k!=='renovar'||acabando))];
 $('#modelo').innerHTML=ordem.map(k=>`<optgroup label="${esc(MODELOS[k][0]+(k===sugerida?' (indicada)':''))}">${MODELOS[k][1].map((m,i)=>`<option value="${k}:${i}">${esc(m[0])}</option>`).join('')}</optgroup>`).join('');
 $('#msg-aviso').textContent='';escreverMsg();$('#msg').showModal();
}
async function marcarChamada(p){
 p.contatada=hoje;listar();
 try{await chamar('socios_chamei',{senha,pessoa:p.id})}catch(e){$('#msg-aviso').textContent='Não consegui marcar como chamada: '+e.message}
}

/* ---------- planos pagos: cada toque em + vale 1 mês; dois toques pra não mexer sem querer ---------- */
function ajuste(titulo,preco,item,podeTirar,nome=titulo){
 return`<div class="ajuste"><span>${titulo}<small>${preco}</small></span>
  <button type="button" class="mini" data-item="${item}" data-m="-1" data-rotulo="−1" aria-label="Tirar 1 mês: ${nome}"${podeTirar?'':' disabled'}>−1</button>
  <button type="button" class="mini mais" data-item="${item}" data-m="1" data-rotulo="+1 mês" aria-label="Somar 1 mês: ${nome}">+1 mês</button></div>`;
}
function pintarPlanos(){
 const p=atual;
 $('#pl-t').textContent='Planos de '+(primeiro(p.nome)||p.email);
 $('#pl-sub').textContent=p.email+' · '+quantos(p)+' de 3 sisteminhas liberados';
 $('#pl-areas').innerHTML=ORDEM.map(a=>{
  const x=plano(p,a),g=p.area_gratis===a;
  return`<div class="plano-area" data-sis="${a}"><b>${AREAS[a].i} ${AREAS[a].n}</b>
   <div class="sub">${g?'Acesso: grátis dela, pra sempre':x.acesso_ate?'Acesso: '+esc(prazo(x.acesso_ate,x.acesso_desde)):'Sem acesso'}<br>${x.vip_ate?'VIP: '+esc(prazo(x.vip_ate,x.vip_desde)):'Sem VIP'}</div>
   ${g?'':ajuste('Acesso','+ R$ 9,90/mês','acesso_'+a,!!x.acesso_ate,'acesso '+AREAS[a].n)}
   ${ajuste('VIP','R$ '+AREAS[a].vip+'/mês','vip_'+a,!!x.vip_ate,'VIP '+AREAS[a].n)}</div>`}).join('');
 const algumPago=ORDEM.some(a=>a!==p.area_gratis&&plano(p,a).acesso_ate);
 $('#pl-pacotes').innerHTML=ajuste('Os 3 sisteminhas','R$ 14,90/mês','acesso_todos',algumPago)+ajuste('Tudo Liberado (3 + os 3 VIPs)','R$ 49,90/mês','tudo',algumPago||temVip(p));
 $('#pl-gratis').value=p.area_gratis;
}
function abrirPlanos(p){atual=p;$('#pl-erro').textContent='';$('#pl-aviso').textContent='';pintarPlanos();$('#planos').showModal()}
function certeza(b,rotulo){
 if(b.dataset.certeza)return true;
 b.dataset.certeza='1';b.textContent='Confirmar?';
 setTimeout(()=>{delete b.dataset.certeza;b.textContent=rotulo},4000);return false;
}
const NOMES_ITEM=item=>item==='tudo'?'Tudo Liberado':item==='acesso_todos'?'os 3 sisteminhas':(item.startsWith('vip_')?'VIP ':'acesso ')+AREAS[item.split('_')[1]].n;
async function ajustar(b){
 if(!certeza(b,b.dataset.rotulo))return;
 const p=atual,item=b.dataset.item,meses=+b.dataset.m;
 b.disabled=true;$('#pl-erro').textContent='';$('#pl-aviso').textContent='';
 try{
  const r=await chamar('socios_ajustar',{senha,pessoa:p.id,item,meses});
  p.area_gratis=r.area_gratis;p.planos=r.planos;desenhar();pintarPlanos();
  $('#pl-aviso').textContent=(meses>0?'Somei 1 mês: ':'Tirei 1 mês: ')+NOMES_ITEM(item)+' ✓';
 }catch(e){b.disabled=false;delete b.dataset.certeza;b.textContent=b.dataset.rotulo;$('#pl-erro').textContent=e.message}
}
async function trocarGratis(){
 const p=atual,b=$('#pl-trocar'),nova=$('#pl-gratis').value;
 $('#pl-erro').textContent='';$('#pl-aviso').textContent='';
 if(nova===p.area_gratis){$('#pl-aviso').textContent='Esse já é o grátis dela.';return}
 if(!certeza(b,'Trocar'))return;
 b.disabled=true;
 try{
  await chamar('socios_area_gratis',{senha,pessoa:p.id,nova});
  p.area_gratis=nova;desenhar();pintarPlanos();$('#pl-aviso').textContent='Agora o grátis dela é '+AREAS[nova].n+' ✓';
 }catch(e){$('#pl-erro').textContent=e.message}
 b.disabled=false;delete b.dataset.certeza;b.textContent='Trocar';
}

/* ---------- links e presentes ---------- */
const PRESENTES={
 simples:{nome:'Só entrar no app',pagina:'entrar.html',img:'previa-app.jpg'},
 pac_semana:{nome:'3 sisteminhas por 1 semana',pagina:'presente-semana.html',img:'previa-presente-semana.jpg',args:{pacote_alvo:'semana'},
  oferta:'1 semana com os 3 sisteminhas liberados (maquiagem, cabelo e unhas) ✨\n\nÉ só abrir esse link (vale também se você já tem conta):'},
 pac_mes:{nome:'3 sisteminhas por 1 mês',pagina:'presente-mes.html',img:'previa-presente-mes.jpg',args:{pacote_alvo:'mes'},
  oferta:'1 mês com os 3 sisteminhas liberados (maquiagem, cabelo e unhas) ✨\n\nÉ só abrir esse link (vale também se você já tem conta):'},
 vip_make:{nome:'1 semana de VIP · Maquiagem',pagina:'presente.html',img:'previa-presente.jpg',args:{area_alvo:'make'},
  oferta:'1 semana de VIP no app que organiza agenda, clientes e Pix de maquiadora ✨\n\nÉ só criar a sua conta por esse link:'},
 vip_cabelo:{nome:'1 semana de VIP · Cabelo',pagina:'presente-cabelo.html',img:'previa-presente-cabelo.jpg',args:{area_alvo:'cabelo'},
  oferta:'1 semana de VIP no app que organiza agenda, fórmulas e Pix de quem faz cabelo ✨\n\nÉ só criar a sua conta por esse link:'},
 vip_unhas:{nome:'1 semana de VIP · Unhas',pagina:'presente-unhas.html',img:'previa-presente-unhas.jpg',args:{area_alvo:'unhas'},
  oferta:'1 semana de VIP no app que organiza agenda, esmaltes e Pix de quem faz unhas ✨\n\nÉ só criar a sua conta por esse link:'}
};
/* link de 1 mês de VIP: uma página (e uma prévia no WhatsApp) para cada combinação de sisteminhas */
const EM={make:'na maquiagem',cabelo:'no cabelo',unhas:'nas unhas'};
function vipMes(areas){
 const a=ORDEM.filter(x=>areas.includes(x)),tres=a.length===ORDEM.length,fim=tres?'todos':a.join('-');
 const onde=tres?'nos 3 sisteminhas (maquiagem, cabelo e unhas)':a.map(x=>EM[x]).join(' e ');
 return{nome:'1 mês de VIP · '+(tres?'os 3 sisteminhas':a.map(x=>AREAS[x].n).join(' + ')),
  pagina:'presente-vip-'+fim+'.html',img:'previa-vip-'+fim+'.jpg',
  oferta:`1 mês de VIP ${onde}, no app que organiza agenda, clientes e Pix de quem trabalha com beleza ✨\n\nÉ só criar a sua conta por esse link:`};
}
const presenteDe=(tipo,areas)=>tipo==='vipmes'?vipMes(areas):PRESENTES[tipo];
const areasMarcadas=()=>[...document.querySelectorAll('#p-areas input:checked')].map(i=>i.value);
const tipoDe=c=>c.vip_areas?'vipmes':c.pacote?'pac_'+c.pacote:'vip_'+(c.area||'make');
let presenteZap='';
function textoPresente(tipo,codigo,nome,areas){
 const n=primeiro(nome),eu=guarda.ler(LOCAL,'make-socios-assina'),t=presenteDe(tipo,areas);
 const oi=`Oi${n?', '+n:''}! 💗 Aqui é ${eu?eu+',':'a equipe'} do Painel da Beleza.`;
 if(tipo==='simples')return`${oi} É o app que organiza agenda, clientes e Pix de quem trabalha com beleza ✨\n\nÉ só abrir esse link e criar a sua conta:\n${APP+t.pagina}`;
 return`${oi} Separei um presente pra você: ${t.oferta}\n${APP+t.pagina}?c=${codigo}`;
}
function ligarPresente(){
 const a=$('#p-enviar');a.href=zapURL(presenteZap,$('#p-texto').value);
 a.textContent=presenteZap?'Mandar no WhatsApp':'Escolher o contato no WhatsApp';
}
function mostrarPresente(tipo,codigo,nome,areas){
 $('#p-previa').src='img/'+presenteDe(tipo,areas).img;
 $('#p-texto').value=textoPresente(tipo,codigo,nome,areas);ligarPresente();$('#p-pronto').hidden=false;$('#p-aviso').textContent='';
}
function regraDoTipo(tipo){
 if(tipo==='simples')return'Leva direto pra criar a conta, sem VIP nem acesso extra. É o mesmo link pra todo mundo, então não entra na lista aqui embaixo.';
 if(tipo==='vipmes'){const a=areasMarcadas();return a.length?`${vipMes(a).nome}. Um link por pessoa, só pra conta nova. No que não for o sisteminha grátis dela, o acesso vai junto. O mês começa quando ela confirmar o e-mail.`:'Marque pelo menos um sisteminha.'}
 if(tipo.startsWith('pac_'))return'Cada link vale para uma pessoa só, com conta nova ou que já tem conta. Libera o acesso (sem VIP) e o tempo começa quando ela entrar.';
 return'Cada link vale para uma conta nova. A semana começa quando ela confirmar o e-mail.';
}
function explicarTipo(){
 const tipo=$('#p-tipo').value;
 $('#p-areas').hidden=tipo!=='vipmes';$('#p-regra').textContent=regraDoTipo(tipo);
 $('#p-criar').textContent=tipo==='simples'?'Pegar o link':'Criar link';
 $('#p-pronto').hidden=true;$('#p-aviso').textContent='';$('#p-erro').textContent='';
}
let convites=[];
async function listarPresentes(){
 try{
  convites=(await chamar('socios_presentes',{senha})).convites||[];
  $('#p-lista').innerHTML=convites.length?convites.map((c,i)=>`<div class="convite"><div><b>${esc(c.para||'Sem nome')}</b><div class="sub">${esc(presenteDe(tipoDe(c),c.vip_areas).nome)}</div><div class="sub">${c.usado?'usado em '+esc(curta(c.usado))+(c.email?' por '+esc(c.email):''):'criado em '+esc(curta(c.criado))+' · ainda não usado'}</div></div>${c.usado?'<span class="selo ok">Usado ✓</span>':`<button type="button" class="mini" data-convite="${i}">Ver mensagem</button>`}</div>`).join(''):'<div class="sub">Nenhum link criado ainda.</div>';
 }catch(e){$('#p-lista').innerHTML=`<div class="err">${esc(e.message)}</div>`}
}
function abrirPresente(){
 presenteZap='';$('#p-nome').value='';$('#p-zap').value='';document.querySelectorAll('#p-areas input').forEach(i=>{i.checked=true});explicarTipo();
 $('#p-lista').innerHTML='<div class="sub">Carregando…</div>';$('#presente').showModal();listarPresentes();
}
async function criarPresente(){
 const b=$('#p-criar'),nome=$('#p-nome').value.trim(),zap=digitos($('#p-zap').value),tipo=$('#p-tipo').value;
 if(zap&&(zap.length<10||zap.length>13)){$('#p-erro').textContent=ERROS.whatsapp;return}
 const areas=areasMarcadas();
 if(tipo==='vipmes'&&!areas.length){$('#p-erro').textContent='Marque pelo menos um sisteminha.';return}
 if(tipo==='simples'){$('#p-erro').textContent='';presenteZap=zap;mostrarPresente(tipo,'',nome);return}
 b.disabled=true;$('#p-erro').textContent='';
 try{
  const r=tipo==='vipmes'?await chamar('socios_presente_vip',{senha,para_quem:nome,areas})
   :await chamar('socios_presente',{senha,para_quem:nome,...PRESENTES[tipo].args});
  presenteZap=zap;mostrarPresente(tipo,r.codigo,nome,r.areas||areas);listarPresentes();
 }catch(e){$('#p-erro').textContent=e.message}
 b.disabled=false;
}
$('#presentear').addEventListener('click',abrirPresente);
$('#p-tipo').addEventListener('change',explicarTipo);
$('#p-areas').addEventListener('change',explicarTipo);
$('#p-criar').addEventListener('click',criarPresente);
$('#p-texto').addEventListener('input',ligarPresente);
$('#p-lista').addEventListener('click',e=>{
 const b=e.target.closest('[data-convite]');if(!b)return;
 const c=convites[+b.dataset.convite];presenteZap='';mostrarPresente(tipoDe(c),c.codigo,c.para,c.vip_areas);$('#p-pronto').scrollIntoView({block:'nearest'});
});
$('#p-copiar').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText($('#p-texto').value);$('#p-aviso').textContent='Mensagem copiada ✓'}
 catch(e){$('#p-texto').select();$('#p-aviso').textContent='Selecionei o texto: é só copiar.'}
});

/* ---------- contato ---------- */
function abrirFicha(p){
 atual=p;$('#ficha-sub').textContent=p.email;$('#f-nome').value=p.nome||'';$('#f-zap').value=p.whatsapp?fone(p.whatsapp):'';$('#f-erro').textContent='';$('#ficha').showModal();
}
async function salvarFicha(){
 const b=$('#f-salvar'),zap=digitos($('#f-zap').value);
 if(zap&&(zap.length<10||zap.length>13)){$('#f-erro').textContent=ERROS.whatsapp;return}
 b.disabled=true;$('#f-erro').textContent='';
 try{await chamar('socios_contato',{senha,pessoa:atual.id,novo_nome:$('#f-nome').value.trim(),novo_whatsapp:zap});await carregar();$('#ficha').close()}
 catch(e){$('#f-erro').textContent=e.message}
 b.disabled=false;
}

/* ---------- excluir conta (perfil fantasma, teste ou quem pediu pra sair): não tem volta ---------- */
let avisoT=0;
function avisar(t){
 const el=$('#toast');el.textContent=t;el.hidden=false;
 clearTimeout(avisoT);avisoT=setTimeout(()=>{el.hidden=true},5000);
}
/* antes de apagar, mostra o que pode indicar que NÃO é um perfil fantasma */
function alertasExcluir(p){
 const l=[],planos=ORDEM.flatMap(a=>{const x=plano(p,a),r=[];
  if(a!==p.area_gratis&&x.acesso_ate)r.push('acesso '+AREAS[a].n+' até '+curta(x.acesso_ate));
  if(x.vip_ate)r.push('VIP '+AREAS[a].n+' até '+curta(x.vip_ate));return r});
 if(planos.length)l.push('Tem plano ativo: '+planos.join(', ')+'.');
 if(p.ultimo&&p.parada<=7)l.push(p.parada===0?'Usou o app hoje.':'Usou o app há '+dia(p.parada)+'.');
 return l;
}
const digitouExcluir=()=>$('#x-confirma').value.trim().toUpperCase()==='EXCLUIR';
function abrirExcluir(){
 const p=atual,desde=diasDe(p.desde);
 $('#x-t').textContent='Excluir a conta de '+(primeiro(p.nome)||p.email)+'?';
 $('#x-sub').textContent=[p.nome,p.email,p.whatsapp?fone(p.whatsapp):'',
  'conta criada '+(desde===0?'hoje':'há '+dia(desde)),
  !p.confirmada?'e-mail não confirmado':!p.ultimo?'nunca entrou':'abriu o app em '+dia(p.dias)].filter(Boolean).join(' · ');
 $('#x-alertas').innerHTML=alertasExcluir(p).map(t=>`<div class="cuidado">⚠️ ${esc(t)}</div>`).join('');
 $('#x-confirma').value='';$('#x-erro').textContent='';$('#x-sim').disabled=true;$('#x-sim').textContent='Excluir de vez';$('#x-nao').disabled=false;
 $('#ficha').close();$('#excluir').showModal();
}
async function excluir(){
 if(!digitouExcluir())return;
 const p=atual,b=$('#x-sim');
 b.disabled=true;b.textContent='Excluindo…';$('#x-nao').disabled=true;$('#x-erro').textContent='';
 try{
  await chamar('socios_excluir',{senha,pessoa:p.id,email_confirma:p.email});
  tirarDaLista(p,'Conta '+p.email+' excluída ✓');
 }catch(e){
  if(e.codigo==='pessoa')tirarDaLista(p,'Essa conta já tinha sido excluída.');
  else if(e.codigo==='senha')sair(e.message);
  else{$('#x-erro').textContent=e.message;b.disabled=false;b.textContent='Excluir de vez';$('#x-nao').disabled=false}
 }
}
function tirarDaLista(p,msg){
 pessoas=pessoas.filter(x=>x.id!==p.id);atual=null;$('#excluir').close();desenhar();avisar(msg);
}
$('#f-excluir').addEventListener('click',abrirExcluir);
$('#x-confirma').addEventListener('input',()=>{$('#x-sim').disabled=!digitouExcluir()});
$('#x-sim').addEventListener('click',excluir);
// enquanto está apagando, o Esc não fecha (pra não parecer que cancelou)
$('#excluir').addEventListener('cancel',e=>{if($('#x-nao').disabled)e.preventDefault()});

/* ---------- Vitrine: ver quem está lá e esconder/devolver um perfil ---------- */
let vit=[],vitFiltro='todas';
const VIT_FILTROS=[['todas','Todas',()=>true],['denunciadas','Denunciadas',v=>v.denuncias>0],['escondidas','Escondidas',v=>v.oculto]];
const MOTIVOS={falso:'perfil falso',spam:'spam',ofensivo:'ofensivo',outro:'outro'};
const CHAVE_OK=/^(?:[a-f0-9]{10}|[a-f0-9]{16})$/;
function estadoVit(v){
 if(v.oculto)return['bad','Escondida'+(v.oculto_motivo==='denuncias'?' (denúncias)':v.oculto_motivo==='socios'?' (por você)':'')];
 if(v.na_vitrine)return['ok','Na Vitrine'];
 return v.cartao_publico?['warn','Só o cartão']:['warn','Fora da Vitrine'];
}
function cartaoVit(v){
 const [cls,txt]=estadoVit(v),ig=/^[a-z0-9._]{1,30}$/.test(v.instagram||'')?v.instagram:'';
 const nome=[v.nome,[v.cidade,v.estado].filter(Boolean).join('/'),v.whatsapp?fone(v.whatsapp):''].filter(Boolean).join(' · ');
 const motivos=(v.motivos||[]).map(m=>MOTIVOS[m]||'outro');
 const tags=[
  v.denuncias>0?`<span class="tag alerta">🚩 ${esc(v.denuncias)} ${v.denuncias===1?'denúncia':'denúncias'}: ${esc(motivos.join(', '))}</span>`:'',
  `<span class="tag">📲 ${esc(v.chamadas)} ${v.chamadas===1?'chamada':'chamadas'}</span>`,
  ...(v.areas||[]).filter(a=>AREAS[a]).map(a=>`<span class="tag">${AREAS[a].i} ${AREAS[a].n}</span>`),
  v.cartao_publico&&CHAVE_OK.test(v.cartao_chave||'')?`<a class="tag link" href="${esc(APP+'c?c='+v.cartao_chave)}" target="_blank" rel="noopener noreferrer">🔗 cartão público</a>`:''
 ].join('');
 return`<article class="card" data-id="${esc(v.id)}">
  <div class="topo"><div class="quem"><div class="nome">${esc(v.negocio)}</div><div class="sub">${esc(nome)}</div>${ig?`<div class="sub">@${esc(ig)}</div>`:''}<div class="sub">${esc(v.email)}</div></div><span class="selo ${cls}">${esc(txt)}</span></div>
  ${v.bio?`<div class="sub bio">${esc(v.bio)}</div>`:''}
  <div class="tags">${tags}</div>
  <div class="acoes"><button type="button" class="mini ${v.oculto?'':'vermelho'}" data-vit="${v.oculto?'devolver':'esconder'}">${v.oculto?'Devolver à Vitrine':'Esconder da Vitrine'}</button></div>
</article>`;
}
function desenharVit(){
 const n=f=>vit.filter(f).length;
 $('#vit-sub').textContent=vit.length?`${vit.length} ${vit.length===1?'perfil':'perfis'} · ${n(v=>v.na_vitrine&&!v.oculto)} na Vitrine · ${n(v=>v.cartao_publico&&!v.oculto)} com cartão público`:'';
 $('#vit-filtros').innerHTML=VIT_FILTROS.map(([k,t,f])=>`<button type="button" data-vf="${k}" class="${k===vitFiltro?'on':''}">${t} (${n(f)})</button>`).join('');
 const f=VIT_FILTROS.find(x=>x[0]===vitFiltro)[2],L=vit.filter(f);
 $('#vit-lista').innerHTML=L.length?L.map(cartaoVit).join(''):`<div class="vazio">${vit.length?(vitFiltro==='denunciadas'?'Nenhuma denúncia pendente 🎉':'Nenhum perfil escondido.'):'Ninguém entrou na Vitrine ainda.'}</div>`;
}
async function abrirVitrine(){
 $('#vit-erro').textContent='';$('#vit-lista').innerHTML='<div class="vazio">Carregando…</div>';$('#vit-filtros').innerHTML='';$('#vit-sub').textContent='';
 $('#vit').showModal();
 try{vit=(await chamar('socios_vitrine',{senha})).lista||[];desenharVit()}
 catch(e){if(e.codigo==='senha'){sair(e.message);return}$('#vit-lista').innerHTML='';$('#vit-erro').textContent=e.message}
}
async function moderarVit(b){
 const art=b.closest('[data-id]'),v=vit.find(x=>x.id===art.dataset.id);if(!v)return;
 const esconder=b.dataset.vit==='esconder';
 if(!certeza(b,esconder?'Esconder da Vitrine':'Devolver à Vitrine'))return;
 b.disabled=true;$('#vit-erro').textContent='';
 try{
  await chamar('socios_vitrine_moderar',{senha,pessoa:v.id,esconder});
  v.oculto=esconder;v.oculto_motivo=esconder?'socios':null;
  if(!esconder){v.denuncias=0;v.motivos=[]}
  desenharVit();avisar(esconder?'Escondida da Vitrine ✓':'Devolvida à Vitrine ✓');
 }catch(e){
  if(e.codigo==='senha'){sair(e.message);return}
  b.disabled=false;b.textContent=esconder?'Esconder da Vitrine':'Devolver à Vitrine';$('#vit-erro').textContent=e.message;
 }
}

/* ---------- entrada e eventos ---------- */
function sair(msg){
 senha='';pessoas=[];vit=[];vitFiltro='todas';guarda.por(SESSAO,'make-socios','');
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 $('#lista').innerHTML='';$('#vit-lista').innerHTML='';$('#vit-sub').textContent='';$('#nums').innerHTML='';$('#porarea').textContent='';$('#pl-areas').innerHTML='';$('#pl-sub').textContent='';$('#busca').value='';$('#p-lista').innerHTML='';$('#p-texto').value='';convites=[];$('#x-sub').textContent='';$('#x-alertas').innerHTML='';$('#toast').hidden=true;atual=null;
 $('#painel').hidden=true;$('#porta').hidden=false;$('#senha').value='';$('#erro').textContent=msg||'';
}
async function entrar(s){
 const b=$('#entrar');b.disabled=true;b.textContent='Aguarde…';$('#erro').textContent='';
 senha=s;
 try{await carregar();guarda.por(SESSAO,'make-socios',s);$('#senha').value=''}
 catch(e){if(e.codigo==='senha')sair(e.message);else{senha='';$('#erro').textContent=e.message}}
 b.disabled=false;b.textContent='Entrar';
}
async function atualizar(){
 const b=$('#atualizar');b.disabled=true;
 try{await carregar()}catch(e){if(e.codigo==='senha')sair(e.message);else $('#atualizado').textContent=e.message}
 b.disabled=false;
}
$('#porta').addEventListener('submit',e=>{e.preventDefault();const s=$('#senha').value;if(s)entrar(s);else $('#erro').textContent='Digite a senha.'});
$('#atualizar').addEventListener('click',atualizar);
$('#vit-abrir').addEventListener('click',abrirVitrine);
$('#vit-filtros').addEventListener('click',e=>{const b=e.target.closest('[data-vf]');if(b){vitFiltro=b.dataset.vf;desenharVit()}});
$('#vit-lista').addEventListener('click',e=>{const b=e.target.closest('[data-vit]');if(b&&!b.disabled)moderarVit(b)});
$('#sair').addEventListener('click',()=>sair());
$('#busca').addEventListener('input',listar);
$('#filtros').addEventListener('click',e=>{const b=e.target.closest('[data-filtro]');if(b){filtro=b.dataset.filtro;desenhar()}});
$('#lista').addEventListener('click',e=>{
 const b=e.target.closest('[data-faz]');if(!b)return;
 const p=pessoas.find(x=>x.id===b.closest('[data-id]').dataset.id);if(!p)return;
 const f=b.dataset.faz;
 if(f==='planos')abrirPlanos(p);else if(f==='ficha')abrirFicha(p);else abrirMsg(p,f==='renovar');
});
$('#planos').addEventListener('click',e=>{const b=e.target.closest('[data-item]');if(b&&!b.disabled)ajustar(b)});
$('#pl-trocar').addEventListener('click',trocarGratis);
$('#modelo').addEventListener('change',escreverMsg);
$('#assina').addEventListener('input',()=>{guarda.por(LOCAL,'make-socios-assina',$('#assina').value.trim());escreverMsg()});
$('#texto').addEventListener('input',ligarZap);
$('#zap').addEventListener('click',()=>marcarChamada(atual));
$('#copiar').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText($('#texto').value);$('#msg-aviso').textContent='Mensagem copiada ✓'}
 catch(e){$('#texto').select();$('#msg-aviso').textContent='Selecionei o texto: é só copiar.'}
});
$('#f-salvar').addEventListener('click',salvarFicha);
document.querySelectorAll('[data-fecha]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&senha&&!$('#painel').hidden&&Date.now()-lidoEm>60000)atualizar()});

const salva=guarda.ler(SESSAO,'make-socios');if(salva)entrar(salva);
})();
