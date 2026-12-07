/* guia.js — a Nuvi: tutorial do primeiro acesso e a ajuda "Posso ajudar? 😊" */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const ZAP='5551981947979'; // WhatsApp do desenvolvedor
const App=()=>MK.app;
const Voz=window.Voz||{texto(){},id(){},calar(){},fechouFolha(){},botao:()=>'',preparar(){},pintar(){}}; // a voz da Nuvi (voz.js)
const zapURL=t=>'https://wa.me/'+ZAP+'?text='+encodeURIComponent(t);
const {AREAS,ORDEM,PRECOS}=MK.areas;
const area=()=>App().area();
const reais=v=>'R$ '+v.toFixed(2).replace('.',',');
/* o preço como ela falou na gravação: se o preço do app mudar, a voz não toca (ficaria errada) */
const PRECO_FALA={'9,90':'nove e noventa','14,90':'quatorze e noventa','19,90':'dezenove e noventa','24,90':'vinte e quatro e noventa','49,90':'quarenta e nove e noventa'};
const falaPreco=v=>PRECO_FALA[reais(v).replace('R$ ','')]||'?';
const NOME_APP='Painel da Beleza';

/* ---------- onde ficam as coisas dentro dos Ajustes ---------- */
const q=s=>()=>$$(s).filter(Boolean);
const campo=id=>()=>[$(`label[for="${id}"]`),$('#'+id)].filter(Boolean);
const modulo=k=>()=>{const b=$(`#sheet-body .sw[data-k="${k}"]`);return b?[b.closest('.mod')]:[]};
const tituloModulos=()=>$$('#sheet-body .sec2')[1];
const blocoModulos=()=>{ // do título "Módulos" até antes de "Pix do sinal"
 const out=[],fim=$$('#sheet-body .sec2')[2];let n=tituloModulos();
 while(n&&n!==fim){out.push(n);n=n.nextElementSibling}return out;
};
const iosSemInstalar=()=>App().isIOS()&&!App().isStandalone();
const temVip=()=>!!(window.Vip&&Vip.disponivel);

/* ---------- roteiro do primeiro acesso (um jeito pra cada sisteminha) ---------- */
const FALAS={
 make:{
  ola:'Este é o <b>Painel da Beleza</b>, no sisteminha de <b>maquiagem</b>: sua agenda, suas clientes e seu dinheiro num lugar só. Posso te mostrar tudinho?',
  telas:['Suas telas','Aqui embaixo ficam as três principais: a <b>Hoje</b> mostra o seu dia, a <b>Agenda</b> mostra a semana e a de <b>Clientes</b> guarda a ficha de cada cliente. As outras, como a de <b>Números</b>, ficam no menu lá em cima.'],
  receita:['Receita da make 💄','Aqui eu guardo o tom, o tipo de pele, as alergias e os produtos usados em cada cliente. Na próxima vez, é só repetir.'],
  recall:['Cliente sumida? 🥺','Com <b>Chamar de volta</b>, eu aviso quem está há um tempo sem voltar ou faz aniversário, com a mensagem pronta no WhatsApp.'],
  horas:'depois de quantos dias eu sugiro <b>chamar a cliente de volta</b>',
  vip:'orçamento em imagem, mensagens do seu jeito e mais.',
  fim:'Desejo agenda cheia e muita make linda! 💗'
 },
 cabelo:{
  ola:'Este é o <b>Painel da Beleza</b>, no sisteminha de <b>cabelo</b>: agenda, fórmulas, cronograma capilar e seu dinheiro. Posso te mostrar tudinho?',
  telas:['Suas telas','Aqui embaixo ficam as três principais: a <b>Hoje</b> mostra o seu dia, a <b>Agenda</b> mostra a semana e a de <b>Clientes</b> guarda a ficha de cada cliente. As outras, como a de <b>Salão</b> e a de <b>Números</b>, ficam no menu lá em cima.'],
  studio:['A aba Salão ✂️','Aqui ficam o <b>cronograma capilar</b>, as fórmulas anotadas e as ferramentas VIP: a calculadora de custo e lucro, o antes e depois e o encaixe na pausa da tinta.'],
  receita:['Ficha e fórmula 🎨','Aqui eu guardo o tipo de fio, as alergias e a fórmula de cada química. Na próxima vez, é só repetir.'],
  recall:['Hora do retoque 🔁','Com <b>Retoque e aniversário</b>, eu aviso quem está chegando na hora de retocar a raiz, com a mensagem pronta no WhatsApp.'],
  horas:'depois de quantos dias da coloração eu sugiro <b>chamar pro retoque</b>',
  vip:'a calculadora de lucro, o antes e depois com a sua marca e o encaixe na pausa da tinta.',
  fim:'Desejo agenda cheia e muito cabelo lindo! 💗'
 },
 unhas:{
  ola:'Este é o <b>Painel da Beleza</b>, no sisteminha de <b>unhas</b>: agenda, cores de cada cliente, seus esmaltes e seu dinheiro. Posso te mostrar tudinho?',
  telas:['Suas telas','Aqui embaixo ficam as três principais: a <b>Hoje</b> mostra o seu dia, a <b>Agenda</b> mostra a semana e a de <b>Clientes</b> guarda a ficha de cada cliente. As outras, como a de <b>Esmaltes</b> e a de <b>Números</b>, ficam no menu lá em cima.'],
  studio:['A aba Esmaltes 🧴','Anote o que tem na maleta, marque o que está acabando e mande a <b>lista de compras</b>. As ferramentas VIP também ficam aqui.'],
  receita:['Cor e formato 💅','Aqui eu guardo o formato, a cor e a decoração de cada cliente. Na próxima vez, é só repetir igualzinho.'],
  recall:['Hora da manutenção 🔁','Com <b>Manutenção e aniversário</b>, eu aviso quem está chegando na hora de voltar, com a mensagem pronta no WhatsApp.'],
  horas:'depois de quantos dias eu sugiro <b>chamar pra manutenção</b>',
  vip:'o cartão fidelidade digital e a tabela de preços em imagem.',
  fim:'Desejo agenda cheia e muita unha linda! 💗'
 }
};
/* quem já fez o tutorial num sisteminha vê só o que muda no outro */
const veterana=()=>{const m=(App().perfil()&&App().perfil().modules)||{};return ORDEM.some(a=>a!==area()&&(a==='make'?m.guia:m[a]&&m[a].guia))};
const CURTO=['ola','telas','studio-tab','noiva','receita','recall','meta','salvar','vip','fim'];
function roteiro(){
 const A=App(),k=area(),F=FALAS[k],curto=veterana();
 const passos=[
 {id:'ola',humor:'animado',acao:'acenar',efeito:'coracoes',titulo:curto?'Sisteminha novo! '+AREAS[k].icone:'Oii! Eu sou a Nuvi 💗',
  texto:curto?`Esse é o de <b>${AREAS[k].nome.toLowerCase()}</b>. Te mostro rapidinho só o que muda?`:F.ola,
  botoes:[['pular','Agora não'],['ir','Vamos! ✨']]},
 {id:'telas',aba:'hoje',alvo:q('#nav'),humor:'sorrindo',olhar:[0,.9],titulo:F.telas[0],texto:F.telas[1]},
 ...(F.studio?[{id:'studio-tab',aba:'studio',alvo:q('#btn-menu'),modo:'perto',humor:'animado',olhar:[-.9,-.9],titulo:F.studio[0],texto:F.studio[1]}]:[]),
 {id:'areas',aba:'hoje',alvo:q('#area-chip'),modo:'perto',humor:'piscando',olhar:[-.8,-.9],titulo:'Seus sisteminhas 🔁',
  texto:'Aqui você troca entre <b>Maquiagem</b>, <b>Cabelo</b> e <b>Unhas</b>. Um deles é grátis pra sempre; os outros dá pra liberar quando quiser.'},
 {id:'mais',aba:'hoje',alvo:q('#fab'),humor:'piscando',olhar:[.8,.8],titulo:'O botão +',
  texto:'É por ele que você marca um atendimento: nome da cliente, dia, hora e valor. Prontinho!'},
 {id:'botao',aba:'hoje',alvo:q('#btn-set'),modo:'perto',toque:true,avancaNoToque:true,humor:'atento',acao:'apontar',olhar:[.9,-.9],titulo:'Olha esse botãozinho! 👆',
  texto:'Aqui ficam os <b>Ajustes</b>, onde você deixa o app com a sua cara. Toque nele ou no botão abaixo.',
  botoes:[['voltar','Voltar'],['ir','Abrir ajustes']]},
 {id:'regra',tela:'ajustes',alvo:blocoModulos,topo:tituloModulos,humor:'tranquilo',volta:false,titulo:'Regrinha de ouro 💡',
  texto:'Deixe ativadas <b>apenas as opções que você for usar</b>. Menos coisa na tela, dia mais leve. E dá pra mudar quando quiser.'},
 {id:'studio',tela:'ajustes',alvo:campo('s-brand'),toque:true,humor:'feliz',titulo:'Nome do seu studio',
  texto:'Escreva o nome do studio ou o seu. Ele aparece no topo do app e nas mensagens para as clientes.'},
 {id:'cor',tela:'ajustes',alvo:()=>{const c=$('#s-colors');return c?[c.previousElementSibling,c]:[]},toque:true,humor:'apaixonado',efeito:'coracoes',titulo:'A cor do app',
  texto:'Já vem em <b>rosa choque</b>, meu favorito. Se quiser outra, é só tocar numa bolinha.'},
 ...(k==='make'?[{id:'noiva',tela:'ajustes',alvo:modulo('noiva'),toque:true,humor:'apaixonado',depois:'sorrindo',titulo:'Modo Noiva 👰‍♀️',
  texto:'Eu monto o cronograma do grande dia de trás pra frente, a partir da hora da cerimônia. Não atende noivas? Pode desligar.'}]:[]),
 {id:'receita',tela:'ajustes',alvo:modulo('receita'),toque:true,humor:'piscando',titulo:F.receita[0],texto:F.receita[1]},
 {id:'vespera',tela:'ajustes',alvo:modulo('vespera'),toque:true,humor:'surpreso',depois:'sorrindo',efeito:'exclamacao',titulo:'Avisos no celular 🔔',
  texto:'Ligando esta opção, eu te mando o resumo do dia seguinte e um lembrete antes de cada atendimento. Ela também liga o <b>kit do dia</b>, pra você não esquecer nada.'},
 {id:'deslocamento',tela:'ajustes',alvo:modulo('deslocamento'),toque:true,humor:'pensativo',titulo:'Deslocamento 🚗',
  texto:'Você informa o tempo de trânsito, eu mostro a hora de sair e aviso quando dois horários ficam apertados.'},
 {id:'recall',tela:'ajustes',alvo:modulo('recall'),toque:true,humor:'triste',depois:'animado',titulo:F.recall[0],texto:F.recall[1]},
 {id:'pix',tela:'ajustes',alvo:modulo('pix'),toque:true,humor:'animado',efeito:'estrelas',titulo:'Sinal por Pix 💸',
  texto:'Eu crio o Pix copia e cola do sinal e mostro quem ainda não pagou. Ótimo pra garantir o horário.'},
 {id:'chave',tela:'ajustes',alvo:()=>[...campo('s-pix')(),...campo('s-city')()],toque:true,humor:'atento',titulo:'Sua chave Pix 🔑',
  texto:'Vai usar o sinal por Pix? Coloque a chave igualzinha à do banco e a sua cidade. Se a chave for o telefone, ela vai com +55. Se não vai usar, deixe em branco.'},
 {id:'push',tela:'ajustes',alvo:()=>[$('#push-st'),$('#push-btns')].filter(Boolean),toque:!iosSemInstalar(),humor:'atento',titulo:'Ligar os avisos 📲',
  texto:iosSemInstalar()?'No iPhone, os avisos só funcionam com o app na tela inicial. Depois do tutorial, vá em <b>App na tela inicial</b> e toque em <b>Instalar o app</b>, que o passo a passo aparece.':'Para receber os avisos neste aparelho, toque em <b>Ativar avisos</b> e permita as notificações.'},
 {id:'antes',tela:'ajustes',alvo:()=>{const s=$('#s-lead');return s?[$('label[for="s-lead"]'),s,s.nextElementSibling]:[]},toque:true,humor:'feliz',titulo:'Lembrete antes ⏰',
  texto:'Escolha com quanto tempo de antecedência quer ser avisada. Se tiver trânsito, eu somo o tempo do caminho.'},
 {id:'horas',tela:'ajustes',alvo:()=>{const r=$('#s-rem');return r?[r.closest('.row2')]:[]},toque:true,humor:'sorrindo',titulo:'Dois ajustes rápidos',
  texto:`À esquerda, a hora do <b>resumo da véspera</b>. À direita, ${F.horas}.`},
 {id:'meta',tela:'ajustes',alvo:campo('s-goal'),toque:true,humor:'animado',efeito:'estrelas',titulo:'Sua meta do mês 🎯',
  texto:'Quanto você quer faturar? Na tela <b>Números</b> aparece uma barrinha mostrando quanto já entrou.'},
 {id:'salvar',tela:'ajustes',alvo:q('#sheet-body [data-act="save-set"]'),humor:'sorrindo',titulo:'Salvar ajustes ✅',
  texto:'Mexeu em alguma coisa? É esse botão que guarda. Pode deixar que eu salvo pra você agora.',
  botoes:[['voltar','Voltar'],['salvar','Salvar e continuar']]},
 {id:'dados',tela:'ajustes',alvo:()=>{const b=$('#sheet-body [data-act="export"]');if(!b)return[];const out=[];let n=b.parentElement.previousElementSibling;while(n){out.push(n);n=n.nextElementSibling}return out},humor:'tranquilo',titulo:'Seus dados 🔒',
  texto:`Dá pra <b>baixar</b> uma cópia, <b>apagar os exemplos</b> e <b>sair</b>. Cuidado com o botão <b>apagar tudo</b> de ${AREAS[k].nome.toLowerCase()}: não tem volta.`},
 {id:'link',aba:'agenda',alvo:q('#s-agenda .ped-lk'),humor:'animado',efeito:'estrelas',titulo:'Link de agendamento 🔗',
  texto:'Neste cartãozinho da <b>Agenda</b> você cria o seu link e manda pra cliente: ela escolhe o serviço e duas datas, e o pedido cai aqui. Aí é só chamar no WhatsApp com a mensagem pronta.'},
 ...(temVip()?[{id:'vip',aba:'hoje',alvo:q('#btn-vip'),modo:'perto',humor:'apaixonado',efeito:'estrelas',titulo:`VIP ${AREAS[k].nome} 👑`,
  texto:Vip.gratis()===k?`Convide <b>2 amigas</b> pelo seu link e <b>ganhe 1 mês VIP</b>, ou pague ${reais(PRECOS.vip[k])} por mês. O VIP libera ${F.vip}`
   :`O VIP deste sisteminha é ${reais(PRECOS.vip[k])} por mês. Ele libera ${F.vip}`}]:[]),
 {id:'ajuda',aba:'hoje',alvo:q('#nvajuda'),humor:'piscando',acao:'acenar',olhar:[-.8,.8],titulo:'Bateu uma dúvida? 🙋‍♀️',
  texto:'Me chama aqui no cantinho, no botão <b>Posso ajudar</b>. Respondo as dúvidas mais comuns e, se precisar, te levo pro WhatsApp do desenvolvedor.'},
 {id:'fim',aba:'hoje',humor:'animado',acao:'festa',confete:true,titulo:'Prontinho! 🎉',
  texto:(curto?'':'Agora o app é todo seu. ')+F.fim,
  botoes:A.semDados()?[['exemplo','Ver exemplo'],['fim','Começar']]:[['fim','Começar a usar']]}
 ];
 return curto?passos.filter(p=>CURTO.includes(p.id)):passos;
}

