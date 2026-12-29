/* Agenda Coordenação · Novos colaboradores
   Só esta parte é ligada à Agenda Treinamento: a lista fica numa base própria, fora dos dados desta agenda. */
(function(){
if(typeof LIBERADO === 'undefined' || !LIBERADO || !window.SG_novos || !window.SG_nuvem) return;
const nav = document.querySelector('nav.abas'); if(!nav) return;
const bAba = document.createElement('button');
bAba.setAttribute('role', 'tab'); bAba.dataset.aba = 'novos'; bAba.setAttribute('aria-selected', 'false');
bAba.innerHTML = 'Novos colaboradores <span class="n" id="nvN" hidden></span>';
const ref = nav.querySelector('[data-aba="pauta11"]') || nav.lastElementChild; ref.after(bAba);
const sec = document.createElement('section'); sec.id = 'aba-novos'; sec.hidden = true; sec.innerHTML = '<div class="card"><div id="nvAqui"></div></div>';
document.getElementById('aba-painel').after(sec);
const irAbaAnt = irAba;
irAba = function(a){ irAbaAnt(a); sec.hidden = a !== 'novos'; if(a === 'novos') SG_novos.em(document.getElementById('nvAqui')); };
bAba.onclick = () => irAba('novos');
SG_novos.ligar({ call:SG_nuvem.call, toast:t => toast(t), mudou(){ const n = SG_novos.contas().teste, s = document.getElementById('nvN'); s.textContent = n; s.hidden = !n; } });
})();
