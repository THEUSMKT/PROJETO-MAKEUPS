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

/* ---------- mensagens prontas: {nome} {quem} {dias} {link} ---------- */
const MODELOS={
 confirmar:['Falta confirmar o e-mail',[
  ['Olhar a caixa de entrada','Oi, {nome}! 💗 Aqui é {quem} do Painel da Make. Vi que faltou confirmar o seu e-mail. Dá uma olhada na caixa de entrada e no spam. Se não achar, me avisa que eu te ajudo 😉'],
  ['Conta quase pronta','Oi, {nome}! Sua conta no Painel da Make está quase pronta ✨ Só falta tocar no link que chegou no seu e-mail. Depois é entrar aqui: {link}']]],
 nunca:['Criou a conta e não entrou',[
  ['Oferecer ajuda pra começar','Oi, {nome}! 💗 Aqui é {quem} do Painel da Make. Vi que sua conta está criada, mas você ainda não entrou. Quer uma mãozinha pra começar? É rapidinho: {link}'],
  ['Agenda te esperando','Oi, {nome}! Sua agenda de make está te esperando ✨ Entre com o seu e-mail aqui: {link}\nSe travar em alguma coisa, me chama que eu te ajudo.']]],
 leve:['Parada há 2 ou 3 dias',[
  ['Anotar a semana','Oi, {nome}! 💗 Aqui é {quem} do Painel da Make. Tudo certo por aí? Já anotou os atendimentos desta semana? {link}'],
  ['Conferir amanhã','{nome}, tira 1 minutinho hoje pra conferir a agenda de amanhã no app ✨ {link}'],
  ['Confirmar cliente','Oi, {nome}! Tem cliente pra confirmar esses dias? No app você manda a mensagem de confirmação em um toque 😉 {link}']]],
 media:['Parada há 4 a 7 dias',[
  ['Ficou com dúvida?','Oi, {nome}! Aqui é {quem} do Painel da Make. Faz {dias} dias que você não aparece por lá 👀 Ficou alguma dúvida? Me conta que eu te ajudo.'],
  ['Organizar a semana','{nome}, bora organizar a semana? Anote os próximos atendimentos e deixe tudo num lugar só 💄 {link}'],
  ['Pix do sinal','Oi, {nome}! Você já testou o Pix do sinal no app? Ajuda um monte contra furo de cliente 💸 {link}']]],
 longa:['Parada há 8 a 14 dias',[
  ['O que faltou?','Oi, {nome}! Aqui é {quem} do Painel da Make. Faz {dias} dias que não te vejo por lá 🥹 O que faltou no app pra te ajudar de verdade? Sua opinião vale ouro.'],
  ['Voltar hoje','Oi, {nome}! Que tal voltar hoje? Cadastre só o seu próximo atendimento e vá no seu ritmo ✨ {link}']]],
 sumida:['Parada há 15 dias ou mais',[
  ['Mostrar de novo','Oi, {nome}! 💗 Aqui é {quem} do Painel da Make. Faz um tempinho que você não entra. Quer que eu te mostre de novo, em 5 minutinhos, como ele pode te poupar trabalho?'],
  ['Por que parou?','{nome}, tudo bem? Estou melhorando o Painel da Make e queria te ouvir: o que fez você parar de usar? Pode ser bem sincera 🙏']]]
};
const faixa=p=>!p.confirmada?'confirmar':!p.ultimo?'nunca':p.parada<=3?'leve':p.parada<=7?'media':p.parada<=14?'longa':'sumida';
const primeiro=n=>String(n||'').trim().split(/\s+/)[0];
function preencher(modelo,p,eu){
 const nome=primeiro(p.nome),v={nome,dias:String(p.parada),link:APP,quem:eu?eu+',':'a equipe'};
 let t=modelo;
 if(!nome)t=t.replace(/, \{nome\}/g,'').replace(/^\{nome\}, (.)/,(m,l)=>l.toUpperCase());
 return t.replace(/\{(nome|dias|link|quem)\}/g,(m,k)=>v[k]);
}

