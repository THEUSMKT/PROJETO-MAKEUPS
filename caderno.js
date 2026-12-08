/* caderno.js — foto da agenda de papel vira agenda no app. A leitura é feita pela função ler-caderno.
   Só aparece quando MK.foto está ligado (core.js). Nada é salvo antes de ela conferir. */
(()=>{'use strict';
const MK=window.MK,{esc,dayKey,uuid,mkDate,digits,parsePrice}=MK.u;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const App=()=>MK.app;
let itens=[],lendo=false;

const botao=()=>MK.foto?'<button type="button" class="card vip-entrada" data-cad="abrir"><i>📷</i><span><b>Ler meu caderninho</b><small>Tire uma foto e eu monto a agenda</small></span><em>›</em></button>':'';

function abrir(msg){
 App().openSheet(`<div id="cad"><h2>Ler meu caderninho 📷</h2>
  <div class="sub">Fotografe uma página da sua agenda, com boa luz. Eu leio e você confere antes de salvar.</div>
  <div class="hint">A foto é enviada a um serviço de inteligência artificial só pra fazer a leitura. Evite páginas com informações de saúde das clientes.</div>
  ${msg?`<div class="err" role="alert">${esc(msg)}</div>`:''}
  <input type="file" id="cad-foto" accept="image/*" hidden>
  <div class="actions"><button type="button" class="btn" data-cad="foto">Escolher ou tirar a foto</button></div></div>`);
}

async function reduzir(file){
 const img=await createImageBitmap(file);
 const k=Math.min(1,1600/Math.max(img.width,img.height));
 const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 return c.toDataURL('image/jpeg',.85).split(',')[1];
}

async function ler(file){
 if(!file||lendo)return;lendo=true;
 App().openSheet('<div id="cad"><h2>Lendo seu caderninho… 🔎</h2><div class="sub">Leva alguns segundos.</div></div>');
 try{
  const imagem=await reduzir(file);
  const r=await MK.http('/functions/v1/ler-caderno',{method:'POST',body:{imagem,hoje:dayKey(new Date())}});
  itens=((r&&r.itens)||[]).filter(x=>x&&x.nome);
  if(!$('#cad'))return;
  if(!itens.length)abrir('Não encontrei atendimentos nessa foto. Tente com mais luz e a página inteira.');else revisar();
 }catch(e){
  if($('#cad'))abrir(e&&e.status===429?'Você chegou no limite de leituras de hoje. Tente amanhã.':e&&e.offline?'Sem internet agora.':'Não consegui ler essa foto. Tente de novo.');
 }finally{lendo=false}
}

function revisar(){
 App().openSheet(`<div id="cad"><h2>Confira antes de salvar</h2>
  <div class="sub">Desmarque o que não for atendimento e complete o que faltou.</div>
  ${itens.map((x,i)=>`<div class="card cad-it" data-i="${i}">
   <label class="cad-sim"><input type="checkbox" class="cad-ok" checked> Salvar este</label>
   <input class="cad-nome" value="${esc(x.nome)}" aria-label="Nome da cliente">
   <div class="row2"><input type="date" class="cad-data" value="${esc(x.data||'')}" aria-label="Data"><input type="time" class="cad-hora" value="${esc(x.hora||'')}" aria-label="Hora"></div>
   <div class="row2"><input class="cad-serv" value="${esc(x.servico||'')}" placeholder="Serviço" aria-label="Serviço"><input class="cad-valor" inputmode="decimal" value="${+x.valor?String(x.valor).replace('.',','):''}" placeholder="Valor" aria-label="Valor"></div>
  </div>`).join('')}
  <div class="err" id="cad-err" role="alert"></div>
  <div class="actions"><button type="button" class="btn" data-cad="salvar">Salvar na agenda</button></div></div>`);
}

async function salvar(){
 const linhas=$$('.cad-it').filter(l=>$('.cad-ok',l).checked);
 const dados=linhas.map(l=>({l,nome:$('.cad-nome',l).value.trim(),data:$('.cad-data',l).value,hora:$('.cad-hora',l).value,serv:$('.cad-serv',l).value.trim(),valor:parsePrice($('.cad-valor',l).value),fone:digits((itens[+l.dataset.i]||{}).telefone||'')}));
 if(!dados.length){$('#cad-err').textContent='Marque pelo menos um.';return}
 if(dados.some(d=>!d.nome||!d.data||!d.hora)){$('#cad-err').textContent='Preencha nome, data e hora de todos os marcados.';return}
 const n=await App().importar(dados);
 if(n){App().closeSheet();App().som('done');App().toast(n===1?'1 atendimento salvo ✓':n+' atendimentos salvos ✓')}
}

document.addEventListener('click',e=>{
 const el=e.target.closest('[data-cad]');if(!el)return;
 const k=el.dataset.cad;
 if(k==='abrir'){if(App().barrado())return;App().som('tap');abrir()}
 else if(k==='foto'){const f=$('#cad-foto');if(f)f.click()}
 else if(k==='salvar'&&!el.disabled){el.disabled=true;salvar().finally(()=>{el.disabled=false})}
});
document.addEventListener('change',e=>{if(e.target.id==='cad-foto')ler(e.target.files[0])});

window.Cad={botao};
})();
