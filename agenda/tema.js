/* Agenda Coordenação · Cores
   Paletas só trocam os tons (variáveis --h-*); o layout Head fica sempre ligado.
   Botão "Cores" no topo para testar paletas (vale no computador e no aplicativo). */
(function(){
  if(typeof LIBERADO === 'undefined' || !LIBERADO) return;

  /* Cada paleta só troca os TONS. O layout (menu lateral, painel, cartões) fica sempre igual. */
  const PALETAS = [
    { id:'aurora',     nome:'Aurora rosé', fundo:'#f6e3e5', card:'#fffafa', painel:'#5c3648', painel2:'#6f4458', rose:'#f9cfdc', rosa:'#a03a60', choc:'#38222b', choc2:'#6b4a56', linha:'#f0d3dc', rosebg:'#fcecf1' },
    { id:'acetinado',  nome:'Rosa & branco', fundo:'#e9e6e3', card:'#ffffff', painel:'#e3a7bc', painel2:'#ecbccd', rose:'#f3d3df', rosa:'#a8456a', choc:'#4a2618', choc2:'#6d4a3f', linha:'#f0d5df', rosebg:'#fbeaf1' },
    { id:'deserto',    nome:'Luz rosé · laços', fundo:'#f0e4e4', card:'#fffafa', painel:'#2a2526', painel2:'#352e2f', rose:'#f4cdd6', rosa:'#9c3f59', choc:'#231c1d', choc2:'#5f4d50', linha:'#ead6d8', rosebg:'#f9e6ea' },
    { id:'routinsie',  nome:'Rosinha Routinsie',  fundo:'#f9eef0', card:'#fffafb', painel:'#b97786', rose:'#f2d2d9', rosa:'#c47687', choc:'#6e3d49' },
    { id:'head',       nome:'Head · Rosa & Chocolate', fundo:'#f8f8f8', card:'#ffffff', painel:'#77503f', painel2:'#7d5543', rose:'#e0bcbc', rosa:'#b75675', choc:'#4b290d', choc2:'#6b4a33', linha:'#efe2e2', rosebg:'#f6ecec' },
    { id:'bebe',       nome:'Rosinha bebê',       fundo:'#fff5f9', card:'#ffffff', painel:'#c99aa6', rose:'#f6dbe3', rosa:'#d38aa0', choc:'#6b4450' },
    { id:'buttermilk', nome:'Buttermilk',         fundo:'#f5f1e6', card:'#fffdf7', painel:'#8f705a', rose:'#ead2c8', rosa:'#b06a7d', choc:'#4f3326' },
    { id:'chocolate',  nome:'Chocolate leve',     fundo:'#f3ece7', card:'#fffaf7', painel:'#573529', rose:'#e4c6c6', rosa:'#a35a6e', choc:'#3e2518' },
    { id:'nude',       nome:'Rosé suave',         fundo:'#fcf8f6', card:'#ffffff', painel:'#9a7468', rose:'#efdcdc', rosa:'#b07a82', choc:'#5a3c33' }
  ];
  const PADRAO = PALETAS[0];   // Aurora rosé (aurora.css + aurora.js); "Rosa & branco" (acetinado.css) e "Luz rosé · laços" (deserto.css) continuam na lista

  /* ---------- contas de cor ---------- */
  const hex = h => { h = String(h || '').replace('#', ''); if(h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mistura = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
  const lum = c => { const [r, g, b] = hex(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const claro = c => lum(c) > .45;

  // "Minhas cores": vence hoje → rosé, demais → fundo, botões → rosa
  function deMinhas(t){
    const choc = mistura(t.acento || '#b75675', '#2a1510', .62);
    return { id:'meu', nome:'Minhas cores', hoje:t.hoje, outros:t.outros, acento:t.acento,
      fundo:t.outros, card:mistura(t.outros, '#ffffff', .7), painel:mistura(t.acento || '#b75675', choc, .35), rose:t.hoje, rosa:t.acento || '#b75675', choc };
  }
  // completa uma paleta com todos os tons derivados
  function completa(p){
    const q = Object.assign({}, p);
    q.painel2 = q.painel2 || mistura(q.painel, '#ffffff', .08);
    q.choc2 = q.choc2 || mistura(q.choc, q.fundo, .25);
    q.linha = q.linha || mistura(q.rose, q.fundo, .55);
    q.rosebg = q.rosebg || mistura(q.rose, '#ffffff', .55);
    q.roseB = mistura(q.rose, q.choc, .14);
    q.sideFg = claro(q.painel) ? q.choc : mistura(q.rose, '#ffffff', .75);
    q.sideFg2 = claro(q.painel) ? q.choc2 : mistura(q.rose, '#ffffff', .4);
    q.texto = mistura(q.choc, '#000000', .35);
    q.hoje = q.hoje || q.rose; q.outros = q.outros || q.fundo; q.acento = q.acento || q.rosa;
    return q;
  }

  function atual(){
    const t = (DB.ajustes && DB.ajustes.tema) || null;
    if(!t || !t.v) return PADRAO;                  // escolha feita antes do tema Deserto (sem v): entra o visual novo; o que está guardado não é alterado
    if(t.id === 'meu' && t.hoje) return deMinhas(t);
    return PALETAS.find(p => p.id === t.id) || PADRAO;
  }

  const css = document.createElement('style'); css.id = 'temaCss'; document.head.appendChild(css);
  function aplicar(p){
    p = completa(p || atual());
    const R = document.documentElement;
    R.dataset.tema = p.id;
    R.classList.add('layout-head');                 // layout sempre ligado: trocar cor não desmonta mais nada
    const meta = document.querySelector('meta[name="theme-color"]'); if(meta) meta.content = p.painel;
    const acFg = claro(p.rosa) ? p.choc : '#ffffff';
    const neon = mistura(p.rosa, '#e0447f', .25), neonRgb = hex(neon).join(',');
    css.textContent = `
      :root{
        --h-fundo:${p.fundo};--h-card:${p.card};--h-painel:${p.painel};--h-painel2:${p.painel2};
        --h-rose:${p.rose};--h-rose-b:${p.roseB};--h-rosa:${p.rosa};--h-choc:${p.choc};--h-choc2:${p.choc2};
        --h-linha:${p.linha};--h-rosebg:${p.rosebg};--h-side-fg:${p.sideFg};--h-side-fg2:${p.sideFg2};
        --h-texto:${p.texto};--h-g1:${mistura(p.choc, p.fundo, .1)};--h-g2:${mistura(p.choc, p.fundo, .4)};--h-g3:${mistura(p.choc, p.fundo, .65)};
        --pink:${p.rosa};--grad:${p.rosa};--rosa:${p.rosa};--rosa2:${mistura(p.rosa, '#ffffff', .3)};
        --rosa-claro:${p.rosebg};--rosa-bg:${mistura(p.rosebg, '#ffffff', .5)};--lilas-claro:${p.rosebg};
        --sombra:0 10px 28px -16px ${mistura(p.choc, '#ffffff', .55)}55,0 2px 6px -2px rgba(65,65,66,.06)}
      html.layout-head .btn{color:${acFg}}
      html.layout-head .tipo.alinhamento{background:${p.rosebg};border-color:${mistura(p.rosa, '#ffffff', .55)}}
      html.layout-head .tipo.projeto{background:${mistura(p.fundo, p.choc, .05)};border-color:${mistura(p.fundo, p.choc, .18)}}
      html[data-tema] .legenda .hj{background:${p.rose};border:1px solid ${p.roseB}}
      /* atrasada: pisca no tom da paleta, mais suave que o neon antigo */
      :root{--neon:${neon}}
      @keyframes neon{0%,100%{box-shadow:0 0 0 2px ${neon},0 0 22px 5px rgba(${neonRgb},.55);background-color:${mistura(p.rose, '#ffffff', .35)}}50%{box-shadow:0 0 0 1px rgba(${neonRgb},.25),0 0 0 0 rgba(${neonRgb},0);background-color:${p.card}}}
      @keyframes neonTxt{0%,100%{color:${neon}}50%{color:${mistura(neon, '#ffffff', .45)}}}
      html[data-tema] .st-atrasada{border-color:${neon}!important;animation-duration:1.8s!important}
      html[data-tema] .legenda .al,html[data-tema] .sync-selo.ind i,html[data-tema] .sec-base button.mic.on{animation-duration:1.8s!important}
    `;
    window.dispatchEvent(new Event('sg-tema'));
  }

  function guardar(t){ DB.ajustes = Object.assign({}, DB.ajustes || {}, { tema:Object.assign({ v:2 }, t) }); salvar(); }

  /* ---------- botão Cores ---------- */
  const cssP = document.createElement('style');
  cssP.textContent = `
    .cores-bt{display:inline-flex;align-items:center;gap:7px}
    .cores-bt i{width:12px;height:12px;border-radius:50%;display:inline-block;border:1px solid rgba(0,0,0,.08)}
    #dlgCores{width:min(520px,calc(100vw - 24px))}
    .pal{display:grid;gap:8px}
    .pal button{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;text-align:left;border:1px solid #ece3dc;border-radius:14px;padding:10px 12px;background:#fff}
    .pal button[aria-pressed="true"]{border-color:#573529;box-shadow:0 0 0 2px #e4c6c6}
    .pal .sw{display:flex;border-radius:9px;overflow:hidden;border:1px solid rgba(0,0,0,.06)}
    .pal .sw span{width:26px;height:30px}
    .pal .nm{font-size:13px;letter-spacing:.06em}
    .pal .nm small{display:block;font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--g2);margin-top:2px}
    .meu{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
    .meu label{display:grid;gap:5px;font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--g2)}
    .meu input[type=color]{height:42px;padding:3px;cursor:pointer}
    .cores-prev{display:grid;gap:8px;padding:12px;border-radius:14px;border:1px dashed #e3d6cc}
  `;
  document.head.appendChild(cssP);

  const topo = document.querySelector('header.topo .selo') && document.querySelector('header.topo .selo').parentElement;
  if(topo){
    const b = document.createElement('button'); b.className = 'btn ghost min cores-bt'; b.id = 'btnCores'; b.type = 'button';
    topo.insertBefore(b, $('btnNovo'));
    b.onclick = abrir;
  }
  function pintarBotao(){ const b = $('btnCores'); if(!b) return; const p = atual(); b.innerHTML = `<i style="background:${p.painel}"></i><i style="background:${p.rose}"></i><i style="background:${p.rosa}"></i>Cores`; }

  document.body.insertAdjacentHTML('beforeend', `<dialog id="dlgCores"><div class="dlg">
    <div><h3>Cores da agenda</h3><p class="mut" style="margin:6px 0 0;font-size:12px">Toque para testar. Só os tons mudam, o layout fica igual. Atrasada continua piscando.</p></div>
    <div class="pal" id="palLista"></div>
    <div class="c" style="display:grid;gap:8px"><span class="k">Minhas cores</span>
      <div class="meu">
        <label>Vence hoje<input type="color" id="cHoje"></label>
        <label>Fundo<input type="color" id="cOut"></label>
        <label>Botões<input type="color" id="cAc"></label>
      </div>
    </div>
    <div class="cores-prev">
      <div class="item st-hoje"><span class="chk"></span><div><div class="t">Exemplo: enviar relatório</div><div class="meta"><span class="tipo tarefa">Tarefa</span></div></div><div class="when">Vence hoje</div></div>
      <div class="item"><span class="chk"></span><div><div class="t">Exemplo: alinhamento com fornecedor</div><div class="meta"><span class="tipo alinhamento">Alinhamento</span></div></div><div class="when">Sex · 10:00</div></div>
    </div>
    <div class="rodape"><button type="button" class="btn ghost min" id="cPadrao">Voltar ao padrão</button><div class="dir"><button type="button" class="btn ghost" id="cCancelar">Cancelar</button><button type="button" class="btn" id="cSalvar">Usar estas cores</button></div></div>
  </div></dialog>`);

  let ANTES = null, ESCOLHA = null;
  function desenharLista(){
    const a = ESCOLHA || atual();
    $('palLista').innerHTML = PALETAS.map(p => `<button type="button" data-pal="${p.id}" aria-pressed="${a.id === p.id}">
      <span class="sw"><span style="background:${p.painel}"></span><span style="background:${p.rose}"></span><span style="background:${p.fundo}"></span><span style="background:${p.rosa}"></span></span>
      <span class="nm">${esc(p.nome)}<small>${p.id === PADRAO.id ? 'Padrão' : ''}</small></span><span></span></button>`).join('');
    $('cHoje').value = a.hoje || a.rose; $('cOut').value = a.outros || a.fundo; $('cAc').value = a.acento || a.rosa;
  }
  function abrir(){ ANTES = atual(); ESCOLHA = ANTES; desenharLista(); $('dlgCores').showModal(); }
  $('palLista').addEventListener('click', e => { const b = e.target.closest('[data-pal]'); if(!b) return; ESCOLHA = PALETAS.find(p => p.id === b.dataset.pal); aplicar(ESCOLHA); desenharLista(); });
  ['cHoje','cOut','cAc'].forEach(id => $(id).addEventListener('input', () => {
    ESCOLHA = deMinhas({ hoje:$('cHoje').value, outros:$('cOut').value, acento:$('cAc').value });
    aplicar(ESCOLHA); desenharLista();
  }));
  $('cPadrao').onclick = () => { ESCOLHA = PADRAO; aplicar(PADRAO); desenharLista(); };
  $('cCancelar').onclick = () => { aplicar(ANTES); $('dlgCores').close(); };
  $('dlgCores').addEventListener('cancel', () => aplicar(ANTES));
  $('cSalvar').onclick = () => {
    const e = ESCOLHA || PADRAO;
    guardar(e.id === 'meu' ? { id:'meu', hoje:e.hoje, outros:e.outros, acento:e.acento } : { id:e.id });
    aplicar(); pintarBotao(); $('dlgCores').close(); toast('Cores salvas. Valem no computador e no aplicativo.');
  };

  // reaplica quando a agenda muda (ex.: cor escolhida no celular)
  const renderAnt = render;
  let ultimo = '';
  render = function(){ renderAnt.apply(this, arguments); const k = JSON.stringify((DB.ajustes || {}).tema || null); if(k !== ultimo){ ultimo = k; aplicar(); pintarBotao(); } };
  aplicar(); pintarBotao(); ultimo = JSON.stringify((DB.ajustes || {}).tema || null);
  window.SG_tema = { aplicar, PALETAS };
})();
