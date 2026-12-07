/* Voz da Nuvi
   Toca as falas gravadas (voz/<id>.mp3) e a boca da Nuvi acompanha o áudio (a "partitura da boca" de cada fala está em voz/dados.json).
   Regra de ouro: só toca quando o texto que aparece na tela é o MESMO que foi gravado. Tutorial e dicas são achados pelo próprio texto;
   avisos, presentes, ajuda e entrada usam o código da fala (e ainda conferem preço e lista de benefícios com o que foi gravado).
   Tem botão de ligar/desligar (lembra a escolha), segue o botão de som do app e abaixa a música enquanto ela fala.

   Voz.texto(titulo, texto, nuvem, dono)  fala o que combina com esse texto da tela (se não achar, fica quieta)
   Voz.id(id, nuvem, dono, { contem:[…] }) fala a gravação <id>; "contem" são trechos que a tela mostra e que precisam estar na gravação
   Voz.calar() · Voz.fechouFolha() · Voz.alternar() · Voz.botao() · Voz.preparar(titulo?, texto?) */
(function () {
  "use strict";
  const BASE = "voz/", CH = "nuvi-voz";
  let ligada = true;
  try { ligada = localStorage.getItem(CH) !== "0"; } catch (e) {}

  /* ---------- texto da tela -> chave (mesma regra do montar_voz.py): sem acento, minúsculo, só letras e números ---------- */
  const chave = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  function textoDe(h) {
    h = String(h || "").replace(/<b>\+<\/b>/g, "mais").replace(/botão \+/g, "botão mais");
    try { return new DOMParser().parseFromString(h, "text/html").body.textContent || ""; } catch (e) { return h.replace(/<[^>]+>/g, " "); }
  }

  const somLigado = () => { try { const a = window.MK && MK.app; return !(a && a.somLigado) || a.somLigado() !== false; } catch (e) { return true; } };
  const pode = () => ligada && !document.hidden && somLigado();
  const duck = (on) => { try { window.Musica && Musica.abaixar(!!on, true); } catch (e) {} }; // só uma abaixadinha: a música fica de cama embaixo da voz

  /* ---------- dados (partituras + textos) e áudios, baixados só quando precisa ---------- */
  let dadosP = null;
  const dados = () => dadosP || (dadosP = fetch(BASE + "dados.json").then((r) => { if (!r.ok) throw new Error("voz"); return r.json(); }).catch((e) => { dadosP = null; throw e; }));
  const bytes = new Map(), decod = new Map();
  function baixar(id) {
    if (!bytes.has(id)) {
      const p = fetch(BASE + id + ".mp3").then((r) => { if (!r.ok) throw new Error("voz " + id); return r.arrayBuffer(); });
      p.catch(() => bytes.delete(id));
      bytes.set(id, p);
    }
    return bytes.get(id);
  }

  /* ---------- tocar: rota A = Web Audio (relógio exato pra boca); rota B = <audio> comum ---------- */
  let ctx = null, semWebAudio = false;
  function criarCtx() {
    if (ctx || semWebAudio) return ctx;
    try { const C = window.AudioContext || window.webkitAudioContext; if (!C) { semWebAudio = true; return null; } ctx = new C(); } catch (e) { semWebAudio = true; ctx = null; }
    return ctx;
  }
  let voltou = false; // saiu do app e voltou: no iPhone o áudio volta "interrompido" e só destrava com um toque
  function destravar() { // roda dentro de um toque: o navegador só libera som depois de um gesto
    if (!ligada || (ctx && ctx.state === "running")) { if (ctx && ctx.state === "running") voltou = false; return; }
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
    if (ctx && voltou && !atual) { // não acordou sozinho: joga fora e cria um novo aqui dentro do toque
      try { ctx.close().catch(() => {}); } catch (e) {}
      ctx = null; cad = null;
    }
    const c = criarCtx(); if (!c) return;
    if (c.state !== "running") { try { c.resume().then(() => { if (c.state === "running") voltou = false; }).catch(() => {}); } catch (e) {} }
    try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {}
  }
  function aoVoltar() {
    voltou = true;
    if (ctx && ctx.state !== "running") { try { ctx.resume().then(() => { if (ctx && ctx.state === "running") voltou = false; }).catch(() => {}); } catch (e) {} }
    else if (ctx) voltou = false;
  }
  window.addEventListener("pageshow", (e) => { if (e.persisted) aoVoltar(); });
  ["pointerdown", "touchend", "click", "keydown"].forEach((ev) => document.addEventListener(ev, destravar, { capture: true, passive: true }));

  /* a voz passa por um ganho um pouco menor + compressor suave (segura os picos, não deixa a fala "estourar") */
  const NIVEL_VOZ = 0.5;
  let cad = null;
  function cadeia(c) {
    if (cad && cad.c === c) return cad.entrada;
    const g = c.createGain(); g.gain.value = NIVEL_VOZ;
    const k = c.createDynamicsCompressor();
    k.threshold.value = -26; k.knee.value = 10; k.ratio.value = 3.5; k.attack.value = 0.004; k.release.value = 0.16;
    const saida = c.createGain(); saida.gain.value = 0.7; // o compressor do navegador já levanta o volume sozinho; isso devolve ao nível certo
    g.connect(k); k.connect(saida); saida.connect(c.destination);
    cad = { c, entrada: g };
    return g;
  }
  const decodificar = (c, ab) => new Promise((ok, no) => { const r = c.decodeAudioData(ab, ok, no); if (r && r.then) r.then(ok, no); });
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  async function rotaA(id, ab) {
    const c = criarCtx(); if (!c) return null;
    if (c.state !== "running") { try { await Promise.race([c.resume(), espera(700)]); } catch (e) {} }
    if (c.state !== "running") return null;
    let buf = decod.get(id);
    if (!buf) { buf = await decodificar(c, ab.slice(0)); decod.set(id, buf); }
    const src = c.createBufferSource(); src.buffer = buf; src.connect(cadeia(c));
    const t0 = c.currentTime + 0.06;
    const rel = { paused: false, ended: false, get currentTime() { return Math.max(0, c.currentTime - t0); } };
    return {
      rel,
      iniciar(fim) { src.onended = () => { rel.ended = true; fim(); }; src.start(t0); return Promise.resolve(); },
      parar() { rel.ended = true; try { src.onended = null; src.stop(); } catch (e) {} }
    };
  }
  async function rotaB(ab) {
    const url = URL.createObjectURL(new Blob([ab], { type: "audio/mpeg" }));
    const a = new Audio(); a.preload = "auto"; a.volume = NIVEL_VOZ; a.src = url;
    const solta = () => { try { URL.revokeObjectURL(url); } catch (e) {} };
    return {
      rel: a,
      iniciar(fim) { a.onended = () => { solta(); fim(); }; a.onerror = () => { solta(); fim(); }; return a.play(); },
      parar() { a.onended = a.onerror = null; try { a.pause(); } catch (e) {} solta(); }
    };
  }

  /* ---------- controle da fala atual ---------- */
  let seq = 0, atual = null, pendDono = "", ultimo = "";
  function pararAtual() {
    const a = atual; if (!a) return;
    atual = null;
    try { a.faixa.parar(); } catch (e) {}
    try { a.nuvem && a.nuvem.calar(); } catch (e) {}
    duck(false);
  }
  function acabou(ref) { if (atual !== ref) return; atual = null; duck(false); }

  async function executar(meu, achar, nuvem, dono) {
    pendDono = dono || "";
    try { return await tentar(meu, achar, nuvem, dono); } finally { if (meu === seq) pendDono = ""; }
  }
  async function tentar(meu, achar, nuvem, dono) {
    if (!pode()) return false;
    let d;
    try { d = await dados(); } catch (e) { return false; }
    if (meu !== seq) return false;
    const id = achar(d); if (!id || !d.p[id]) return false;
    let ab;
    try { ab = await baixar(id); } catch (e) { return false; }
    if (meu !== seq || !pode()) return false;
    // a voz sozinha não fica boa: se a música é pra tocar, espera ela começar (até 5 s) e a voz entra por cima
    if (window.Musica && Musica.acompanhar) { try { Musica.acompanhar(); } catch (e) {} } // onde a Nuvi fala, a musiquinha vem junto (quem nunca escolheu); quem desligou continua sem
    if (window.Musica && Musica.pronta) { try { await Musica.pronta(5000); } catch (e) {} if (meu !== seq || !pode()) return false; }
    let faixa = null;
    try { faixa = await rotaA(id, ab); } catch (e) { faixa = null; }
    if (meu !== seq) { try { faixa && faixa.parar(); } catch (e) {} return false; }
    if (!faixa) { try { faixa = await rotaB(ab); } catch (e) { return false; } }
    const ref = { faixa, nuvem, dono: dono || "", id };
    atual = ref; pendDono = ""; ultimo = id;
    duck(true);
    try {
      if (nuvem && nuvem.falar) nuvem.falar(faixa.rel, d.p[id], { fim: () => acabou(ref) });
      await faixa.iniciar(() => acabou(ref));
    } catch (e) { // o navegador não deixou tocar (sem toque ainda): fica quieta
      if (atual === ref) pararAtual();
      return false;
    }
    return true;
  }

  /* ---------- o que o resto do app usa ---------- */
  function texto(titulo, corpo, nuvem, dono) {
    const meu = ++seq; pararAtual();
    const k = chave(textoDe(titulo) + " " + textoDe(corpo));
    return executar(meu, (d) => d.c[k], nuvem, dono);
  }
  function id(qual, nuvem, dono, opc) {
    const meu = ++seq; pararAtual();
    const exige = ((opc && opc.contem) || []).map(chave);
    return executar(meu, (d) => { const g = d.g[qual]; return g && exige.every((x) => x && g.indexOf(x) >= 0) ? qual : null; }, nuvem, dono);
  }
  function calar() { seq++; pendDono = ""; pararAtual(); }
  function fechouFolha() { if ((atual && atual.dono === "folha") || pendDono === "folha") calar(); }
  function preparar(titulo, corpo) { // adianta o download (a próxima fala do tutorial) sem tocar nada
    if (!ligada) return;
    dados().then((d) => { if (titulo === undefined) return; const i = d.c[chave(textoDe(titulo) + " " + textoDe(corpo))]; if (i) baixar(i).catch(() => {}); }).catch(() => {});
  }

  /* ---------- botão ligar/desligar ---------- */
  const ouvintes = [];
  const rotulo = () => (ligada ? "Voz da Nuvi ligada. Tocar para desligar" : "Voz da Nuvi desligada. Tocar para ligar");
  const botao = (cls) => `<button type="button" class="voz-bt${cls ? " " + cls : ""}" data-voz="alternar" aria-pressed="${ligada}" aria-label="${rotulo()}">${ligada ? "🔊" : "🔇"} Voz</button>`;
  function pintar() {
    document.querySelectorAll(".voz-bt").forEach((b) => { b.setAttribute("aria-pressed", String(ligada)); b.setAttribute("aria-label", rotulo()); b.textContent = (ligada ? "🔊" : "🔇") + " Voz"; });
    ouvintes.forEach((f) => { try { f(ligada); } catch (e) {} });
  }
  function alternar() {
    ligada = !ligada;
    try { localStorage.setItem(CH, ligada ? "1" : "0"); } catch (e) {}
    if (!ligada) calar(); else { destravar(); preparar(); }
    pintar();
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest('[data-voz="alternar"]'); if (b) alternar(); }, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden) calar(); else aoVoltar(); });

  window.Voz = {
    get ligada() { return ligada; },
    get falando() { return !!atual; },
    get podeFalar() { return pode(); },
    get ultimo() { return ultimo; }, // id da última gravação que tocou (útil pra testar)
    texto, id, calar, fechouFolha, alternar, botao, preparar, pintar,
    aoMudar(f) { ouvintes.push(f); }
  };
})();
