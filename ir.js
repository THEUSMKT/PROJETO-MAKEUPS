/* ir.js — endereços antigos (agendar.html, cartao.html) levam pro endereço curto, guardando o código do link */
(function () {
  var nomes = { 'agendar.html': 'a', 'cartao.html': 'c' };
  var arq = location.pathname.split('/').pop();
  location.replace((nomes[arq] || './') + location.search + location.hash);
})();
