/* cartao.js — cartão público da profissional. Sem login: pede ao banco (vitrine_cartao) só o que ela deixou público.
   Todo texto vindo do banco entra na tela com textContent (nunca como HTML). */
(()=>{'use strict';
const CFG=window.MAKE_CFG||{url:'https://xahzkvfpzfyjhtsrecdr.supabase.co',key:'sb_publishable_qjb_K28k-nYSEwNUo0MHdQ_YOo2Yhz1'};
const URL_API=CFG.url,KEY=CFG.key;
const AREAS={make:['💄','Maquiagem'],cabelo:['✂️','Cabelo'],unhas:['💅','Unhas']};
const raiz=document.getElementById('raiz');

const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const chave=(()=>{const c=new URLSearchParams(location.search).get('c')||'';return /^(?:[a-f0-9]{10}|[a-f0-9]{16})$/.test(c)?c:''})();
const dias=n=>n+(n===1?' dia':' dias');

function rodape(){
 const r=el('div','rodape');
 r.append('Quer um cartão assim? O ');
 const a=el('a',null,'Painel da Beleza');a.href='./';a.rel='noopener';
 r.append(a,' é a agenda de quem trabalha com maquiagem, cabelo e unhas, com a Nuvi de mascote 💗');
 return r;
}
function tela(...filhos){raiz.replaceChildren(...filhos)}
function indisponivel(){
 const c=el('div','cartao vazio');
 const n=el('div','nuvi');c.append(n);
 c.append(el('h1',null,'Esse cartão não está disponível'),el('p','aviso','O link pode estar errado ou a profissional desligou o cartão.'));
 const a=el('a','btn','Conhecer o Painel da Beleza');a.href='./';const ac=el('div','acoes');ac.append(a);c.append(ac);
 tela(c);
 try{if(window.Nuvi){const n_=Nuvi.nuvem(n,{humor:'preocupado',toque:true,cena:false,falar:false,roupa:false,rotulo:'Nuvi, a mascote'})}}catch(e){}
}
function roupaLimpa(v){
 const o={};if(!v||typeof v!=='object'||!window.Nuvi||!Nuvi.roupa)return o;
 for(const k of ['cabeca','rosto','pescoco','efeito']){const it=typeof v[k]==='string'&&Nuvi.roupa(v[k]);if(it&&it.slot===k)o[k]=it.id}
 return o;
}
function desenhar(d){
 const neg=String(d.negocio||'').slice(0,60),nome=String(d.nome||'').slice(0,60);
 document.title=neg+' · Cartão da profissional';
 const c=el('div','cartao');
 c.append(el('span','selo','Cartão da profissional'));
 const nuvi=el('div','nuvi');c.append(nuvi);
 c.append(el('h1',null,neg),el('p','dona','por '+nome),el('p','local','📍 '+String(d.cidade||'').slice(0,60)+'/'+String(d.estado||'').slice(0,2)));
 const ar=el('div','areas');
 (Array.isArray(d.areas)?d.areas:[]).forEach(a=>{if(AREAS[a])ar.append(el('span','badge',AREAS[a][0]+' '+AREAS[a][1]))});
 if(ar.children.length)c.append(ar);
 const seq=+d.sequencia||0,vip=d.vip===true;
 if(seq>0||vip){const x=el('div','extras');if(vip)x.append(el('span','badge vip','👑 VIP'));if(seq>0)x.append(el('span','badge fogo','🔥 Nuvi com '+dias(seq)+' seguidos'));c.append(x)}
 if(d.bio)c.append(el('p','bio',String(d.bio).slice(0,140)));
 const ac=el('div','acoes');
 if(/^55[1-9][1-9]\d{8,9}$/.test(String(d.whatsapp||''))){
  const z=el('a','btn zap','💬 Chamar no WhatsApp');
  z.href='https://wa.me/'+d.whatsapp+'?text='+encodeURIComponent('Oi! Vi o seu cartão e queria saber mais sobre '+neg+' 💖');
  z.target='_blank';z.rel='noopener noreferrer';ac.append(z);
 }
 if(/^[a-z0-9._]{1,30}$/.test(String(d.instagram||''))){
  const i=el('a','btn ghost','📷 @'+d.instagram+' no Instagram');
  i.href='https://www.instagram.com/'+encodeURIComponent(d.instagram)+'/';i.target='_blank';i.rel='noopener noreferrer';ac.append(i);
 }
 if(ac.children.length)c.append(ac);
 tela(c,rodape());
 try{
  if(window.Nuvi){
   const n=Nuvi.nuvem(nuvi,{humor:seq>=7?'sorrindo':'feliz',toque:true,cena:true,falar:false,roupa:false,rotulo:'Nuvi de '+neg});
   n.vestir(roupaLimpa(d.vestida));setTimeout(()=>{try{n.reagir('acenar')}catch(e){}},700);
  }
 }catch(e){}
}
async function abrir(){
 if(!chave)return indisponivel();
 try{
  const r=await fetch(URL_API+'/rest/v1/rpc/vitrine_cartao',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify({p_chave:chave})});
  if(!r.ok)throw new Error('http '+r.status);
  const d=await r.json();
  if(d&&d.ok)desenhar(d);else indisponivel();
 }catch(e){
  const c=el('div','cartao vazio');
  c.append(el('h1',null,'Não consegui abrir agora'),el('p','aviso','Confira a internet e tente de novo.'));
  const b=el('button','btn','Tentar de novo');b.type='button';b.addEventListener('click',()=>{tela(el('div','cartao carregando'));abrir()});
  const ac=el('div','acoes');ac.append(b);c.append(ac);tela(c);
 }
}
abrir();
})();
