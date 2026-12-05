/* cabelo.js — o que só o sisteminha de cabelo tem: ficha do fio, fórmula e pausa de cada química,
   cronograma capilar, calculadora de custo e lucro (VIP), antes e depois (VIP) e encaixe na pausa (VIP). */
(()=>{'use strict';
const MK=window.MK,{esc,brl,pad,parsePrice,first,uuid,hhmm,dayKey}=MK.u;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const App=()=>MK.app;
const AR=()=>MK.areas.AREAS.cabelo;
const meu=()=>App().area()==='cabelo';
const eVip=()=>!!(window.Vip&&Vip.ativo('cabelo'));
const temVip=()=>!!(window.Vip&&Vip.disponivel);
const quimico=k=>AR().quimicos.includes(k);
const val=id=>{const e=$('#'+id);return e?e.value.trim():''};
const min=v=>{const n=parseInt(v);return n>0?Math.min(600,n):0};
const num=n=>n?String(Math.round(n*100)/100).replace('.',','):'';

const FIOS=['Liso','Ondulado','Cacheado','Crespo'];
const ESPESSURAS=['Fino','Médio','Grosso'];
const CONDICOES=['Saudável','Ressecado','Sem brilho','Danificado'];
const chips=(grupo,lista,sel)=>`<div class="chips" data-grupo="${grupo}">${lista.map(v=>`<button type="button" class="chip${sel===v?' on':''}" data-cab="chip" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>`;

/* ---------- atendimento: fórmula e tempo de pausa ---------- */
const TEMPOS={coloracao:[30,35],mechas:[90,40],quimica:[60,40]};
function formAppt(a){
 const d=(a&&a.detalhes)||{};
 return`<label for="f-recipe" id="cab-rotulo">Anotações do cabelo</label><textarea id="f-recipe" maxlength="1200">${esc(a?a.recipe||'':'')}</textarea>
  <div id="cab-tempos" hidden><div class="row2"><div><label for="f-aplic">Aplicação (min)</label><input id="f-aplic" type="number" inputmode="numeric" min="0" max="600" value="${esc(d.aplicacao_min||'')}"></div><div><label for="f-pausa">Pausa (min)</label><input id="f-pausa" type="number" inputmode="numeric" min="0" max="600" value="${esc(d.pausa_min||'')}"></div></div>
  <div class="hint">É o tempo que ela fica esperando agir. ${eVip()?'A agenda libera esse intervalo pra encaixe.':'No VIP, dá pra encaixar outra cliente nesse intervalo.'}</div></div>
  <div class="chips"><button type="button" class="chip" data-cab="repetir" id="cab-repetir">Repetir a última dela</button></div>`;
}
function aoMudarKind(kind){
 const cx=$('#cab-tempos');if(!cx)return;
 const q=quimico(kind),F=App().form();
 cx.hidden=!q;
 $('#cab-rotulo').textContent=q?'Fórmula usada':'Anotações do cabelo';
 $('#f-recipe').placeholder=q?'Ex.: 30 g 7.0 + 15 g 7.43 + 45 ml OX 20 vol':'Ex.: camadas longas, máquina 2 na nuca';
 $('#cab-repetir').textContent=q?'Repetir a última fórmula':'Repetir a última dela';
 // atendimento novo com química: já sugere os tempos, ela ajusta
 const a=$('#f-aplic'),p=$('#f-pausa');
 if(F&&!F.id){
  const [ta,tp]=q?TEMPOS[kind]:['',''];
  if(!a.dataset.dela)a.value=ta;if(!p.dataset.dela)p.value=tp;
 }
}
function lerAppt(){
 const F=App().form(),det={...(F.det||{})},recipe=val('f-recipe')||null;
 delete det.aplicacao_min;delete det.pausa_min;
 if(quimico(F.kind)){const a=min(val('f-aplic')),p=min(val('f-pausa'));if(a)det.aplicacao_min=a;if(p)det.pausa_min=p}
 return{recipe,detalhes:det};
}
const ultimaFormula=cid=>App().atendimentos().filter(a=>a.client_id===cid&&quimico(a.kind)&&(a.recipe||'').trim()).sort((x,y)=>+App().inicio(y)-+App().inicio(x))[0]||null;
function repetir(){
 const A=App(),F=A.form(),c=A.acharCliente($('#f-client').value,$('#f-phone').value);
 const u=c&&((quimico(F.kind)&&ultimaFormula(c.id))||A.ultimoComReceita(c.id));
 if(!u){A.toast('Ainda não tem nada anotado dela.');return}
 $('#f-recipe').value=u.recipe;
 const d=u.detalhes||{};
 if(quimico(F.kind)){if(d.aplicacao_min)$('#f-aplic').value=d.aplicacao_min;if(d.pausa_min)$('#f-pausa').value=d.pausa_min}
 A.toast('Copiei a de '+A.diaCurto(A.inicio(u))+' ✓');
}
const botoesAppt=a=>temVip()?`<div class="actions" style="margin-top:8px">${quimico(a.kind)?`<button type="button" class="btn ghost" data-cab="calc" data-id="${esc(a.id)}">🧮 Custo e lucro</button>`:''}<button type="button" class="btn ghost" data-cab="ad" data-id="${esc(a.id)}">📸 Antes e depois</button></div>`:'';

/* ---------- pausa da tinta: o encaixe (VIP) ---------- */
/* intervalo livre de um atendimento: começa quando termina de aplicar */
function pausaDe(a){
 const d=a.detalhes||{},p=+d.pausa_min||0;if(!p||!quimico(a.kind))return null;
 const ini=+App().inicio(a)+(+d.aplicacao_min||0)*60000,fim=Math.min(ini+p*60000,+App().fim(a));
 return fim>ini?{ini,fim}:null;
}
const cabe=(dentro,fora)=>{const p=pausaDe(fora);return!!p&&+App().inicio(dentro)>=p.ini&&+App().fim(dentro)<=p.fim};
const semChoque=(a,b)=>eVip()&&(cabe(a,b)||cabe(b,a));
/* pausas de hoje em diante que ainda não têm ninguém encaixado */
function livre(a){
 const p=pausaDe(a);if(!p||p.fim<=Date.now()||a.status==='concluido'||!App().vivo(a))return null;
 const ocupado=App().atendimentos().some(b=>b.id!==a.id&&App().vivo(b)&&+App().inicio(b)<p.fim&&+App().fim(b)>p.ini);
 return ocupado?null:p;
}
const faixa=p=>`${hhmm(new Date(p.ini))} às ${hhmm(new Date(p.fim))}`;
const botaoEncaixe=a=>`<button type="button" class="btn sm" data-cab="encaixar" data-id="${esc(a.id)}">Encaixar</button>`;
function linhaCard(a){
 if(!eVip())return'';
 const p=livre(a);
 return p?`<div class="encaixe"><span>⏱️ Livre das ${faixa(p)}</span>${botaoEncaixe(a)}</div>`:'';
}
function encaixar(id){
 const a=App().atendimentos().find(x=>x.id===id),p=a&&pausaDe(a);if(!p)return;
 const d=new Date(p.ini),dur=Math.floor((p.fim-p.ini)/60000);
 App().novoAtendimento(null,{date:dayKey(d),time:hhmm(d),dur,kind:'corte'});
}
function atencao(){
 if(!eVip())return[];
 const hoje=dayKey(new Date());
 return App().atendimentos().filter(a=>dayKey(App().inicio(a))===hoje&&livre(a)).slice(0,2)
  .map(a=>`<div class="card cli"><div><div class="nm" style="font-weight:650">⏱️ Livre das ${faixa(livre(a))}</div><div class="sub">Pausa de ${esc(a.client_name)}</div></div>${botaoEncaixe(a)}</div>`);
}
const badges=a=>{const p=App().mod('receita')&&pausaDe(a);return p&&a.status!=='concluido'?`<span class="badge">⏱️ pausa ${Math.round((p.fim-p.ini)/60000)} min</span>`:''};
function explicarEncaixe(){
 if(!Vip.exigir('Encaixe na pausa da tinta'))return;
 const l=App().atendimentos().filter(livre).sort((a,b)=>+App().inicio(a)-+App().inicio(b)).slice(0,6);
 App().openSheet(`<div id="cab"><h2>Encaixe na pausa ⏱️</h2>
  <div class="hint">Quando você anota o tempo de pausa numa coloração, mechas ou alisamento, a agenda mostra o intervalo livre e deixa marcar outra cliente ali sem acusar choque.</div>
  <div class="sec2">Próximos intervalos livres</div>
  ${l.length?l.map(a=>`<div class="card cli"><div><div class="nm" style="font-weight:650">${App().diaNome(App().inicio(a))} · ${faixa(pausaDe(a))}</div><div class="sub">Pausa de ${esc(a.client_name)}</div></div>${botaoEncaixe(a)}</div>`).join(''):'<div class="hint">Nenhum por enquanto.</div>'}</div>`);
}

/* ---------- ficha da cliente ---------- */
function formCliente(c){
 const f=(c&&c.ficha)||{};
 return`<label>Tipo de fio</label>${chips('fio',FIOS,f.fio)}
  <label>Espessura</label>${chips('espessura',ESPESSURAS,f.espessura)}
  <label>Como o cabelo está</label>${chips('condicao',CONDICOES,f.condicao)}
  <div class="row2"><div><label for="c-cor">Cor atual</label><input id="c-cor" maxlength="60" value="${esc(f.cor||'')}" placeholder="Ex.: 7.0"></div><div><label for="c-brancos">Fios brancos (%)</label><input id="c-brancos" type="number" inputmode="numeric" min="0" max="100" value="${esc(f.brancos!=null?f.brancos:'')}"></div></div>
  <label for="c-all">Alergias e teste de mecha</label><input id="c-all" value="${esc(c?c.allergies||'':'')}" placeholder="Ex.: teste ok em 02/05, alergia a amônia">
  <label for="c-dias">Chamar pro retoque após (dias)</label><input id="c-dias" type="number" inputmode="numeric" min="10" max="365" value="${esc(f.retorno_dias||'')}" placeholder="Padrão: ${esc(App().cfg().retorno_dias)}">`;
}
function lerCliente(){
 const F=App().form(),f={...(F.ficha||{})},dias=parseInt(val('c-dias')),br=parseInt(val('c-brancos'));
 f.cor=val('c-cor');
 if(br>=0)f.brancos=Math.min(100,br);else delete f.brancos;
 if(dias)f.retorno_dias=Math.min(365,Math.max(10,dias));else delete f.retorno_dias;
 for(const k of ['fio','espessura','condicao','cor'])if(!f[k])delete f[k];
 return{ficha:f};
}
function clienteExtra(c){
 const f=c.ficha||{},u=ultimaFormula(c.id);
 return`${u?`<div class="card" style="margin-top:14px"><div class="sub">Última fórmula · ${App().diaCurto(App().inicio(u))}</div><div style="margin-top:3px;white-space:pre-wrap">${esc(u.recipe.slice(0,300))}</div></div>`:''}
  <button type="button" class="vip-item" data-cab="crono" data-cid="${esc(c.id)}"><i>📅</i><span><b>Cronograma capilar</b><small>${f.cronograma?'Já montado: ver ou refazer':'Monte e mande pra ela'}</small></span><em>›</em></button>
  ${temVip()?`<button type="button" class="vip-item" data-cab="ad" data-cid="${esc(c.id)}"><i>📸</i><span><b>Antes e depois</b><small>Duas fotos viram um post com a sua marca</small></span><em>${eVip()?'›':'🔒'}</em></button>`:''}`;
}

/* ---------- cronograma capilar ---------- */
const NOMES={H:'Hidratação',N:'Nutrição',R:'Reconstrução'};
const FOCO={'Saudável':'manter a saúde do fio','Ressecado':'devolver água (hidratar)','Sem brilho':'devolver óleo e brilho (nutrir)','Danificado':'repor massa (reconstruir)'};
const SEQ={
 2:{'Saudável':'HNHHHNHR','Ressecado':'HHNHHNHR','Sem brilho':'HNHNHNHR','Danificado':'HRNHHRNH'},
 3:{'Saudável':'HNHHHNHNHHHR','Ressecado':'HHNHHNHHNHHR','Sem brilho':'HNHNHNHNHNHR','Danificado':'HRNHHRNHHRNH'}
};
let crono=null;
function textoCrono(nome,condicao,vezes){
 const s=SEQ[vezes][condicao],semanas=[0,1,2,3].map(i=>`Semana ${i+1}: ${s.slice(i*vezes,(i+1)*vezes).split('').map(l=>NOMES[l]).join(' • ')}`);
 return`Cronograma capilar de ${nome} — 4 semanas 💆‍♀️\nFoco: ${FOCO[condicao]}\n\n${semanas.join('\n')}\n\nHidratação: máscara hidratante.\nNutrição: máscara com óleos ou manteigas.\nReconstrução: máscara com proteína ou queratina.\n\nQualquer dúvida me chama! — ${App().marca()}`;
}
function cronograma(cid){
 const A=App(),c=cid?A.cliente(cid):null;
 if(!c){
  const l=[...A.clientes()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  A.openSheet(`<div id="cab"><h2>Cronograma capilar 📅</h2><div class="hint">Pra qual cliente?</div>
   ${l.length?l.map(x=>`<button type="button" class="vip-item" data-cab="crono" data-cid="${esc(x.id)}"><i>💆‍♀️</i><span><b>${esc(x.name)}</b><small>${esc((x.ficha&&x.ficha.condicao)||'Sem ficha ainda')}</small></span><em>›</em></button>`).join(''):'<div class="hint">Cadastre uma cliente primeiro, na aba Clientes.</div>'}</div>`);
  return;
 }
 const f=c.ficha||{},g=f.cronograma||{};
 crono={cid:c.id,condicao:g.condicao||f.condicao||'Saudável',vezes:g.vezes||2};
 A.openSheet(`<div id="cab"><h2>Cronograma de ${esc(first(c.name))} 📅</h2>
  <label>Como o cabelo está</label>${chips('crono-cond',CONDICOES,crono.condicao)}
  <label>Quantas vezes por semana</label><div class="chips" data-grupo="crono-vezes">${[2,3].map(v=>`<button type="button" class="chip${crono.vezes===v?' on':''}" data-cab="chip" data-v="${v}">${v}x</button>`).join('')}</div>
  <label for="cr-texto">Texto pra ela (pode mudar o que quiser)</label><textarea id="cr-texto" rows="14" maxlength="2000">${esc(g.texto||textoCrono(first(c.name),crono.condicao,crono.vezes))}</textarea>
  <div class="hint">É uma base pra você começar. Ajuste com o seu olhar de profissional.</div>
  <div class="actions"><button type="button" class="btn zap" data-cab="crono-zap">Mandar no WhatsApp</button><button type="button" class="btn ghost" data-cab="crono-salvar">Salvar</button></div></div>`);
}
const refazerCrono=()=>{const c=App().cliente(crono.cid);if(c)$('#cr-texto').value=textoCrono(first(c.name),crono.condicao,crono.vezes)};
async function salvarCrono(quieto){
 const A=App(),c=A.cliente(crono.cid);if(!c)return;
 if(A.semAcesso()){if(!quieto)A.barrado();return}
 const ficha={...(c.ficha||{}),condicao:crono.condicao,cronograma:{texto:val('cr-texto'),condicao:crono.condicao,vezes:crono.vezes,em:dayKey(new Date())}};
 const ok=await A.mut(()=>{c.ficha=ficha},()=>MK.db.upd('clients',c.id,{ficha}));
 if(ok!==false&&!quieto){A.som('save');A.toast('Cronograma salvo ✓')}
}

/* ---------- calculadora de custo e lucro (VIP) ---------- */
let calc=null;
const linhaProd=(i={})=>`<div class="calc-item"><div class="calc-topo"><input class="k-n" list="l-prod" maxlength="80" placeholder="Produto (ex.: Coloração 7.0)" value="${esc(i.n||'')}" aria-label="Produto"><button type="button" class="x" data-cab="tirar" aria-label="Tirar produto">×</button></div>
 <div class="row3"><div><label>Pacote (R$)</label><input class="k-p" inputmode="decimal" value="${num(i.p)}" aria-label="Preço do pacote"></div><div><label>Vem (g ou ml)</label><input class="k-t" inputmode="decimal" value="${num(i.t)}" aria-label="Tamanho do pacote"></div><div><label>Usou (g ou ml)</label><input class="k-u" inputmode="decimal" value="${num(i.u)}" aria-label="Quanto usou"></div></div></div>`;
function calculadora(id){
 if(!Vip.exigir('Custo e lucro da química'))return;
 const A=App(),a=id?A.atendimentos().find(x=>x.id===id):null,salvo=(a&&a.detalhes&&a.detalhes.calc)||{};
 calc={id:a?a.id:null};
 A.openSheet(`<div id="cab"><h2>Custo e lucro 🧮</h2>
  ${a?`<div class="hint">${esc(a.client_name)} · ${esc(A.nomeServico(a))} · ${A.diaCurto(A.inicio(a))}</div>`:''}
  <datalist id="l-prod">${A.produtos().map(p=>`<option value="${esc(p.nome)}">`).join('')}</datalist>
  <div id="k-itens">${((salvo.itens&&salvo.itens.length)?salvo.itens:[{}]).map(linhaProd).join('')}</div>
  <button type="button" class="chip" data-cab="mais">+ outro produto</button>
  <div class="row2"><div><label for="k-outros">Outros gastos (R$)</label><input id="k-outros" inputmode="decimal" value="${num(salvo.outros)}" placeholder="Luvas, toalha…"></div><div><label for="k-cobrou">Quanto cobrou (R$)</label><input id="k-cobrou" inputmode="decimal" value="${num(a?+a.price:0)}"></div></div>
  <div class="row2"><div><label for="k-tempo">Tempo de trabalho (min)</label><input id="k-tempo" type="number" inputmode="numeric" min="0" value="${a?Math.max(0,a.duration_min-((a.detalhes&&+a.detalhes.pausa_min)||0)):''}"></div><div><label for="k-hora">Quero ganhar por hora (R$)</label><input id="k-hora" inputmode="decimal" value="${num(+A.cfg().valor_hora||50)}"></div></div>
  <div class="card accent" id="k-res" aria-live="polite"></div>
  <div class="actions"><button type="button" class="btn" data-cab="salvar-calc">${a?'Salvar nesse atendimento':'Salvar os produtos'}</button></div></div>`);
 contar();
}
const lerItens=()=>$$('#k-itens .calc-item').map(l=>({n:$('.k-n',l).value.trim(),p:parsePrice($('.k-p',l).value),t:parsePrice($('.k-t',l).value),u:parsePrice($('.k-u',l).value)})).filter(i=>i.n||i.p||i.u);
function conta(){
 const itens=lerItens(),outros=parsePrice($('#k-outros').value),cobrou=parsePrice($('#k-cobrou').value),tempo=Math.max(0,parseInt($('#k-tempo').value)||0),hora=parsePrice($('#k-hora').value);
 const custo=Math.round((itens.reduce((s,i)=>s+(i.t>0?i.p*i.u/i.t:0),0)+outros)*100)/100;
 return{itens,outros,cobrou,tempo,hora,custo,lucro:cobrou-custo,sugerido:custo+hora*tempo/60};
}
function contar(){
 const r=conta(),cx=$('#k-res');if(!cx)return;
 const margem=r.cobrou>0?Math.round(r.lucro/r.cobrou*100):null;
 cx.innerHTML=`<div class="sub">Sobrou pra você</div><div class="big">${brl(r.lucro)}</div>
  <div class="kpis"><div class="kpi"><b>${brl(r.custo)}</b><span>custo de material</span></div><div class="kpi"><b>${margem===null?'—':margem+'%'}</b><span>margem</span></div><div class="kpi"><b>${r.tempo?brl(r.lucro/(r.tempo/60)):'—'}</b><span>por hora</span></div><div class="kpi"><b>${r.tempo&&r.hora?brl(Math.ceil(r.sugerido)):'—'}</b><span>preço sugerido</span></div></div>`;
}
function completar(campo){
 const p=App().produtos().find(x=>x.nome.toLowerCase()===campo.value.trim().toLowerCase());if(!p)return;
 const l=campo.closest('.calc-item');
 if(+p.preco)$('.k-p',l).value=num(+p.preco);if(+p.tamanho)$('.k-t',l).value=num(+p.tamanho);
}
async function salvarCalc(){
 const A=App();if(A.barrado())return;
 const r=conta(),a=calc.id?A.atendimentos().find(x=>x.id===calc.id):null;
 // guarda preço e tamanho de cada produto pra não digitar de novo
 const novos=[],mudados=[],vistos=new Set();
 for(const i of r.itens){
  const k=i.n.toLowerCase();if(!i.n||!i.p||!i.t||vistos.has(k))continue;vistos.add(k);
  const p=A.produtos().find(x=>x.nome.toLowerCase()===k);
  if(!p)novos.push({id:uuid(),area:'cabelo',nome:i.n,preco:i.p,tamanho:i.t,demo:false});
  else if(+p.preco!==i.p||+p.tamanho!==i.t)mudados.push({id:p.id,preco:i.p,tamanho:i.t});
 }
 if(!a&&!novos.length&&!mudados.length){A.toast('Preencha o produto, o preço do pacote e quanto vem.');return}
 const detalhes=a?{...(a.detalhes||{}),custo:r.custo,calc:{itens:r.itens,outros:r.outros}}:null,preco=a&&r.cobrou?r.cobrou:null;
 if(r.hora&&r.hora!==(+A.cfg().valor_hora||50))await A.salvarCfg({valor_hora:r.hora});
 const ok=await A.mut(()=>{
  const l=A.produtos();novos.forEach(n=>l.push({...n}));mudados.forEach(m=>Object.assign(l.find(x=>x.id===m.id)||{},m));
  if(a){const x=A.atendimentos().find(y=>y.id===a.id);x.detalhes=detalhes;if(preco)x.price=preco}
 },async()=>{
  if(novos.length)await MK.db.ins('produtos',novos);
  for(const m of mudados)await MK.db.upd('produtos',m.id,{preco:m.preco,tamanho:m.tamanho});
  if(a)await MK.db.upd('appointments',a.id,preco?{detalhes,price:preco}:{detalhes});
 });
 if(ok===false)return;
 const mesAtual=a&&dayKey(A.inicio(a)).slice(0,7)===dayKey(new Date()).slice(0,7);
 A.closeSheet();A.som('save');A.toast(!a?'Produtos salvos ✓':mesAtual?'Salvo ✓ O lucro aparece em Números':'Custo salvo nesse atendimento ✓');
}
function numeros(doMes){
 if(!temVip())return'';
 if(!eVip())return`<button type="button" class="card vip-entrada" data-vip="calculadora"><i>🧮</i><span><b>Quanto sobra de cada química?</b><small>Calculadora de custo e lucro · VIP</small></span><em>🔒</em></button>`;
 const l=doMes.filter(a=>a.detalhes&&a.detalhes.custo!=null);
 if(!l.length)return`<button type="button" class="card vip-entrada" data-vip="calculadora"><i>🧮</i><span><b>Custo e lucro</b><small>Calcule uma química pra ver o lucro do mês aqui</small></span><em>›</em></button>`;
 const custo=l.reduce((s,a)=>s+(+a.detalhes.custo||0),0),total=l.reduce((s,a)=>s+(+a.price||0),0);
 return`<h3 class="sec">Lucro das químicas calculadas</h3><div class="card accent"><div class="big">${brl(total-custo)}</div><div class="kpis"><div class="kpi"><b>${brl(total)}</b><span>cobrado</span></div><div class="kpi"><b>${brl(custo)}</b><span>de material</span></div></div><div class="hint">${l.length} ${l.length===1?'atendimento calculado':'atendimentos calculados'} neste mês.</div></div>`;
}

/* ---------- antes e depois (VIP) ---------- */
let ad=null,figura=null;
function antesDepois(o={}){
 if(!Vip.exigir('Antes e depois com a sua marca'))return;
 const A=App(),a=o.id?A.atendimentos().find(x=>x.id===o.id):null;
 ad={fotos:[null,null],modo:'lado'};figura=null;
 A.openSheet(`<div id="cab"><h2>Antes e depois 📸</h2>
  <div class="hint">As fotos ficam só no seu celular: o app não guarda nem envia nada.</div>
  <div class="ad-fotos">${['antes','depois'].map((n,i)=>`<label class="ad-slot" for="ad-${i}"><span id="ad-n${i}">📷 Foto de ${n}</span></label><input id="ad-${i}" data-foto="${i}" type="file" accept="image/*" hidden>`).join('')}</div>
  <div class="chips" data-grupo="ad-modo"><button type="button" class="chip on" data-cab="chip" data-v="lado">Lado a lado</button><button type="button" class="chip" data-cab="chip" data-v="pilha">Um embaixo do outro</button></div>
  <label for="ad-leg">Legenda</label><input id="ad-leg" maxlength="48" value="${esc(a?A.nomeServico(a):'Antes e depois')}">
  <img id="cab-previa" class="previa" alt="Prévia do antes e depois" hidden>
  <div class="actions"><button type="button" class="btn" data-cab="enviar">Compartilhar imagem</button><button type="button" class="btn ghost" data-cab="baixar">Baixar</button></div></div>`);
}
async function abrirFoto(arquivo){
 if(window.createImageBitmap){try{return await createImageBitmap(arquivo,{imageOrientation:'from-image'})}catch(e){}}
 return await new Promise((ok,erro)=>{const u=URL.createObjectURL(arquivo),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=erro;i.src=u});
}
async function escolheuFoto(campo){
 const i=+campo.dataset.foto,arq=campo.files&&campo.files[0];if(!arq)return;
 try{ad.fotos[i]=await abrirFoto(arq)}catch(e){App().toast('Não consegui abrir essa foto. Tente outra.');return}
 const n=$('#ad-n'+i);if(n){n.textContent='✓ '+(i?'Depois':'Antes');n.parentNode.classList.add('ok')}
 montar();
}
function encaixarFoto(g,img,x,y,w,h){
 const e=Math.max(w/img.width,h/img.height),sw=w/e,sh=h/e;
 g.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,h);
}
function pintar(){
 const p=App().perfil(),cor=p.brand_color||'#ff1f8f',W=1080,H=1350,OURO='#f6d29b',SERIF='Georgia, "Times New Roman", serif',SANS='system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 g.fillStyle='#14030d';g.fillRect(0,0,W,H);
 const fx=g.createLinearGradient(0,0,W,H);fx.addColorStop(0,cor);fx.addColorStop(.4,'#14030d');fx.addColorStop(1,'#14030d');
 g.globalAlpha=.75;g.fillStyle=fx;g.fillRect(0,0,W,H);g.globalAlpha=1;
 const escrever=(t,y,fonte,tinta)=>{g.font=fonte;g.fillStyle=tinta;g.textAlign='center';let s=t;while(g.measureText(s).width>W-100&&s.length>4)s=s.slice(0,-2)+'…';g.fillText(s,W/2,y)};
 escrever(p.brand_name||'Meu studio',100,'700 62px '+SERIF,'#fff');
 escrever(val('ad-leg')||'Antes e depois',160,'italic 38px '+SERIF,OURO);
 const lugares=ad.modo==='lado'?[[40,200,492,1090],[548,200,492,1090]]:[[40,200,1000,537],[40,753,1000,537]];
 lugares.forEach(([x,y,w,h],i)=>{
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  if(ad.fotos[i])encaixarFoto(g,ad.fotos[i],x,y,w,h);else{g.fillStyle='rgba(255,255,255,.08)';g.fillRect(x,y,w,h)}
  g.restore();
  g.strokeStyle=OURO;g.lineWidth=3;g.strokeRect(x,y,w,h);
  const t=i?'DEPOIS':'ANTES';g.font='700 30px '+SANS;const lw=g.measureText(t).width+48;
  g.fillStyle=i?cor:'rgba(20,3,13,.82)';g.fillRect(x+(w-lw)/2,y+h-70,lw,50);g.fillStyle='#fff';g.textAlign='center';g.fillText(t,x+w/2,y+h-34);
 });
 escrever('✦',1332,'28px '+SANS,OURO);
 return c;
}
function montar(){
 figura=null;
 if(!ad||!ad.fotos.some(Boolean))return;
 const c=pintar(),img=$('#cab-previa');
 if(img){img.hidden=false;img.src=c.toDataURL('image/jpeg',.85)}
 if(ad.fotos.every(Boolean))c.toBlob(b=>{figura=b},'image/jpeg',.92);
}
function usarFigura(compartilhar){
 if(!ad.fotos.every(Boolean)){App().toast('Escolha as duas fotos primeiro.');return}
 Vip.mandarImagem(figura,'antes-e-depois.jpg',compartilhar);
}

/* ---------- aba Salão ---------- */
let busca='';
const FERRAMENTAS=[['crono','📅','Cronograma capilar','Monte em segundos e mande pra cliente',false],['calc','🧮','Custo e lucro da química','Quanto gastou, quanto sobrou e quanto cobrar',true],['ad','📸','Antes e depois com a sua marca','Duas fotos viram um post pronto',true],['pausa','⏱️','Encaixe na pausa da tinta','Veja o tempo livre pra atender outra',true]];
function render(){
 const A=App();
 let h=FERRAMENTAS.filter(f=>!f[4]||temVip()).map(([k,ic,n,d,vip])=>`<button type="button" class="card vip-entrada" data-cab="${k}"><i>${ic}</i><span><b>${n}</b><small>${d}${vip?' · VIP':''}</small></span><em>${vip&&!eVip()?'🔒':'›'}</em></button>`).join('');
 const q=busca.trim().toLowerCase();
 const todas=A.atendimentos().filter(a=>quimico(a.kind)&&A.vivo(a)&&(a.recipe||'').trim()).sort((x,y)=>+A.inicio(y)-+A.inicio(x));
 if(todas.length){
  const l=todas.filter(a=>!q||(a.client_name+' '+a.recipe).toLowerCase().includes(q)).slice(0,12);
  h+=`<h3 class="sec">Fórmulas anotadas</h3><input id="q-prod" class="search" type="search" placeholder="Buscar por cliente ou tom" value="${esc(busca)}" aria-label="Buscar fórmula">`;
  h+=l.map(a=>`<div class="card formula" data-act="edit" data-id="${esc(a.id)}"><div class="sub">${esc(a.client_name)} · ${esc(A.nomeServico(a))} · ${A.diaCurto(A.inicio(a))}</div><div>${esc(a.recipe.slice(0,180))}${a.recipe.length>180?'…':''}</div></div>`).join('')||'<div class="hint">Nada com esse nome.</div>';
 }else h+='<div class="card empty"><div>As fórmulas que você anotar nas colorações aparecem aqui, pra repetir sem erro. 🎨</div></div>';
 const prods=[...A.produtos()].sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
 if(prods.length)h+=`<h3 class="sec">Produtos da calculadora</h3>`+prods.map(p=>`<div class="card prod"><div class="prod-m"><b>${esc(p.nome)}</b><small>${+p.preco?brl(+p.preco):''}${+p.tamanho?' · '+num(+p.tamanho)+' g/ml':''}</small></div><button type="button" class="x" data-cab="apagar-prod" data-id="${esc(p.id)}" aria-label="Apagar ${esc(p.nome)}">×</button></div>`).join('');
 return h;
}
async function apagarProd(el){
 const A=App(),id=el.dataset.id;
 if(!el.dataset.armed){el.dataset.armed='1';el.classList.add('armed');A.toast('Toque de novo no × pra apagar');setTimeout(()=>{delete el.dataset.armed;el.classList.remove('armed')},3000);return}
 await A.mut(()=>{A.setLista('PR',A.produtos().filter(x=>x.id!==id))},()=>MK.db.del('produtos',id));
}

/* ---------- dados de exemplo ---------- */
function exemplo({at,mkC,ap,mkP,bd}){
 const c=[mkC('Patrícia Nunes','55199990021',{ficha:{fio:'Ondulado',espessura:'Médio',condicao:'Ressecado',cor:'7.0',brancos:30}}),mkC('Renata Alves','55199990022',{birthday:bd,ficha:{fio:'Liso',espessura:'Fino',condicao:'Saudável'}}),mkC('Simone Teixeira','55199990023',{allergies:'teste de mecha obrigatório',ficha:{fio:'Cacheado',condicao:'Danificado',cor:'loiro 9'}}),mkC('Tatiane Moraes','55199990024'),mkC('Vanessa Lima','55199990025')];
 const formula='30 g 7.0 + 15 g 7.43 + 45 ml OX 20 vol',tempos={aplicacao_min:30,pausa_min:40};
 const feito={status:'concluido',paid:true};
 const a=[
  ap(c[0],0,14,0,'coloracao',130,180,{recipe:formula,detalhes:{...tempos},location:'Salão',reminded_at:new Date().toISOString()}),
  ap(c[3],0,17,0,'corte',45,70,{location:'Salão'}),
  ap(c[2],1,9,0,'mechas',240,390,{status:'pendente',deposit:100,detalhes:{aplicacao_min:90,pausa_min:40},recipe:'Pó descolorante + OX 20 vol · tonalizar 9.1'}),
  ap(c[4],4,10,30,'tratamento',60,90),
  ap(c[0],-37,14,0,'coloracao',130,180,{...feito,recipe:formula,detalhes:{...tempos,custo:24.6}}),
  ap(c[1],-63,11,0,'corte',45,70,feito),
  ap(c[4],-8,16,0,'escova',45,60,{status:'concluido',paid:false})
 ];
 const p=[mkP('Coloração 7.0',{preco:28,tamanho:60}),mkP('Coloração 7.43',{preco:28,tamanho:60}),mkP('OX 20 volumes',{preco:32,tamanho:900}),mkP('Pó descolorante',{preco:65,tamanho:500})];
 return{clientes:c,atendimentos:a,produtos:p};
}

/* ---------- toques ---------- */
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-cab]');if(!el||el.disabled||!meu())return;
 const k=el.dataset.cab,A=App(),F=A.form();
 switch(k){
  case'chip':{
   const g=el.closest('[data-grupo]').dataset.grupo,v=el.dataset.v,estava=el.classList.contains('on'),opcional=g==='fio'||g==='espessura'||g==='condicao';
   $$('.chip',el.parentNode).forEach(b=>b.classList.remove('on'));
   if(!(estava&&opcional))el.classList.add('on');
   const novo=el.classList.contains('on')?v:'';
   if(opcional&&F)F.ficha={...(F.ficha||{}),[g]:novo};
   else if(g==='crono-cond'){crono.condicao=v;refazerCrono()}
   else if(g==='crono-vezes'){crono.vezes=+v;refazerCrono()}
   else if(g==='ad-modo'){ad.modo=v;montar()}
   A.som('tap');break;
  }
  case'repetir':repetir();break;
  case'crono':A.som('tap');cronograma(el.dataset.cid);break;
  case'crono-salvar':salvarCrono();break;
  case'crono-zap':{const c=A.cliente(crono.cid);if(c){A.openWA(A.waURL(c.phone,val('cr-texto')));salvarCrono(true)}break}
  case'calc':A.som('tap');calculadora(el.dataset.id);break;
  case'mais':if($$('#k-itens .calc-item').length<8){$('#k-itens').insertAdjacentHTML('beforeend',linhaProd());contar()}break;
  case'tirar':if($$('#k-itens .calc-item').length>1){el.closest('.calc-item').remove();contar()}break;
  case'salvar-calc':salvarCalc();break;
  case'ad':A.som('tap');antesDepois({id:el.dataset.id});break;
  case'enviar':usarFigura(true);break;
  case'baixar':usarFigura(false);break;
  case'pausa':A.som('tap');explicarEncaixe();break;
  case'encaixar':e.stopPropagation();A.som('tap');encaixar(el.dataset.id);break;
  case'apagar-prod':apagarProd(el);break;
 }
});
document.addEventListener('input',e=>{
 if(!meu())return;
 const t=e.target;
 if(t.id==='q-prod'){busca=t.value;App().rota();return}
 if(t.id==='f-aplic'||t.id==='f-pausa'){t.dataset.dela='1';return}
 if(t.id==='ad-leg'){montar();return}
 if(t.closest&&t.closest('#cab')&&$('#k-res')){if(t.classList.contains('k-n'))completar(t);contar()}
});
document.addEventListener('change',e=>{if(meu()&&e.target.dataset&&e.target.dataset.foto!=null)escolheuFoto(e.target)});

MK.extras.cabelo={
 formAppt,lerAppt,aoMudarKind,badges,linhaCard,botoesAppt,semChoque,formCliente,lerCliente,clienteExtra,atencao,numeros,render,exemplo,
 vip:{calculadora:()=>calculadora(null),antesdepois:()=>antesDepois({}),encaixe:()=>explicarEncaixe()}
};
})();
