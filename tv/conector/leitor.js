const num = t => { const s = (t || '').trim(); return /^\d[\d.]*$/.test(s) ? Number(s.replace(/\./g, '')) : null; };

// Cartões do topo do Relatório diário (só o time, sem o que a IA concluiu sozinha).
function lerGeral(doc) {
  const card = b => {
    const a = [...doc.querySelectorAll('a[href*="/relatorios/diario/detalhe"]')]
      .find(x => new URL(x.getAttribute('href'), 'https://x').searchParams.get('b') === b);
    const m = a && a.textContent.trim().match(/^\+?\s*(\d[\d.]*)/);
    return m ? num(m[1]) : null;
  };
  const g = { criados: card('criados'), time: card('resolvidos-equipe'), regua: card('regua') ?? 0, atendidos: card('atendidos'),
    semResolver: card('atendidos-sem-resolver') ?? 0, abertos: card('backlog'), aguardando: card('backlog-time') ?? 0 };
  if ([g.criados, g.time, g.atendidos, g.abertos].includes(null)) throw new Error('layout');
  return g;
}

function lerAgentes(doc) {
  for (const t of doc.querySelectorAll('table')) {
    const h = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim());
    const [a, r, at, re] = ['Agente', 'Resolvidos', 'Atendidos', 'Reabertura'].map(n => h.indexOf(n));
    if ([a, r, at, re].includes(-1)) continue;
    return [...t.querySelectorAll('tbody tr')].map(tr => ({
      nome: tr.cells[a]?.textContent.trim() || '', resolvidos: num(tr.cells[r]?.textContent),
      atendidos: num(tr.cells[at]?.textContent), reabertura: tr.cells[re]?.textContent.trim() || '—'
    })).filter(x => x.nome && !/sem dono/i.test(x.nome) && x.resolvidos != null && x.atendidos != null && x.resolvidos + x.atendidos > 0)
      .sort((x, y) => y.resolvidos - x.resolvidos || y.atendidos - x.atendidos).slice(0, 5);
  }
  // Sem tabela só é normal quando o dia ainda não tem movimento.
  return null;
}

const ler = html => new DOMParser().parseFromString(html, 'text/html');

// Só os números do painel chegam à página; o resto do relatório fica aqui.
addEventListener('message', async e => {
  if (e.source !== window || e.origin !== location.origin || e.data?.sgtv !== 'pedir') return;
  const id = e.data.id, responder = m => postMessage({ ...m, id }, location.origin);
  try {
    if (!chrome.runtime?.id) throw new Error('conector');
    responder({ sgtv: 'recebido' });
    const r = await chrome.runtime.sendMessage('buscar');
    if (!r || r.erro) throw new Error(r?.erro || 'rede');
    const geral = lerGeral(ler(r.geral)), top = lerAgentes(ler(r.agentes));
    if (!top && geral.time > 0) throw new Error('layout');
    responder({ sgtv: 'dados', dados: { ...geral, top: top || [] } });
  } catch (x) {
    responder({ sgtv: 'dados', erro: ['conector', 'login', 'layout'].includes(x.message) ? x.message : 'rede' });
  }
});
