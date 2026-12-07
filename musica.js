/* Musiquinha de fundo "Noite" (lo-fi calminha).
   Feita pelo próprio código na hora de ligar (nenhum arquivo de terceiros, sem direito autoral).
   Começa DESLIGADA. O navegador só deixa tocar depois de um toque, por isso só liga pelo botão 🎵
   (ou, se a pessoa já tinha ligado, no primeiro toque dentro do app).
   API: Musica.querido / tocando / preparando, Musica.alternar(), ligar(), desligar(),
        Musica.abaixar(true|false, suave) (pra baixar o volume enquanto a Nuvi fala; suave=true só dá uma abaixadinha, a música continua de cama pra voz), Musica.aoMudar(fn). */
(() => {
  "use strict";
  const CHAVE = "make-musica";
  const VOLUME = 0.22, VOLUME_BAIXO = 0.08, VOLUME_VOZ = 0.15, SR = 32000; // 32 mil: prepara mais rápido no celular e soa igual (a música quase não tem agudo)
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- a música (a mesma que o Mateus aprovou) ----------
  const NOITE = {
    bpm: 62, swing: 0.26, brilho: 1500, seed: 47, compassos: 8,
    acordes: [
      { pad: [60, 64, 67, 71], baixo: 45, esc: [69, 72, 74, 76, 79, 81] },
      { pad: [57, 60, 64, 72], baixo: 53, esc: [69, 72, 74, 77, 79, 81] },
      { pad: [59, 64, 67, 71], baixo: 48, esc: [67, 71, 72, 74, 76, 79] },
      { pad: [55, 59, 62, 67], baixo: 52, esc: [67, 71, 74, 76, 79, 83] },
    ],
  };

  // números aleatórios com semente: toda vez sai a mesma música
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pianinho(ctx, out, t, midi, dur, vel, brilho) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = brilho; lp.Q.value = 0.4;
    [[f, "sine", 1], [f * 1.0045, "sine", 0.55], [f * 2.003, "triangle", 0.16]].forEach(([fr, tipo, ga]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = tipo; o.frequency.value = fr; og.gain.value = ga;
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.6);
    });
    lp.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.018);
    g.gain.setTargetAtTime(vel * 0.38, t + 0.018, 0.32);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.12);
  }

  function baixinho(ctx, out, t, midi, dur, vel) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 520;
    [[f, "sine", 1], [f * 2, "triangle", 0.28]].forEach(([fr, tipo, ga]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = tipo; o.frequency.value = fr; og.gain.value = ga;
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.4);
    });
    lp.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.025);
    g.gain.setTargetAtTime(vel * 0.6, t + 0.03, 0.4);
    g.gain.setTargetAtTime(0.0001, t + dur, 0.08);
  }

  function bumbo(ctx, out, t, vel) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(135, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.13);
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.4);
  }

  function criarReverb(ctx, seg, seed) {
    const r = rng(seed), n = Math.floor(ctx.sampleRate * seg);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, 2.6);
    }
    return b;
  }

  // monta os 8 compassos num "estúdio" offline e devolve os canais prontos pra repetir sem corte
  async function renderizar() {
    const E = NOITE, sr = SR;
    const beat = 60 / E.bpm, compasso = beat * 4, oitavo = beat / 2;
    const dur = compasso * E.compassos, cauda = 3;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ctx = new OAC(2, Math.ceil((dur + cauda) * sr), sr);

    const bus = ctx.createGain();
    const seco = ctx.createGain(); seco.gain.value = 0.85;
    const conv = ctx.createConvolver(); conv.buffer = criarReverb(ctx, 2.2, E.seed + 5);
    const molhado = ctx.createGain(); molhado.gain.value = 0.3;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    const quente = ctx.createBiquadFilter(); quente.type = "lowpass"; quente.frequency.value = 9500;
    bus.connect(seco); bus.connect(conv); conv.connect(molhado);
    seco.connect(comp); molhado.connect(comp); comp.connect(quente); quente.connect(ctx.destination);

    for (let c = 0; c < E.compassos; c++) {
      const t0 = c * compasso, ac = E.acordes[c % 4];
      const r = rng(E.seed * 100 + c);
      const ultimo = c === E.compassos - 1;

      ac.pad.forEach((m, i) => pianinho(ctx, bus, t0 + i * 0.012, m, compasso * 1.02, 0.07, E.brilho));

      baixinho(ctx, bus, t0, ac.baixo, beat * 1.9, 0.2);
      baixinho(ctx, bus, t0 + beat * 2.5 + oitavo * E.swing, ac.baixo, beat * 1.2, 0.15);

      bumbo(ctx, bus, t0, 0.3);
      bumbo(ctx, bus, t0 + beat * 2, 0.22);
      if (!ultimo) bumbo(ctx, bus, t0 + beat * 2.75, 0.12);

      let idx = Math.floor(r() * E.acordes[0].esc.length);
      const dens = ultimo ? 0.18 : (c % 4 === 3 ? 0.32 : 0.42);
      for (let i = 0; i < 8; i++) {
        if (r() > dens) continue;
        const passo = Math.floor(r() * 5) - 2;
        idx = Math.max(0, Math.min(ac.esc.length - 1, idx + passo));
        const tt = Math.max(0, t0 + i * oitavo + (i % 2 ? oitavo * E.swing : 0) + (r() - 0.5) * 0.012);
        pianinho(ctx, bus, tt, ac.esc[idx], 0.55 + r() * 0.5, 0.055, E.brilho * 1.3);
      }
    }

    const p = ctx.startRendering();
    const buf = (p && p.then) ? await p : await new Promise(ok => { ctx.oncomplete = e => ok(e.renderedBuffer); });

    // dobra o finalzinho (reverb que sobrou) em cima do começo: repete sem estalo
    const n = Math.floor(dur * sr), nc = Math.min(Math.floor(cauda * sr), n);
    const canais = [];
    let pico = 0;
    for (let c = 0; c < 2; c++) {
      const src = buf.getChannelData(c), d = new Float32Array(n);
      d.set(src.subarray(0, n));
      for (let i = 0; i < nc; i++) d[i] += src[n + i];
      for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > pico) pico = a; }
      canais.push(d);
    }
    const ganho = pico > 0 ? 0.8 / pico : 1;
    canais.forEach(d => { for (let i = 0; i < n; i++) d[i] *= ganho; });
    const rampa = Math.floor(0.004 * sr);
    canais.forEach(d => { for (let i = 0; i < rampa; i++) { const k = i / rampa; d[i] *= k; d[n - 1 - i] *= k; } });
    return { canais, sr, n };
  }

  function paraWav(canais, sr) {
    const n = canais[0].length, bytes = 44 + n * 4;
    const dv = new DataView(new ArrayBuffer(bytes));
    const txt = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    txt(0, "RIFF"); dv.setUint32(4, bytes - 8, true); txt(8, "WAVE"); txt(12, "fmt ");
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true);
    txt(36, "data"); dv.setUint32(40, n * 4, true);
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) {
      const v = Math.max(-1, Math.min(1, canais[c][i]));
      dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2;
    }
    return new Blob([dv], { type: "audio/wav" });
  }

  // ---------- liga / desliga ----------
  let querido = false, semEscolha = false; // semEscolha: a pessoa nunca ligou nem desligou. Na tela de entrada e no tutorial isso vale como LIGADA (a voz da Nuvi sozinha não fica boa).
  try { const v = localStorage.getItem(CHAVE); querido = v === "1"; semEscolha = v === null; } catch (e) {}
  let tocando = false, preparando = false, baixo = false, suave = false;
  let ctx = null, ganho = null, fonte = null, bufRT = null, pronto = null, rendendo = null;
  let motor = "", aud = null, desligando = 0;
  const ouvintes = [];

  const alvo = () => (baixo ? (suave ? VOLUME_VOZ : VOLUME_BAIXO) : VOLUME);
  const guardar = () => { semEscolha = false; try { localStorage.setItem(CHAVE, querido ? "1" : "0"); } catch (e) {} };
  const avisar = () => ouvintes.forEach(f => { try { f(); } catch (e) {} });
  const appAberto = () => { const a = document.getElementById("app"); return !!a && !a.hidden; };
  const authAberto = () => { const a = document.getElementById("auth"); return !!a && a.classList.contains("on"); };
  const tourAberto = () => !!document.querySelector(".tut:not([hidden]):not(.dica)"); // o tutorial da Nuvi ("1 de 25")
  let vozAte = 0; // a Nuvi vai falar (achou gravação): por uns segundos, quem nunca escolheu fica com a música LIGADA por padrão, como na entrada e no tutorial
  const nuviFalando = () => Date.now() < vozAte;
  const quer = () => querido || (semEscolha && (authAberto() || tourAberto() || nuviFalando())); // é pra tocar? (a escolha dela, ou o padrão de onde a Nuvi fala)
  const esperaToque = () => querido || (semEscolha && (authAberto() || tourAberto())); // aqui a voz espera o 1º toque (até 5 s) pra entrar junto com a música

  async function viaWebAudio(semToque) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error("sem Web Audio");
    if (!ctx) { ctx = new AC(); ganho = ctx.createGain(); ganho.gain.value = 0; ganho.connect(ctx.destination); }
    // precisa ser chamado dentro do toque (antes de qualquer await), senão o iPhone não destrava
    const destravando = ctx.state === "running" ? Promise.resolve() : ctx.resume();
    destravando.catch(() => {}); // (a recusa é tratada mais abaixo; isso só evita aviso de erro solto)
    try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch (e) {}
    if (!bufRT) {
      if (!rendendo) rendendo = renderizar();
      pronto = await rendendo;
    }
    // sem toque agora (a voz pediu): no iPhone o resume pode ficar pendurado, então não espera mais que 1,5 s (aí o próximo toque começa)
    const espera = (p) => (semToque ? Promise.race([p, new Promise((r) => setTimeout(r, 1500))]) : p);
    await espera(destravando);
    if (ctx.state !== "running") await espera(ctx.resume());
    if (ctx.state !== "running") throw new Error("Web Audio parado");
    if (!bufRT) {
      bufRT = ctx.createBuffer(2, pronto.n, pronto.sr);
      bufRT.copyToChannel(pronto.canais[0], 0); bufRT.copyToChannel(pronto.canais[1], 1);
    }
    return bufRT;
  }

  function comecarWebAudio(b) {
    const t = ctx.currentTime;
    fonte = ctx.createBufferSource(); fonte.buffer = b; fonte.loop = true; fonte.connect(ganho);
    ganho.gain.cancelScheduledValues(t); ganho.gain.setValueAtTime(0, t);
    ganho.gain.linearRampToValueAtTime(alvo(), t + 1.5); // entra devagarzinho
    fonte.start(t); motor = "A";
  }

  async function viaPlayer() {
    if (!pronto) pronto = await (rendendo || (rendendo = renderizar()));
    const blob = paraWav(pronto.canais, pronto.sr);
    aud = aud || new Audio(); aud.loop = true; aud.setAttribute("playsinline", "");
    const tentar = async url => { aud.src = url; aud.volume = alvo(); await aud.play(); };
    try { await tentar(URL.createObjectURL(blob)); }
    catch (e) {
      const url = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(blob); });
      await tentar(url);
    }
    motor = "B";
  }

  // auto = começou sozinha por um toque na tela (não foi a pessoa apertando o botão 🎵). Se o navegador não deixar tocar ainda,
  // isso NÃO apaga a escolha dela: só tenta de novo no próximo toque.
  async function ligar(auto, semToque) {
    if (tocando || preparando) return tocando;
    const antes = { querido, semEscolha };
    querido = true; if (!auto) guardar(); preparando = true; avisar();
    const minhaVez = ++desligando;
    let ok = false;
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback"; // iPhone: toca mesmo no silencioso
      let b = null;
      try { b = await viaWebAudio(semToque); } catch (e1) { b = null; }
      if (minhaVez !== desligando || !querido) { preparando = false; avisar(); return false; } // desligou enquanto preparava
      if (b) comecarWebAudio(b); else await viaPlayer();
      pronto = bufRT ? null : pronto; // libera a memória quando já está no Web Audio
      tocando = true; ok = true; voltou = false;
      if (auto) guardar(); // tocou de verdade: agora sim vale como "ligada"
    } catch (e) {
      if (auto) { querido = antes.querido; semEscolha = antes.semEscolha; }
      else { querido = false; guardar(); }
      tocando = false; ok = false;
    }
    preparando = false; avisar();
    return ok;
  }

  function desligar() {
    querido = false; guardar(); desligando++;
    if (tocando) {
      tocando = false;
      if (motor === "A" && ctx && fonte) {
        const f = fonte, t = ctx.currentTime;
        ganho.gain.cancelScheduledValues(t); ganho.gain.setValueAtTime(ganho.gain.value, t);
        ganho.gain.linearRampToValueAtTime(0, t + 0.4);
        fonte = null;
        setTimeout(() => { try { f.stop(); f.disconnect(); } catch (e) {} if (!tocando) { try { ctx.suspend(); } catch (e) {} } }, 500);
      } else if (aud) { try { aud.pause(); } catch (e) {} }
    }
    preparando = false; avisar();
  }

  const alternar = () => (quer() ? (desligar(), Promise.resolve(true)) : ligar());

  // adianta a montagem da música (não precisa de toque), pra ela entrar na hora quando a pessoa tocar na tela
  function preaquecer() {
    if (rendendo || bufRT || pronto) return;
    try { rendendo = renderizar(); rendendo.catch(() => { rendendo = null; }); } catch (e) { rendendo = null; }
  }

  // espera a música começar (no máximo ms), pra a voz da Nuvi não tocar sozinha. Se não é pra tocar, resolve na hora.
  function pronta(ms) {
    if (tocando || !quer()) return Promise.resolve(tocando);
    if (!preparando && !esperaToque()) return Promise.resolve(false); // armada só pela voz e sem poder tocar agora: a voz não fica esperando à toa
    return new Promise(ok => {
      let fim = false, t = null;
      const sair = () => { if (fim) return; fim = true; clearTimeout(t); const i = ouvintes.indexOf(olhar); if (i >= 0) ouvintes.splice(i, 1); ok(tocando); };
      const olhar = () => { if (tocando || (!preparando && (!quer() || !esperaToque()))) sair(); };
      ouvintes.push(olhar);
      t = setTimeout(sair, ms);
      olhar();
    });
  }

  // a Nuvi vai falar (ou acabou de abrir a ajuda): quem nunca escolheu fica com a musiquinha LIGADA por padrão, pra acompanhar a voz.
  // Quem desligou de propósito continua sem música. noToque = chamado de dentro de um toque (o iPhone deixa começar na hora).
  function acompanhar(noToque) {
    if (tocando || preparando || querido || !semEscolha) return Promise.resolve(tocando);
    if (window.Voz && Voz.podeFalar === false) return Promise.resolve(false); // voz desligada: não tem fala pra acompanhar
    if (!(appAberto() || authAberto())) return Promise.resolve(false);
    vozAte = Date.now() + 15000; setTimeout(avisar, 15300); avisar();
    const ua = navigator.userActivation;
    if (!noToque && !(ua && ua.hasBeenActive)) return Promise.resolve(false); // ainda sem nenhum toque: fica armada e começa no próximo toque
    return ligar(true, !noToque).then(() => { avisar(); return tocando; });
  }

  function abaixar(on, leve) {
    baixo = !!on; suave = !!on && !!leve;
    if (motor === "A" && ctx && ganho && tocando) {
      const t = ctx.currentTime;
      ganho.gain.cancelScheduledValues(t); ganho.gain.setValueAtTime(ganho.gain.value, t);
      ganho.gain.linearRampToValueAtTime(alvo(), t + 0.3);
    } else if (aud && tocando) aud.volume = alvo();
  }

  // some quando o app vai pro segundo plano e volta quando abre de novo.
  // No iPhone o áudio volta "interrompido" e só destrava com um toque de verdade (touchend/click): por isso `voltou` fica marcado
  // até o som voltar a rodar, e o 1º toque refaz o áudio (reviver).
  let voltou = false;
  const rodando = () => (motor === "A" ? !!ctx && ctx.state === "running" : !!aud && !aud.paused);
  function acordar() { // tenta voltar sozinho (funciona no Android e no computador)
    if (!tocando || document.hidden) return;
    try {
      if (motor === "A" && ctx) ctx.resume().then(() => { if (ctx && ctx.state === "running") voltou = false; }).catch(() => {});
      else if (aud) aud.play().then(() => { voltou = false; }).catch(() => {});
    } catch (e) {}
  }
  function aoVoltar() {
    if (!tocando) return;
    voltou = true; acordar();
    setTimeout(() => { if (voltou && rodando()) voltou = false; }, 400);
  }
  function aoSair() {
    if (!tocando) return;
    if (motor === "A" && ctx) ctx.suspend().catch(() => {}); else if (aud) aud.pause();
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) aoSair(); else aoVoltar(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) aoVoltar(); });

  // dentro de um toque: acorda o áudio; se o iPhone não deixou, refaz o áudio do zero (contexto novo criado dentro do toque)
  function refazerAudio() {
    const b = (fonte && fonte.buffer) || bufRT; if (!b) return false;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { if (fonte) { fonte.stop(); fonte.disconnect(); } } catch (e) {}
    fonte = null;
    const velho = ctx;
    try { if (velho && velho.close) velho.close().catch(() => {}); } catch (e) {}
    try {
      ctx = new AC(); ganho = ctx.createGain(); ganho.gain.value = 0; ganho.connect(ctx.destination);
      ctx.resume().catch(() => {});
      try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch (e) {}
      comecarWebAudio(b);
      return true;
    } catch (e) { return false; }
  }
  function reviver() {
    if (!tocando || document.hidden) return;
    if (motor === "A" && ctx) {
      if (ctx.state === "running") { voltou = false; return; }
      if (voltou || ctx.state === "interrupted" || falhouAcordar) { falhouAcordar = false; if (refazerAudio()) { voltou = false; setTimeout(() => { if (ctx && ctx.state !== "running") falhouAcordar = true; }, 700); } }
      else { try { ctx.resume().catch(() => {}); } catch (e) {} setTimeout(() => { if (tocando && ctx && ctx.state !== "running") falhouAcordar = true; }, 700); }
    } else if (aud && aud.paused) { aud.play().then(() => { voltou = false; }).catch(() => {}); }
  }
  let falhouAcordar = false;

  // se a pessoa já tinha ligado antes, começa no primeiro toque dentro do app; e destrava se o iPhone pausou
  function gesto(e) {
    if (e.target && e.target.closest && e.target.closest("#btn-musica, #btn-musica-login")) return;
    if (tocando) { if (!rodando() || voltou) reviver(); }
    else if (!preparando && quer() && (appAberto() || authAberto() || tourAberto())) ligar(true).then(() => avisar());
  }
  // só os toques que o iPhone aceita como "gesto" (touchend/click/keydown; pointerdown não conta lá)
  ["touchend", "click", "keydown"].forEach((ev) => document.addEventListener(ev, gesto, { capture: true, passive: true }));

  setTimeout(() => { if (!tocando && quer()) preaquecer(); }, 1200);
  setTimeout(() => { if (!tocando && quer()) preaquecer(); }, 4000);

  window.Musica = {
    get querido() { return quer(); },
    get tocando() { return tocando; },
    get preparando() { return preparando; },
    get motor() { return motor; },
    alternar, ligar, desligar, abaixar, pronta, preaquecer, avisar, acompanhar,
    aoMudar(f) { ouvintes.push(f); },
  };
})();
