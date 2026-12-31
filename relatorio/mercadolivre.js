/* Favorito "Baixar atendimento ML" — roda na Central de vendedores do Mercado Livre, com a pessoa já logada.
   Só lê o que as telas mostram e baixa um CSV. Não responde, não clica em ações e NÃO abre mensagens não lidas.
   O arquivo leva só números de venda, horários e situação: nenhum nome de cliente nem texto de mensagem. */
(async () => {
  const CASA = 'vendedores.mercadolivre.com.br', LADO = 5, POR_PAG = 20;
  if (location.hostname !== CASA) { alert('Abra a Central de vendedores do Mercado Livre (' + CASA + ') e clique de novo no favorito.'); return; }
  if (window.__sgML) return; window.__sgML = true;
  const espera = ms => new Promise(r => setTimeout(r, ms)), p2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  const agora = new Date(), linhas = [], falhas = [], quadros = new Set();

  const cx = document.createElement('div');
  cx.style.cssText = 'position:fixed;right:24px;bottom:24px;z-index:2147483647;background:#111;color:#fff;font:15px/1.45 sans-serif;padding:18px 20px;border-radius:12px;width:320px;box-shadow:0 8px 30px rgba(0,0,0,.35)';
  document.body.appendChild(cx);
  const diz = t => { cx.textContent = t; };

  const quadro = src => { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:-3000px;top:0;width:1200px;height:800px;border:0'; f.src = src; document.body.appendChild(f); quadros.add(f); return f; };
  const tira = f => { f.remove(); quadros.delete(f); };
  const ate = async (fn, ms) => { const fim = Date.now() + ms; while (Date.now() < fim) { try { const v = fn(); if (v) return v; } catch (e) {} await espera(300); } return null; };

  /* listas do pós-venda: [{venda, recl, txt}] */
  async function lista(filtro) {
    const out = []; let total = null;
    for (let pg = 1; pg <= 15; pg++) {
      const r = await fetch('/post-purchase/post-sales?' + filtro + '&page=' + pg); if (!r.ok) throw Error('A lista do pós-venda não abriu.');
      const h = await r.text(), d = new DOMParser().parseFromString(h, 'text/html');
      const links = {}; for (const m of h.replace(/\\u002F/gi, '/').replace(/\\\//g, '/').matchAll(/mensagens\/(\d+)\/mediacao\/(\d+)/g)) (links[m[1]] = links[m[1]] || []).push(m[2]);
      const geral = d.body.cloneNode(true); geral.querySelectorAll('script,style,template').forEach(e => e.remove());
      const t = geral.textContent.replace(/\s+/g, ' ');
      if (total === null) { const m = t.match(/(\d[\d.]*) vendas?(?![a-zç])/); total = m ? +m[1].replace(/\./g, '') : 0; if (!m && !/Reclamações e mediações/.test(t)) throw Error('A tela de pós-venda mudou ou você não está logada.'); }
      const partes = t.split(/#(?=2000\d{12})/).slice(1);
      partes.forEach(x => { const venda = x.slice(0, 16); out.push({ venda, recl: links[venda] ? [...new Set(links[venda])] : [], txt: x.slice(16) }); });
      if (!partes.length || pg * POR_PAG >= total) break;
    }
    out.total = total; return out;
  }

  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function dia(rot) {
    const d = new Date(agora); d.setHours(0, 0, 0, 0);
    if (/^hoje$/i.test(rot)) return d;
    if (/^ontem$/i.test(rot)) { d.setDate(d.getDate() - 1); return d; }
    const m = rot.match(/^(\d+) de ([a-zç]+)(?: de (\d{4}))?$/i); if (!m) return null;
    const x = new Date(m[3] ? +m[3] : d.getFullYear(), MES.indexOf(m[2].toLowerCase()), +m[1]); if (!m[3] && x > d) x.setFullYear(x.getFullYear() - 1); return x;
  }
  const comHora = (d, hm) => { const x = new Date(d); x.setHours(+hm.slice(0, 2), +hm.slice(3)); return x; };

  /* abre uma conversa JÁ LIDA e devolve [{q:data|null, hm, nos, assist}] */
  async function conversa(caminho) {
    const f = quadro('/vendas/novo/mensagens/' + caminho);
    try {
      const ok = await ate(() => f.contentDocument.querySelectorAll('.message .message-info').length, 25000);
      if (!ok) return null; await espera(900);
      let d = null; const r = [];
      f.contentDocument.querySelectorAll('.timeline *').forEach(e => {
        if (e.children.length) return; const t = e.textContent.trim();
        if (/^(hoje|ontem|\d+ de [a-zç]+( de \d{4})?)$/i.test(t) && !/scroll/.test(e.className)) { d = dia(t); return; }
        if (!/^\d\d:\d\d$/.test(t)) return; const m = e.closest('.message'); if (!m) return;
        const nos = !m.className.includes('counterpart');
        r.push({ q: d ? comHora(d, t) : null, hm: t, nos, assist: !nos && /^\s*(hoje|ontem|\d+ de [a-zç]+)?\s*(mensagem recebida\.?\s*)?assistente/i.test(m.textContent) });
      });
      return r;
    } finally { tira(f); }
  }
  async function fila(itens, faz, nome) { let n = 0; const q = [...itens]; await Promise.all(Array.from({ length: LADO }, async () => { while (q.length) { const i = q.shift(); try { await faz(i); } catch (e) { falhas.push(nome); } diz(`Lendo ${nome}: ${++n} de ${itens.length}…\nDeixe esta aba aberta na frente.`); } })); }
  const linha = (tipo, venda, recl, entrou, resp, sit) => linhas.push([tipo, venda, recl, entrou ? iso(entrou) : '', resp.map(iso).join('|'), sit]);

  async function perguntas() {
    diz('Lendo as perguntas…');
    const f = quadro('/perguntas/vendedor');
    try {
      const M = () => f.contentDocument.querySelector('main');
      const idades = () => M().innerText.match(/^há .+$/gm) || [];
      if (!await ate(() => /A responder/.test(M().innerText) && (idades().length || /não tem perguntas/.test(M().innerText)), 25000)) throw Error('A tela de perguntas não abriu.');
      const paginas = async () => { const tudo = []; for (let p = 0; p < 12; p++) { tudo.push(...idades()); const n = [...M().querySelectorAll('a,button')].find(e => /^(siguiente|seguinte)$/i.test(e.innerText.trim())); if (!n || n.closest('[class*=disabled]') || n.getAttribute('aria-disabled') === 'true') break; const antes = M().innerText; n.click(); if (!await ate(() => M().innerText !== antes && idades().length, 12000)) break; await espera(700); } return tudo; };
      const quando = t => { const m = t.match(/(\d+|um|uma) (minuto|hora|dia)/); if (!m) return new Date(agora); const n = +m[1] || 1; return new Date(agora - (m[2] === 'minuto' ? n * 6e4 : (n + .5) * (m[2] === 'hora' ? 36e5 : 864e5))); };
      const escolhe = async nome => {
        const abre = [...M().querySelectorAll('.andes-dropdown__display-values')].find(b => /^(A responder|Todas as perguntas|Respondidas)$/.test(b.textContent.trim())); if (!abre) throw Error('O filtro de perguntas mudou.');
        abre.click();
        const op = await ate(() => [...f.contentDocument.querySelectorAll('[role=option],li')].find(o => o.textContent.trim() === nome && o.getClientRects().length), 6000); if (!op) throw Error('O filtro de perguntas mudou.');
        op.click(); await espera(1500); if (!await ate(() => idades().length, 15000)) throw Error('As perguntas não carregaram.'); await espera(1000);
      };
      await espera(1500); (await paginas()).forEach(t => linha('pergunta', '', '', quando(t), [], 'pendente'));
      await escolhe('Respondidas');
      (await paginas()).forEach(t => linha('pergunta', '', '', quando(t), [], 'respondida'));
    } finally { tira(f); }
  }

  async function mensagens() {
    diz('Lendo as mensagens…');
    const M = 'main.filter=messages&temporal.filter=read';
    const lidas = await lista(M), recentes = await lista(M + '&filter.date=2d'), novas = await lista('main.filter=messages');
    const jaLida = new Set(lidas.map(x => x.venda));
    // não lidas: conta sem abrir
    novas.filter(x => !jaLida.has(x.venda) && /Mensagem recebida/.test(x.txt)).forEach(x => linha('mensagem', x.venda, '', null, [], 'nao_lida'));
    const abrir = [...new Set([...recentes, ...lidas.filter(x => /Mensagem recebida/.test(x.txt))].map(x => x.venda))];
    await fila(abrir, async v => {
      const c = await conversa(v); if (!c || !c.length) { falhas.push('mensagem ' + v); return; }
      // o assistente do Mercado Livre confirma cada resposta nossa em até 2 minutos: isso não é o cliente voltando a escrever
      const uteis = c.filter((m, i) => !(m.assist && i && m.q && c.slice(0, i).some(a => a.nos && a.q && m.q - a.q >= 0 && m.q - a.q <= 12e4)));
      // contato novo = primeira mensagem do cliente, ou a que chega depois de 8 dias de silêncio
      let entrou = null; c.forEach((m, i) => { if (!m.nos && m.q && (!entrou || (c[i - 1].q && m.q - c[i - 1].q >= 8 * 864e5))) entrou = m.q; });
      linha('mensagem', v, '', entrou, c.filter(m => m.nos && m.q).map(m => m.q), uteis[uteis.length - 1].nos ? 'respondida' : 'pendente');
    }, 'mensagens');
  }

  async function reclamacoes() {
    diz('Lendo as reclamações…');
    const R = 'main.filter=problems-to-manage&temporal.filter=';
    const pend = await lista(R + 'next-for-attend'), at = await lista(R + 'attended&filter.date=2d'), jobs = [], ids = new Set();
    const poe = (l, sit) => l.forEach(x => x.recl.forEach(r => { if (!ids.has(r)) { ids.add(r); jobs.push({ v: x.venda, r, ml: /Mediação finalizada/i.test(x.txt.slice(0, 700)), sit: sit || (/encerrad|finalizad|entregue/i.test(x.txt.slice(0, 700)) ? 'encerrada' : 'respondida') }); } }));
    poe(pend.filter(x => /Atender/.test(x.txt)), 'pendente'); poe(at);
    // pendente sem link de conversa ainda conta como pendente; as outras sem link não mostram horário na tela
    const vistas = new Set(jobs.map(j => j.v));
    [[pend.filter(x => /Atender/.test(x.txt)), 'pendente'], [at, 'sem_horario']].forEach(([l, sit]) => l.forEach(x => { if (!vistas.has(x.venda)) { vistas.add(x.venda); linha('reclamacao', x.venda, '', null, [], sit); } }));
    const lidos = [];
    await fila(jobs, async j => { const c = await conversa(j.v + '/mediacao/' + j.r); if (!c || !c.length) { if (j.ml) linha('reclamacao', j.v, j.r, null, [], 'assistente'); else falhas.push('reclamação ' + j.r); return; } lidos.push({ ...j, c }); }, 'reclamações');
    // às vezes a tela não mostra o dia das primeiras mensagens; o número da reclamação é crescente, então o dia sai das vizinhas
    lidos.sort((a, b) => a.r - b.r);
    const certo = lidos.filter(x => x.c[0].q).map(x => ({ r: +x.r, t: +x.c[0].q }));
    lidos.forEach(x => {
      if (x.c[0].q) return;
      const antes = Math.max(0, ...certo.filter(k => k.r < +x.r).map(k => k.t)), depois = Math.min(+agora, ...certo.filter(k => k.r > +x.r).map(k => k.t));
      const folga = 20 * 6e4; let q = null;
      for (let n = 0; n < 40 && !q; n++) { const d = comHora(agora, x.c[0].hm); d.setDate(d.getDate() - n); d.setSeconds(0, 0); if (+d <= depois + folga && +d >= antes - folga) q = d; if (+d < antes - folga) break; }
      if (!q) return; const base = new Date(q); let ant = x.c[0].hm;
      for (const m of x.c) { if (m.q) break; if (m.hm < ant) break; m.q = comHora(base, m.hm); ant = m.hm; }
    });
    lidos.forEach(x => { const nossas = x.c.filter(m => m.nos); linha('reclamacao', x.v, x.r, x.c[0].q, nossas.filter(m => m.q).map(m => m.q), x.sit === 'pendente' ? 'pendente' : nossas.length ? x.sit : 'assistente'); if (!x.c[0].q) falhas.push('data da reclamação ' + x.r); });
  }

  try {
    await perguntas(); await mensagens(); await reclamacoes();
    const csv = '\ufeff' + [['tipo', 'venda', 'reclamacao', 'entrou', 'respostas', 'situacao', 'gerado_em', 'falhas'], ...linhas.map(l => [...l, iso(agora), falhas.length])].map(l => l.join(';')).join('\r\n');
    window.__sgMLcsv = csv; window.__sgMLfalhas = falhas;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `mercado-livre-${p2(agora.getDate())}-${p2(agora.getMonth() + 1)}.csv`; document.body.appendChild(a); a.click(); a.remove();
    diz(`Pronto! O arquivo ${a.download} foi baixado. Solte no Relatório Diário.` + (falhas.length ? ` Atenção: ${falhas.length} item(ns) não puderam ser lidos.` : ''));
    setTimeout(() => cx.remove(), 15000);
  } catch (e) { window.__sgMLerro = String(e && e.message || e); diz('Não consegui terminar: ' + window.__sgMLerro + ' Nenhum arquivo foi baixado. Digite os números à mão hoje.'); setTimeout(() => cx.remove(), 30000); }
  finally { quadros.forEach(f => f.remove()); window.__sgML = false; }
})();