/* ---------- camada do tutorial ---------- */
let el=null,nuvi=null,passos=[],i=0,modo=null,raf=0,chave='',vez=0,timers=[];
function montar(){
 if(el)return;
 el=document.createElement('div');el.className='tut';el.hidden=true;
 el.innerHTML=`<div class="tut-b"></div><div class="tut-b"></div><div class="tut-b"></div><div class="tut-b"></div><div class="tut-tampa"></div><div class="tut-anel"></div>
 <div class="tut-seta" aria-hidden="true"><svg viewBox="0 0 24 34"><path d="M12 31V6M4 14l8-9 8 9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
 <div class="tut-caixa"><div class="tut-nuvi"></div>
  <div class="tut-fala" role="dialog" aria-label="Tutorial da Nuvi">
   <div class="tut-topo"><span class="tut-n"></span>${Voz.botao('tut-voz')}<button type="button" class="tut-pular" data-tut="pular">Pular tutorial</button></div>
   <div class="tut-texto" aria-live="polite"><h3></h3><p></p></div>
   <div class="tut-barra"><i></i></div><div class="tut-bts"></div>
  </div></div>`;
 document.body.appendChild(el);
 nuvi=Nuvi.nuvem($('.tut-nuvi',el),{humor:'feliz',cena:false,falar:false});
 el.addEventListener('click',e=>{
  if(e.target.classList.contains('tut-b')){const a=document.activeElement;a&&a.blur&&a.blur();return} // tocar fora fecha o teclado
  const b=e.target.closest('[data-tut]');if(b&&!b.disabled)comando(b.dataset.tut,b)});
}
const depois=(ms,fn)=>{const v=vez;timers.push(setTimeout(()=>{if(v===vez&&modo)fn()},ms))};

function iniciar(){
 montar();if(App().folhaAberta())App().closeSheet();
 passos=roteiro();i=0;abrir('tour');
}
function dica(passo){montar();passos=[{botoes:[['fim','Entendi 💗']],humor:'sorrindo',...passo}];i=0;abrir('dica')}
function abrir(m){
 modo=m;el.hidden=false;chave='';document.body.classList.add('tut-on');
 el.classList.toggle('dica',m==='dica');
 if(m==='tour'&&window.Musica&&Musica.querido){Musica.preaquecer();Musica.avisar()} // música de cama já vai sendo preparada (padrão ligada no tutorial)
 mostrar();cancelAnimationFrame(raf);raf=requestAnimationFrame(seguir);
}
function fechar(){
 Voz.calar();modo=null;vez++;timers.forEach(clearTimeout);timers=[];cancelAnimationFrame(raf);
 if(el){el.hidden=true;el.classList.remove('digitando');nuvi.parar('apontar')}
 document.body.classList.remove('tut-on','tut-ajustes');delete document.body.dataset.passo;
 if(window.Musica&&Musica.avisar)Musica.avisar();
}
function terminar(){
 const era=modo;fechar();
 if(era==='tour'){App().marcarGuia();avisarDaqui(900)}
}

