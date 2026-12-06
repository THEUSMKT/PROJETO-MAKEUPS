/* A Nuvi: versão menina do mascote do projeto NUVI (mesmo corpo e mesmo motor, em rosa, com laço e cílios).
   O corpo e as patas são imagens em camadas (img/); o rosto é desenhado ao vivo em vetor para mudar de expressão aos poucos.
   Um único laço de animação atende todas as Nuvis da página e só roda quando algo está se mexendo. */
(function () {
  const N = (window.Nuvi = {
    quieto: window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false,
    som: { tocar() {}, vibrar() {} }
  });
  const quieto = () => N.quieto;

  /* ---------- imagens ---------- */
  const imagem = (c) => "img/nuvi-" + c + ".webp";

  /* ---------- geometria (mesmas medidas do recortar_nuvi.py) ----------
     A caixa vai de x = -1,3 a 1,3 e de y = -0,1 (chão) a 2,2 (alto). No SVG, y cresce para baixo: Y = 2,2 - y. */
  const CX0 = -1.3, CL = 2.6, CY1 = 2.2, CA = 2.3;
  const pct = (u) => ((u - CX0) / CL) * 100, pctY = (v) => ((CY1 - v) / CA) * 100;
  const PATA = { r: 0.5, e: [-0.180, 0.336], d: [0.618, 0.401] };
  // no desenho o rosto é um pouco inclinado e deslocado para a direita
  const ROSTO_NO_LUGAR = "translate(.136 .944) rotate(-12.4) translate(0 -1.04)";
  const ENFEITE_NO_LUGAR = "translate(-.02 -.09) rotate(-5 0 1)";
  const OLHO = { x: 0.375, y: CY1 - 1.16, rx: 0.132, ry: 0.15 };
  const BOCA = { y: CY1 - 1.085 };
  const BOCHECHA = { x: 0.545, y: CY1 - 0.965, rx: 0.1, ry: 0.07 };

  /* ---------- expressões ----------
     Cada olho: a (aberto 0..1), c (curva quando fechado: + feliz ^, - sono ︶), v (apertado > <), s (tamanho),
     t (pálpebra: + bravo, - triste), cor (olho de coração). Boca: w (largura), c (curva), o (aberta), r (redonda), onda. */
  const OLHOS = {
    aberto: { a: 1, c: 0.6, v: 0, s: 1, t: 0, cor: 0 },
    grande: { a: 1, c: 0.6, v: 0, s: 1.16, t: 0, cor: 0 },
    feliz: { a: 0, c: 1, v: 0, s: 1, t: 0, cor: 0 },
    aperto: { a: 0, c: 0.2, v: 1, s: 1, t: 0, cor: 0 },
    coracao: { a: 1, c: 0.6, v: 0, s: 1, t: 0, cor: 1 },
    triste: { a: 0.92, c: -0.6, v: 0, s: 1.02, t: -1, cor: 0 },
    bravo: { a: 0.82, c: 0, v: 0, s: 1, t: 1.15, cor: 0 },
    medo: { a: 1, c: 0, v: 0, s: 1.12, t: -0.55, cor: 0 },
    sono: { a: 0.38, c: -1, v: 0, s: 1, t: 0.15, cor: 0 },
    dormindo: { a: 0, c: -1, v: 0, s: 1, t: 0, cor: 0 }
  };
  const B = (w, c, o, r, onda) => ({ w, c, o: o || 0, r: r || 0, onda: onda || 0 });
  const HUMORES = {
    feliz:      { o: ["aberto", "aberto"], b: B(0.22, 1), bo: 1 },
    tranquilo:  { o: ["aberto", "aberto"], b: B(0.17, 0.75), bo: 0.9 },
    atento:     { o: ["grande", "grande"], b: B(0.12, 0.35), bo: 0.85 },
    sorrindo:   { o: ["feliz", "feliz"], b: B(0.24, 1, 0.5), bo: 1.15 },
    sorrisinho: { o: ["feliz", "feliz"], b: B(0.26, 1, 0.04), bo: 1.6 },   // o sorrisinho tímido da barriguinha
    falando:    { o: ["aberto", "aberto"], b: B(0.2, 0.8, 0.2), bo: 1.1 }, // olhos abertos; a boca quem manda é o áudio
    animado:    { o: ["feliz", "feliz"], b: B(0.27, 1, 0.85), bo: 1.25, fx: "estrelas" },
    rindo:      { o: ["aperto", "aperto"], b: B(0.29, 1, 1), bo: 1.3 },
    piscando:   { o: ["aberto", "feliz"], b: B(0.22, 1, 0.12), bo: 1.1 },
    apaixonado: { o: ["coracao", "coracao"], b: B(0.17, 1, 0.3), bo: 1.55, fx: "coracoes" },
    surpreso:   { o: ["grande", "grande"], b: B(0.09, 0, 0.75, 1), bo: 1, fx: "exclamacao" },
    pensativo:  { o: ["aberto", "aberto"], b: B(0.13, -0.15, 0, 0, 0.5), bo: 0.85, olhar: [0.55, -0.7], incl: -0.6, fixo: "interrogacao" },
    preocupado: { o: ["triste", "triste"], b: B(0.16, -0.55, 0, 0, 0.45), bo: 0.8 },
    triste:     { o: ["triste", "triste"], b: B(0.17, -1), bo: 0.75, fixo: "lagrima" },
    chorando:   { o: ["aperto", "aperto"], b: B(0.25, -1, 0.75), bo: 1.1, fixo: "choro" },
    medo:       { o: ["medo", "medo"], b: B(0.2, -0.35, 0.16, 0, 1), bo: 0.7, fixo: "suor" },
    bravo:      { o: ["bravo", "bravo"], b: B(0.15, -0.8), bo: 1.2, fixo: "raiva" },
    sono:       { o: ["sono", "sono"], b: B(0.1, 0.1, 0.32, 1), bo: 0.85, fixo: "zzz" },
    dormindo:   { o: ["dormindo", "dormindo"], b: B(0.1, 0.35), bo: 0.85, fixo: "zzz" },
    // nomes antigos, ainda usados em alguns lugares
    festa:      { alias: "animado" },
    tempestade: { alias: "medo" }
  };
  const resolver = (h) => { let x = HUMORES[h] || HUMORES.feliz; return x.alias ? HUMORES[x.alias] : x; };
  const nomeHumor = (h) => (HUMORES[h] && HUMORES[h].alias) || (HUMORES[h] ? h : "feliz");

  /* ---------- molas (as expressões mudam aos poucos) ---------- */
  function mola(v) { return { v, alvo: v, vel: 0 }; }
  function passoMola(m, dt, rigidez) {
    const k = rigidez || 260, amort = 2 * Math.sqrt(k) * 0.92;
    const acel = k * (m.alvo - m.v) - amort * m.vel;
    m.vel += acel * dt; m.v += m.vel * dt;
    if (Math.abs(m.alvo - m.v) < 0.0008 && Math.abs(m.vel) < 0.002) { m.v = m.alvo; m.vel = 0; return false; }
    return true;
  }

  /* ---------- desenho do rosto ---------- */
  const f2 = (x) => Math.round(x * 1000) / 1000;
  function curvaOlho(o, lado, piscar) {
    // devolve { cheio: caminho do olho aberto ou "", traco: caminho do olho fechado ou "", opTraco }
    const s = o.s.v, rx = OLHO.rx * s, ry = OLHO.ry * s;
    const a = Math.max(0, Math.min(1, o.a.v * piscar));
    const meio = (x) => -o.c.v * 0.075 * s * (1 - (x / rx) * (x / rx));
    const pal = (x) => {           // linha da pálpebra de cima (inclinação: + bravo, - triste)
      const lx = -(x / rx) * lado; // -1 no canto de fora, +1 no canto de dentro (perto do nariz)
      return -ry + Math.max(0, o.t.v) * ry * (0.25 + 0.75 * (lx + 1) / 2) * 0.95 + Math.max(0, -o.t.v) * ry * (0.25 + 0.75 * (1 - lx) / 2) * 0.75;
    };
    let cheio = "", traco = "", opTraco = 0;
    if (a > 0.02) {
      const n = 14, cima = [], baixo = [];
      for (let i = 0; i <= n; i++) {
        const x = -rx + (2 * rx * i) / n, e = Math.sqrt(Math.max(0, 1 - (x / rx) * (x / rx)));
        let yt = Math.max(-ry * e, pal(x)), yb = ry * e;
        if (yt > yb) yt = yb;
        const m = meio(x);
        cima.push([x, m + (yt - m) * a]); baixo.push([x, m + (yb - m) * a]);
      }
      cheio = "M" + cima.map((p) => f2(p[0]) + " " + f2(p[1])).join("L") + "L" + baixo.reverse().map((p) => f2(p[0]) + " " + f2(p[1])).join("L") + "Z";
    }
    if (a < 0.22) {
      opTraco = Math.min(1, (0.22 - a) / 0.14);
      const v = o.v.v, m0 = meio(0);
      // arco (feliz ou sono) misturado com a ponta de > <
      const p0 = [-rx, 0], p1 = [0, m0], p2 = [rx, 0];
      const k0 = [-rx * lado, -ry * 0.62], k1 = [rx * 0.62 * lado, 0], k2 = [-rx * lado, ry * 0.62];
      const mx = (p, k) => [p[0] + (k[0] - p[0]) * v, p[1] + (k[1] - p[1]) * v];
      const A = mx(p0, k0), Bp = mx(p1, k1), C = mx(p2, k2);
      const q1 = mx([-rx / 2, m0 * 1.5], [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2]);
      const q2 = mx([rx / 2, m0 * 1.5], [(C[0] + Bp[0]) / 2, (C[1] + Bp[1]) / 2]);
      traco = "M" + f2(A[0]) + " " + f2(A[1]) + "Q" + f2(q1[0]) + " " + f2(q1[1]) + " " + f2(Bp[0]) + " " + f2(Bp[1]) + "Q" + f2(q2[0]) + " " + f2(q2[1]) + " " + f2(C[0]) + " " + f2(C[1]);
    }
    return { cheio, traco, opTraco, a };
  }

  // três cílios no canto de fora: acompanham o olho aberto, piscando, feliz (^), com sono e apertado (> <)
  function cilios(a, rx, ry, l, c, v) {
    const fechado = 1 - Math.min(1, a / 0.55), baixo = c < 0 ? 1 : -1;
    const aberto = [[0.93, -0.38 * ry * a, rx + 0.09, -0.55 * ry * a - 0.014], [0.74, -0.68 * ry * a, rx * 0.74 + 0.078, -0.68 * ry * a - 0.062], [0.45, -0.9 * ry * a, rx * 0.45 + 0.04, -0.9 * ry * a - 0.076]];
    const fech = [[1, 0, rx + 0.08, 0.012 * baixo], [0.9, -c * 0.016, rx * 0.9 + 0.068, 0.056 * baixo], [0.68, -c * 0.042, rx * 0.68 + 0.036, -c * 0.04 + 0.07 * baixo]];
    return aberto.map((p, i) => {
      const q = fech[i], ap = Math.max(0, Math.min(1, v)) * fechado;
      let x0 = rx * p[0] + (rx * q[0] - rx * p[0]) * fechado, y0 = p[1] + (q[1] - p[1]) * fechado;
      let x1 = p[2] + (q[2] - p[2]) * fechado, y1 = p[3] + (q[3] - p[3]) * fechado;
      x0 += (rx * 0.62 - x0) * ap; y0 += (0 - y0) * ap;
      x1 += (rx * 0.62 + 0.07 - x1) * ap; y1 += ([0.012, -0.05, 0.062][i] - y1) * ap;
      return "M" + f2(l * x0) + " " + f2(y0) + "Q" + f2(l * (x0 + x1) / 2 + l * 0.012) + " " + f2((y0 + y1) / 2 + 0.006) + " " + f2(l * x1) + " " + f2(y1);
    }).join("");
  }

  function curvaBoca(b) {
    const w = b.w.v, c = b.c.v, o = Math.max(0, b.o.v), r = b.r.v, onda = b.onda.v;
    const n = 12, cima = [], baixo = [];
    const h0 = 0.16;
    for (let i = 0; i <= n; i++) {
      const u = -1 + (2 * i) / n, x = (u * w) / 2, e = 1 - u * u;
      const ond = onda * 0.016 * Math.sin(u * Math.PI * 2);
      // boca em D (sorriso aberto) e boca em "o" (redonda), misturadas por r
      const dTop = c * 0.03 * e + ond, dBot = dTop + o * h0 * Math.pow(e, 0.65) * (c >= 0 ? 1 : 0.8);
      const fTop = -c * 0.0 + ond, frTop = c < 0 ? (-c) * 0.05 * -e + dTop * 0 : 0;
      const oTop = -o * h0 * 0.5 * Math.sqrt(Math.max(0, e)), oBot = o * h0 * 0.5 * Math.sqrt(Math.max(0, e));
      let yt = (c < 0 ? -(-c) * 0.055 * e + ond : dTop) * (1 - r) + oTop * r;
      let yb = (c < 0 ? yt + o * h0 * 0.9 * Math.pow(e, 0.7) : dBot) * (1 - r) + oBot * r;
      cima.push([x, yt]); baixo.push([x, yb]);
      void fTop; void frTop;
    }
    const linha = cima.map((p, i) => (i ? "L" : "M") + f2(p[0]) + " " + f2(BOCA.y + p[1] + (c >= 0 ? c * 0.045 * (1 - Math.pow(-1 + (2 * i) / n, 2)) * (1 - Math.min(1, o * 6)) : 0))).join("");
    const cheio = "M" + cima.map((p) => f2(p[0]) + " " + f2(BOCA.y + p[1])).join("L") + "L" + baixo.slice().reverse().map((p) => f2(p[0]) + " " + f2(BOCA.y + p[1])).join("L") + "Z";
    return { linha, cheio, o };
  }

  const CORACAO = "M0 0.085C-0.05 0.045-0.13 0.005-0.13-0.055-0.13-0.1-0.095-0.13-0.06-0.13-0.03-0.13-0.008-0.112 0-0.09 0.008-0.112 0.03-0.13 0.06-0.13 0.095-0.13 0.13-0.1 0.13-0.055 0.13 0.005 0.05 0.045 0 0.085Z";

  /* ---------- o laço dela ---------- */
  const ASA = 'M0 0C-.07-.13-.25-.15-.24-.01C-.25.12-.07.11 0 0Z';
  const LACO = '<g transform="translate(.5 .45) rotate(17) scale(1.72)">' +
    '<path d="M-.02.02C-.04.09-.08.14-.14.16L-.085.145-.08.2C-.03.15 0 .09.012.035Z M.02.02C.05.085.1.12.16.13L.105.135.12.19C.06.155.02.095 0 .04Z" fill="url(#nv-choque)" stroke="#a80453" stroke-width=".007" stroke-linejoin="round"/>' +
    '<path d="' + ASA + '" fill="url(#nv-choque)" stroke="#a80453" stroke-width=".008"/>' +
    '<path d="' + ASA + '" transform="scale(-1 1)" fill="url(#nv-choque)" stroke="#a80453" stroke-width=".008"/>' +
    '<path d="M-.19-.05C-.15-.08-.1-.07-.065-.04M.19-.05C.15-.08.1-.07.065-.04" fill="none" stroke="#fff" stroke-width=".014" stroke-linecap="round" opacity=".7"/>' +
    '<ellipse rx=".048" ry=".056" fill="url(#nv-choque)" stroke="#a80453" stroke-width=".008"/>' +
    '<ellipse cx="-.014" cy="-.02" rx=".014" ry=".011" fill="#fff" opacity=".75"/></g>';
    const DEFS = '<defs>' +
    '<radialGradient id="nv-olho" cx=".42" cy=".36" r=".75"><stop offset="0" stop-color="#2c2550"/><stop offset=".55" stop-color="#0d0b1e"/><stop offset="1" stop-color="#040309"/></radialGradient>' +
    '<radialGradient id="nv-bochecha"><stop offset="0" stop-color="#ff7fbd"/><stop offset=".5" stop-color="#ff8cc4" stop-opacity=".92"/><stop offset=".8" stop-color="#ff9ecb" stop-opacity=".5"/><stop offset="1" stop-color="#ff7eb6" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="nv-choque" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6cb8"/><stop offset="1" stop-color="#f0066f"/></linearGradient>' +
    '<linearGradient id="nv-rosa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8cc0"/><stop offset="1" stop-color="#ff2e8f"/></linearGradient>' +
    '<linearGradient id="nv-ouro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset="1" stop-color="#ffbf3a"/></linearGradient>' +
    '<linearGradient id="nv-lingua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8fb4"/><stop offset="1" stop-color="#ff5d93"/></linearGradient>' +
    "</defs>";

  /* ---------- montar uma Nuvi ---------- */
  const unico = (html, id) => html.replace(/id="nv-(olho|bochecha|rosa|ouro|lingua|choque)"/g, 'id="' + id + '-$1"').replace(/url\(#nv-(olho|bochecha|rosa|ouro|lingua|choque)\)/g, "url(#" + id + "-$1)");
  let contador = 0;
  const todos = new Set();

  function rostoSVG(id) {
    const olho = (l) =>
      '<g class="nv-olho" data-l="' + l + '">' +
      '<clipPath id="' + id + "c" + l + '"><path class="nv-oc"/></clipPath>' +
      '<path class="nv-ocheio" fill="url(#nv-olho)"/>' +
      '<g clip-path="url(#' + id + "c" + l + ')" class="nv-obrilho">' +
      '<ellipse class="nv-ref" rx=".11" ry=".05" fill="#8d8cff" opacity=".28"/>' +
      '<ellipse class="nv-b1" rx=".038" ry=".03" fill="#fff"/><circle class="nv-b2" r=".016" fill="#fff" opacity=".85"/></g>' +
      '<path class="nv-otraco" fill="none" stroke="#120c22" stroke-width=".04" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path class="nv-cil" fill="none" stroke="#170b26" stroke-width=".03" stroke-linecap="round"/>' +
      '<path class="nv-ocor" d="' + CORACAO + '" fill="url(#nv-rosa)" stroke="#e0156f" stroke-width=".008"/>' +
      "</g>";
    return '<svg class="nv-rosto" viewBox="' + CX0 + " 0 " + CL + " " + CA + '" aria-hidden="true">' + DEFS +
      '<g transform="' + ROSTO_NO_LUGAR + '"><g class="nv-face">' +
      '<ellipse class="nv-boch" data-l="-1" rx="' + BOCHECHA.rx + '" ry="' + BOCHECHA.ry + '" fill="url(#nv-bochecha)"/>' +
      '<ellipse class="nv-boch" data-l="1" rx="' + BOCHECHA.rx + '" ry="' + BOCHECHA.ry + '" fill="url(#nv-bochecha)"/>' +
      olho(-1) + olho(1) +
      '<clipPath id="' + id + 'b"><path class="nv-bc"/></clipPath>' +
      '<path class="nv-bcheio" fill="#3a0f2c" stroke="#e8106f" stroke-width=".022" stroke-linejoin="round"/>' +
      '<ellipse class="nv-lingua" clip-path="url(#' + id + 'b)" rx=".07" ry=".05" fill="url(#nv-lingua)"/>' +
      '<path class="nv-blinha" fill="none" stroke="#c20a5c" stroke-width=".036" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g class="nv-lagrimas"></g>' +
      "</g></g></svg>";
  }

  /* catálogo do guarda-roupa: window.NuviRoupasArte = [{ id, nome, slot, raridade, svg, css }] (arquivo nuvi-roupas.js) */
  N.catalogo = () => window.NuviRoupasArte || [];
  N.roupa = (id) => N.catalogo().find((x) => x.id === id) || null;
  N.injetarCssRoupas = function () {
    const css = N.catalogo().map((x) => x.css || "").join("\n") +
      "\n.nvr{pointer-events:none}@media (prefers-reduced-motion:reduce){.nvr *{animation:none!important}}";
    let st = document.getElementById("nv-roupas-css");
    if (!st) { st = document.createElement("style"); st.id = "nv-roupas-css"; document.head.appendChild(st); }
    if (st.textContent !== css) st.textContent = css;
  };

  // roupa que TODAS as nuvens do app vestem (a da conta); nuvem criada com { roupa: false } não segue (ex.: a prévia do guarda-roupa)
  let padrao = {};
  N.roupaPadrao = () => Object.assign({}, padrao);
  N.definirRoupa = function (sel) {
    padrao = Object.assign({}, sel || {});
    todos.forEach((i) => { if (i.auto && i.api) i.api.vestir(padrao); });
  };

  N.nuvem = function (el, opcoes) {
    const o = Object.assign({ humor: "feliz", toque: true, rotulo: "Nuvi, a mascote", seguir: false, cena: true, falar: true }, opcoes);
    const id = "nv" + ++contador;
    el.classList.add("nuvem");
    if (o.cena) el.classList.add("nv-com-cena");
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", o.rotulo);
    el.innerHTML = unico(
      '<span class="nv-aura" aria-hidden="true"></span>' +
      (o.cena ? '<span class="nv-chao" aria-hidden="true"><img src="' + imagem("inteiro") + '" alt="" draggable="false" decoding="async"></span>' : "") +
      '<span class="nv-ar"><span class="nv-corpo">' +
      '<img class="nv-img nv-tronco" src="' + imagem("corpo") + '" alt="" draggable="false" decoding="async">' +
      rostoSVG(id) +
      '<svg class="nv-enfeite" viewBox="' + CX0 + " 0 " + CL + " " + CA + '" aria-hidden="true">' + DEFS.replace(/id="nv-(olho|bochecha|rosa|ouro|lingua|choque)"/g, 'id="nv-$1-x"') + '<g transform="' + ENFEITE_NO_LUGAR + '">' + LACO + '</g></svg>' +
      '<img class="nv-img nv-pata nv-pata-e" src="' + imagem("pata-e") + '" alt="" draggable="false" decoding="async">' +
      '<img class="nv-img nv-pata nv-pata-d" src="' + imagem("pata-d") + '" alt="" draggable="false" decoding="async">' +
      '</span></span><span class="nv-fx" aria-hidden="true"></span><span class="nv-fala" aria-hidden="true"></span>', id);

    const $ = (s) => el.querySelector(s);
    const corpo = $(".nv-corpo"), face = $(".nv-face"), fx = $(".nv-fx"), fala = $(".nv-fala");
    const patas = { e: $(".nv-pata-e"), d: $(".nv-pata-d") };
    const olhosEl = [-1, 1].map((l) => {
      const g = el.querySelector('.nv-olho[data-l="' + l + '"]');
      return { g, l, cheio: g.querySelector(".nv-ocheio"), clip: g.querySelector(".nv-oc"), brilho: g.querySelector(".nv-obrilho"), ref: g.querySelector(".nv-ref"), b1: g.querySelector(".nv-b1"), b2: g.querySelector(".nv-b2"), traco: g.querySelector(".nv-otraco"), cil: g.querySelector(".nv-cil"), cor: g.querySelector(".nv-ocor") };
    });
    const boca = { cheio: $(".nv-bcheio"), clip: $(".nv-bc"), linha: $(".nv-blinha"), lingua: $(".nv-lingua") };
    const boch = Array.from(el.querySelectorAll(".nv-boch"));

    // posições fixas das patas e bochechas (em % da caixa)
    ["e", "d"].forEach((k) => {
      const [cx, cy] = PATA[k];
      Object.assign(patas[k].style, { left: pct(cx - PATA.r) + "%", top: pctY(cy + PATA.r) + "%", width: (2 * PATA.r / CL) * 100 + "%", height: (2 * PATA.r / CA) * 100 + "%" });
    });

    /* estado animado */
    const novoOlho = (t) => ({ a: mola(t.a), c: mola(t.c), v: mola(t.v), s: mola(t.s), t: mola(t.t), cor: mola(t.cor) });
    const H0 = resolver(o.humor);
    const est = {
      olhos: [novoOlho(OLHOS[H0.o[0]]), novoOlho(OLHOS[H0.o[1]])],
      boca: { w: mola(H0.b.w), c: mola(H0.b.c), o: mola(H0.b.o), r: mola(H0.b.r), onda: mola(H0.b.onda) },
      bo: mola(H0.bo),
      olharX: mola(0), olharY: mola(0), virar: mola(0), incl: mola(o.inclinar || 0)
    };
    let humorAtual = nomeHumor(o.humor), fixoAtual = null, piscar = 1, acoes = [], visivel = false, ligado = true;
    let ultimoToque = 0, toques = [], dormiu = 0, fimFala = 0, sujo = true;

    const inst = { el, ativo: false, quadro };
    todos.add(inst);

    function alvoOlho(i, nome, extra) {
      const t = OLHOS[nome], m = est.olhos[i];
      Object.keys(t).forEach((k) => (m[k].alvo = t[k]));
      if (extra) Object.keys(extra).forEach((k) => (m[k].alvo = extra[k]));
    }

    function aplicarHumor(h, semTransicao) {
      const H = resolver(h);
      humorAtual = nomeHumor(h);
      el.dataset.humor = humorAtual;
      alvoOlho(0, H.o[0]); alvoOlho(1, H.o[1]);
      Object.keys(H.b).forEach((k) => (est.boca[k].alvo = H.b[k]));
      est.bo.alvo = H.bo;
      const ol = H.olhar || [0, 0];
      est.olharX.alvo = ol[0]; est.olharY.alvo = ol[1];
      est.incl.alvo = H.incl !== undefined ? H.incl : (o.inclinar || 0);
      if (semTransicao || quieto()) {
        est.olhos.forEach((m) => Object.values(m).forEach((x) => { x.v = x.alvo; x.vel = 0; }));
        [est.bo, est.olharX, est.olharY].concat(Object.values(est.boca)).forEach((x) => { x.v = x.alvo; x.vel = 0; });
      }
      if (fixoAtual !== (H.fixo || null)) { tirarFixo(); fixoAtual = H.fixo || null; if (fixoAtual) efeitoFixo(fixoAtual); }
      if (H.fx && !semTransicao) efeito(H.fx);
      sujo = true; acordar();
    }

    /* ---------- desenho de um quadro ---------- */
    const pos = { y: 0, sx: 1, sy: 1, rot: 0, x: 0, pe: [0, 0, 0, 1], pd: [0, 0, 0, 1] };
    function desenhar() {
      const vir = est.virar.v, lx = est.olharX.v, ly = est.olharY.v;
      // o rosto anda um pouco para o lado que ele olha: parece que a cabeça vira
      const fxo = vir * 0.16 + lx * 0.035, fyo = ly * 0.035;
      face.setAttribute("transform", "translate(" + f2(fxo) + " " + f2(fyo) + ") rotate(" + f2(est.incl.v * 11) + " 0 " + f2(CY1 - 1.05) + ")");
      olhosEl.forEach((E, i) => {
        const m = est.olhos[i], c = curvaOlho(m, E.l, piscar);
        const lado = E.l, perto = vir * lado;                      // o olho do lado para onde vira fica maior
        const esc = 1 + perto * 0.1, ox = lado * OLHO.x * (1 - Math.abs(vir) * 0.12) + lx * 0.045, oy = OLHO.y + ly * 0.03;
        E.g.setAttribute("transform", "translate(" + f2(ox) + " " + f2(oy) + ") scale(" + f2(esc * (1 - Math.abs(vir) * 0.08)) + " " + f2(esc) + ")");
        const cor = Math.max(0, Math.min(1, m.cor.v));
        const visOlho = 1 - cor;
        E.cheio.setAttribute("d", c.cheio || "M0 0");
        E.clip.setAttribute("d", c.cheio || "M0 0");
        E.cheio.style.opacity = c.cheio ? visOlho : 0;
        E.brilho.style.opacity = c.cheio ? Math.max(0, (c.a - 0.3) / 0.7) * visOlho : 0;
        const s = m.s.v, rx = OLHO.rx * s, ry = OLHO.ry * s;
        E.b1.setAttribute("cx", f2(rx * 0.32)); E.b1.setAttribute("cy", f2(-ry * 0.42));
        E.b1.setAttribute("rx", f2(0.036 * s)); E.b1.setAttribute("ry", f2(0.03 * s));
        E.b2.setAttribute("cx", f2(-rx * 0.35)); E.b2.setAttribute("cy", f2(ry * 0.38));
        E.ref.setAttribute("cx", f2(-rx * 0.2)); E.ref.setAttribute("cy", f2(ry * 1.0));
        E.traco.setAttribute("d", c.traco || "M0 0");
        E.traco.style.opacity = c.traco ? c.opTraco * visOlho : 0;
        E.cil.setAttribute("d", cilios(c.a || 0, rx, ry, lado, m.c.v, m.v.v));
        E.cil.style.opacity = visOlho * (1 - Math.max(0, Math.min(1, m.v.v)));
        E.cor.setAttribute("transform", "scale(" + f2(0.2 + cor * 0.95) + ")");
        E.cor.style.opacity = cor;
      });
      const b = curvaBoca(est.boca);
      boca.linha.setAttribute("d", b.linha);
      boca.linha.style.opacity = Math.max(0, 1 - b.o * 14);
      boca.cheio.setAttribute("d", b.cheio); boca.clip.setAttribute("d", b.cheio);
      boca.cheio.style.opacity = Math.min(1, b.o * 14);
      boca.lingua.setAttribute("cx", 0); boca.lingua.setAttribute("cy", f2(BOCA.y + 0.13 * b.o * 0.95));
      boca.lingua.setAttribute("rx", f2(est.boca.w.v * 0.32)); boca.lingua.style.opacity = b.o > 0.25 ? 1 : 0;
      boch.forEach((e) => {
        const l = +e.dataset.l, k = est.bo.v;
        e.setAttribute("cx", f2(l * BOCHECHA.x * (1 - Math.abs(vir) * 0.12) + vir * 0.1)); e.setAttribute("cy", f2(BOCHECHA.y));
        e.setAttribute("rx", f2(BOCHECHA.rx * (0.75 + 0.25 * k))); e.setAttribute("ry", f2(BOCHECHA.ry * (0.75 + 0.25 * k)));
        e.style.opacity = Math.min(1, 0.5 + 0.5 * k);
      });
      // corpo e patas
      corpo.style.transform = "translate(" + f2(pos.x) + "%," + f2(-pos.y) + "%) rotate(" + f2(pos.rot + est.incl.v * 2.5) + "deg) scale(" + f2(pos.sx) + "," + f2(pos.sy) + ")";
      ["e", "d"].forEach((k) => {
        const p = k === "e" ? pos.pe : pos.pd;
        patas[k].style.transform = "translate(" + f2(p[0]) + "%," + f2(-p[1]) + "%) rotate(" + f2(p[2]) + "deg) scale(" + f2(p[3]) + ")";
      });
      if (o.cena) { const ch = el.querySelector(".nv-chao"); if (ch) ch.style.transform = "translateY(" + f2(pos.y * 0.35) + "%) scaleX(" + f2(pos.sx) + ")"; ch && (ch.style.opacity = Math.max(0.15, 1 - pos.y / 25)); }
    }

    /* ---------- ações (somadas por cima do repouso) ---------- */
    // cada ação: { ini, dur, f(t 0..1, s) -> { y, sx, sy, rot, x, pe:[dx,dy,rot,esc], pd } }
    const fac = (e) => e * e * (3 - 2 * e);
    function acao(dur, f, nome) {
      if (quieto()) return;
      if (nome) acoes = acoes.filter((a) => a.nome !== nome);
      acoes.push({ ini: performance.now(), dur, f, nome });
      acordar();
    }
    const ACOES = {
      pular: () => acao(760, (t) => {
        // agacha, sobe esticado, cai amassado, assenta
        if (t < 0.16) { const k = fac(t / 0.16); return { sy: 1 - 0.13 * k, sx: 1 + 0.09 * k, pe: [0, -1.5 * k, 0, 1], pd: [0, -1.5 * k, 0, 1] }; }
        if (t < 0.62) { const k = (t - 0.16) / 0.46, h = Math.sin(k * Math.PI); return { y: 15 * h, sy: 1 + 0.1 * (1 - k) - 0.02, sx: 1 - 0.07 * (1 - k), pe: [-1.5 * h, -3 * h, -10 * h, 1], pd: [1.5 * h, -3 * h, 10 * h, 1] }; }
        if (t < 0.78) { const k = Math.sin(((t - 0.62) / 0.16) * Math.PI); return { sy: 1 - 0.12 * k, sx: 1 + 0.1 * k }; }
        const k = (t - 0.78) / 0.22, w = Math.sin(k * Math.PI * 2) * (1 - k); return { sy: 1 + 0.03 * w, sx: 1 - 0.025 * w };
      }, "pulo"),
      balancar: () => acao(900, (t) => ({ rot: Math.sin(t * Math.PI * 4) * 6 * (1 - t), sx: 1 + Math.sin(t * Math.PI * 4) * 0.02 * (1 - t) }), "balanco"),
      tremer: (dur) => acao(dur || 1400, (t) => {
        const a = Math.sin(t * Math.PI) * 1;
        return { x: Math.sin(t * 160) * 0.9 * a, rot: Math.sin(t * 130) * 1.2 * a, sy: 1 - 0.04 * a, pe: [0.6 * a, 1 * a, 0, 1], pd: [-0.6 * a, 1 * a, 0, 1] };
      }, "tremor"),
      dancar: (dur) => acao(dur || 2400, (t, s) => {
        const b = t * (s.dur / 1000) * 2.2 * Math.PI * 2, e = Math.min(1, t * 8, (1 - t) * 6);
        return { rot: Math.sin(b / 2) * 9 * e, x: Math.sin(b / 2) * 2.5 * e, y: Math.abs(Math.sin(b / 2)) * 5 * e, sy: 1 - Math.abs(Math.cos(b / 2)) * 0.05 * e,
          pe: [0, (Math.sin(b / 2) > 0 ? 14 : 3) * e, -25 * Math.sin(b / 2) * e, 1], pd: [0, (Math.sin(b / 2) < 0 ? 14 : 3) * e, -25 * Math.sin(b / 2) * e, 1] };
      }, "danca"),
      acenar: () => acao(1900, (t) => {
        const sobe = fac(Math.min(1, t * 6, (1 - t) * 5)), onda = Math.sin(t * Math.PI * 7) * 18 * sobe;
        return { rot: -3 * sobe, pd: [22 * sobe, 30 * sobe, -28 * sobe + onda, 0.88] };
      }, "aceno"),
      tampar: () => acao(99999, (t, s) => {
        const k = fac(Math.min(1, (performance.now() - s.ini) / 260));
        return { pe: [-4 * k, 66 * k, 14 * k, 0.9 + 0.1 * (1 - k)], pd: [-11 * k, 74 * k, -20 * k, 0.9 + 0.1 * (1 - k)], sy: 1 - 0.02 * k };
      }, "tampar"),
      queixo: (dur) => acao(dur || 2600, (t) => {
        const k = fac(Math.min(1, t * 7, (1 - t) * 7));
        return { pd: [-26 * k, 31 * k, 25 * k, 0.78], rot: 3 * k };
      }, "queixo"),
      abracar: (dur) => acao(dur || 1800, (t) => {
        const k = fac(Math.min(1, t * 6, (1 - t) * 6));
        return { pe: [5 * k, 9 * k, 15 * k, 1], pd: [-5 * k, 9 * k, -15 * k, 1], sy: 1 + 0.02 * k };
      }, "abraco"),
      deitar: () => acao(99999, (t, s) => {
        const k = fac(Math.min(1, (performance.now() - s.ini) / 900));
        const resp = Math.sin((performance.now() - s.ini) / 1000 * 1.4) * 0.018 * k;
        return { sy: 1 - 0.12 * k + resp, sx: 1 + 0.07 * k - resp * 0.6, pe: [-2 * k, -1 * k, -8 * k, 1], pd: [2 * k, -1 * k, 8 * k, 1] };
      }, "deitar"),
      apontar: (lado) => acao(99999, (t, s) => {
        const dt = performance.now() - s.ini, k = fac(Math.min(1, dt / 340)), vai = Math.sin(dt / 1000 * 6.5) * k;
        const p = [lado * (50 * k + vai * 5), 98 * k + vai * 12, -lado * 30 * k, 1 - 0.1 * k];
        return lado > 0 ? { pd: p, rot: 4 * k } : { pe: p, rot: -4 * k };
      }, "apontar"),
      espiar: () => acao(1200, (t) => { const k = Math.sin(t * Math.PI); return { pe: [-5 * k, -24 * k, -12 * k, 1] }; }, "espiar"),
      // cutucada na barriguinha: afunda, volta balançando e dá um pulinho; as patinhas sobem juntas pro lado da barriga
      cutucar: () => acao(820, (t) => {
        const T = 0.15, k = t < T ? 0 : (t - T) / (1 - T);
        // f: afunda de 0 a 1 e depois oscila amortecida, começando em 1 (sem tranco na emenda)
        const f = t < T ? fac(t / T) : Math.cos(k * Math.PI * 3) * Math.pow(1 - k, 1.5);
        const hop = t < T ? 0 : 3.4 * Math.sin(Math.min(1, k * 1.6) * Math.PI);
        return { sy: 1 - 0.11 * f, sx: 1 + 0.07 * f, y: -1.2 * f + hop, rot: t < T ? 0 : Math.sin(k * Math.PI * 3) * 1.6 * (1 - k),
          pe: [3 * f, 3 * f + hop * 0.6, 12 * f, 1], pd: [-3 * f, 3 * f + hop * 0.6, -12 * f, 1] };
      }, "cutuca"),
      // ela sendo carregada pelo dedo: bracinhos pra cima e um balançadinho
      carregada: () => acao(99999, (t, s) => {
        const dt = performance.now() - s.ini, k = fac(Math.min(1, dt / 240)), bal = Math.sin(dt / 1000 * 5.4) * k;
        return { sy: 1 + 0.03 * k, sx: 1 - 0.02 * k, pe: [-20 * k, 30 * k + bal * 3, 28 * k, 0.92], pd: [20 * k, 30 * k - bal * 3, -28 * k, 0.92] };
      }, "carregada")
    };
    const parar = (nome) => { const a = acoes.find((x) => x.nome === nome); if (a) { acoes = acoes.filter((x) => x !== a); suavizar(a); } };
    // ao parar uma ação longa, ela sai aos poucos
    function suavizar(a) {
      const t0 = performance.now(), ultimo = a.f(1, a);
      acao(300, (t) => {
        const k = 1 - fac(t), r = {};
        const v = a.f(Math.min(1, (t0 - a.ini) / a.dur), a);
        void ultimo;
        ["y", "x", "rot"].forEach((c) => { if (v[c] !== undefined) r[c] = v[c] * k; });
        ["sx", "sy"].forEach((c) => { if (v[c] !== undefined) r[c] = 1 + (v[c] - 1) * k; });
        ["pe", "pd"].forEach((c) => { if (v[c]) r[c] = [v[c][0] * k, v[c][1] * k, v[c][2] * k, 1 + (v[c][3] - 1) * k]; });
        return r;
      });
    }

    function somarAcoes(agora) {
      pos.y = 0; pos.x = 0; pos.rot = 0; pos.sx = 1; pos.sy = 1; pos.pe = [0, 0, 0, 1]; pos.pd = [0, 0, 0, 1];
      acoes = acoes.filter((a) => agora - a.ini < a.dur);
      acoes.forEach((a) => {
        const r = a.f(Math.min(1, (agora - a.ini) / a.dur), a);
        pos.y += r.y || 0; pos.x += r.x || 0; pos.rot += r.rot || 0;
        pos.sx *= r.sx || 1; pos.sy *= r.sy || 1;
        ["pe", "pd"].forEach((k) => { if (r[k]) { pos[k][0] += r[k][0]; pos[k][1] += r[k][1]; pos[k][2] += r[k][2]; pos[k][3] *= r[k][3]; } });
      });
      if (falando && !quieto()) {
        const e = falando.env;
        pos.y += e * 1.3; pos.sy *= 1 - e * 0.012; pos.rot += Math.sin(agora / 390) * 0.7 * Math.min(1, e * 3 + 0.2);
      }
      return acoes.length > 0;
    }

    /* ---------- fala com a boca sincronizada ----------
       Cada áudio tem a sua "partitura da boca", feita antes no computador: 25 quadros por segundo, 3 letras por quadro
       (boca aberta, boca larga, boca redonda), cada uma de 0 a f. Aqui a boca só lê o relógio do áudio e segue a partitura. */
    let falando = null;
    const hexq = (s, i) => parseInt(s.charAt(i), 16) / 15;
    function lerPartitura(p, t) {
      const x = Math.max(0, t) * p.fps, i = Math.floor(x), f = x - i;
      if (i >= p.n - 1) return [0, 0.4, 0];
      const a = 3 * i, b = a + 3, L = (k) => hexq(p.q, a + k) * (1 - f) + hexq(p.q, b + k) * f;
      return [L(0), L(1), L(2)];
    }
    function terminarFala() {
      const F = falando;
      if (!F) return;
      falando = null;
      aplicarHumor(el.dataset.base || "feliz");
      if (F.fim) { try { F.fim(); } catch (_) {} }
    }
    function passoFala(agora) {
      const F = falando, a = F.audio;
      if (!F.comecou) {
        if (!a.paused) F.comecou = true;
        else if (agora - F.ini > 5000) { terminarFala(); return false; }
      }
      if (F.comecou && (a.ended || a.paused)) { terminarFala(); return false; }
      const [ab, la, re] = lerPartitura(F.p, (a.currentTime || 0) + F.adiantar);
      est.boca.o.alvo = Math.min(1, ab * 1.12);
      est.boca.w.alvo = 0.12 + la * 0.19;
      est.boca.r.alvo = re * 0.92;
      est.boca.c.alvo = 0.85 - 0.5 * re;
      est.boca.onda.alvo = 0;
      F.env += (ab - F.env) * 0.22;
      return true;
    }

    /* ---------- laço ---------- */
    let ultimoT = 0;
    function quadro(agora) {
      const dt = Math.min(0.05, ultimoT ? (agora - ultimoT) / 1000 : 0.016);
      ultimoT = agora;
      let mexendo = false;
      if (falando) mexendo = passoFala(agora) || mexendo;
      est.olhos.forEach((m) => Object.values(m).forEach((x) => { mexendo = passoMola(x, dt, 300) || mexendo; }));
      Object.values(est.boca).forEach((x) => { mexendo = passoMola(x, dt, 280) || mexendo; });
      [est.bo, est.olharX, est.olharY, est.virar, est.incl].forEach((x) => { mexendo = passoMola(x, dt, 140) || mexendo; });
      mexendo = somarAcoes(agora) || mexendo;
      mexendo = passoPiscar(agora) || mexendo;
      if (mexendo || sujo) { desenhar(); sujo = false; }
      if (!mexendo) { inst.ativo = false; ultimoT = 0; }
    }
    function acordar() { if (!visivel && !quieto()) { if (sujo) { desenhar(); sujo = false; } return; } inst.ativo = true; ligarLaco(); }

    /* piscar */
    let piscando = null, proxPiscar = 0;
    function agendarPiscar() {
      clearTimeout(proxPiscar);
      if (!visivel || quieto()) return;
      proxPiscar = setTimeout(() => {
        if (humorAtual !== "dormindo") { piscando = performance.now(); acordar(); }
        agendarPiscar();
      }, 2200 + Math.random() * 3800);
    }
    function passoPiscar(agora) {
      if (!piscando) { if (piscar !== 1) { piscar = 1; return true; } return false; }
      const t = (agora - piscando) / 170;
      if (t >= 1) { piscando = null; piscar = 1; return true; }
      piscar = Math.abs(Math.cos(t * Math.PI)) ** 1.5;
      return true;
    }

    /* rodopio: pula e vira uma volta inteira, como uma figurinha */
    function girar() {
      if (quieto() || acoes.some((x) => x.nome === "giro")) return;
      acao(950, (t) => {
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, h = Math.sin(t * Math.PI);
        return { y: 13 * h, sx: Math.cos(2 * Math.PI * e) || 0.001, sy: 1 + 0.04 * h };
      }, "giro");
    }

    /* ---------- efeitos ---------- */
    const lugar = (x, y) => "left:" + pct(x) + "%;top:" + pctY(y) + "%";
    const SVG = (vb, d) => '<svg viewBox="' + vb + '">' + d + "</svg>";
    const FX = {
      coracoes: () => [[-0.75, 1.75, 0], [0.8, 1.9, 180], [0.15, 2.05, 360]].map(([x, y, at]) =>
        '<i class="nv-e nv-sobe" style="' + lugar(x, y) + ";animation-delay:" + at + 'ms">' + SVG("-.15 -.15 .3 .26", '<path d="' + CORACAO + '" fill="url(#nv-rosa)"/>') + "</i>").join(""),
      exclamacao: () => '<i class="nv-e nv-pop" style="' + lugar(-0.95, 1.95) + '">' + SVG("0 0 40 40", '<path d="M14 6l3 18M26 4l-1 19" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/><circle cx="18" cy="32" r="3" fill="#ffd166"/><circle cx="25" cy="31" r="3" fill="#ffd166"/>') + "</i>",
      estrelas: () => [[-0.95, 1.7, 0], [0.95, 1.85, 120], [0.55, 2.1, 260]].map(([x, y, at]) =>
        '<i class="nv-e nv-brilha" style="' + lugar(x, y) + ";animation-delay:" + at + 'ms">' + SVG("-1 -1 2 2", '<path d="M0-1C.1-.25.25-.1 1 0 .25.1.1.25 0 1-.1.25-.25.1-1 0-.25-.1-.1-.25 0-1Z" fill="#ffd166"/>') + "</i>").join(""),
      brilhos: () => [[-1.0, 1.4, 0], [1.02, 1.55, 160], [-0.5, 2.1, 320], [0.6, 2.15, 80]].map(([x, y, at]) =>
        '<i class="nv-e nv-brilha nv-p" style="' + lugar(x, y) + ";animation-delay:" + at + 'ms">' + SVG("-1 -1 2 2", '<path d="M0-1C.1-.25.25-.1 1 0 .25.1.1.25 0 1-.1.25-.25.1-1 0-.25-.1-.1-.25 0-1Z" fill="#fff"/>') + "</i>").join(""),
      // estrelinhas que saem da barriguinha: [x, y, atraso, cor, deriva x, deriva y (em % do próprio tamanho), pequena?]
      barriga: () => [
        [-0.35, 0.85, 0, "#ffd166", -300, -290, 0], [0.45, 0.9, 60, "#fff", 280, -320, 1], [0.05, 0.8, 120, "#ffd166", -40, -380, 0],
        [-0.7, 0.75, 180, "#ffc2e2", -470, -180, 1], [0.8, 0.8, 140, "#ffd166", 450, -220, 1], [-0.15, 0.95, 260, "#fff", -170, -440, 1],
        [0.3, 0.7, 320, "#ffd166", 190, -350, 0], [-0.55, 1.0, 400, "#fff", -330, -250, 1]
      ].map(([x, y, at, cor, dx, dy, p]) =>
        '<i class="nv-e nv-chispa' + (p ? " nv-p" : "") + '" style="' + lugar(x, y) + ";animation-delay:" + at + "ms;--dx:" + dx + "%;--dy:" + dy + '%">' +
        SVG("-1 -1 2 2", '<path d="M0-1C.1-.25.25-.1 1 0 .25.1.1.25 0 1-.1.25-.25.1-1 0-.25-.1-.1-.25 0-1Z" fill="' + cor + '"/>') + "</i>").join(""),
      notas: () => [[0.95, 1.8, 0], [-0.95, 1.9, 400], [0.75, 2.05, 800]].map(([x, y, at]) =>
        '<i class="nv-e nv-sobe nv-p" style="' + lugar(x, y) + ";animation-delay:" + at + 'ms">' + SVG("0 0 20 24", '<path d="M7 18V4l10-2v13" stroke="#cfe2ff" stroke-width="2" fill="none"/><circle cx="5" cy="18" r="3.4" fill="#cfe2ff"/><circle cx="15" cy="16" r="3.4" fill="#cfe2ff"/>') + "</i>").join(""),
      linhas: () => '<i class="nv-e nv-pop nv-linhas" style="' + lugar(-1.22, 1.1) + '">' + SVG("0 0 20 40", '<path d="M14 6c-6 6-6 22 0 28M7 12c-3 4-3 12 0 16" stroke="#cfe2ff" stroke-width="2.2" fill="none" stroke-linecap="round"/>') + "</i>" +
        '<i class="nv-e nv-pop nv-linhas" style="' + lugar(1.12, 1.1) + '">' + SVG("0 0 20 40", '<path d="M6 6c6 6 6 22 0 28M13 12c3 4 3 12 0 16" stroke="#cfe2ff" stroke-width="2.2" fill="none" stroke-linecap="round"/>') + "</i>"
    };
    const FIXOS = {
      interrogacao: () => '<i class="nv-e nv-fixo nv-boia" style="' + lugar(0.88, 2.12) + '">' + SVG("0 0 30 40", '<path d="M8 12a8 8 0 1 1 11 7c-3 1.5-4 3-4 6v2" stroke="#e8ecff" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="15" cy="34" r="3" fill="#e8ecff"/>') + "</i>",
      zzz: () => '<i class="nv-e nv-fixo nv-zzz" style="' + lugar(0.75, 2.05) + '"><b>z</b><b>z</b><b>Z</b></i>',
      suor: () => '<i class="nv-e nv-fixo nv-escorre" style="' + lugar(0.86, 1.78) + '">' + SVG("0 0 20 28", '<path d="M10 2C14 9 17 13 17 18a7 7 0 0 1-14 0c0-5 3-9 7-16z" fill="#9fd4ff" stroke="#5aa8f0" stroke-width="1.3"/><ellipse cx="7.5" cy="17" rx="1.6" ry="3" fill="#fff" opacity=".8"/>') + "</i>",
      raiva: () => '<i class="nv-e nv-fixo nv-pulsa" style="' + lugar(0.8, 1.95) + '">' + SVG("-12 -12 24 24", '<g stroke="#ff4f7b" stroke-width="3.2" fill="none" stroke-linecap="round"><path d="M-9-3q4 0 5-5"/><path d="M3-9q0 4 5 5"/><path d="M9 3q-4 0-5 5"/><path d="M-3 9q0-4-5-5"/></g>') + "</i>",
      lagrima: () => "", choro: () => ""
    };
    function efeito(nome) {
      if (!FX[nome]) return;
      const tmp = document.createElement("span");
      tmp.innerHTML = unico(FX[nome](), id);
      const els = Array.from(tmp.children);
      els.forEach((x) => fx.appendChild(x));
      setTimeout(() => els.forEach((x) => x.remove()), quieto() ? 1400 : 2600);
    }
    function efeitoFixo(nome) {
      fx.insertAdjacentHTML("beforeend", unico((FIXOS[nome] || (() => ""))(), id));
      const lag = el.querySelector(".nv-lagrimas");
      if (nome === "lagrima") lag.innerHTML = '<g transform="translate(' + f2(-OLHO.x + 0.05) + " " + f2(OLHO.y + 0.15) + ')"><path class="nv-gota" d="M0-.06C.035 0 .052.035.052.064a.052.052 0 0 1-.104 0C-.052.035-.035 0 0-.06Z" fill="#a8dcff" stroke="#5fb0f5" stroke-width=".008"/></g>';
      if (nome === "choro") lag.innerHTML = [-1, 1].map((l) => '<path class="nv-jato" d="M' + f2(l * (OLHO.x + 0.02)) + " " + f2(OLHO.y + 0.02) + "q" + f2(l * 0.22) + " -.16 " + f2(l * 0.4) + ' .08" fill="none" stroke="#8fd0ff" stroke-width=".05" stroke-linecap="round" stroke-dasharray=".05 .07"/>').join("");
    }
    function tirarFixo() {
      Array.from(fx.querySelectorAll(".nv-fixo")).forEach((x) => x.remove());
      const lag = el.querySelector(".nv-lagrimas");
      if (lag) lag.innerHTML = "";
    }

    /* fala: frases curtas, só às vezes */
    function dizer(texto, ms) {
      if (!o.falar || !texto) return;
      fala.textContent = texto;
      fala.classList.add("nv-falando");
      fimFala = Date.now() + (ms || 2600);
      setTimeout(() => { if (Date.now() >= fimFala - 30) fala.classList.remove("nv-falando"); }, ms || 2600);
    }

    /* ---------- toques ---------- */
    function tocar(e) {
      if (e) e.stopPropagation();
      const agora = Date.now();
      toques = toques.filter((t) => agora - t < 4000).concat(agora);
      dormiu = 0;
      if (humorAtual === "dormindo" || humorAtual === "sono") {
        api.reagir("acordar");
        return;
      }
      if (e && e.clientX !== undefined && (e.clientX || e.clientY)) {
        const r = el.getBoundingClientRect();
        if (r.width) {
          const u = CX0 + ((e.clientX - r.left) / r.width) * CL, v = CY1 - ((e.clientY - r.top) / r.height) * CA;
          if (u > -0.8 && u < 1.05 && v > 0.3 && v < 1.02) { toques.pop(); api.reagir("barriga"); return; } // a barriga fica abaixo do rosto
        }
      }
      if (toques.length >= 7) {
        toques = [];
        api.reagir("irritado");
        return;
      }
      const roleta = ["risada", "pulo", "piscadinha", "risada", "pulo", "giro"];
      api.reagir(roleta[(toques.length - 1 + Math.floor(agora / 977)) % roleta.length]);
      void ultimoToque;
    }

    /* ---------- reações prontas ---------- */
    let voltar = null;
    function temporario(h, ms, depois) {
      clearTimeout(voltar);
      const base = el.dataset.base || "feliz";
      aplicarHumor(h);
      voltar = setTimeout(() => aplicarHumor(depois || el.dataset.base || base), ms);
    }
    const REACOES = {
      // toque na barriguinha (easter egg): sorrisinho, estrelinhas e o sonzinho de brilho. Sem risada.
      barriga: () => { temporario("sorrisinho", 1700); ACOES.cutucar(); efeito("barriga"); N.som.tocar("brilho"); N.som.vibrar(8, "barriga"); },
      risada: () => { temporario("rindo", 1300); ACOES.pular(); efeito("brilhos"); N.som.tocar("risada"); N.som.vibrar(12); },
      pulo: () => { temporario("sorrindo", 1100); ACOES.pular(); N.som.tocar("pulo"); N.som.vibrar(10); },
      piscadinha: () => { temporario("piscando", 1300); ACOES.balancar(); efeito("brilhos"); N.som.tocar("nuvem"); },
      giro: () => { temporario("animado", 1300); girar(); N.som.tocar("pulo"); },
      irritado: () => { temporario("bravo", 2600, "sorrindo"); ACOES.tremer(700); dizer("Ei, faz cócegas!"); N.som.tocar("erro"); setTimeout(() => { if (humorAtual === "sorrindo") setTimeout(() => aplicarHumor(el.dataset.base || "feliz"), 1200); }, 2700); },
      acordar: () => { parar("deitar"); temporario("surpreso", 700); ACOES.pular(); setTimeout(() => dizer("Opa! Tô aqui."), 300); N.som.tocar("nuvem"); },
      festa: () => { temporario("animado", 2600); ACOES.dancar(2400); efeito("notas"); efeito("estrelas"); N.som.tocar("festa"); },
      comemorar: () => { temporario("animado", 2200); ACOES.pular(); setTimeout(girar, 520); efeito("estrelas"); },
      dinheiro: () => { temporario("animado", 2200); ACOES.pular(); efeito("estrelas"); },
      amor: () => { temporario("apaixonado", 2400); ACOES.abracar(1800); },
      susto: () => { temporario("surpreso", 1400); ACOES.pular(); },
      pisca: () => { temporario("piscando", 1200); ACOES.balancar(); },
      tristeza: () => { temporario("triste", 2200); },
      medo: () => { temporario("medo", 2400); ACOES.tremer(1300); efeito("linhas"); },
      choro: () => { temporario("chorando", 2600); ACOES.tremer(900); },
      acenar: () => { temporario("sorrindo", 1900); ACOES.acenar(); },
      pensar: () => { temporario("pensativo", 2600); ACOES.queixo(2600); },
      ok: () => { temporario("sorrindo", 1200); ACOES.pular(); },
      erro: () => { temporario("triste", 1600); ACOES.balancar(); }
    };

    /* ---------- guarda-roupa: roupinhas, acessórios e efeitos (catálogo em nuvi-roupas.js) ---------- */
    // vestir({ cabeca, rosto, pescoco, efeito }) com ids do catálogo; sem 'cabeca' fica o laço rosa padrão.
    // A arte de cada peça é desenhada no mesmo sistema de coordenadas do laço (dentro de .nv-enfeite).
    let roupa = {};
    function vestir(sel) {
      roupa = Object.assign({}, sel || {});
      const g = $(".nv-enfeite > g");
      if (!g) return;
      N.injetarCssRoupas();
      const peca = (slot) => {
        const it = roupa[slot] && N.roupa(roupa[slot]);
        if (!it || it.slot !== slot) return "";
        // ids de degradê/clip (nvr-...) ficam exclusivos desta nuvem, senão duas nuvens na tela se confundem
        const arte = it.svg.replace(/(id="|url\(#|href="#)nvr-/g, "$1" + id + "r-");
        return '<g class="nvr nvr-' + it.id + '">' + arte + "</g>";
      };
      g.innerHTML = peca("efeito") + peca("pescoco") + (peca("cabeca") || unico(LACO, id)) + peca("rosto");
    }

    /* ---------- a interface pública ---------- */
    const api = {
      el,
      humor(h) {
        el.dataset.base = nomeHumor(h);
        clearTimeout(voltar);
        if (h === "dormindo") ACOES.deitar(); else parar("deitar");
        aplicarHumor(h);
        return api;
      },
      get humorAtual() { return humorAtual; },
      vestir(sel) { vestir(sel); return api; },
      get vestida() { return Object.assign({}, roupa); },
      pular() { ACOES.pular(); return api; },
      reagir(nome) { if (REACOES[nome]) REACOES[nome](); else if (ACOES[nome]) ACOES[nome](); return api; },
      acao(nome, ...a) { if (ACOES[nome]) ACOES[nome](...a); return api; },
      parar(nome) { parar(nome); return api; },
      efeito(nome) { efeito(nome); return api; },
      girar() { girar(); return api; },
      dizer(t, ms) { dizer(t, ms); return api; },
      olhar(x, y) { est.olharX.alvo = Math.max(-1, Math.min(1, x)); est.olharY.alvo = Math.max(-1, Math.min(1, y)); est.virar.alvo = Math.max(-1, Math.min(1, x)) * 0.55; acordar(); return api; },
      sono(minutos) { dormiu = minutos; return api; },
      inclinar(v) { est.incl.alvo = v; acordar(); return api; },
      // fala(audio, partitura, { fim, adiantar }): a boca segue o relógio do áudio (qualquer objeto com currentTime, paused e ended)
      falar(audio, partitura, opc) {
        if (!audio || !partitura || !partitura.q) return api;
        if (falando) terminarFala();
        clearTimeout(voltar);
        falando = { audio, p: { fps: partitura.fps || 25, q: partitura.q, n: Math.floor(partitura.q.length / 3) }, ini: performance.now(), comecou: false, env: 0, fim: opc && opc.fim, adiantar: opc && opc.adiantar !== undefined ? opc.adiantar : 0.04 };
        aplicarHumor("falando");
        acordar();
        return api;
      },
      calar() { terminarFala(); return api; },
      get falando() { return !!falando; },
      destruir() { todos.delete(inst); clearTimeout(proxPiscar); clearTimeout(voltar); if (obs) obs.disconnect(); }
    };
    inst.api = api;
    inst.auto = o.roupa !== false;
    if (inst.auto && (padrao.cabeca || padrao.rosto || padrao.pescoco || padrao.efeito)) vestir(padrao);
    inst.olharPonteiro = (px, py) => {
      if (!o.seguir) return;
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height * 0.42;
      const dx = (px - cx) / Math.max(260, r.width * 1.6), dy = (py - cy) / Math.max(260, r.height * 1.8);
      if (humorAtual === "dormindo") return;
      api.olhar(dx, dy);
    };
    inst.cansar = (seg) => {
      // muito tempo sem ninguém mexer: primeiro sono, depois dorme
      if (!o.dormir) return;
      if (seg > 95 && humorAtual !== "dormindo") { el.dataset.antesDeDormir = el.dataset.base || "feliz"; api.humor("dormindo"); }
      else if (seg > 50 && seg <= 95 && humorAtual !== "sono" && humorAtual !== "dormindo" && !/bravo|medo|chorando/.test(humorAtual)) { aplicarHumor("sono"); }
    };
    inst.despertar = () => {
      if (humorAtual === "dormindo" || humorAtual === "sono") {
        const antes = el.dataset.antesDeDormir || el.dataset.base || "feliz";
        if (humorAtual === "dormindo") { api.humor(antes); REACOES.acordar(); } else aplicarHumor(antes);
      }
    };

    el.dataset.base = humorAtual;
    aplicarHumor(o.humor, true);
    if (o.toque) {
      el.classList.add("nv-tocavel");
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", o.rotulo + ". Toque para brincar com ela.");
      el.addEventListener("click", tocar);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tocar(e); } });
    }

    // só anima quando aparece na tela
    let obs = null;
    if ("IntersectionObserver" in window) {
      obs = new IntersectionObserver((es) => es.forEach((x) => {
        visivel = x.isIntersecting && document.visibilityState === "visible";
        el.classList.toggle("nv-pausa", !visivel);
        if (visivel) { acordar(); agendarPiscar(); } else clearTimeout(proxPiscar);
      }), { rootMargin: "40px" });
      obs.observe(el);
    } else { visivel = true; agendarPiscar(); }
    inst.visibilidade = (v) => {
      if (!document.contains(el)) { api.destruir(); return; }
      if (!v) { visivel = false; el.classList.add("nv-pausa"); clearTimeout(proxPiscar); return; }
      const r = el.getBoundingClientRect();
      visivel = r.bottom > 0 && r.top < innerHeight && r.width > 0;
      el.classList.toggle("nv-pausa", !visivel);
      if (visivel) { acordar(); agendarPiscar(); }
    };
    desenhar();
    void ligado;
    return api;
  };

  /* ---------- laço único ---------- */
  let laco = 0;
  function ligarLaco() {
    if (laco) return;
    laco = requestAnimationFrame(rodar);
  }
  function rodar(t) {
    laco = 0;
    let algum = false;
    todos.forEach((i) => { if (i.ativo) { i.quadro(t); algum = algum || i.ativo; } });
    if (algum && document.visibilityState === "visible") laco = requestAnimationFrame(rodar);
  }
  document.addEventListener("visibilitychange", () => {
    const v = document.visibilityState === "visible";
    todos.forEach((i) => i.visibilidade && i.visibilidade(v));
    if (v) ligarLaco();
  });

  /* olhar acompanha o dedo ou o mouse (um só ouvinte para a página) */
  let ultimoMovimento = Date.now(), pendente = null;
  const mexeu = () => {
    const parado = (Date.now() - ultimoMovimento) / 1000;
    ultimoMovimento = Date.now();
    if (parado > 40) todos.forEach((i) => i.despertar && i.despertar());
  };
  window.addEventListener("pointermove", (e) => {
    mexeu();
    if (pendente) { pendente = [e.clientX, e.clientY]; return; }
    pendente = [e.clientX, e.clientY];
    requestAnimationFrame(() => { const p = pendente; pendente = null; todos.forEach((i) => i.olharPonteiro && i.olharPonteiro(p[0], p[1])); });
  }, { passive: true });
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach((t) => window.addEventListener(t, mexeu, { passive: true, capture: true }));
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    const s = (Date.now() - ultimoMovimento) / 1000;
    todos.forEach((i) => i.cansar && i.cansar(s));
    // olhar em volta de vez em quando, quando ninguém está mexendo
    if (s > 4 && Math.random() < 0.35) todos.forEach((i) => { if (i.api && /feliz|tranquilo|atento/.test(i.api.humorAtual)) i.api.olhar((Math.random() - 0.5) * 1.2, (Math.random() - 0.6) * 0.8); });
    if (s > 4 && Math.random() < 0.3) setTimeout(() => todos.forEach((i) => { if (i.api && /feliz|tranquilo|atento/.test(i.api.humorAtual)) i.api.olhar(0, 0); }), 1400);
  }, 5000);

  /* confete pela tela (comemorações) */
  N.confete = function (quantos) {
    if (N.quieto) return;
    const c = document.createElement("div");
    c.className = "confete";
    c.setAttribute("aria-hidden", "true");
    const cores = ["#ff0a7a", "#ff6cb8", "#ffd166", "#ffd9ec", "#e0aaff", "#ffffff"];
    c.innerHTML = Array.from({ length: quantos || 70 }, (_, i) => {
      const x = Math.random() * 100, d = 1400 + Math.random() * 1600, at = Math.random() * 400, r = Math.random() * 720 - 360, w = 5 + Math.random() * 6;
      return '<i style="left:' + x.toFixed(1) + "%;background:" + cores[i % cores.length] + ";width:" + w.toFixed(1) + "px;height:" + (w * (0.4 + Math.random() * 0.5)).toFixed(1) + "px;animation-duration:" + d.toFixed(0) + "ms;animation-delay:" + at.toFixed(0) + "ms;--giro:" + r.toFixed(0) + "deg;--deriva:" + (Math.random() * 120 - 60).toFixed(0) + 'px"></i>';
    }).join("");
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 3600);
  };
})();
