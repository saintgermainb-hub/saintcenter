// Aberto pelo favorito "Painel TV" dentro do AvantDesk: mostra o painel por cima da página e entrega os números a ele.
(() => {
const DESK = 'https://saintgermain.desk.avantt.ia.br', SC = 'https://saintgermainb-hub.github.io';
if (location.origin !== DESK || document.getElementById('painel-tv')) return;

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
    const [a, r, at] = ['Agente', 'Resolvidos', 'Atendidos'].map(n => h.indexOf(n));
    if ([a, r, at].includes(-1)) continue;
    return [...t.querySelectorAll('tbody tr')].map(tr => ({
      nome: tr.cells[a]?.textContent.trim() || '', resolvidos: num(tr.cells[r]?.textContent),
      atendidos: num(tr.cells[at]?.textContent)
    })).filter(x => x.nome && !/sem dono/i.test(x.nome) && x.resolvidos != null && x.atendidos != null && x.resolvidos + x.atendidos > 0)
      .sort((x, y) => y.resolvidos - x.resolvidos || y.atendidos - x.atendidos).slice(0, 5);
  }
  // Sem tabela só é normal quando o dia ainda não tem movimento.
  return null;
}

async function baixar(caminho) {
  const r = await fetch(caminho, { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(40000) });
  if (r.status === 401 || r.status === 403) throw new Error('login');
  if (!r.ok) throw new Error('rede');
  if (new URL(r.url).pathname !== caminho.split('?')[0]) throw new Error('login');
  return r.text();
}
const pagina = async caminho => new DOMParser().parseFromString(await baixar(caminho), 'text/html');

function lerCsv(s) {
  const linhas = []; let l = [], c = '', aspas = false;
  for (let i = 0; i < s.length; i++) {
    const x = s[i];
    if (aspas) { if (x !== '"') c += x; else if (s[i + 1] === '"') { c += '"'; i++; } else aspas = false; }
    else if (x === '"') aspas = true;
    else if (x === ';') { l.push(c); c = ''; }
    else if (x === '\n') { l.push(c.replace(/\r$/, '')); linhas.push(l); l = []; c = ''; }
    else c += x;
  }
  if (c || l.length) { l.push(c); linhas.push(l); }
  return linhas;
}

// Tickets com status Pendente (aguardando resposta do cliente) agora, por responsável.
// Se esta leitura falhar, a coluna mostra "–" e o resto do painel segue normal.
async function lerPendentes() {
  try {
    const dia = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
    const [h, ...linhas] = lerCsv(await baixar('/api/relatorios/diario?date=' + dia));
    const [st, dono, aberto] = ['status', 'atribuido', 'conta_sem_resolucao'].map(n => h.indexOf(n));
    if ([st, dono, aberto].includes(-1)) return null;
    const m = new Map();
    for (const l of linhas) if (l[st] === 'pendente' && l[aberto] === 'sim') m.set(l[dono].trim(), (m.get(l[dono].trim()) || 0) + 1);
    return m;
  } catch (_) { return null; }
}

const f = document.createElement('iframe');
f.id = 'painel-tv'; f.title = 'Painel TV'; f.allow = 'fullscreen; screen-wake-lock';
f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#000';

addEventListener('message', async e => {
  if (e.source !== f.contentWindow || e.origin !== SC || e.data?.sgtv !== 'pedir') return;
  const id = e.data.id, responder = m => f.contentWindow?.postMessage({ ...m, id }, SC);
  responder({ sgtv: 'recebido' });
  try {
    const [g, a, pend] = await Promise.all([pagina('/relatorios/diario'), pagina('/relatorios/individual?p=hoje'), lerPendentes()]);
    const geral = lerGeral(g), top = lerAgentes(a);
    if (!top && geral.time > 0) throw new Error('layout');
    responder({ sgtv: 'dados', dados: { ...geral, top: (top || []).map(p => ({ ...p, pendentes: pend ? pend.get(p.nome) || 0 : null })) } });
  } catch (x) {
    responder({ sgtv: 'dados', erro: ['login', 'layout'].includes(x.message) ? x.message : 'rede' });
  }
});

f.src = SC + '/saintcenter/tv/?v=' + Date.now();
document.documentElement.appendChild(f);
})();