function mostrar(){
 const s=passos[i],A=App();vez++;timers.forEach(clearTimeout);timers=[];Voz.calar();
 let espera=30;
 if(s.tela==='ajustes'){if(!A.ajustesAbertos()){A.openSettings();espera=460}}
 else{if(A.folhaAberta()){A.closeSheet();espera=340}if(s.aba&&A.aba()!==s.aba){A.go(s.aba);espera=Math.max(espera,340)}}
 document.body.classList.toggle('tut-ajustes',s.tela==='ajustes');
 el.dataset.passo=document.body.dataset.passo=s.id||'';el.classList.add('troca');
 $('h3',el).textContent=s.titulo;$('p',el).innerHTML=s.texto;
 const n=passos.length;
 $('.tut-n',el).textContent=modo==='tour'?`${i+1} de ${n}`:'Dica da Nuvi';
 $('.tut-pular',el).textContent=modo==='tour'?'Pular tutorial':'Fechar';
 $('.tut-pular',el).hidden=modo==='tour'&&i===n-1;
 $('.tut-barra',el).hidden=modo!=='tour';$('.tut-barra i',el).style.width=((i+1)/n*100)+'%';
 const bts=s.botoes||[...(i>0&&s.volta!==false?[['voltar','Voltar']]:[]),['ir','Próximo']];
 $('.tut-bts',el).innerHTML=bts.map(([c,t],k)=>`<button type="button" class="btn${k<bts.length-1?' ghost':''}" data-tut="${c}">${t}</button>`).join('');
 nuvi.parar('apontar');nuvi.humor(s.humor||'feliz');
 const o=s.olhar||[0,0];depois(60,()=>nuvi.olhar(o[0],o[1]));
 chave='';
 depois(espera,()=>{
  rolarAte(s);el.classList.remove('troca');chave='';
  if(s.acao==='apontar')depois(180,()=>nuvi.acao('apontar',1));else if(s.acao)depois(200,()=>nuvi.reagir(s.acao));else depois(200,()=>nuvi.pular());
  if(s.efeito)depois(280,()=>nuvi.efeito(s.efeito));
  if(s.depois)depois(1900,()=>nuvi.humor(s.depois));
  if(s.confete){Nuvi.confete(90);App().som('done')}
 });
 depois(espera+150,()=>{Voz.texto(s.titulo,s.texto,nuvi,'tutorial');const p=passos[i+1];if(p)Voz.preparar(p.titulo,p.texto)}); // só fala se o texto da tela for o que ela gravou
}
function rolarAte(s){
 if(s.tela!=='ajustes'||!s.alvo)return;
 const sh=$('#sheet'),alvo=(s.topo&&s.topo())||s.alvo()[0];if(!sh||!alvo)return;
 const d=alvo.getBoundingClientRect().top-sh.getBoundingClientRect().top-18;
 sh.scrollTo({top:Math.max(0,sh.scrollTop+d),behavior:Nuvi.quieto?'auto':'smooth'});
}
function retangulo(s){
 if(!s.alvo)return null;
 const rs=s.alvo().filter(Boolean).map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height);
 if(!rs.length)return null;
 return{l:Math.min(...rs.map(r=>r.left)),t:Math.min(...rs.map(r=>r.top)),r:Math.max(...rs.map(r=>r.right)),b:Math.max(...rs.map(r=>r.bottom))};
}
const px=(n,css)=>{for(const k in css)n.style[k]=typeof css[k]==='number'?Math.round(css[k])+'px':css[k]};
function seguir(){ // acompanha o alvo (rolagem, teclado, animações)
 if(!modo)return;
 const s=passos[i],W=innerWidth,H=innerHeight,r=retangulo(s),caixa=$('.tut-caixa',el);
 const forma=!r?'centro':s.modo==='perto'?'perto':(s.tela==='ajustes'||(r.t+r.b)/2<H*.5)?'baixo':'acima';
 const k=[forma,W,H,r&&[r.l,r.t,r.r,r.b].map(Math.round),caixa.offsetHeight].join('|');
 if(k!==chave){chave=k;posicionar(s,r,forma,W,H,caixa)}
 raf=requestAnimationFrame(seguir);
}
function posicionar(s,r,forma,W,H,caixa){
 el.dataset.forma=forma;
 const [b0,b1,b2,b3]=$$('.tut-b',el),anel=$('.tut-anel',el),tampa=$('.tut-tampa',el);
 caixa.style.top=caixa.style.bottom='';
 if(!r){
  px(b0,{left:0,top:0,width:W,height:H});[b1,b2,b3].forEach(b=>px(b,{width:0,height:0}));
  px(anel,{left:W/2,top:H/2,width:0,height:0});tampa.style.display='none';return;
 }
 const m=s.modo==='perto'?5:6;
 let x0=Math.max(4,r.l-m),y0=Math.max(4,r.t-m),x1=Math.min(W-4,r.r+m),y1=Math.min(H-4,r.b+m);
 if(forma==='perto')caixa.style.top=Math.round(y1+2)+'px';
 else if(forma==='acima')caixa.style.bottom=Math.round(H-y0+10)+'px';
 else{const limite=H-caixa.offsetHeight-18;if(y1>limite)y1=Math.max(y0+40,limite)}
 px(anel,{left:x0,top:y0,width:x1-x0,height:y1-y0});
 anel.style.borderRadius=forma==='perto'||(x1-x0)<80?'18px':'16px';
 if(forma==='perto')px($('.tut-seta',el),{left:(x0+x1)/2-16,top:y1+4});
 px(b0,{left:0,top:0,width:W,height:y0});px(b1,{left:0,top:y1,width:W,height:Math.max(0,H-y1)});
 px(b2,{left:0,top:y0,width:x0,height:y1-y0});px(b3,{left:x1,top:y0,width:Math.max(0,W-x1),height:y1-y0});
 tampa.style.display=s.toque?'none':'block';px(tampa,{left:x0,top:y0,width:x1-x0,height:y1-y0});
}

async function comando(c,botao){
 const A=App();A.som('tap');
 if(c==='ir'){if(i<passos.length-1){i++;mostrar()}else terminar()}
 else if(c==='voltar'){if(i>0){i--;mostrar()}}
 else if(c==='salvar'){botao.disabled=true;const ok=await A.salvarAjustes(true);botao.disabled=false;if(ok!==false&&modo){A.som('save');i++;mostrar()}}
 else if(c==='fim')terminar();
 else if(c==='exemplo'){terminar();A.seed()}
 else if(c==='pular'){const era=modo;terminar();if(era==='tour'){A.toast('Quando quiser rever, é só tocar em Posso ajudar? 😊');Voz.id('a07',null,'solto')}}
}
// tocar no próprio botãozinho também avança
document.addEventListener('click',e=>{
 if(modo&&passos[i]&&passos[i].avancaNoToque&&e.target.closest('#btn-set')){const v=vez;setTimeout(()=>{if(modo&&v===vez){i++;mostrar()}},0)}
},true);
// numa dica, tocar no botão que abre outra janela já fecha a dica (senão ela ficaria por cima)
document.addEventListener('click',e=>{const s=modo==='dica'&&passos[i];if(s&&s.fechaNoToque&&e.target.closest(s.fechaNoToque))setTimeout(terminar,0)},true);

// enquanto a pessoa digita num campo destacado, o balão encolhe (ficam só os botões) para não tampar o campo
const digita=e=>e&&e.matches&&e.matches('#sheet input:not([type=color]):not([type=checkbox]), #sheet textarea');
document.addEventListener('focusin',e=>{if(modo&&digita(e.target))el.classList.add('digitando')});
document.addEventListener('focusout',e=>{if(el&&digita(e.target))el.classList.remove('digitando')});
document.addEventListener('keydown',e=>{if(modo&&e.key==='Enter'&&digita(e.target)&&e.target.tagName!=='TEXTAREA')e.target.blur()});

/* ---------- botão "Posso ajudar?" ---------- */
let mini=null;
function montarBotao(){
 if(mini)return;
 mini=Nuvi.nuvem($('#nvajuda-n'),{humor:'feliz',cena:false,toque:false,falar:false});
 setInterval(()=>{if(document.visibilityState==='visible'&&!modo&&!App().folhaAberta()&&!btnAj().classList.contains('arrastando'))mini.reagir(Math.random()<.5?'acenar':'pisca')},14000);
 arrastavel();
}
const btnAj=()=>$('#nvajuda');

/* ---------- arrastar a Nuvi pela tela ----------
   Segurar e arrastar: ela segue o dedo com uma molinha, inclina conforme a velocidade e, ao soltar, desliza e assenta
   onde ficou (a posição fica guardada neste aparelho). Um toque rápido continua abrindo a ajuda. */
