/* Agenda Coordenação · Lixeira e cópias de segurança
1) Tudo o que sai da agenda (tarefa, reunião, projeto, ponto de 1:1, incidente, acesso do cofre…) vai para DB.lixeira e pode ser recuperado. Nada é apagado de vez.
2) Uma vez por dia, uma cópia inteira da agenda é guardada no servidor (mesmo lugar dos anexos) e nunca é apagada.
Precisa ser carregado depois dos módulos e antes do sync.js. */
(function(){
if(typeof LIBERADO === 'undefined' || !LIBERADO) return;

/* ---------- onde moram os registros ---------- */
const arr = k => ({ ler:d => Array.isArray(d[k]) ? d[k].filter(x => x && x.id).map(x => [x.id, x]) : [],
  por:(d, id, x) => { if(!Array.isArray(d[k])) d[k] = []; const i = d[k].findIndex(y => y && y.id === id); if(i >= 0) d[k][i] = x; else d[k].push(x); } });
const sub = (p, k) => ({ ler:d => d[p] && Array.isArray(d[p][k]) ? d[p][k].filter(x => x && x.id).map(x => [x.id, x]) : [],
  por:(d, id, x) => { if(!d[p]) d[p] = {}; arr(k).por(d[p], id, x); } });
const obj = (p, k) => ({ ler:d => d[p] && d[p][k] && typeof d[p][k] === 'object' ? Object.entries(d[p][k]).filter(e => e[1]) : [],
  por:(d, id, x) => { if(!d[p]) d[p] = {}; if(!d[p][k]) d[p][k] = {}; d[p][k][id] = x; } });
const COLS = {
  itens:Object.assign(arr('itens'), { nome:'Agenda' }), entradas:Object.assign(arr('entradas'), { nome:'Caixa de entrada' }),
  projetos:Object.assign(arr('projetos'), { nome:'Projeto' }), marcos:Object.assign(arr('marcos'), { nome:'Registro de projeto' }),
  datas:Object.assign(arr('datas'), { nome:'Data' }), time:Object.assign(arr('time'), { nome:'Colaborador' }),
  pontos:Object.assign(sub('pauta11', 'pontos'), { nome:'Pauta 1:1' }), colabs:Object.assign(sub('pauta11', 'colabs'), { nome:'Pasta 1:1' }),
  incidentes:Object.assign(sub('incidentes', 'lista'), { nome:'Incidente' }),
  obrigacoes:Object.assign(arr('obrigacoes'), { nome:'Obrigação do dia' }), conferencias:Object.assign(arr('conferencias'), { nome:'Conferência' }), fechamentos:Object.assign(arr('fechamentos'), { nome:'Dia finalizado' }),
  desenv:Object.assign(arr('desenv'), { nome:'Desenvolvimento · ficha' }), desenvAcoes:Object.assign(arr('desenvAcoes'), { nome:'Desenvolvimento · ação' }), desenvNotas:Object.assign(arr('desenvNotas'), { nome:'Desenvolvimento · registro' }),
  cofre:Object.assign(arr('cofre'), { nome:'Cofre' }), cofre11:Object.assign(arr('cofre11'), { nome:'Meu 1:1' }),
  empresas:Object.assign(obj('radar', 'empresas'), { nome:'Radar · empresa' }), snapshots:Object.assign(obj('radar', 'snapshots'), { nome:'Radar · notas' }), jornada:Object.assign(obj('radar', 'jornada'), { nome:'Radar · jornada' })
};
const TIPO = { tarefa:'Tarefa', reuniao:'Reunião', compromisso:'Compromisso', objetivo:'Objetivo', plano:'Plano de ação' };
const copia = o => JSON.parse(JSON.stringify(o));
const corta = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
const nomeCol = (c, x) => c === 'itens' ? (TIPO[x.tipo] || 'Agenda') : (COLS[c] || {}).nome || c;
const titulo = (c, x) => c === 'cofre' ? 'Acesso protegido pela senha mestra' : c === 'cofre11' ? 'Anotação protegida pela senha mestra'
  : c === 'pontos' ? (x.nome ? x.nome + ' · ' : '') + corta(x.texto, 120) : corta(x.titulo || x.nome || x.texto || x.oque || x.resumo || 'Sem título', 140);
const quando = s => s ? new Date(s).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '';
const lixo = () => { if(!Array.isArray(DB.lixeira)) DB.lixeira = []; return DB.lixeira; };

/* ---------- toda gravação passa por aqui: o que sumiu desde a última vai para a lixeira ---------- */
function foto(){
  const f = { v:{} };
  Object.keys(COLS).forEach(c => { f.v[c] = new Map(COLS[c].ler(DB)); });
  f.lig = DB.itens.map(i => [i.id, i.projetoId || '', i.paiId || '']);
  return f;
}
let FOTO = foto();
function recolher(){
  const agora = foto(), l = lixo();
  Object.keys(COLS).forEach(c => {
    FOTO.v[c].forEach((x, id) => {
      if(agora.v[c].has(id)) return;
      const lid = c + ':' + id; if(l.some(y => y.id === lid)) return;
      const e = { id:lid, col:c, rid:id, em:new Date().toISOString(), dado:copia(x) };
      if(c === 'itens' || c === 'projetos'){ const k = c === 'projetos' ? 1 : 2, lg = FOTO.lig.filter(y => y[k] === id).map(y => y[0]); if(lg.length) e.ligados = lg; }
      l.push(e);
    });
  });
  // voltou a existir (desfazer, restaurar): sai da lixeira
  if(l.some(y => !y.versao && agora.v[y.col] && agora.v[y.col].has(y.rid))) DB.lixeira = l.filter(y => y.versao || !agora.v[y.col] || !agora.v[y.col].has(y.rid));
  FOTO = agora;
}
const salvarAnt = salvar;
salvar = function(){ try{ recolher(); }catch(e){ console.error(e); } return salvarAnt.apply(this, arguments); };

function guardarVersao(c, id){   // antes de trocar um registro por uma versão antiga, a atual fica guardada
  const at = COLS[c].ler(DB).find(e => e[0] === id); if(!at) return;
  const em = new Date().toISOString(); lixo().push({ id:c + ':' + id + ':' + em, col:c, rid:id, em, dado:copia(at[1]), versao:true });
}
function devolver(c, id, dado, ligados){
  COLS[c].por(DB, id, copia(dado));
  (ligados || []).forEach(i => { const it = DB.itens.find(y => y.id === i); if(!it) return; if(c === 'projetos' && !it.projetoId) it.projetoId = id; if(c === 'itens' && !it.paiId) it.paiId = id; });
}
function recuperar(lid){
  const e = lixo().find(y => y.id === lid); if(!e || !COLS[e.col]) return;
  if(e.versao) guardarVersao(e.col, e.rid);
  devolver(e.col, e.rid, e.dado, e.ligados);
  if(e.col === 'projetos') lixo().filter(y => y.col === 'marcos' && y.dado.projetoId === e.rid).forEach(y => devolver('marcos', y.rid, y.dado));
  if(e.col === 'desenv') lixo().filter(y => (y.col === 'desenvAcoes' || y.col === 'desenvNotas') && y.dado.pid === e.rid && y.em >= e.em.slice(0, 19)).forEach(y => devolver(y.col, y.rid, y.dado));
  DB.lixeira = lixo().filter(y => y.id !== lid);
  salvar(); render(); toast('Recuperado. Já voltou para o lugar de antes.');
}

/* ---------- cópia diária no servidor ---------- */
const p2 = n => String(n).padStart(2, '0');
const hojeISO = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const paraB64 = t => { const u = new TextEncoder().encode(t); let s = ''; for(let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
const deB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)));
const copias = () => { if(!Array.isArray(DB.copias)) DB.copias = []; return DB.copias; };
const contar = d => Object.keys(COLS).reduce((n, c) => n + COLS[c].ler(d).length, 0);
let COPIANDO = false, ERRO = '';
async function copiar(manual){
  if(COPIANDO || !window.SG_nuvem || !SG_nuvem.ativo()) return false;
  if(!manual && copias().some(x => x.dia === hojeISO())) return false;
  COPIANDO = true; ERRO = '';
  try{
    const em = new Date(), id = 'c' + uid();   // o servidor só aceita letras e números no id
    const txt = JSON.stringify(DB), n = contar(DB);
    await SG_nuvem.call('agendaAnexoSalvar', id, 'copia-agenda-' + hojeISO() + '-' + id + '.json', 'application/json', paraB64(txt));
    const r = await SG_nuvem.call('agendaAnexoLer', id);                     // confere: só vale se voltar igual
    if(!r || !r.b64 || deB64(r.b64) !== txt) throw new Error('a cópia não conferiu');
    copias().push({ id, dia:hojeISO(), em:em.toISOString(), n }); salvar();
    if(manual) toast('Cópia de segurança guardada.');
    return true;
  }catch(e){ ERRO = String(e && e.message || e); console.error('cópia da agenda', e); if(manual) toast('Não consegui guardar a cópia agora.'); return false; }
  finally{ COPIANDO = false; if(!sec.hidden) desenhar(); }
}
let ultimaTent = 0;
window.addEventListener('sg-agenda-sync', ev => { if(ev.detail && ev.detail.cls === 'ok' && Date.now() - ultimaTent > 600000){ ultimaTent = Date.now(); setTimeout(() => copiar(false), 3000); } });

/* ---------- aba ---------- */
const css = document.createElement('style');
css.textContent = `
.lx-abas{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:14px 0}
.lx-abas input{flex:1 1 200px;width:auto;border-radius:999px}
.lx-l{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border:1px solid #f4dcea;border-radius:14px;padding:12px 16px;background:#fff;margin-bottom:8px}
.lx-l>div:first-child{flex:1 1 260px;min-width:0}
.lx-l h4{margin:4px 0 2px;font-size:15px;font-weight:400;line-height:1.4;word-break:break-word}
.lx-l small{font-size:11px;color:var(--g2)}
.lx-l details{margin-top:4px;font-size:12px;color:var(--g1)}
.lx-l details p{white-space:pre-wrap;word-break:break-word;margin:6px 0 0}
.lx-b{display:flex;gap:6px;flex-wrap:wrap}`;
document.head.appendChild(css);
const nav = document.querySelector('nav.abas');
const bAba = document.createElement('button');
bAba.setAttribute('role', 'tab'); bAba.dataset.aba = 'lixeira'; bAba.setAttribute('aria-selected', 'false'); bAba.textContent = 'Lixeira e cópias';
if(nav) nav.appendChild(bAba);
const sec = document.createElement('section'); sec.id = 'aba-lixeira'; sec.hidden = true;
(document.getElementById('aba-cofre') || document.getElementById('aba-incidentes') || document.getElementById('aba-objetivos')).after(sec);
const irAbaAnt = irAba;
irAba = function(a){ irAbaAnt(a); sec.hidden = a !== 'lixeira'; if(a === 'lixeira') desenhar(); };
bAba.onclick = () => irAba('lixeira');

let VER = 'lixo', BUSCA = '', ABERTA = null, LENDO = '';
const ROT = { oque:'O que aconteceu', porque:'Por que sobrecarregou', acoes:'O que foi feito', texto:'Texto', notas:'Anotações', data:'Data', hora:'Hora', pessoa:'Pessoa', descricao:'Descrição', resumo:'Resumo', hoje:'Onde está hoje', alvo:'Onde precisa chegar', fortes:'Pontos fortes', melhorar:'O que desenvolver', como:'Como vai desenvolver', prazo:'Prazo', link:'Link' };
const detalhe = (c, x) => { if(c === 'cofre' || c === 'cofre11') return ''; const t = Object.keys(ROT).filter(k => typeof x[k] === 'string' && x[k].trim()).map(k => ROT[k] + ': ' + x[k]).join('\n'); return t ? `<details><summary>Ver conteúdo</summary><p>${esc(t)}</p></details>` : ''; };
const linha = (c, x, info, botao) => `<div class="lx-l"><div><span class="inc-tag">${esc(nomeCol(c, x))}</span><h4>${esc(titulo(c, x))}</h4><small>${esc(info)}</small>${detalhe(c, x)}</div><div class="lx-b">${botao}</div></div>`;

function htmlLixo(){
  const q = norm(BUSCA);
  const l = lixo().filter(e => COLS[e.col] && (!q || norm(nomeCol(e.col, e.dado) + ' ' + titulo(e.col, e.dado) + ' ' + detalhe(e.col, e.dado)).includes(q))).sort((a, b) => b.em.localeCompare(a.em));
  return l.map(e => linha(e.col, e.dado, (e.versao ? 'Versão anterior, trocada em ' : 'Saiu da agenda em ') + quando(e.em), `<button class="btn min" data-lx-rec="${esc(e.id)}">Recuperar</button>`)).join('')
    || `<div class="vazio">${lixo().length ? 'Nada encontrado com essa busca.' : 'A lixeira está vazia. Tudo o que for excluído a partir de agora fica guardado aqui.'}</div>`;
}
function diferencas(){
  const out = { falta:[], mudou:[] };
  Object.keys(COLS).forEach(c => {
    if((c === 'cofre' || c === 'cofre11') && JSON.stringify(ABERTA.dados.cofreChave) !== JSON.stringify(DB.cofreChave)) return; // senha mestra mudou: a versão antiga não abriria
    const at = new Map(COLS[c].ler(DB));
    COLS[c].ler(ABERTA.dados).forEach(([id, x]) => { if(!at.has(id)) out.falta.push([c, id, x]); else if(JSON.stringify(at.get(id)) !== JSON.stringify(x)) out.mudou.push([c, id, x]); });
  });
  return out;
}
function htmlCopias(){
  if(ABERTA){
    const d = diferencas(), bt = (e, t) => `<button class="btn min" data-lx-dev="${esc(e[0] + '|' + e[1])}">${t}</button>`;
    return `<div class="lx-b" style="margin-bottom:12px"><button class="btn ghost min" data-lx="fechar">Voltar para as cópias</button>${d.falta.length ? '<button class="btn min" data-lx="tudo">Recuperar tudo o que falta</button>' : ''}</div>
<div class="mut" style="font-size:12px">Cópia de ${esc(quando(ABERTA.em))}. Recuperar não apaga nada do que existe hoje.</div>
<div class="inc-mes">Estava na cópia e não está mais na agenda · ${d.falta.length}</div>${d.falta.map(e => linha(e[0], e[2], 'Na cópia', bt(e, 'Recuperar'))).join('') || '<div class="vazio">Não falta nada.</div>'}
<div class="inc-mes">Mudou depois da cópia · ${d.mudou.length}</div>${d.mudou.map(e => linha(e[0], e[2], 'Versão da cópia', bt(e, 'Voltar a esta versão'))).join('') || '<div class="vazio">Nada mudou.</div>'}`;
  }
  const l = copias().slice().sort((a, b) => b.em.localeCompare(a.em));
  return `<div class="lx-b" style="margin-bottom:12px"><button class="btn min" data-lx="copiar" ${COPIANDO ? 'disabled' : ''}>${COPIANDO ? 'Guardando…' : 'Guardar uma cópia agora'}</button></div>
${ERRO ? `<div class="vazio">A última tentativa de cópia falhou (${esc(ERRO)}). A agenda tenta de novo sozinha.</div>` : ''}
${l.map(x => `<div class="lx-l"><div><h4>${esc(quando(x.em))}</h4><small>${x.n} registros</small></div><div class="lx-b"><button class="btn min" data-lx-abrir="${esc(x.id)}">${LENDO === x.id ? 'Abrindo…' : 'Abrir e recuperar'}</button><button class="btn ghost min" data-lx-baixar="${esc(x.id)}">Baixar</button></div></div>`).join('') || '<div class="vazio">A primeira cópia é feita sozinha, logo depois de sincronizar.</div>'}`;
}
function desenhar(){
  sec.innerHTML = `<div class="card"><div class="inc-cab"><div><span class="k">Segurança dos dados</span><h2>Lixeira e cópias</h2>
<div class="mut" style="font-size:12px">O que você exclui fica na lixeira, sem prazo para sumir. Todo dia em que a agenda é aberta, uma cópia inteira vai para o servidor.</div></div></div>
<div class="lx-abas"><button class="pill" data-lx-ver="lixo" aria-pressed="${VER === 'lixo'}">Lixeira · ${lixo().length}</button><button class="pill" data-lx-ver="copias" aria-pressed="${VER === 'copias'}">Cópias · ${copias().length}</button>
${VER === 'lixo' ? `<input type="search" id="lxBusca" placeholder="Buscar na lixeira…" value="${esc(BUSCA)}">` : ''}</div>
<div id="lxCorpo">${VER === 'lixo' ? htmlLixo() : htmlCopias()}</div></div>`;
}
async function lerCopia(id){ const r = await SG_nuvem.call('agendaAnexoLer', id); if(!r || !r.b64) throw new Error('não encontrada'); return deB64(r.b64); }
sec.addEventListener('input', e => { if(e.target.id === 'lxBusca'){ BUSCA = e.target.value; $('lxCorpo').innerHTML = htmlLixo(); } });
sec.addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return; const d = b.dataset;
  if(d.lxVer){ VER = d.lxVer; ABERTA = null; desenhar(); return; }
  if(d.lxRec){ recuperar(d.lxRec); desenhar(); return; }
  if(d.lx === 'fechar'){ ABERTA = null; desenhar(); return; }
  if(d.lx === 'copiar'){ const p = copiar(true); desenhar(); await p; desenhar(); return; }
  if(d.lx === 'tudo'){ const f = diferencas().falta; f.forEach(x => devolver(x[0], x[1], x[2])); salvar(); render(); desenhar(); toast(f.length + ' registros recuperados.'); return; }
  if(d.lxDev){ const i = d.lxDev.indexOf('|'), c = d.lxDev.slice(0, i), id = d.lxDev.slice(i + 1), x = new Map(COLS[c].ler(ABERTA.dados)).get(id); if(!x) return; guardarVersao(c, id); devolver(c, id, x); salvar(); render(); desenhar(); toast('Recuperado.'); return; }
  if(d.lxAbrir || d.lxBaixar){
    const id = d.lxAbrir || d.lxBaixar;
    try{
      if(d.lxAbrir){ LENDO = id; desenhar(); }
      const t = await lerCopia(id);
      if(d.lxAbrir) ABERTA = { em:(copias().find(x => x.id === id) || {}).em, dados:JSON.parse(t) };
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type:'application/json' })); a.download = 'copia-agenda-' + ((copias().find(x => x.id === id) || {}).dia || '') + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    }catch(_){ toast('Não consegui abrir essa cópia agora.'); }
    LENDO = ''; desenhar();
  }
});
const renderAnt = render;
render = function(){ renderAnt.apply(this, arguments); try{ if(ABA === 'lixeira' && !(document.activeElement && document.activeElement.id === 'lxBusca')) desenhar(); }catch(err){ console.error(err); } };
window.SG_lixeira = { recuperar, copiar:() => copiar(true), lista:() => lixo().slice() };
})();
