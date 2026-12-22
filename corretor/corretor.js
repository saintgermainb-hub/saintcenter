/* Saint Center · correção de português em todos os módulos
   - Tudo acontece no navegador: nenhum texto sai do sistema (há dados de clientes nos campos).
   - Enquanto digita: acentos (nao → não, devolucao → devolução), erros comuns e maiúscula no começo da frase.
   - Sublinhado vermelho do navegador em português do Brasil para o resto.
   - Só em campos de texto corrido. Nome, login, senha, e-mail, link, número e busca nunca são mexidos.
   - Ctrl+Z desfaz a troca, e a palavra não é trocada de novo até recarregar.
   Para tirar um campo: data-sem-corretor. A Agenda tem corretor próprio (agenda/corretor.js).      */
(function(){
if(window.__sgCorretor) return; window.__sgCorretor = 1;
const PASTA = document.currentScript.src.replace(/[^/]*$/, '');
const ERROS = new Map(`voçe=você|voçes=vocês|concerteza=com certeza|derrepente=de repente|porisso=por isso|apartir=a partir|excessão=exceção|excessao=exceção|atrazo=atraso|atrazos=atrasos|atrazado=atrasado|atrazada=atrasada|mecher=mexer|quizer=quiser|quizerem=quiserem|enchergar=enxergar|previlegio=privilégio|beneficiente=beneficente|reinvindicar=reivindicar|reinvidicar=reivindicar|seje=seja|esteje=esteja|poblema=problema|poblemas=problemas|menas=menos|ancioso=ansioso|anciosa=ansiosa|atravéz=através|atravez=através`.split('|').map(p => p.split('=')));
const NAO = /nome|usu[aá]rio|login|senha|e-?mail|link|\burl\b|busca|pesquis|\bn[º°]|n[uú]mero|c[oó]digo|pessoa|respons[aá]vel|\bcpf\b/i;
const SIM = /t[ií]tulo|tarefa|rotina|o que |ponto|observa|descri|detalhe|motivo|coment|objetivo|frase|informa[cç][aã]o/i;
function rotulo(el){
  const r = [...(el.labels || [])].map(l => l.textContent).join(' ') + ' ' + (el.getAttribute('aria-label') || '');
  return r.trim() || el.placeholder || '';
}
function ehCampo(el){
  if(!el || !el.matches || el.matches('[data-sem-corretor],[readonly],[disabled],[list],[inputmode="numeric"],[inputmode="decimal"]')) return false;
  if(el.tagName === 'TEXTAREA') return true;
  if(el.tagName !== 'INPUT' || el.type !== 'text') return false;
  const r = rotulo(el); return SIM.test(r) && !NAO.test(r);
}

let carregou = false;
document.addEventListener('focusin', e => {
  const el = e.target; if(!ehCampo(el)) return;
  el.lang = 'pt-BR'; el.spellcheck = true;
  if(!carregou && !window.SG_PALAVRAS){
    carregou = true;
    const s = document.createElement('script'); s.src = PASTA + 'palavras.js?v=1'; s.onerror = () => { carregou = false; };
    document.head.appendChild(s);
  }
});

const ignorar = new Set(); let ultima = null, mexendo = false;
function corrigir(w, comecoDeFrase){
  const k = w.toLowerCase(); if(ignorar.has(k)) return w;
  const caixaAlta = w.length > 1 && w === w.toUpperCase(), inicial = w[0] !== w[0].toLowerCase();
  // maiúscula no meio da frase costuma ser nome próprio: não mexe
  let r = inicial && !caixaAlta && !comecoDeFrase ? null : ERROS.get(k) || (window.SG_PALAVRAS && window.SG_PALAVRAS.get(k));
  if(r === undefined && k.length >= 7) r = /[aiu]cao$/.test(k) ? k.replace(/cao$/, 'ção') : /[aiu]coes$/.test(k) ? k.replace(/coes$/, 'ções') : null;
  if(!r) return w;
  return caixaAlta ? r.toUpperCase() : inicial ? r[0].toUpperCase() + r.slice(1) : r;
}
function trocar(el, ini, fim, novo, cursor){
  mexendo = true;
  try{
    let feito = false;
    if(document.activeElement === el){ el.setSelectionRange(ini, fim); feito = document.execCommand('insertText', false, novo); }  // mantém o Ctrl+Z
    if(!feito){ el.setRangeText(novo, ini, fim, 'end'); el.dispatchEvent(new Event('input', { bubbles:true })); }
    if(document.activeElement === el){ const c = cursor + novo.length - (fim - ini); el.setSelectionRange(c, c); }
  } finally { mexendo = false; }
}
// corrige a palavra que termina em "ate" (posição no texto)
function palavraAntes(el, ate, cursor){
  const txt = el.value; let fim = ate;
  while(fim > 0 && /[\s.,;:!?)"”]/.test(txt[fim - 1])) fim--;
  let ini = fim; while(ini > 0 && !/\s/.test(txt[ini - 1])) ini--;
  while(ini < fim && /[("“*]/.test(txt[ini])) ini++;
  while(fim > ini && txt[fim - 1] === '*') fim--;
  const w = txt.slice(ini, fim);
  if(!/^[A-Za-zÀ-ÿ]+$/.test(w)) return;                       // link, e-mail, código, senha com número: fica como está
  if(/^[.:]\S/.test(txt.slice(fim))) return;
  const antes = txt.slice(0, ini), frase = !antes.trim() || /[.!?]["”)]?\s+$/.test(antes) || /\n\s*$/.test(antes);
  let novo = corrigir(w, frase);
  if(frase && el.tagName === 'TEXTAREA' && !ignorar.has(w.toLowerCase())) novo = novo[0].toUpperCase() + novo.slice(1);
  if(novo === w || (el.maxLength > 0 && txt.length + novo.length - w.length > el.maxLength)) return;
  ultima = w.toLowerCase(); trocar(el, ini, fim, novo, cursor);
}
document.addEventListener('input', e => {
  const el = e.target; if(mexendo || e.isComposing || !ehCampo(el)) return;
  if(e.inputType === 'historyUndo'){ if(ultima){ ignorar.add(ultima); ultima = null; } return; }
  if(!/^insert(Text|LineBreak|Paragraph|CompositionText)$/.test(e.inputType || '')) return;   // colar não é corrigido
  const c = el.selectionStart; if(c !== el.selectionEnd || c < 2) return;
  if(/[\s,;!?)]/.test(el.value[c - 1]) && !/\s/.test(el.value[c - 2])) palavraAntes(el, c, c);
  el.dataset.crtDigitou = '1';
}, true);
// última palavra, sem espaço depois: corrige ao sair do campo
document.addEventListener('focusout', e => {
  const el = e.target; if(!ehCampo(el) || !el.dataset.crtDigitou) return;
  delete el.dataset.crtDigitou;
  const v = el.value; if(el.selectionStart === v.length && /[A-Za-zÀ-ÿ.!?]$/.test(v)) palavraAntes(el, v.length, v.length);
}, true);
})();