const POS_AJ='nv_ajuda_pos';
let posAj=null,arrAj=null,suprAj=false;
function limitesAj(){
 const b=btnAj(),app=b.offsetParent,m=$('#nvajuda-n');if(!app||!m)return null;
 const ar=app.getBoundingClientRect();if(!ar.width)return null;
 const hd=app.querySelector('header'),nv=app.querySelector('#nav'),w=m.offsetWidth||70,h=m.offsetHeight||Math.round(w*849/960); // a Nuvi ainda pode não ter sido montada
 const top=(hd?hd.getBoundingClientRect().bottom-ar.top:50)+4,bot=(nv&&nv.getBoundingClientRect().height?nv.getBoundingClientRect().top-ar.top:ar.height-76)-6;
 return{ar,w,h,minX:6,maxX:Math.max(6,ar.width-6-w),minY:top,maxY:Math.max(top,bot-h)};
}
// põe a Nuvi (canto de cima à esquerda em X,Y, em px dentro do app) e vira o balãozinho pro lado onde cabe
function assentarAj(X,Y,L){
 const b=btnAj(),bal=$('.nvajuda-t',b),bw=bal?bal.offsetWidth:150,W=L.ar.width,H=L.ar.height,folga=10;
 const cabeD=X+L.w+folga+bw<=W-4,cabeE=X-folga-bw>=4,centroD=X+L.w/2>W/2;
 const dir=centroD?(cabeE||!cabeD):(!cabeD&&cabeE);
 b.classList.toggle('dir',dir);b.classList.toggle('sem-balao',!cabeD&&!cabeE);
 b.classList.remove('arrastando');b.style.transform='';
 b.style.top='auto';b.style.bottom=(H-(Y+L.h))+'px';
 if(dir){b.style.left='auto';b.style.right=(W-(X+L.w))+'px'}else{b.style.right='auto';b.style.left=X+'px'}
}
function guardarAj(X,Y,L){
 posAj={fx:L.maxX>L.minX?(X-L.minX)/(L.maxX-L.minX):0,fy:L.maxY>L.minY?(Y-L.minY)/(L.maxY-L.minY):1};
 try{localStorage.setItem(POS_AJ,JSON.stringify(posAj))}catch(e){}
}
function restaurarAj(){
 if(arrAj)return;
 if(!posAj){try{posAj=JSON.parse(localStorage.getItem(POS_AJ)||'null')}catch(e){posAj=null}}
 const p=posAj;if(!p||!(p.fx>=0&&p.fy>=0))return;
 const L=limitesAj();if(!L)return;
 const c=(v,a,z)=>Math.max(a,Math.min(z,v));
 assentarAj(L.minX+c(p.fx,0,1)*(L.maxX-L.minX),L.minY+c(p.fy,0,1)*(L.maxY-L.minY),L);
}
window.addEventListener('resize',()=>{clearTimeout(restaurarAj.t);restaurarAj.t=setTimeout(restaurarAj,150)});
function arrastavel(){
 const b=btnAj(),m=$('#nvajuda-n'),reduz=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const lim=(v,a,z)=>Math.max(a,Math.min(z,v)),vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
 b.addEventListener('click',e=>{if(suprAj){e.stopImmediatePropagation();e.preventDefault()}},true);
 b.addEventListener('contextmenu',e=>e.preventDefault());
 let a=null;
 function pegar(){
  // a partir daqui ela é do dedo: fixa a posição em left/top e esconde o balãozinho
  const L=limitesAj();if(!L||a.pego)return;
  const br=b.getBoundingClientRect();
  a.L=L;a.x=a.bx=(b.classList.contains('dir')?br.right-L.w:br.left)-L.ar.left;a.y=a.by=br.bottom-L.h-L.ar.top;
  a.gx=a.px-L.ar.left-a.x;a.gy=a.py-L.ar.top-a.y;
  b.classList.add('arrastando');b.style.left=a.x+'px';b.style.top=a.y+'px';b.style.right='auto';b.style.bottom='auto';
  a.pego=true;arrAj=a;suprAj=true;vib(10);
  try{b.setPointerCapture(a.id)}catch(e){}
  mini.humor('sorrindo');mini.acao('carregada');
  a.ult=performance.now();a.raf=requestAnimationFrame(passo);
 }
 function passo(t){
  const dt=Math.min(.033,Math.max(.001,(t-a.ult)/1000));a.ult=t;
  const L=a.L;
  if(a.segura){
   a.tx=lim(a.px-L.ar.left-a.gx,L.minX,L.maxX);a.ty=lim(a.py-L.ar.top-a.gy,L.minY,L.maxY);
   if(reduz){a.vx=a.vy=0;a.x=a.tx;a.y=a.ty}
   else{
    const k=520,c=2*Math.sqrt(k)*.6;
    a.vx+=(k*(a.tx-a.x)-c*a.vx)*dt;a.vy+=(k*(a.ty-a.y)-c*a.vy)*dt;
   }
  }else{
   const f=Math.exp(-dt*9),vm=Math.hypot(a.vx,a.vy);if(vm>1100){a.vx*=1100/vm;a.vy*=1100/vm} // desliza um pouquinho e assenta
   a.vx*=f;a.vy*=f;
  }
  if(!reduz){a.x+=a.vx*dt;a.y+=a.vy*dt}
  // paredes macias: bate e volta devagarinho
  if(a.x<L.minX){a.x=L.minX;a.vx=Math.abs(a.vx)*.3}else if(a.x>L.maxX){a.x=L.maxX;a.vx=-Math.abs(a.vx)*.3}
  if(a.y<L.minY){a.y=L.minY;a.vy=Math.abs(a.vy)*.3}else if(a.y>L.maxY){a.y=L.maxY;a.vy=-Math.abs(a.vy)*.3}
  // o corpinho inclina para o lado em que vai (e o rosto também)
  const alvo=reduz?0:lim(a.vx/55,-28,28);
  a.rv+=(300*(alvo-a.rot)-19*a.rv)*dt;a.rot+=a.rv*dt;
  const esc=1+.07*a.lev;a.lev+=((a.segura?1:0)-a.lev)*Math.min(1,dt*14);
  b.style.transform='translate3d('+(a.x-a.bx).toFixed(1)+'px,'+(a.y-a.by).toFixed(1)+'px,0)';
  m.style.transform='rotate('+a.rot.toFixed(2)+'deg) scale('+esc.toFixed(3)+')';
  if(!reduz){mini.inclinar(lim(a.vx/900,-1,1));mini.olhar(lim(a.vx/1100,-1,1),lim(a.vy/1100,-1,1))}
  const parado=Math.hypot(a.vx,a.vy)<8&&Math.abs(a.rot)<.5&&Math.abs(a.rv)<3;
  if(!a.segura&&parado)return largar();
  a.raf=requestAnimationFrame(passo);
 }
 function largar(){
  const L=limitesAj()||a.L,x=lim(a.x,L.minX,L.maxX),y=lim(a.y,L.minY,L.maxY);
  cancelAnimationFrame(a.raf);
  m.style.transform='';
  assentarAj(x,y,L);guardarAj(x,y,L);
  mini.parar('carregada');mini.inclinar(0);mini.olhar(0,0);mini.humor('feliz');mini.reagir('pulo');
  arrAj=null;a=null;setTimeout(()=>{suprAj=false},60);
 }
 b.addEventListener('pointerdown',e=>{
  if(modo||(e.pointerType==='mouse'&&e.button!==0))return;
  if(a&&a.pego&&!a.segura){ // ainda deslizando: dá pra pegar de novo
   a.id=e.pointerId;a.px=e.clientX;a.py=e.clientY;a.gx=a.px-a.L.ar.left-a.x;a.gy=a.py-a.L.ar.top-a.y;a.segura=true;
   try{b.setPointerCapture(a.id)}catch(_){}
   return;
  }
  if(a)return;
  a={id:e.pointerId,px:e.clientX,py:e.clientY,sx:e.clientX,sy:e.clientY,x:0,y:0,bx:0,by:0,vx:0,vy:0,rot:0,rv:0,lev:0,segura:true,pego:false,mexeu:false,t:performance.now()};
  try{b.setPointerCapture(e.pointerId)}catch(_){} // os movimentos continuam chegando mesmo se o dedo sair do botão
  a.espera=setTimeout(()=>{if(a&&!a.pego&&a.segura){a.mexeu=true;pegar()}},380); // segurou um tempinho: pegou
 });
 b.addEventListener('pointermove',e=>{
  if(!a||e.pointerId!==a.id)return;
  a.px=e.clientX;a.py=e.clientY;
  if(!a.pego&&Math.hypot(a.px-a.sx,a.py-a.sy)>10){a.mexeu=true;clearTimeout(a.espera);pegar()}
 });
 const soltou=e=>{
  if(!a||e.pointerId!==a.id)return;
  clearTimeout(a.espera);
  if(!a.pego){a=null;return}      // foi só um toque: o clique abre a ajuda
  a.segura=false;
  try{b.releasePointerCapture(a.id)}catch(_){}
 };
 b.addEventListener('pointerup',soltou);b.addEventListener('pointercancel',soltou);
}
// o balãozinho aparece no topo da tela Hoje; rolando ou nas outras telas fica só a Nuvi, pra não tampar nada
function aoRender(aba){const b=$('#nvajuda'),t=$('#s-'+aba);if(b){b.classList.toggle('curto',aba!=='hoje'||!!(t&&t.scrollTop>24));if(!b.dataset.pos){const L=limitesAj();if(L){b.dataset.pos='1';restaurarAj()}}}}
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('screen')&&t.classList.contains('on'))aoRender(App().aba())},{capture:true,passive:true});

