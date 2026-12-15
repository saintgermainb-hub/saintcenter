const num = t => { const s = (t || '').trim(); return /^\d[\d.]*$/.test(s) ? Number(s.replace(/\./g, '')) : null; };

function lerGeral(doc) {
  const card = k => {
    const a = doc.querySelector(`a[href$="visao-geral/tickets?k=${k}"]`);
    const n = a && num(a.children[1]?.textContent);
    if (n == null) throw new Error('layout');
    return n;
  };
  return { entraram: card('novos'), saidas: card('resolvidos'), time: card('por_pessoa'), abertos: card('abertos') };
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
