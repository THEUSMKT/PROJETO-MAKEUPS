/* areas.js — o que muda de um sisteminha pro outro (maquiagem, cabelo, unhas) e os preços */
(()=>{'use strict';
const MK=window.MK;
const ORDEM=['make','cabelo','unhas'];
/* tudo por mês; o pagamento é combinado no WhatsApp e liberado pelo painel dos sócios */
const PRECOS={vip:{make:19.9,cabelo:24.9,unhas:14.9},maisUm:9.9,osTres:14.9,tudo:49.9};
const ZAP_DEV='5551981947979';

const sinalOuCombinado=(v,coracao)=>v.sinalPendente?` O sinal de ${v.sinal} garante o horário — já te mando o Pix ${coracao}`:' Combinado? ✨';
const emLocal=v=>v.local?', em '+v.local:'';
const dias=n=>n+(n===1?' dia':' dias');
const MOD={
 vespera:{k:'vespera',n:'Avisos no celular',d:'Resumo da véspera e lembrete antes de cada atendimento, com o app fechado'},
 deslocamento:{k:'deslocamento',n:'Deslocamento inteligente',d:'Trânsito entre atendimentos, hora de sair e alerta de horário apertado'},
 pix:{k:'pix',n:'Sinal por Pix',d:'Gera o Pix copia e cola e controla quem já pagou o sinal'},
 link:{k:'link',n:'Link de agendamento',d:'A cliente escolhe o horário sozinha. Em breve.',soon:true}
};

const AREAS={
/* ---------------------------------------------------------------- maquiagem */
make:{
 id:'make',nome:'Maquiagem',icone:'💄',txid:'MAKE',
 h1:'Sua agenda de maquiagem, no bolso.',p:'Agenda, clientes, sinal por Pix e aviso na véspera.',
 kinds:{social:{label:'Social',min:60},noiva:{label:'Noiva',min:150},madrinha:{label:'Madrinha/Mãe',min:60},formatura:{label:'Formatura',min:90},outro:{label:'Outro',min:60}},
 inicial:'social',exServico:'Ex.: make + penteado',
 mods:[
  {k:'noiva',n:'Modo Noiva',d:'Cronograma do dia calculado de trás pra frente a partir da cerimônia'},
  {k:'receita',n:'Receita da make',d:'Tom, subtom, pele, alergias e os produtos usados em cada cliente'},
  MOD.vespera,MOD.deslocamento,
  {k:'recall',n:'Chamar de volta',d:'Lembra clientes sumidas e aniversários, com mensagem pronta'},
  MOD.pix,MOD.link],
 kit:k=>{const base=['Base e corretivo','Primer e pó','Paleta de sombras','Cílios e cola','Pincéis higienizados','Lenços e algodão','Espelho e luz','Fixador de maquiagem'];return k==='noiva'?[...base,'Kit de retoque da noiva','Fixador extra','Grampos e fitas','Batom extra']:base},
 msg:{
  confirm:v=>`Oi, ${v.nome}! Aqui é ${v.studio} 💄 Seu horário de ${v.servico} está reservado para ${v.data} às ${v.hora}${emLocal(v)}.${sinalOuCombinado(v,'💗')}`,
  remind:v=>`Oi, ${v.nome}! Passando pra lembrar do seu horário ${v.quando} às ${v.hora}${v.local?' ('+v.local+')':''}. Vai ficar lindo! ✨ Qualquer coisa é só me chamar.`,
  recall:v=>`Oi, ${v.nome}! Aqui é ${v.studio} 💄 Faz ${v.dias} dias desde a sua última make. Quer garantir um horário pra renovar o visual?`,
  bday:v=>`Parabéns, ${v.nome}! 🎉 Que seu novo ciclo seja lindo. Quer comemorar com uma make especial? Tenho um carinho pra você 💗 — ${v.studio}`,
  oi:v=>`Oi, ${v.nome}! Aqui é ${v.studio} 💄`
 },
 retorno:{padrao:40,antes:0,campo:'Chamar de volta após (dias)',
  grupos:[['social','noiva','madrinha','formatura','outro']],dias:(k,cfg)=>cfg,
  linha:r=>`Última make há ${r.age} dias`},
 semanaExemplo:'Lembretes soltos: comprar cílios, remarcar a Ana, produto acabando…',
 demoTexto:'Quer ver o app cheio, com clientes e uma noiva de exemplo? Dá pra apagar depois.',
 vip:[
  {k:'orcamento',ic:'🧾',n:'Orçamento em imagem',d:'Um cartão lindo, com a sua marca, pra mandar no WhatsApp'},
  {k:'mensagens',ic:'💬',n:'Mensagens do seu jeito',d:'Escreva a confirmação, o lembrete, o retorno e o parabéns'},
  {k:'relatorio',ic:'📊',n:'Relatório do mês',d:'O que entrou, melhores clientes e planilha pra baixar'},
  {k:'temas',ic:'🎨',n:'Temas VIP',d:'Ouro rosé, preto e ouro, lilás e vinho'}],
 vipFrase:'orçamento em imagem, mensagens do seu jeito, relatório do mês e temas'
},

/* ---------------------------------------------------------------- cabelo */
cabelo:{
 id:'cabelo',nome:'Cabelo',icone:'✂️',txid:'CAB',
 h1:'Seu salão organizado, no bolso.',p:'Fórmulas, retoque de raiz, cronograma capilar e agenda.',
 kinds:{corte:{label:'Corte',min:45},coloracao:{label:'Coloração',min:120},mechas:{label:'Mechas/Luzes',min:240},quimica:{label:'Alisamento',min:180},tratamento:{label:'Tratamento',min:60},escova:{label:'Escova',min:45},penteado:{label:'Penteado',min:75},outro:{label:'Outro',min:60}},
 inicial:'corte',exServico:'Ex.: corte + hidratação',
 /* serviços com química: ficha de fórmula e tempo de pausa */
 quimicos:['coloracao','mechas','quimica'],
 padrao:{receita:true,recall:true,deslocamento:false,pix:true,meta:0,retorno_dias:40},
 mods:[
  {k:'receita',n:'Ficha e fórmula',d:'Tipo de fio, histórico de química e a fórmula usada em cada atendimento'},
  {k:'recall',n:'Retoque e aniversário',d:'Avisa quem está na hora de retocar a raiz, com mensagem pronta'},
  MOD.vespera,MOD.deslocamento,MOD.pix,MOD.link],
 kit:()=>['Tesouras e navalha','Pentes e presilhas','Tigela e pincel de tintura','Luvas e capa','Coloração e oxidante','Secador e prancha','Toalhas limpas'],
 msg:{
  confirm:v=>`Oi, ${v.nome}! Aqui é ${v.studio} ✂️ Seu horário de ${v.servico} está reservado para ${v.data} às ${v.hora}${emLocal(v)}.${sinalOuCombinado(v,'💗')}`,
  remind:v=>`Oi, ${v.nome}! Passando pra lembrar do seu horário ${v.quando} às ${v.hora}${v.local?' ('+v.local+')':''}. Te espero! ✨ Qualquer coisa é só me chamar.`,
  recall:v=>v.kind==='corte'?`Oi, ${v.nome}! Aqui é ${v.studio} ✂️ Faz ${v.dias} dias do seu último corte. Bora dar uma renovada? 💗`
   :`Oi, ${v.nome}! Aqui é ${v.studio} ✂️ Já faz ${v.dias} dias da sua última química. Bora retocar a raiz? Me diz um dia que fica bom 💗`,
  bday:v=>`Parabéns, ${v.nome}! 🎉 Que seu novo ciclo seja lindo. Quer comemorar cuidando do cabelo? Tenho um carinho pra você 💗 — ${v.studio}`,
  oi:v=>`Oi, ${v.nome}! Aqui é ${v.studio} ✂️`
 },
 retorno:{padrao:40,antes:5,campo:'Retoque de coloração após (dias)',
  grupos:[['coloracao','mechas','quimica'],['corte']],
  dias:(k,cfg)=>k==='coloracao'?cfg:k==='mechas'||k==='quimica'?90:k==='corte'?60:null,
  linha:r=>r.kind==='corte'?`Último corte há ${r.age} dias`:r.falta>0?`Retoque vence em ${dias(r.falta)}`:r.falta===0?'Retoque vence hoje':`Passou ${dias(-r.falta)} do retoque`},
 extra:{titulo:'Salão'},
 semanaExemplo:'Lembretes soltos: comprar oxidante, remarcar a Ana, tinta acabando…',
 demoTexto:'Quer ver o app cheio, com clientes, fórmulas e uma química de exemplo? Dá pra apagar depois.',
 vip:[
  {k:'calculadora',ic:'🧮',n:'Custo e lucro da química',d:'Quanto gastou de produto, quanto sobrou e quanto cobrar'},
  {k:'antesdepois',ic:'📸',n:'Antes e depois com a sua marca',d:'Duas fotos viram uma imagem pronta pra postar'},
  {k:'encaixe',ic:'⏱️',n:'Encaixe na pausa da tinta',d:'A agenda mostra o tempo livre pra atender outra cliente'}],
 vipFrase:'a calculadora de custo e lucro, o antes e depois com a sua marca e o encaixe na pausa da tinta'
},

/* ---------------------------------------------------------------- unhas */
unhas:{
 id:'unhas',nome:'Unhas',icone:'💅',txid:'UNHA',
 h1:'Sua agenda de unhas, no bolso.',p:'Manutenção, cores de cada cliente, esmaltes e agenda.',
 kinds:{manicure:{label:'Manicure',min:45},pedicure:{label:'Pedicure',min:45},maos_pes:{label:'Mão e pé',min:90},esmaltacao_gel:{label:'Esmaltação em gel',min:60},alongamento:{label:'Alongamento',min:150},manutencao:{label:'Manutenção',min:90},remocao:{label:'Remoção',min:30},outro:{label:'Outro',min:60}},
 inicial:'manicure',exServico:'Ex.: francesinha + pedrarias',
 padrao:{receita:true,recall:true,deslocamento:false,pix:true,meta:0,retorno_dias:20,fid_meta:10,fid_premio:'1 manicure grátis'},
 mods:[
  {k:'receita',n:'Cor, formato e decoração',d:'Guarda o que cada cliente fez, pra repetir igualzinho'},
  {k:'recall',n:'Manutenção e aniversário',d:'Avisa quem está na hora da manutenção, com mensagem pronta'},
  MOD.vespera,MOD.deslocamento,MOD.pix,MOD.link],
 kit:()=>['Alicate e espátula esterilizados','Lixas e polidor','Cabine LED/UV','Esmaltes e top coat','Gel e preparadores','Algodão e removedor','Luvas e máscara','Toalha limpa'],
 msg:{
  confirm:v=>`Oi, ${v.nome}! Aqui é ${v.studio} 💅 Seu horário de ${v.servico} está reservado para ${v.data} às ${v.hora}${emLocal(v)}.${sinalOuCombinado(v,'💗')}`,
  remind:v=>`Oi, ${v.nome}! Passando pra lembrar do seu horário ${v.quando} às ${v.hora}${v.local?' ('+v.local+')':''}. Suas unhas vão ficar um arraso! ✨`,
  recall:v=>`Oi, ${v.nome}! Aqui é ${v.studio} 💅 Já faz ${v.dias} dias das suas unhas. Bora fazer a manutenção pra elas continuarem lindas? Que dia fica bom?`,
  bday:v=>`Parabéns, ${v.nome}! 🎉 Que seu novo ciclo seja lindo. Quer comemorar de unha nova? Tenho um carinho pra você 💗 — ${v.studio}`,
  oi:v=>`Oi, ${v.nome}! Aqui é ${v.studio} 💅`
 },
 retorno:{padrao:20,antes:3,campo:'Manutenção após (dias)',
  grupos:[['alongamento','manutencao','esmaltacao_gel','remocao'],['manicure','pedicure','maos_pes']],
  dias:(k,cfg)=>k==='alongamento'||k==='manutencao'||k==='esmaltacao_gel'?cfg:k==='remocao'||k==='outro'?null:30,
  linha:r=>['manicure','pedicure','maos_pes'].includes(r.kind)?`Última vez há ${r.age} dias`:r.falta>0?`Manutenção vence em ${dias(r.falta)}`:r.falta===0?'Manutenção vence hoje':`Manutenção atrasada há ${dias(-r.falta)}`},
 extra:{titulo:'Esmaltes'},
 semanaExemplo:'Lembretes soltos: comprar lixas, esterilizar alicates, gel acabando…',
 demoTexto:'Quer ver o app cheio, com clientes, manutenções e esmaltes de exemplo? Dá pra apagar depois.',
 vip:[
  {k:'fidelidade',ic:'🎟️',n:'Cartão fidelidade digital',d:'Conta os carimbos sozinho e manda o cartão pra cliente'},
  {k:'tabela',ic:'🏷️',n:'Tabela de preços em imagem',d:'Monte uma vez e poste no status e no feed'}],
 vipFrase:'o cartão fidelidade digital e a tabela de preços em imagem pra postar'
}
};
ORDEM.forEach(k=>{AREAS[k].preco=PRECOS.vip[k]});

MK.areas={ORDEM,PRECOS,AREAS,ZAP_DEV};
MK.extras={};
})();