/* ---------- perguntas e respostas ---------- */
const onde={
 mais:{aba:'hoje',alvo:q('#fab'),titulo:'É esse botão',texto:'Toque no <b>+</b> para marcar um atendimento novo.',olhar:[.8,.8],toque:true},
 clientes:{aba:'clientes',alvo:q('#fab'),titulo:'Aqui, na tela Clientes',texto:'Com ela aberta, o botão <b>+</b> cadastra uma cliente nova.',olhar:[.8,.8],toque:true},
 numeros:{aba:'numeros',alvo:()=>[$('#s-numeros .card')],titulo:'Seus números',texto:'Aqui aparece o que entrou no mês, o previsto e a sua meta.'},
 semana:{aba:'agenda',alvo:q('#s-agenda .seg'),titulo:'Agenda da semana',texto:'Em <b>Semana</b>, role até o fim para achar as <b>Anotações da semana</b>.',toque:true},
 marca:{tela:'ajustes',alvo:()=>[...campo('s-brand')(),$('#s-colors')],titulo:'Sua marca',texto:'Mude o nome ou a cor e depois toque em <b>Salvar ajustes</b>, lá embaixo.',toque:true},
 modulos:{tela:'ajustes',alvo:blocoModulos,topo:tituloModulos,titulo:'Ligar e desligar',texto:'Toque na chavinha e depois em <b>Salvar ajustes</b>, lá embaixo.',toque:true},
 chave:{tela:'ajustes',alvo:()=>[...campo('s-pix')(),...campo('s-city')()],titulo:'Sua chave Pix',texto:'Preencha a chave e a cidade e toque em <b>Salvar ajustes</b>.',toque:true},
 push:{tela:'ajustes',alvo:()=>[$('#push-st'),$('#push-btns')],titulo:'Avisos no celular',texto:'Aqui você vê se os avisos estão ligados neste aparelho.',toque:true},
 meta:{tela:'ajustes',alvo:campo('s-goal'),titulo:'Meta do mês',texto:'Escreva o valor e toque em <b>Salvar ajustes</b>.',toque:true},
 dados:{tela:'ajustes',alvo:()=>{const b=$('#sheet-body [data-act="export"]');return b?[b.parentElement,b.parentElement.nextElementSibling]:[]},titulo:'Seus dados',texto:'Aqui você baixa uma cópia, apaga os exemplos e sai.',toque:true},
 instalar:{tela:'ajustes',alvo:q('#inst-sec'),titulo:'App na tela inicial',texto:'Toque em <b>Instalar o app</b> para colocar o app na tela do celular.',toque:true},
 som:{aba:'hoje',alvo:q('#btn-sound'),titulo:'Botão do som',texto:'Toque para ligar ou desligar os sons.',toque:true},
 areas:{aba:'hoje',alvo:q('#area-chip'),modo:'perto',titulo:'Seus sisteminhas',texto:'Toque aqui pra trocar de sisteminha.',olhar:[-.8,-.9],toque:true,fechaNoToque:'#area-chip'},
 studio:{aba:'studio',alvo:q('#btn-menu'),modo:'perto',titulo:'É nessa aba',texto:'As ferramentas ficam aqui.',olhar:[-.9,-.9],toque:true},
 vip:{aba:'hoje',alvo:q('#btn-vip'),titulo:'A coroa 👑',texto:'Toque nela para ver as <b>Vantagens VIP</b>.',olhar:[.9,-.9],toque:true,fechaNoToque:'#btn-vip'}
};
/* perguntas que mudam de um sisteminha pro outro */
const DA_AREA={
 make:{
  anotar:['Onde anoto receita e alergias?','Com <b>Receita da make</b> ligada, a ficha da cliente guarda tom, pele e alergias, e cada atendimento guarda os produtos usados. Dá pra tocar em <b>Usar a última receita dela</b>.','modulos','produtos base tom pele'],
  voltar:['Como chamo de volta quem sumiu?','Com <b>Chamar de volta</b> ligado, quem passou do número de dias escolhido nos Ajustes aparece na tela Hoje, em <b>Precisa de atenção</b>. Aniversários também aparecem ali.','modulos','retorno recuperar aniversario'],
  grupo:['Noiva, kit e semana',[
   ['Como uso o Modo Noiva?','Marque um atendimento com o serviço <b>Noiva</b>. No <b>Cronograma da noiva</b>, informe a hora da cerimônia e quem vai se maquiar. O app calcula de trás pra frente e você pode usar <b>Mandar pra noiva</b>.','mais','casamento cronograma madrinha']]],
  libera:'Orçamento em imagem para o WhatsApp, mensagens escritas do seu jeito, relatório do mês com planilha e temas de cor.',
  tags:'tema orcamento relatorio mensagem'
 },
 cabelo:{
  anotar:['Onde anoto a fórmula da cor?','Com <b>Ficha e fórmula</b> ligada, marque o atendimento como <b>Coloração</b>, <b>Mechas</b> ou <b>Alisamento</b>: aparece o campo da fórmula e os tempos. Dá pra tocar em <b>Repetir a última fórmula</b>. Todas ficam na aba <b>Salão</b>.','studio','formula tinta tom oxidante receita alergia'],
  voltar:['Como aviso quem precisa retocar?','Com <b>Retoque e aniversário</b> ligado, quem está chegando no prazo aparece na tela Hoje, em <b>Precisa de atenção</b>. Dá pra mudar o prazo nos Ajustes ou na ficha de cada cliente.','modulos','retorno raiz retoque chamar volta'],
  grupo:['Cabelo, kit e semana',[
   ['Como faço o cronograma capilar?','Na aba <b>Salão</b>, toque em <b>Cronograma capilar</b> e escolha a cliente. Marque como o cabelo está, ajuste o texto e mande no WhatsApp.','studio','hidratacao nutricao reconstrucao'],
   ['Como calculo o custo de uma química?','É do VIP: abra o atendimento e toque em <b>Custo e lucro</b>. Informe o preço do pacote, quanto vem e quanto usou. O app lembra os produtos da próxima vez.','studio','lucro preco material calculadora'],
   ['Como encaixo cliente na pausa da tinta?','É do VIP: anote os minutos de <b>Aplicação</b> e <b>Pausa</b> na química. A tela Hoje mostra o horário livre com o botão <b>Encaixar</b>.','studio','encaixe tempo livre']]],
  libera:'A calculadora de custo e lucro, o antes e depois com a sua marca e o encaixe na pausa da tinta.',
  tags:'calculadora lucro antes depois encaixe foto'
 },
 unhas:{
  anotar:['Onde anoto a cor e o formato?','Com <b>Cor, formato e decoração</b> ligado, cada atendimento guarda o que foi feito. Dá pra tocar em <b>Repetir o último dela</b>. As preferências ficam na ficha da cliente.','modulos','esmalte decoracao formato alergia'],
  voltar:['Como aviso quem precisa de manutenção?','Com <b>Manutenção e aniversário</b> ligado, quem está chegando no prazo aparece na tela Hoje, em <b>Precisa de atenção</b>. Dá pra mudar o prazo nos Ajustes ou na ficha de cada cliente.','modulos','retorno manutencao chamar volta'],
  grupo:['Esmaltes, kit e semana',[
   ['Como controlo meus esmaltes?','Na aba <b>Esmaltes</b>, toque no <b>+</b>. Depois é só tocar na etiqueta pra marcar <b>Acabando</b> ou <b>Acabou</b> e mandar a lista de compras.','studio','estoque gel maleta compras'],
   ['Como funciona o cartão fidelidade?','É do VIP: cada atendimento concluído vira um carimbo. Em <b>Cartão fidelidade</b> você escolhe quantos carimbos e o prêmio, e manda o cartão pra cliente.','studio','carimbo premio brinde'],
   ['Como faço minha tabela de preços?','É do VIP: na aba <b>Esmaltes</b>, toque em <b>Tabela de preços em imagem</b>, preencha e compartilhe.','studio','imagem status valores']]],
  libera:'O cartão fidelidade digital e a tabela de preços em imagem pra postar.',
  tags:'fidelidade tabela precos carimbo'
 }
};
function perguntas(){
 const k=area(),D=DA_AREA[k],A=AREAS[k],preco=reais(PRECOS.vip[k]);
 return[
 ['Atendimentos',[
  ['Como marco um atendimento?','Toque no <b>+</b> (embaixo, à direita), preencha cliente, serviço, data, hora e valor e toque em <b>Salvar</b>. Se a cliente for nova, a ficha dela é criada sozinha.','mais','agendar horario novo marcar'],
  ['Como edito, cancelo ou apago?','Toque em cima do atendimento na tela Hoje ou Agenda. Para cancelar, escolha a situação <b>Cancelado</b> e salve. Para apagar de vez, toque duas vezes em <b>Apagar atendimento</b>, no fim.','','mudar horario excluir remarcar desmarcar'],
  ['Como confirmo e concluo?','Quem está <b>Aguardando</b> tem o botão <b>✓ Confirmar</b>. Depois de atender, toque em <b>✓ Concluir</b>. Se faltar receber, aparece o botão <b>Recebi</b>.','','status situacao finalizar'],
  ['O app avisou choque de horário, e agora?','Dois atendimentos estão no mesmo horário ou muito apertados por causa do trânsito. Mude o horário ou toque em <b>Salvar mesmo assim</b>.','','conflito apertado'],
  ['Como coloco no calendário do celular?','Abra o atendimento e toque em <b>Calendário</b>.','','agenda iphone google lembrete']
 ]],
 ['Clientes e mensagens',[
  ['Como cadastro uma cliente?','Na tela <b>Clientes</b>, toque no <b>+</b>. Ou marque um atendimento com o nome dela, que a ficha é criada sozinha.','clientes','ficha contato'],
  ['Como mando confirmação ou lembrete no WhatsApp?','No atendimento <b>Aguardando</b>, toque em <b>WhatsApp</b>. No <b>Confirmado</b>, toque em <b>Lembrar cliente</b>. A mensagem já vem pronta, é só enviar. Para ir direto pra ela, salve o número na ficha.','','mensagem zap avisar'],
  D.anotar,D.voltar
 ]],
 ['Pix e dinheiro',[
  ['Como cobro o sinal por Pix?','1) Nos Ajustes, ligue <b>Sinal por Pix</b>, preencha chave e cidade e salve. 2) No atendimento, informe o valor do <b>Sinal</b> e salve. 3) Toque em <b>Cobrar Pix</b> na tela Hoje, ou em <b>Pix</b> dentro do atendimento.','chave','sinal copia e cola pagamento'],
  ['Como marco que recebi?','No atendimento concluído, toque em <b>Recebi</b>. Dentro do atendimento também dá pra marcar <b>Sinal recebido</b> ou <b>Pago por completo</b> e salvar.','','pago pagamento baixa'],
  ['Onde vejo quanto ganhei?','Na tela <b>Números</b>: recebido no mês, previsto, a receber, ticket médio e últimos 6 meses.','numeros','faturamento lucro relatorio'],
  ['Como coloco uma meta?','Nos Ajustes, em <b>Meta mensal</b>. A barrinha aparece na tela Números.','meta','objetivo faturar']
 ]],
 [D.grupo[0],[
  ...D.grupo[1],
  ['Onde fica o kit do dia?','Dentro do atendimento, quando <b>Avisos no celular</b> está ligado. Marque o que já separou e salve.','','checklist maleta material'],
  ['Pra que servem as anotações da semana?','São lembretes soltos, no fim da aba <b>Semana</b> da Agenda. Elas salvam sozinhas.','semana','bloco nota recado']
 ]],
 ['Avisos e aplicativo',[
  ['Como ligo os avisos no celular?','Nos Ajustes, deixe <b>Avisos no celular</b> ligado, salve e toque em <b>Ativar avisos neste aparelho</b>. No iPhone, instale o app na tela de início antes.','push','notificacao lembrete iphone'],
  ['Não estou recebendo os avisos','Confira nos Ajustes se aparece <b>Avisos ligados neste aparelho ✓</b> e toque em <b>Enviar teste</b>. Veja também se o celular permite notificações do app. No iPhone, abra sempre pelo ícone da tela de início.','push','notificacao nao chega'],
  ['Como instalo o app no celular?','Nos Ajustes, em <b>App na tela inicial</b>, toque em <b>Instalar o app</b> e siga o passo a passo. O mesmo botão aparece na tela de entrada.','instalar','baixar icone tela inicial iphone android adicionar'],
  ['Funciona sem internet?','Dá pra consultar o que você já abriu. Para salvar qualquer coisa, precisa de internet.','','offline conexao']
 ]],
 ['Sisteminhas e planos',[
  ['Como troco de sisteminha?','Toque na etiqueta com o nome do sisteminha, no topo. Maquiagem, Cabelo e Unhas usam a mesma conta e senha.','areas','mudar cabelo unhas maquiagem outro'],
  ['Quanto custa ter mais de um?',`O primeiro é grátis. Mais um sai por <b>${reais(PRECOS.maisUm)} por mês</b>, os três por <b>${reais(PRECOS.osTres)} por mês</b>, e o <b>Tudo Liberado</b> (três sisteminhas e três VIPs) por <b>${reais(PRECOS.tudo)} por mês</b>.`,'areas','preco valor plano assinar liberar'],
  ['As clientes aparecem nos três?','Não. Cada sisteminha tem suas clientes, agenda e números. Nome do studio, cor, chave Pix e avisos são os mesmos.','','separado dados misturar'],
  ['E se o meu acesso vencer?','Nada é apagado. O sisteminha fica só pra consulta até você liberar de novo. O seu sisteminha grátis continua normal.','areas','venceu bloqueado acabou travado']
 ]],
 ['VIP e convites',[
  ['Como ganho o VIP?','Toque na <b>coroa 👑</b>, no topo, e mande o seu link de convite. Quando <b>2 amigas</b> criam a conta por ele e confirmam o e-mail, você ganha <b>1 mês</b>. Com 5 amigas são 2 meses e com 10 são 3, que é o máximo grátis. Esses meses valem no seu sisteminha grátis.','vip','convite convidar indicar amiga premio gratis'],
  ['Posso pagar pelo VIP?',`Pode! O VIP ${A.nome} é <b>${preco} por mês</b>. Toque na <b>coroa 👑</b> e depois em <b>Quero o VIP agora</b>: o WhatsApp abre com a mensagem pronta.`,'vip','assinar assinatura preco valor comprar quanto custa'],
  ['O que o VIP libera?',`No ${A.nome}: ${D.libera} Tudo o que o app já fazia continua liberado para todo mundo.`,'vip','coroa exclusivo premium '+D.tags],
  ['O VIP vale nos três?','Não. Cada sisteminha tem o seu VIP, com vantagens diferentes. No <b>Tudo Liberado</b> você leva os três.','vip','separado cada um'],
  ['Convidei e não contou','A amiga precisa criar a conta pelo seu link (ou digitar o seu código no cadastro) e <b>confirmar o e-mail</b>. Quem já tinha conta não conta. Na <b>coroa 👑</b> dá pra ver quantas ainda estão esperando confirmar.','vip','convite nao funcionou codigo link'],
  ['O e-mail de confirmação não chegou','Olhe no spam e nas promoções. Na tela de entrada, tente entrar: vai aparecer <b>Reenviar e-mail de confirmação</b>. Se ainda assim não chegar, chame o desenvolvedor no WhatsApp.','','confirmar cadastro codigo link conta']
 ]],
 ['Conta e ajustes',[
  ['Como mudo o nome e a cor?','Toque no botão de ajustes, no topo, mude em <b>Sua marca</b> e toque em <b>Salvar ajustes</b>.','marca','studio logo tema'],
  ['Como apago os exemplos?','Nos Ajustes, em <b>Seus dados</b>, toque em <b>Apagar exemplos</b>.','dados','demo teste limpar'],
  ['Esqueci minha senha','Na tela de entrada, digite seu e-mail e toque em <b>Esqueci minha senha</b>. Se o e-mail não chegar, chame o desenvolvedor no WhatsApp.','','login entrar acesso'],
  ['Como faço uma cópia dos meus dados?','Nos Ajustes, toque em <b>Baixar meus dados</b>: vem tudo, dos três sisteminhas. Cada conta enxerga apenas os próprios dados.','dados','backup exportar seguranca privacidade'],
  ['Como desligo os sons?','Toque no ícone de som, no topo da tela.','som','barulho volume mudo']
 ]]
 ];
}
const limpa=t=>String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/<[^>]+>/g,'');
let nvAj=null;
function ajuda(){
 if(modo)return;
 if(window.Musica&&Musica.acompanhar)Musica.acompanhar(true); // abriu pelo toque: a musiquinha já começa (a Nuvi vai falar aqui), se a pessoa não desligou
 let n=0;
 const grupos=perguntas().filter(([g])=>(g!=='VIP e convites'&&g!=='Sisteminhas e planos')||temVip()).map(([g,itens])=>`<div class="aj-g"><div class="sec2">${g}</div>${itens.map(([p,r,o,tags])=>{
  const id=n++;
  return`<details class="aj-item" data-p="${p.replace(/"/g,'&quot;')}" data-b="${limpa(p+' '+r+' '+(tags||'')).replace(/"/g,'')}"><summary>${p}</summary><div class="aj-r"><p>${r}</p>${o?`<button type="button" class="btn ghost sm" data-aj="onde" data-o="${o}">👀 Me mostra onde</button>`:''}
   <div class="aj-ok" id="aj-ok-${id}"><span>Isso te ajudou?</span><button type="button" class="chip" data-aj="sim">Sim 💗</button><button type="button" class="chip" data-aj="nao">Ainda não</button></div></div></details>`}).join('')}</div>`).join('');
 App().openSheet(`<div class="aj" id="aj">
  <div class="aj-topo"><div class="aj-nuvi" id="aj-nuvi"></div><div><h2>Posso ajudar? 😊</h2><div class="sub" id="aj-fala">Escolha sua dúvida ou procure abaixo.</div></div>${Voz.botao('aj-voz')}</div>
  <input class="search" id="aj-q" type="search" placeholder="Ex.: pix, aviso, plano…" autocomplete="off" aria-label="Procurar dúvida">
  ${grupos}
  <div class="card accent aj-nada" id="aj-nada" hidden>Não achei essa por aqui. Fale direto com o desenvolvedor 👇</div>
  <div class="actions"><button type="button" class="btn zap" data-aj="zap">💬 Não achei minha dúvida: chamar no WhatsApp</button></div>
  <div class="actions" style="margin-top:8px"><button type="button" class="btn ghost" data-aj="tour">✨ Ver o tutorial de novo</button></div></div>`);
 nvAj=Nuvi.nuvem($('#aj-nuvi'),{humor:'sorrindo',cena:false,falar:false});
 setTimeout(()=>nvAj&&nvAj.reagir('acenar'),420);
 buscaVoz='';setTimeout(()=>{if($('#aj'))Voz.id('a01',nvAj,'folha')},700);
}
let buscaVoz='';
const falar=(t,h,v)=>{const f=$('#aj-fala');if(f)f.textContent=t;if(nvAj&&h)nvAj.humor(h);if(v)Voz.id(v,nvAj,'folha')};
document.addEventListener('input',e=>{
 if(e.target.id!=='aj-q')return;
 const termos=limpa(e.target.value).split(/\s+/).filter(Boolean);let achou=0;
 $$('#aj .aj-g').forEach(g=>{let n=0;$$('.aj-item',g).forEach(it=>{const ok=termos.every(t=>it.dataset.b.includes(t));it.hidden=!ok;if(ok)n++});g.hidden=!n;achou+=n});
 $('#aj-nada').hidden=!!achou;
 const vz=achou?'a02':'a03';falar(achou?'Olha o que encontrei:':'Hmm, essa eu não sei…',achou?'sorrindo':'pensativo',vz!==buscaVoz?vz:null);buscaVoz=vz; // só fala quando muda (achou / não achou)
});
document.addEventListener('toggle',e=>{ // abrir uma pergunta fecha as outras
 const d=e.target;if(!d.classList||!d.classList.contains('aj-item')||!d.open)return;
 $$('#aj .aj-item[open]').forEach(o=>{if(o!==d)o.open=false});
 falar('Aqui está 👇','atento','a04');App().som('tap');
},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('#aj [data-aj]');if(!b)return;
 const c=b.dataset.aj,item=b.closest('.aj-item'),A=App();
 if(c==='sim'){$('.aj-ok',item).innerHTML='<span>Que bom! Fico feliz 💗</span>';falar('Oba! 🎉','apaixonado','a05');nvAj&&nvAj.efeito('coracoes');A.som('done')}
 else if(c==='nao'){
  $('.aj-ok',item).innerHTML=`<span>Poxa! Chama o desenvolvedor que ele te ajuda.</span><a class="btn zap sm" target="_blank" rel="noopener" href="${zapURL(`Oi! Estou usando o ${NOME_APP} (${AREAS[area()].nome}) e ainda tenho dúvida sobre: "${item.dataset.p}"`)}">💬 Chamar no WhatsApp</a>`;
  falar('Vamos resolver juntas.','preocupado','a06');A.som('tap')}
 else if(c==='zap'){const t=($('#aj-q').value||'').trim();A.openWA(zapURL(`Oi! Estou usando o ${NOME_APP} (${AREAS[area()].nome}) e preciso de ajuda`+(t?` com: "${t}"`:'.')))}
 else if(c==='tour'){A.closeSheet();setTimeout(iniciar,360)}
 else if(c==='onde'){const alvo=onde[b.dataset.o];A.closeSheet();setTimeout(()=>dica(alvo),360)}
});

