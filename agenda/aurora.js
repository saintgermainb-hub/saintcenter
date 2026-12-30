/* Agenda Coordenação · Aurora rosé: painel de comando, topo e barra flutuante.
   Só lê os dados e aciona os botões que já existem; nenhum registro é criado ou alterado aqui. */
(function(){
  if(typeof LIBERADO === 'undefined' || !LIBERADO) return;
  const wrap = document.querySelector('.wrap'), topo = document.querySelector('header.topo'), nav = document.querySelector('nav.abas'), busca = $('busca') && document.querySelector('.busca');
  if(!wrap || !topo || !nav) return;
  const sv = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    painel:'<path d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM9.5 20v-5h5v5"/>',
    obrigacoes:'<path d="M9 6h11M9 12h11M9 18h11M3.5 6l1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/>',
    calendario:'<rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    lista:'<path d="M5 7h14M5 12h14M5 17h9"/>',
    pauta11:'<path d="M4 5h11v8H9l-3 3v-3H4zM18 9h2v8h-2v3l-3-3h-4"/>',
    mais:'<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>',
    add:'<path d="M12 5v14M5 12h14"/>', ir:'<path d="M5 12h14M13 6l6 6-6 6"/>',
    objetivos:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
    projetos:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    datas:'<path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2zM8 11V8M12 11V8M16 11V8M4 16h16"/>',
    desenv:'<path d="M4 18l5-6 4 3 7-9M15 6h5v5"/>',
    novos:'<circle cx="10" cy="8" r="3.5"/><path d="M4 20c0-4 2.5-6 6-6s6 2 6 6M18 8v6M15 11h6"/>',
    radar:'<path d="M12 12l6-6M12 3.5a8.5 8.5 0 1 0 8.5 8.5M12 8a4 4 0 1 0 4 4"/>',
    incidentes:'<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>',
    entrada:'<path d="M4 13l2-8h12l2 8v6H4zM4 13h5l1 2.5h4l1-2.5h5"/>',
    cofre:'<rect x="5" y="10" width="14" height="10" rx="3"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10M12 14v2"/>',
    lixeira:'<path d="M5 7h14M9 7V4.5h6V7M7 7l1 13h8l1-13"/>',
    sec:'<path d="M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8zM19 17v3M17.5 18.5h3"/>',
    sino:'<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 1.5h-15zM10 21h4"/>',
    cores:'<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.5-2-.8-1.6.2-3 2-3H18a2.5 2.5 0 0 0 2.5-2.5c0-5.2-3.8-9.5-8.5-9.5zM8 10h.01M12 7.5h.01M16 10h.01"/>',
    reuniao:'<rect x="3" y="7" width="12" height="10" rx="3"/><path d="M15 11l6-3v8l-6-3"/>',
    lua:'<path d="M19.5 14A8 8 0 0 1 10 4.5 8 8 0 1 0 19.5 14z"/>'
  };
  const nomeAba = a => { const b = nav.querySelector(`[data-aba="${a}"]`); if(!b) return ''; const c = b.cloneNode(true); c.querySelectorAll('.n').forEach(x => x.remove()); return c.textContent.trim(); };
  const irPara = a => { const b = nav.querySelector(`[data-aba="${a}"]`); if(b){ b.click(); window.scrollTo(0, 0); } };
  const clicar = id => { const b = $(id); if(b) b.click(); };

  /* ---------- topo ---------- */
  const t = document.createElement('div'); t.id = 'au-topo';
  t.innerHTML = `<div id="auTit"></div><div class="au-bs" id="auBs"></div><div class="au-aco">
    <button type="button" class="au-r" data-au="sec" aria-label="Minha secretária" title="Minha secretária">${sv(I.sec)}</button>
    <button type="button" class="au-r" data-au="reuniao" aria-label="Nova reunião" title="Nova reunião">${sv(I.reuniao)}</button>
    ${$('avSino') ? `<button type="button" class="au-r au-pc" data-au="sino" aria-label="Avisos" title="Avisos">${sv(I.sino)}</button>` : ''}<button type="button" class="au-r au-pc" data-au="cores" aria-label="Cores" title="Cores">${sv(I.cores)}</button>
    <button type="button" class="btn au-pc" data-au="add">+ Novo</button></div>`;
  topo.after(t);
  if(!$('secAbrir') || document.documentElement.classList.contains('modo-app')) t.querySelector('[data-au="sec"]').remove();

  /* ---------- painel ---------- */
  const p = document.createElement('div'); p.id = 'aura'; $('aba-painel').prepend(p);
  const minu = h => { const [a, b] = String(h || '').split(':').map(Number); return a * 60 + (b || 0); };
  const falta = m => m < 1 ? 'agora' : m < 60 ? 'em ' + m + ' min' : 'em ' + Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '');
  const evento = i => ['reuniao','alinhamento','compromisso'].includes(i.tipo);

  function pintar(){
    const d = new Date(), agM = d.getHours() * 60 + d.getMinutes(), h = iso(hojeD());
    const ab = DB.itens.filter(i => !i.feito && i.tipo !== 'objetivo');
    const atr = ab.filter(i => status(i) === 'atrasada'), hj = ab.filter(i => status(i) === 'hoje'), dir = ab.filter(ehDir);
    const lim = iso(somaDias(hojeD(), 7)), sem = ab.filter(i => i.data && i.data > h && i.data <= lim);
    const doDia = DB.itens.filter(i => i.tipo !== 'objetivo' && i.data === h), ok = doDia.filter(i => i.feito).length, pct = doDia.length ? Math.round(ok / doDia.length * 100) : 0;
    // o que vem primeiro: reunião acontecendo ou em até 1 hora, depois diretoria, atrasadas e hoje
    const reu = ab.filter(i => i.data === h && i.hora && evento(i) && minu(i.hora) + 60 > agM && minu(i.hora) - agM <= 60).sort((a, b) => a.hora.localeCompare(b.hora))[0];
    const fila = [...new Set(dir.filter(i => atr.includes(i)).sort(ordem).concat(dir.sort(ordem), atr.sort(ordem), hj.sort(ordem)))].filter(i => status(i) !== 'passou');
    const foco = reu || fila[0];
    const q = foco && (reu ? (minu(reu.hora) <= agM ? 'Acontecendo agora' : 'Começa ' + falta(minu(reu.hora) - agM)) : (ehDir(foco) ? 'Diretoria · ' : '') + (status(foco) === 'atrasada' ? 'atrasada desde ' + fmtData(foco.data).toLowerCase() : foco.data ? 'para ' + fmtData(foco.data).toLowerCase() : 'sem data'));
    const nome = String(EU.nome || 'Karine').split(/\s+/)[0], sau = d.getHours() < 12 ? 'Bom dia' : d.getHours() < 18 ? 'Boa tarde' : 'Boa noite';
    const dataTx = d.toLocaleDateString('pt-BR', { weekday:'long', day:'numeric', month:'long' });
    const dias = [...Array(14)].map((_, k) => { const x = somaDias(hojeD(), k), di = iso(x); return { x, di, n:ab.filter(i => i.data === di).length }; });
    const max = Math.max(3, ...dias.map(x => x.n)), F = [.45, .8, 1, .7, .4];
    const obT = (document.querySelector('#obPainel b') || {}).textContent || '', m = obT.match(/(\d+) de (\d+)/), obP = m && +m[2] ? Math.round(m[1] / m[2] * 100) : /finalizado/i.test(obT) ? 100 : 0;
    const vers = document.querySelector('#ola .vers');
    const prox = sem.sort(ordem).slice(0, 5);
    p.innerHTML = `
      <div class="au-hero">
        <div class="au-h1"><div><h2>${sau}, ${esc(nome)}</h2><p>${esc(dataTx.charAt(0).toUpperCase() + dataTx.slice(1))}</p></div><div class="au-hora" id="auHora">${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</div></div>
        ${foco ? `<div class="au-foco"><div><small>Comece por aqui</small><b>${esc(foco.titulo)}</b><span>${esc(q.charAt(0).toUpperCase() + q.slice(1))}${foco.pessoa ? ' · ' + esc(foco.pessoa) : ''}</span></div><button type="button" class="au-ir" data-au-item="${esc(foco.id)}" aria-label="Abrir ${esc(foco.titulo)}">${sv(I.ir)}</button></div>`
          : `<div class="au-foco"><div><small>Tudo em ordem</small><b>Nada atrasado e nada para hoje.</b><span>Bom momento para adiantar a semana.</span></div><button type="button" class="au-ir" data-au="add" aria-label="Novo item">${sv(I.add)}</button></div>`}
        <div class="au-leg"><span>Seus próximos dias</span></div>
        <div class="au-sem">${dias.map((o, k) => `<button type="button" data-dia="${o.di}" class="${k ? '' : 'on'}" aria-label="${esc(o.x.toLocaleDateString('pt-BR', { weekday:'long', day:'numeric', month:'long' }))}: ${o.n} na agenda" title="${o.n} na agenda"><span class="au-brs ${o.n ? 't' : ''}">${F.map(f => `<i style="height:${o.n ? Math.round(12 + 42 * f * o.n / max) : 5}px"></i>`).join('')}</span><span>${['dom','seg','ter','qua','qui','sex','sáb'][o.x.getDay()]}</span><b>${o.x.getDate()}</b></button>`).join('')}</div>
        ${vers ? `<p class="au-vers">${esc((vers.firstChild && vers.firstChild.textContent || '').trim())} ${esc((vers.querySelector('b') || {}).textContent || '')}</p>` : ''}
      </div>
      <div class="au-caps">
        <div class="au-pil"><i>${sv(I.lua)}</i>Meu dia</div>
        <div class="au-cx">${doDia.length ? `<strong>${pct}%</strong><span>${ok} de ${doDia.length} concluídos hoje</span>` : `<strong>Livre</strong><span>Nada marcado para hoje</span>`}</div>
        <button type="button" class="au-ob" data-au-aba="obrigacoes"><div><span>Obrigações do dia</span><span>${m ? m[1] + '/' + m[2] : ''}</span></div><div class="au-tr"><i style="width:${obP}%"></i></div><em>${esc(obT)}</em></button>
      </div>
      <div class="au-num">
        <button type="button" data-au-aba="lista" class="${dir.length ? 'al' : ''}"><strong>${dir.length}</strong><span>Diretoria</span></button>
        <button type="button" data-au-aba="lista" class="${atr.length ? 'al' : ''}"><strong>${atr.length}</strong><span>${atr.length === 1 ? 'Atrasada' : 'Atrasadas'}</span></button>
        <button type="button" data-au-aba="lista"><strong>${hj.length}</strong><span>Para hoje</span></button>
        <button type="button" data-au-aba="calendario"><strong>${sem.length}</strong><span>Próximos 7 dias</span></button>
      </div>
      <div class="au-duas">
        <div class="card"><div class="au-cab"><h3>Resolver primeiro</h3>${fila.length > 4 ? `<button type="button" data-au-aba="lista">Ver as ${fila.length}</button>` : ''}</div><div class="lista">${fila.slice(0, 4).map(i => linhaItem(i)).join('') || '<div class="vazio">Nada pendente. Tudo em dia.</div>'}</div></div>
        <div class="card"><div class="au-cab"><h3>Vem por aí</h3><button type="button" data-au-aba="calendario">Calendário</button></div><div class="lista">${prox.map(i => linhaItem(i)).join('') || '<div class="vazio">Nada nos próximos 7 dias.</div>'}</div></div>
      </div>`;
  }

  /* ---------- barra flutuante e "Mais" ---------- */
  const DOCK = [['painel','Início'],['obrigacoes','Obrigações'],['calendario','Calendário'],['+'],['lista','Lista'],['pauta11','1:1','so-pc'],['mais','Mais']];
  const dk = document.createElement('nav'); dk.id = 'au-dock'; dk.setAttribute('aria-label', 'Menu da agenda');
  dk.innerHTML = DOCK.map(([a, n, c]) => a === '+' ? `<button type="button" class="au-dk mais1" data-au="add" aria-label="Novo item" title="Novo item">${sv(I.add)}</button>`
    : `<button type="button" class="au-dk ${c || ''}" ${a === 'mais' ? 'data-au="mais"' : `data-au-aba="${a}"`}>${sv(I[a])}<span>${n}</span>${a === 'obrigacoes' ? '<span class="au-nb" id="auNb" hidden></span>' : ''}</button>`).join('');
  document.body.appendChild(dk);
  document.body.insertAdjacentHTML('beforeend', '<dialog id="auMais"><div class="au-sh"></div></dialog>');
  const mais = $('auMais');
  const GR = [['Meu time', ['pauta11','desenv','novos','datas']], ['Planejar', ['objetivos','projetos']], ['Operação', ['incidentes','radar']], ['Guardados', ['entrada','cofre','lixeira']]];
  function abrirMais(){
    const na = [...nav.querySelectorAll('[data-aba]')].map(b => b.dataset.aba), us = DOCK.map(x => x[0]).concat(...GR.map(g => g[1])), resto = na.filter(a => !us.includes(a));
    const bt = a => `<button type="button" data-au-aba="${a}">${sv(I[a] || I.lista)}<span>${esc(nomeAba(a))}</span></button>`;
    mais.querySelector('.au-sh').innerHTML = `<div class="au-shc"><h3>Mais</h3></div>` +
      GR.concat(resto.length ? [['Outros', resto]] : []).map(([n, l]) => { const v = l.filter(a => na.includes(a)); return v.length ? `<div><h4>${n}</h4><div class="au-g">${v.map(bt).join('')}</div></div>` : ''; }).join('') +
      `<div><h4>Ajustes</h4><div class="au-g">${$('avSino') ? `<button type="button" data-au="sino">${sv(I.sino)}<span>${esc($('avSino').textContent.trim() || 'Avisos')}</span></button>` : ''}<button type="button" data-au="cores">${sv(I.cores)}<span>Cores</span></button></div></div>`;
    mais.showModal();
  }
  mais.addEventListener('click', e => { if(e.target === mais) mais.close(); });

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-au],[data-au-aba],[data-au-item]'); if(!b) return;
    if(b.dataset.auItem){ window.SG_verItem && SG_verItem(b.dataset.auItem); return; }
    if(mais.open) mais.close();
    if(b.dataset.auAba) return irPara(b.dataset.auAba);
    const f = { add:() => clicar('btnNovo'), reuniao:() => clicar('btnReuniao'), sec:() => clicar('secAbrir'), sino:() => clicar('avSino'), cores:() => clicar('btnCores'), mais:abrirMais }[b.dataset.au]; if(f) f();
  });

  const LIGADO = () => document.documentElement.dataset.tema === 'aurora';
  function marcar(){
    const a = ABA, tit = $('auTit');
    tit.innerHTML = a === 'painel' ? '<span class="au-marca">Saint Germain</span>' : `<h1 class="au-tit">${esc(nomeAba(a))}</h1>`;
    const no = DOCK.some(x => x[0] === a);
    dk.querySelectorAll('.au-dk').forEach(b => { const on = b.dataset.auAba === a || (b.dataset.au === 'mais' && !no); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
    const n = $('obN'), nb = $('auNb'); if(n && nb){ nb.hidden = n.hidden || !n.textContent.trim(); nb.textContent = n.textContent; }
  }
  function tudo(){ if(!LIGADO()) return; try{ pintar(); marcar(); }catch(err){ console.error(err); } }
  // a busca muda de lugar conforme o visual escolhido
  function encaixar(){ if(!busca) return; if(LIGADO()){ if(busca.parentElement.id !== 'auBs') $('auBs').appendChild(busca); } else if(busca.parentElement.id === 'auBs') t.after(busca); }
  window.addEventListener('sg-tema', () => { encaixar(); tudo(); });
  const irAnt = irAba; irAba = function(){ const r = irAnt.apply(this, arguments); marcar(); return r; };
  const renAnt = render; render = function(){ const r = renAnt.apply(this, arguments); tudo(); return r; };
  let mi = -1; setInterval(() => { const m = new Date().getMinutes(); if(m !== mi){ mi = m; tudo(); } }, 1000);
  encaixar(); tudo(); setTimeout(tudo, 400);
})();