/* ---------- banco ---------- */
const ERROS={senha:'Senha errada. Confira as letras maiúsculas.',espere:'Muitas tentativas erradas. Espere uns 15 minutos.',whatsapp:'Número inválido. Use DDD + número.',pessoa:'Essa conta não existe mais.'};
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
const restam=p=>Math.round((Date.parse(p.vip_ate)-Date.parse(hoje))/864e5);
const diasDe=data=>Math.max(0,Math.round((Date.parse(hoje)-Date.parse(data))/864e5));
const parada=p=>p.parada>=2;
const FILTROS=[['todas','Todas',()=>true],['paradas','Paradas 2+ dias',parada],['ativas','Ativas',p=>!parada(p)&&!!p.ultimo],['vip','👑 VIP',p=>!!p.vip_ate]];
function selo(p){
 const c=p.parada>=8?'bad':p.parada>=2?'warn':'ok';
 const t=!p.ultimo?'Nunca entrou':p.parada===0?'Acessou hoje':p.parada===1?'Acessou ontem':'Parada há '+dia(p.parada);
 return`<span class="selo ${!p.ultimo&&c==='ok'?'warn':c}">${t}</span>`;
}
const rotuloVip=p=>p.vip_ate?'👑 Somar +1 mês de VIP':'👑 Ativar VIP (1 mês)';
function cartao(p){
 const desde=diasDe(p.desde),tags=[];
 tags.push(`<span class="tag">${p.ultimo?(desde===0?'Começou hoje':'Usa há '+dia(desde)):'Conta criada '+(desde===0?'hoje':'há '+dia(desde))}</span>`);
 tags.push(`<span class="tag${p.sequencia>0?' fogo':''}">${p.sequencia>0?'🔥 Sequência: '+dia(p.sequencia):'Sem sequência'}</span>`);
 if(p.dias>0)tags.push(`<span class="tag">Abriu em ${dia(p.dias)}</span>`);
 if(p.vip_ate){const r=restam(p);tags.push(`<span class="tag ${r<=2?'alerta':'fogo'}">👑 VIP: ${r<=0?'acaba hoje':r===1?'falta 1 dia':'faltam '+r+' dias'} (até ${esc(curta(p.vip_ate))})</span>`)}
 if(!p.confirmada)tags.push('<span class="tag alerta">E-mail não confirmado</span>');
 if(p.contatada){const n=diasDe(p.contatada);tags.push(`<span class="tag">✓ Chamada ${n===0?'hoje':'há '+dia(n)}</span>`)}
 return`<article class="card" data-id="${esc(p.id)}">
  <div class="topo"><div class="quem"><div class="nome">${esc(p.nome||'Sem nome')}</div>
   <div class="sub">${p.studio?esc(p.studio)+' · ':''}${esc(p.email)}</div>
   <div class="sub">${p.whatsapp?'WhatsApp: '+esc(fone(p.whatsapp)):'Sem WhatsApp salvo'}</div></div>${selo(p)}</div>
  <div class="tags">${tags.join('')}</div>
  <div class="acoes">${parada(p)?'<button type="button" class="btn" data-faz="msg">💬 Chamar no WhatsApp</button>':''}<button type="button" class="mini" data-faz="vip">${rotuloVip(p)}</button><button type="button" class="mini" data-faz="ficha">Editar contato</button></div>
 </article>`;
}
function desenhar(){
 $('#porta').hidden=true;$('#painel').hidden=false;
 $('#atualizado').textContent='Atualizado às '+new Date(lidoEm).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
 const n=f=>pessoas.filter(f).length;
 $('#nums').innerHTML=[[pessoas.length,'contas'],[n(p=>p.ultimo&&p.parada===0),'hoje'],[n(parada),'paradas 2+'],[n(p=>!p.ultimo),'nunca entrou']].map(([v,t])=>`<div class="num"><b>${v}</b><span>${t}</span></div>`).join('');
 $('#filtros').innerHTML=FILTROS.map(([k,t,f])=>`<button type="button" data-filtro="${k}" class="${k===filtro?'on':''}">${t} (${n(f)})</button>`).join('');
 listar();
}
function listar(){
 const q=$('#busca').value.trim().toLowerCase(),qd=digitos(q);
 const f=FILTROS.find(x=>x[0]===filtro)[2];
 const L=pessoas.filter(p=>f(p)&&(!q||[p.nome,p.studio,p.email].some(v=>String(v||'').toLowerCase().includes(q))||(qd.length>=4&&digitos(p.whatsapp).includes(qd))));
 const chamadaHoje=p=>p.contatada===hoje?1:0;
 L.sort(filtro==='vip'?(a,b)=>restam(a)-restam(b):filtro==='paradas'?(a,b)=>chamadaHoje(a)-chamadaHoje(b)||a.parada-b.parada:(a,b)=>a.parada-b.parada||b.sequencia-a.sequencia);
 $('#lista').innerHTML=L.length?L.map(cartao).join(''):`<div class="vazio">${q?'Ninguém com essa busca.':filtro==='paradas'?'Ninguém parada há 2 dias ou mais 🎉':filtro==='vip'?'Ninguém com VIP ativo agora.':'Nenhuma conta por aqui ainda.'}</div>`;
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
function abrirMsg(p){
 atual=p;
 $('#msg-t').textContent='Chamar '+(primeiro(p.nome)||p.email);
 $('#msg-sub').textContent=(p.ultimo?'Parada há '+dia(p.parada):'Ainda não entrou no app')+(p.whatsapp?' · '+fone(p.whatsapp):' · sem WhatsApp salvo');
 $('#assina').value=guarda.ler(LOCAL,'make-socios-assina');
 const sugerida=faixa(p),ordem=[sugerida,...Object.keys(MODELOS).filter(k=>k!==sugerida)];
 $('#modelo').innerHTML=ordem.map(k=>`<optgroup label="${esc(MODELOS[k][0]+(k===sugerida?' (indicada)':''))}">${MODELOS[k][1].map((m,i)=>`<option value="${k}:${i}">${esc(m[0])}</option>`).join('')}</optgroup>`).join('');
 $('#msg-aviso').textContent='';escreverMsg();$('#msg').showModal();
}
async function marcarChamada(p){
 p.contatada=hoje;listar();
 try{await chamar('socios_chamei',{senha,pessoa:p.id})}catch(e){$('#msg-aviso').textContent='Não consegui marcar como chamada: '+e.message}
}

/* ---------- VIP pago (R$ 19,90 por mês): cada ativação soma 1 mês; dois toques pra não ativar sem querer ---------- */
async function liberarVip(p,b){
 if(!b.dataset.certeza){
  b.dataset.certeza='1';b.textContent='Toque de novo pra confirmar';
  setTimeout(()=>{delete b.dataset.certeza;b.textContent=rotuloVip(p)},4000);return;
 }
 b.disabled=true;
 try{const r=await chamar('socios_liberar_vip',{senha,pessoa:p.id});p.vip_ate=r.vip_ate;listar();$('#atualizado').textContent='VIP de '+(primeiro(p.nome)||p.email)+' liberado até '+curta(r.vip_ate)+' ✓'}
 catch(e){b.disabled=false;$('#atualizado').textContent=e.message}
}

/* ---------- convite com 1 semana de VIP: um link por pessoa ---------- */
const linkPresente=c=>APP+'presente.html?c='+c;
let presenteZap='';
function textoPresente(codigo,nome){
 const n=primeiro(nome),eu=guarda.ler(LOCAL,'make-socios-assina');
 return`Oi${n?', '+n:''}! 💗 Aqui é ${eu?eu+',':'a equipe'} do Painel da Make. Separei um presente pra você: 1 semana de VIP no app que organiza agenda, clientes e Pix de maquiadora ✨\n\nÉ só criar a sua conta por esse link:\n${linkPresente(codigo)}`;
}
function ligarPresente(){
 const a=$('#p-enviar');a.href=zapURL(presenteZap,$('#p-texto').value);
 a.textContent=presenteZap?'Mandar no WhatsApp':'Escolher o contato no WhatsApp';
}
function mostrarPresente(codigo,nome){
 $('#p-texto').value=textoPresente(codigo,nome);ligarPresente();$('#p-pronto').hidden=false;$('#p-aviso').textContent='';
}
let convites=[];
async function listarPresentes(){
 try{
  convites=(await chamar('socios_presentes',{senha})).convites||[];
  $('#p-lista').innerHTML=convites.length?convites.map((c,i)=>`<div class="convite"><div><b>${esc(c.para||'Sem nome')}</b><div class="sub">${c.usado?'usado em '+esc(curta(c.usado))+(c.email?' por '+esc(c.email):''):'criado em '+esc(curta(c.criado))+' · ainda não usado'}</div></div>${c.usado?'<span class="selo ok">Usado ✓</span>':`<button type="button" class="mini" data-convite="${i}">Ver mensagem</button>`}</div>`).join(''):'<div class="sub">Nenhum convite criado ainda.</div>';
 }catch(e){$('#p-lista').innerHTML=`<div class="err">${esc(e.message)}</div>`}
}
function abrirPresente(){
 presenteZap='';$('#p-nome').value='';$('#p-zap').value='';$('#p-erro').textContent='';$('#p-aviso').textContent='';$('#p-pronto').hidden=true;
 $('#p-lista').innerHTML='<div class="sub">Carregando…</div>';$('#presente').showModal();listarPresentes();
}
async function criarPresente(){
 const b=$('#p-criar'),nome=$('#p-nome').value.trim(),zap=digitos($('#p-zap').value);
 if(zap&&(zap.length<10||zap.length>13)){$('#p-erro').textContent=ERROS.whatsapp;return}
 b.disabled=true;$('#p-erro').textContent='';
 try{
  const r=await chamar('socios_presente',{senha,para_quem:nome});
  presenteZap=zap;mostrarPresente(r.codigo,nome);listarPresentes();
 }catch(e){$('#p-erro').textContent=e.message}
 b.disabled=false;
}
$('#presentear').addEventListener('click',abrirPresente);
$('#p-criar').addEventListener('click',criarPresente);
$('#p-texto').addEventListener('input',ligarPresente);
$('#p-lista').addEventListener('click',e=>{
 const b=e.target.closest('[data-convite]');if(!b)return;
 const c=convites[+b.dataset.convite];presenteZap='';mostrarPresente(c.codigo,c.para);$('#p-pronto').scrollIntoView({block:'nearest'});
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

/* ---------- entrada e eventos ---------- */
function sair(msg){
 senha='';pessoas=[];guarda.por(SESSAO,'make-socios','');
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 $('#lista').innerHTML='';$('#nums').innerHTML='';$('#busca').value='';$('#p-lista').innerHTML='';$('#p-texto').value='';convites=[];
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
$('#sair').addEventListener('click',()=>sair());
$('#busca').addEventListener('input',listar);
$('#filtros').addEventListener('click',e=>{const b=e.target.closest('[data-filtro]');if(b){filtro=b.dataset.filtro;desenhar()}});
$('#lista').addEventListener('click',e=>{
 const b=e.target.closest('[data-faz]');if(!b)return;
 const p=pessoas.find(x=>x.id===b.closest('[data-id]').dataset.id);if(!p)return;
 if(b.dataset.faz==='vip')liberarVip(p,b);else(b.dataset.faz==='msg'?abrirMsg:abrirFicha)(p);
});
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