/* ---------- avisos da Nuvi: ligar as notificações (depois do tutorial), presente de VIP e VIP acabando (2 dias) ---------- */
const lido=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}};
const anota=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const eu=()=>{const s=MK.session();return(s&&s.user&&s.user.id)||''};
let olhando=false,agenda=0,nvAviso=null;
const livre=()=>{const a=document.activeElement;
 return!!eu()&&!modo&&document.visibilityState==='visible'&&!$('#app').hidden&&!App().folhaAberta()&&!App().guiaPendente()&&!!App().perfil()&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))};
function folhaNuvi(titulo,texto,botoes,humor,voz){
 App().openSheet(`<div class="nvaviso" id="nvaviso">${Voz.botao('nv-voz')}<div class="nvaviso-n"></div><h2>${titulo}</h2><p>${texto}</p>${botoes}<button type="button" class="btn ghost" data-aviso="depois">Agora não</button></div>`);
 nvAviso=Nuvi.nuvem($('.nvaviso-n'),{humor,cena:false,falar:false});
 setTimeout(()=>nvAviso&&nvAviso.reagir('acenar'),420);App().som('done');
 if(voz)setTimeout(()=>{if($('#nvaviso'))Voz.id(voz.id,nvAviso,'folha',voz)},800); // voz = {id da gravação, contem:[trechos que a tela mostra e a gravação precisa ter]}
}
async function avisoPush(){
 const chave='make-push-convite-'+eu();if(lido(chave))return false;
 const titulo='ATIVE AS NOTIFICAÇÕES PARA NÃO ESQUECER SUAS CLIENTES 😊';
 if(iosSemInstalar()){
  anota(chave,'1');
  folhaNuvi(titulo,'No iPhone, primeiro coloque o app na tela inicial. Depois abra por lá que eu ligo os avisos com você.','<button type="button" class="btn" data-act="install" data-so="ios">📲 Como instalar no iPhone</button>','animado',{id:'v02'});
  return true;
 }
 const estado=await MK.pushState();
 if(estado!=='off'||!livre())return false; // já ligado, bloqueado ou sem suporte: não insiste
 anota(chave,'1');
 folhaNuvi(titulo,'Eu te aviso antes de cada atendimento e mando o resumo do dia seguinte, mesmo com o app fechado.','<button type="button" class="btn" data-aviso="ligar">🔔 Ativar notificações</button>','animado',{id:'v01'});
 return true;
}
/* quantos dias de calendário faltam */
const faltamDias=iso=>{const meiaNoite=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate());return Math.round((meiaNoite(new Date(iso))-meiaNoite(new Date()))/864e5)};
const quandoAcaba=n=>n<=0?'hoje':n===1?'amanhã':'em 2 dias';
const dados=()=>window.Vip&&Vip.disponivel?Vip.dados:null;
const botaoPedir=(tipo,a,t)=>`<button type="button" class="btn" data-vip="pedir" data-tipo="${tipo}" data-a="${a}">${t}</button>`;
/* uma vez por dia por vencimento */
function jaAvisou(chave,fim){const marca=MK.u.dayKey(new Date())+'|'+fim;if(lido(chave)===marca)return true;anota(chave,marca);return false}
function avisoVip(){
 const d=dados();if(!d)return false;
 const a=ORDEM.find(x=>Vip.ativo(x)&&faltamDias(Vip.vipAte(x))<=2);if(!a)return false;
 if(jaAvisou('make-vip-aviso-'+(a==='make'?'':a+'-')+eu(),Vip.vipAte(a)))return false;
 folhaNuvi(`Seu VIP ${AREAS[a].nome} acaba ${quandoAcaba(faltamDias(Vip.vipAte(a)))} 👑`,`Depois disso, ${AREAS[a].vipFrase} ficam trancados. Pra continuar são <b>${reais(PRECOS.vip[a])} por mês</b>.`,botaoPedir('vip',a,'👑 Renovar meu VIP'),'preocupado',{id:{make:'v03',cabelo:'v04',unhas:'v05'}[a],contem:[AREAS[a].vipFrase,falaPreco(PRECOS.vip[a])]});
 return true;
}
function avisoAcesso(){
 const d=dados();if(!d||!d.areas)return false;
 const fim=a=>d.areas[a]&&d.areas[a].acesso_ate;
 const v=ORDEM.filter(x=>x!==d.area_gratis&&fim(x)&&new Date(fim(x))>new Date()&&faltamDias(fim(x))<=2);if(!v.length)return false;
 const a=v[0],dois=v.length>1; // o presente dos 3 vence junto: um aviso só
 if(jaAvisou('beleza-acesso-aviso-'+v.join('-')+'-'+eu(),fim(a)))return false;
 folhaNuvi(`${dois?'Seus acessos a '+v.map(x=>AREAS[x].nome).join(' e ')+' acabam':'Seu acesso a '+AREAS[a].nome+' acaba'} ${quandoAcaba(faltamDias(fim(a)))} ${dois?'💗':AREAS[a].icone}`,
  `Nada é apagado: ${dois?'eles só ficam':'ele só fica'} pra consulta. Pra continuar marcando ${dois?'nos três':''} são <b>${reais(dois?PRECOS.osTres:PRECOS.maisUm)} por mês</b>.`,
  botaoPedir(dois?'tres':'um',a,dois?'Quero os 3':'Renovar o acesso'),'preocupado',{id:dois?'v09':{make:'v06',cabelo:'v07',unhas:'v08'}[a],contem:[falaPreco(dois?PRECOS.osTres:PRECOS.maisUm)]});
 return true;
}
function avisoPacote(d){
 const dur=d.presente_pacote==='mes'?32:8;
 if(!d.areas||Date.now()-new Date(d.presente_em)>dur*864e5)return false;
 const fins=ORDEM.filter(a=>a!==d.area_gratis).map(a=>d.areas[a]&&d.areas[a].acesso_ate).filter(x=>x&&new Date(x)>new Date()).sort();
 if(!fins.length)return false;
 const chave='beleza-pacote-visto-'+eu()+'-'+d.presente_em;if(lido(chave))return false;
 anota(chave,'1');
 const fim=new Date(fins[0]);
 folhaNuvi('Seu presente chegou! 🎁',`Os <b>3 sisteminhas</b> estão liberados pra você até <b>${MK.u.pad(fim.getDate())}/${MK.u.pad(fim.getMonth()+1)}</b>. Toque no nome do sisteminha lá no topo pra conhecer os outros.`,'<button type="button" class="btn" data-act="areas">Ver meus sisteminhas</button>','apaixonado',{id:'p01'});
 return true;
}
/* link do painel com 1 mês de VIP em um, dois ou nos três */
function avisoVipMes(d){
 const as=d.presente_vip.filter(a=>AREAS[a]&&Vip.ativo(a));
 if(!as.length||Date.now()-new Date(d.presente_em)>32*864e5)return false;
 const chave='beleza-vipmes-visto-'+eu()+'-'+d.presente_em;if(lido(chave))return false;
 anota(chave,'1');
 const fim=new Date(Vip.vipAte(as[0])),um=as.length===1,a=as[0];
 const onde=as.length===ORDEM.length?'<b>nos 3 sisteminhas</b>':'em <b>'+as.map(x=>AREAS[x].nome).join(' e ')+'</b>';
 folhaNuvi('Seu presente chegou! 🎁',`Você tem <b>1 mês de VIP</b> ${onde}, até ${MK.u.pad(fim.getDate())}/${MK.u.pad(fim.getMonth()+1)}. ${um?'':'Troque de sisteminha pelo nome lá no topo e '}${um?'Toque':'toque'} na <b>coroa 👑</b> pra ver o que liberou.`,
  !um?'<button type="button" class="btn" data-act="areas">Ver meus sisteminhas</button>':a===area()?'<button type="button" class="btn" data-vip="abrir">👑 Ver o que liberou</button>':`<button type="button" class="btn" data-act="area" data-area="${a}">Abrir ${AREAS[a].nome}</button>`,'apaixonado',{id:um?'p02':'p03'});
 return true;
}
function avisoPresente(){
 const d=dados();if(!d||!d.presente)return false;
 if(d.presente_vip)return avisoVipMes(d);
 if(d.presente_pacote)return avisoPacote(d);
 const a=Vip.gratis()||'make';if(!Vip.ativo(a))return false;
 const fim=new Date(Vip.vipAte(a));if(fim-Date.now()>7*864e5+36e5)return false; // já somou mais VIP: não é mais "uma semana"
 const chave='make-presente-visto-'+eu();if(lido(chave))return false;
 anota(chave,'1');
 folhaNuvi('Seu presente chegou! 🎁',`Você tem <b>1 semana de VIP ${AREAS[a].nome}</b>, até ${MK.u.pad(fim.getDate())}/${MK.u.pad(fim.getMonth()+1)}. Com ele você libera ${AREAS[a].vipFrase}.`,a===area()?'<button type="button" class="btn" data-vip="abrir">👑 Ver o que liberou</button>':`<button type="button" class="btn" data-act="area" data-area="${a}">Abrir ${AREAS[a].nome}</button>`,'apaixonado',{id:{make:'p04',cabelo:'p05',unhas:'p06'}[a],contem:[AREAS[a].vipFrase]});
 return true;
}
async function avisar(){
 if(olhando||!livre())return;olhando=true;
 try{if(!await avisoPush()&&livre()&&!avisoPresente()&&!avisoVip())avisoAcesso()}catch(e){}
 olhando=false;
}
const avisarDaqui=ms=>{clearTimeout(agenda);agenda=setTimeout(avisar,ms)};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')avisarDaqui(1800)});
document.addEventListener('click',async e=>{
 const b=e.target.closest('#nvaviso button');if(!b)return;const A=App();
 if(b.dataset.aviso==='ligar'){
  b.disabled=true;
  try{await MK.pushEnable();A.closeSheet();A.som('save');A.toast('Notificações ativadas ✓')}
  catch(err){A.closeSheet();A.toast((err&&err.message)||'Não consegui ativar. Tente em Ajustes.')}
  avisarDaqui(2600);
 }else if(b.dataset.aviso==='depois'){A.closeSheet();A.toast('Quando quiser, é só chamar 💗');Voz.id('a08',null,'solto');avisarDaqui(900)}
 else if(b.dataset.vip==='pedir')setTimeout(()=>A.closeSheet(),0);
});

/* ---------- avisos da Nuvi: ligar as notificações (depois do tutorial) e VIP acabando (faltando 2 dias) ---------- */
const lido=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}};
const anota=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const eu=()=>{const s=MK.session();return(s&&s.user&&s.user.id)||''};
let olhando=false,agenda=0,nvAviso=null;
const livre=()=>{const a=document.activeElement;
 return!!eu()&&!modo&&document.visibilityState==='visible'&&!$('#app').hidden&&!App().folhaAberta()&&!App().guiaPendente()&&!!App().perfil()&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))};
function folhaNuvi(titulo,texto,botoes,humor){
 App().openSheet(`<div class="nvaviso" id="nvaviso"><div class="nvaviso-n"></div><h2>${titulo}</h2><p>${texto}</p>${botoes}<button type="button" class="btn ghost" data-aviso="depois">Agora não</button></div>`);
 nvAviso=Nuvi.nuvem($('.nvaviso-n'),{humor,cena:false,falar:false});
 setTimeout(()=>nvAviso&&nvAviso.reagir('acenar'),420);App().som('done');
}
async function avisoPush(){
 const chave='make-push-convite-'+eu();if(lido(chave))return false;
 const titulo='ATIVE AS NOTIFICAÇÕES PARA NÃO ESQUECER SUAS CLIENTES 😊';
 if(iosSemInstalar()){
  anota(chave,'1');
  folhaNuvi(titulo,'No iPhone, primeiro coloque o app na tela inicial. Depois abra por lá que eu ligo os avisos com você.','<button type="button" class="btn" data-act="install" data-so="ios">📲 Como instalar no iPhone</button>','animado');
  return true;
 }
 const estado=await MK.pushState();
 if(estado!=='off'||!livre())return false; // já ligado, bloqueado ou sem suporte: não insiste
 anota(chave,'1');
 folhaNuvi(titulo,'Eu te aviso antes de cada atendimento e mando o resumo do dia seguinte, mesmo com o app fechado.','<button type="button" class="btn" data-aviso="ligar">🔔 Ativar notificações</button>','animado');
 return true;
}
function avisoVip(){
 const d=window.Vip&&Vip.ativo()&&Vip.dados;if(!d)return false;
 const meiaNoite=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()),fim=new Date(d.vip_ate);
 const faltam=Math.round((meiaNoite(fim)-meiaNoite(new Date()))/864e5);
 if(faltam>2)return false;
 const chave='make-vip-aviso-'+eu(),marca=MK.u.dayKey(new Date())+'|'+d.vip_ate; // uma vez por dia
 if(lido(chave)===marca)return false;
 anota(chave,marca);
 const quando=faltam<=0?'hoje':faltam===1?'amanhã':'em 2 dias';
 folhaNuvi(`Seu VIP acaba ${quando} 👑`,`Depois disso, orçamento em imagem, mensagens do seu jeito, relatório e temas ficam trancados. Pra continuar são <b>R$ 19,90 por mês</b>.`,'<button type="button" class="btn" data-vip="comprar">👑 Renovar meu VIP</button>','preocupado');
 return true;
}
async function avisar(){
 if(olhando||!livre())return;olhando=true;
 try{if(!await avisoPush()&&livre())avisoVip()}catch(e){}
 olhando=false;
}
const avisarDaqui=ms=>{clearTimeout(agenda);agenda=setTimeout(avisar,ms)};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')avisarDaqui(1800)});
document.addEventListener('click',async e=>{
 const b=e.target.closest('#nvaviso button');if(!b)return;const A=App();
 if(b.dataset.aviso==='ligar'){
  b.disabled=true;
  try{await MK.pushEnable();A.closeSheet();A.som('save');A.toast('Notificações ativadas ✓')}
  catch(err){A.closeSheet();A.toast((err&&err.message)||'Não consegui ativar. Tente em Ajustes.')}
  avisarDaqui(2600);
 }else if(b.dataset.aviso==='depois'){A.closeSheet();A.toast('Quando quiser, é só chamar 💗');avisarDaqui(900)}
 else if(b.dataset.vip==='comprar')setTimeout(()=>A.closeSheet(),0);
});

/* ---------- ligação com o app ---------- */
window.Guia={
 aoEntrar(){montarBotao();Voz.preparar();if(App().guiaPendente())setTimeout(()=>{if(!modo&&App().guiaPendente())iniciar()},650);else avisarDaqui(1600)},
 aoSair(){clearTimeout(agenda);fechar()},
 aoRender,iniciar,ajuda,
 get passo(){return modo?passos[i].id:null}
};
})();
