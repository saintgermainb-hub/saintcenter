/* Agenda Coordenação · Obrigações do dia
A mesma lista volta todos os dias. Em cada obrigação: "Conferido sem erro" ou "Com erro" (aí abre a caixa para o exemplo e os prints).
No fim, o dia é finalizado como "conferido" (tudo respondido) ou "sem conferência" (fica registrado o que faltou).
DB.obrigacoes = a lista fixa · DB.conferencias = uma linha por obrigação e por dia · DB.fechamentos = uma linha por dia finalizado.
São listas com id, então sincronizam item a item. Precisa ser carregado antes de lixeira.js e sync.js. */
(function(){
if(typeof LIBERADO === 'undefined' || !LIBERADO) return;

const arr = k => { if(!Array.isArray(DB[k])) DB[k] = []; return DB[k]; };
const obrs = () => arr('obrigacoes'), confs = () => arr('conferencias'), fechs = () => arr('fechamentos');
const hoje = () => iso(hojeD());
const dataLonga = s => { const t = deIso(s).toLocaleDateString('pt-BR', { weekday:'long', day:'2-digit', month:'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
const hora = s => s ? new Date(s).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : '';

const conf = (dia, ob) => confs().find(c => c.id === dia + '-' + ob);
const fech = dia => { const f = fechs().find(x => x.id === dia); return f && f.tipo ? f : null; };
/* o que valia naquele dia: criada até o dia, mais o que já tem registro (mesmo que tenha saído da lista depois) */
function doDia(dia){
  const l = obrs().filter(o => (o.desde || '') <= dia || conf(dia, o.id)).map(o => ({ id:o.id, nome:o.nome }));
  confs().forEach(c => { if(c.dia === dia && c.r && !l.some(o => o.id === c.ob)) l.push({ id:c.ob, nome:c.nome }); });
  const f = fech(dia);
  return f ? l.filter(o => (f.obs || []).includes(o.id)) : l;
}
function resumo(dia){
  const l = doDia(dia), r = { total:l.length, ok:0, erro:0, falta:[], semExemplo:[] };
  l.forEach(o => { const c = conf(dia, o.id);
    if(c && c.r === 'ok') r.ok++;
    else if(c && c.r === 'erro'){ r.erro++; if(!(c.exemplo || '').trim() && !(c.anexos || []).length) r.semExemplo.push(o.nome); }
    else r.falta.push(o.nome); });
  return r;
}
function gravar(dia, ob, muda){
  let c = conf(dia, ob);
  if(!c){ c = { id:dia + '-' + ob, dia, ob, r:'', exemplo:'', anexos:[] }; confs().push(c); }
  const o = obrs().find(x => x.id === ob); if(o) c.nome = o.nome;
  Object.assign(c, muda, { em:new Date().toISOString() }); salvar(); return c;
}

/* ---------- aparência ---------- */
const css = document.createElement('style');
css.textContent = `
.ob-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:14px}
.ob-cab h2{font-size:24px!important;margin:4px 0 2px!important}
.ob-dia{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.ob-dia input{width:auto;padding:7px 10px}
.ob-it{border:1px solid #f4dcea;border-left:4px solid #d9c9cf;border-radius:14px;padding:14px 16px;background:#fff;margin-bottom:10px;color:#2a2024}
.ob-it.ok{border-left-color:#4f7a55}.ob-it.erro{border-left-color:#a3203a}
.ob-l{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.ob-l h4{margin:0;font-size:16px;font-weight:400;line-height:1.4;flex:1 1 240px;min-width:0;word-break:break-word}
.ob-b{display:flex;gap:6px;flex-wrap:wrap}
.ob-r{font:inherit;font-size:12px;line-height:1.2;padding:9px 14px;border-radius:999px;border:1px solid #cdb9c1;background:#fff;color:#3a2a30;cursor:pointer}
.ob-r[aria-pressed="true"].ok{background:#3f6b46;border-color:#3f6b46;color:#fff}
.ob-r[aria-pressed="true"].erro{background:#a3203a;border-color:#a3203a;color:#fff}
.ob-r:disabled{cursor:default}.ob-r:disabled:not([aria-pressed="true"]){opacity:.45}
.ob-ex{margin-top:12px}.ob-ex textarea,.ob-novo textarea{border:1px solid #cdb9c1!important}.ob-ex textarea{width:100%}
.ob-anx{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;align-items:center}
.ob-anx .f{display:inline-flex;align-items:center;gap:4px;border:1px solid #f4dcea;border-radius:999px;background:#faf7fb;padding:5px 10px;font-size:12px}
.ob-anx .f button{font:inherit;background:none;border:0;color:#6b3246;cursor:pointer;padding:2px 4px;word-break:break-all}
.ob-fim{border-radius:14px;padding:14px 16px;margin-top:16px;border:1px solid #f4dcea;background:#fff;color:#2a2024;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.ob-fim p{margin:0;font-size:14px;line-height:1.5;flex:1 1 260px}
.ob-fim.conferido{border-left:4px solid #4f7a55}.ob-fim.sem{border-left:4px solid #b4541f}
.ob-tit{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--g2);margin:26px 0 10px}
.ob-h{display:flex;justify-content:space-between;gap:12px;width:100%;text-align:left;font:inherit;font-size:14px;border:1px solid #f4dcea;border-radius:12px;background:#fff;color:#2a2024;padding:11px 14px;margin-bottom:6px;cursor:pointer;flex-wrap:wrap}
.ob-novo{display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap}.ob-novo textarea{flex:1 1 260px;width:auto}
.ob-ed{display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap}.ob-ed input{flex:1 1 220px;width:auto}
#obPainel{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
#obPainel b{font-weight:400;font-size:17px}`;
document.head.appendChild(css);

/* ---------- aba e aviso no Painel ---------- */
const nav = document.querySelector('nav.abas');
const bAba = document.createElement('button');
bAba.setAttribute('role', 'tab'); bAba.dataset.aba = 'obrigacoes'; bAba.setAttribute('aria-selected', 'false');
bAba.innerHTML = 'Obrigações do dia <span class="n" id="obN" hidden></span>';
nav.querySelector('[data-aba="painel"]').after(bAba);
const sec = document.createElement('section'); sec.id = 'aba-obrigacoes'; sec.hidden = true;
$('aba-painel').after(sec);
const pn = document.createElement('div'); pn.className = 'card'; pn.id = 'obPainel'; $('aba-painel').prepend(pn);
const irAbaAnt = irAba;
irAba = function(a){ irAbaAnt(a); sec.hidden = a !== 'obrigacoes'; };
bAba.onclick = () => { DIA = hoje(); irAba('obrigacoes'); };
pn.onclick = e => { if(e.target.closest('button')) bAba.onclick(); };

let DIA = hoje(), HOJE = DIA, EDITAR = false, CONFIRMA = '', ENV = 0;

function painel(){
  const f = fech(hoje()), r = resumo(hoje()), n = r.falta.length;
  $('obN').hidden = !!f || !n; $('obN').textContent = n;
  const t = !obrs().length ? 'Cadastre a sua lista fixa do dia' : f ? (f.tipo === 'conferido' ? 'Dia finalizado e conferido' : 'Dia finalizado sem conferência') + (r.erro ? ' · ' + r.erro + ' com erro' : '')
    : (r.total - n) + ' de ' + r.total + ' conferidas' + (r.erro ? ' · ' + r.erro + ' com erro' : '') + ' · dia ainda não finalizado';
  pn.innerHTML = `<div><span class="k">Obrigações do dia</span><br><b>${esc(t)}</b></div><button class="btn min">${obrs().length ? (f ? 'Ver' : 'Conferir') : 'Cadastrar'}</button>`;
}

function linha(o, trava){
  const c = conf(DIA, o.id) || {}, r = c.r || '', d = trava ? 'disabled' : '';
  const anx = (c.anexos || []).map((a, i) => `<span class="f"><button type="button" data-ob-arq="${esc(a.id)}">${esc(a.nome || 'arquivo')}</button>${trava ? '' : `<button type="button" data-ob-rm="${i}" data-ob="${esc(o.id)}" aria-label="Remover ${esc(a.nome || 'arquivo')}">×</button>`}</span>`).join('');
  return `<div class="ob-it ${r}" data-ob-it="${esc(o.id)}"><div class="ob-l"><h4>${esc(o.nome)}</h4><div class="ob-b">
<button type="button" class="ob-r ok" data-ob-r="ok" data-ob="${esc(o.id)}" aria-pressed="${r === 'ok'}" ${d}>Conferido sem erro</button>
<button type="button" class="ob-r erro" data-ob-r="erro" data-ob="${esc(o.id)}" aria-pressed="${r === 'erro'}" ${d}>Com erro</button></div></div>
${r === 'erro' ? `<div class="ob-ex"><label class="c"><span class="k">Exemplo do erro</span><textarea rows="3" data-ob-ex="${esc(o.id)}" ${trava ? 'readonly' : ''} placeholder="O que estava errado, número do pedido ou ticket, quem fez…">${esc(c.exemplo || '')}</textarea></label>
<div class="ob-anx">${anx}${trava ? '' : `<label class="btn ghost min" style="cursor:pointer">Anexar print<input type="file" multiple hidden data-ob-file="${esc(o.id)}"></label><span class="mut" style="font-size:11px">${ENV ? 'Anexando…' : 'ou cole com Ctrl+V na caixa'}</span>`}</div></div>` : ''}</div>`;
}
function fim(l, f, r){
  if(!l.length) return '';
  if(f) return `<div class="ob-fim ${f.tipo}"><p>${f.tipo === 'conferido' ? 'Finalizado e conferido' : 'Finalizado sem conferência'} em ${esc(hora(f.em))}.${r.falta.length ? '<br>Ficou sem conferir: ' + esc(r.falta.join(', ')) + '.' : ''}${r.erro ? '<br>' + r.erro + ' com erro.' : ''}</p><button class="btn ghost min" data-ob-a="reabrir">Reabrir o dia</button></div>`;
  if(DIA > hoje()) return '';
  const pode = !r.falta.length && !r.semExemplo.length;
  const m = r.falta.length ? 'Falta conferir ' + r.falta.length + ' de ' + r.total + '.' : r.semExemplo.length ? 'Coloque o exemplo do erro em: ' + esc(r.semExemplo.join(', ')) + '.' : 'Tudo conferido' + (r.erro ? ', ' + r.erro + ' com erro.' : ', sem erro.');
  return `<div class="ob-fim" id="obFim"><p>${m}</p><div class="ob-b"><button class="btn" data-ob-a="conferido" ${pode ? '' : 'disabled style="opacity:.45"'}>Finalizar conferido</button>${r.falta.length ? `<button class="btn ghost" data-ob-a="sem">${CONFIRMA === DIA ? 'Confirmar: finalizar sem conferência' : 'Finalizar sem conferência'}</button>` : ''}</div></div>`;
}
function historico(){
  const ini = obrs().map(o => o.desde).concat(fechs().map(f => f.id), confs().map(c => c.dia)).filter(Boolean).sort()[0];
  let h = '';
  for(let i = 1; ini && i <= 30; i++){
    const d = iso(somaDias(hojeD(), -i)); if(d < ini) break;
    const f = fech(d), r = resumo(d); if(!r.total) continue;
    h += `<button type="button" class="ob-h" data-ob-dia="${d}"><span>${esc(dataLonga(d))}</span><span>${f ? (f.tipo === 'conferido' ? 'Conferido' : 'Sem conferência') : 'Não finalizado'}${r.erro ? ' · ' + r.erro + ' com erro' : f && f.tipo === 'conferido' ? ' · sem erro' : ''}${r.falta.length ? ' · ' + r.falta.length + ' sem conferir' : ''}</span></button>`;
  }
  return h ? `<div class="ob-tit">Dias anteriores</div>${h}` : '';
}
function desenhar(){
  const l = doDia(DIA), f = fech(DIA), r = resumo(DIA), edita = EDITAR || !obrs().length;
  sec.innerHTML = `<div class="card"><div class="ob-cab"><div><span class="k">${DIA === hoje() ? 'Hoje' : 'Outro dia'}</span><h2>Obrigações do dia</h2><div class="mut" style="font-size:13px">${esc(dataLonga(DIA))}</div></div>
<div class="ob-dia"><button class="btn ghost min" data-ob-a="ant" aria-label="Dia anterior">‹</button><input type="date" id="obDia" aria-label="Dia" value="${DIA}" max="${hoje()}"><button class="btn ghost min" data-ob-a="prox" aria-label="Próximo dia" ${DIA >= hoje() ? 'disabled' : ''}>›</button>${DIA !== hoje() ? '<button class="btn ghost min" data-ob-a="hoje">Hoje</button>' : ''}${obrs().length ? `<button class="btn ghost min" data-ob-a="editar">${edita ? 'Fechar edição' : 'Editar lista'}</button>` : ''}</div></div>
${edita ? `<div style="margin-bottom:18px">${obrs().map(o => `<div class="ob-ed"><input data-ob-nome="${esc(o.id)}" aria-label="Obrigação" value="${esc(o.nome)}"><button class="btn ghost min" data-ob-sobe="${esc(o.id)}" aria-label="Subir">↑</button><button class="btn perigo min" data-ob-tira="${esc(o.id)}">Tirar</button></div>`).join('')}
<div class="ob-novo"><textarea id="obNovo" rows="4" aria-label="Novas obrigações" placeholder="Uma obrigação por linha. Pode colar a lista inteira."></textarea><button class="btn" data-ob-a="add">Adicionar</button></div></div>` : ''}
${l.map(o => linha(o, !!f)).join('') || (obrs().length ? '<div class="vazio">Nenhuma obrigação nesse dia.</div>' : '<div class="vazio">A lista que você cadastrar aqui aparece todos os dias para conferir.</div>')}
${fim(l, f, r)}${historico()}</div>`;
}
const tudo = () => { painel(); desenhar(); };

/* ---------- ações ---------- */
function finalizar(tipo){
  const f = { id:DIA, tipo, em:new Date().toISOString(), obs:doDia(DIA).map(o => o.id) }, at = fechs().find(x => x.id === DIA);
  if(at) Object.assign(at, f); else fechs().push(f);
  CONFIRMA = ''; salvar(); render(); toast(tipo === 'conferido' ? 'Dia finalizado e conferido.' : 'Dia finalizado sem conferência.');
}
sec.addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return; const d = b.dataset, a = d.obA;
  if(a !== 'sem') CONFIRMA = '';
  if(d.obR){ const c = conf(DIA, d.ob); gravar(DIA, d.ob, { r:c && c.r === d.obR ? '' : d.obR }); tudo(); if(d.obR === 'erro'){ const t = sec.querySelector(`[data-ob-ex="${d.ob}"]`); if(t) t.focus(); } return; }
  if(d.obRm){ const c = conf(DIA, d.ob); if(c){ gravar(DIA, d.ob, { anexos:c.anexos.filter((_, i) => i !== +d.obRm) }); tudo(); } return; }
  if(d.obArq){ let u = ''; try{ u = window.SG_anexos && await SG_anexos.abrirArquivo(d.obArq); }catch(_){} if(u) window.open(u, '_blank', 'noopener'); else toast('Não consegui abrir esse arquivo.'); return; }
  if(d.obDia){ DIA = d.obDia; desenhar(); sec.scrollIntoView({ block:'start' }); return; }
  if(d.obTira){ DB.obrigacoes = obrs().filter(o => o.id !== d.obTira); salvar(); tudo(); toast('Saiu da lista. Dá para recuperar em Lixeira e cópias.'); return; }
  if(d.obSobe){ const l = obrs(), i = l.findIndex(o => o.id === d.obSobe); if(i > 0){ const x = l.splice(i, 1)[0]; l.splice(i - 1, 0, x); salvar(); tudo(); } return; }
  if(a === 'ant' || a === 'prox'){ DIA = iso(somaDias(deIso(DIA), a === 'ant' ? -1 : 1)); desenhar(); }
  if(a === 'hoje'){ DIA = hoje(); desenhar(); }
  if(a === 'editar'){ EDITAR = !EDITAR; desenhar(); }
  if(a === 'add'){
    const n = $('obNovo').value.split('\n').map(s => s.replace(/^\s*(?:[-•*–]|\d+[.)])\s*/, '').trim()).filter(Boolean);
    if(!n.length){ toast('Escreva uma obrigação por linha.'); return; }
    n.forEach(nome => { if(!obrs().some(o => norm(o.nome) === norm(nome))) obrs().push({ id:uid(), nome, desde:hoje() }); });
    EDITAR = false; salvar(); tudo(); toast('Lista atualizada. Ela aparece todos os dias.');
  }
  if(a === 'conferido'){ const r = resumo(DIA); if(!r.falta.length && !r.semExemplo.length) finalizar('conferido'); else desenhar(); }
  if(a === 'sem'){ if(CONFIRMA === DIA) finalizar('sem'); else { CONFIRMA = DIA; desenhar(); } }
  if(a === 'reabrir'){ const f = fech(DIA); if(f){ f.tipo = ''; salvar(); render(); } }
});
let tEx = null;
sec.addEventListener('input', e => {
  const ob = e.target.dataset.obEx; if(!ob || e.target.readOnly) return; const dia = DIA, v = e.target.value;
  clearTimeout(tEx); const c = conf(dia, ob); if(c) c.exemplo = v;
  const f = $('obFim'); if(f) f.outerHTML = fim(doDia(DIA), null, resumo(DIA));
  tEx = setTimeout(() => gravar(dia, ob, { exemplo:v }), 500);
});
sec.addEventListener('change', e => {
  const d = e.target.dataset;
  if(e.target.id === 'obDia' && e.target.value){ DIA = e.target.value > hoje() ? hoje() : e.target.value; desenhar(); }
  if(d.obNome){ const o = obrs().find(x => x.id === d.obNome), v = e.target.value.trim(); if(o && v && v !== o.nome){ o.nome = v; salvar(); } }
  if(d.obFile){ anexar(d.obFile, [...e.target.files]); }
});
sec.addEventListener('paste', e => { const ob = e.target.dataset && e.target.dataset.obEx, fs = [...((e.clipboardData && e.clipboardData.files) || [])]; if(ob && !e.target.readOnly && fs.length){ e.preventDefault(); anexar(ob, fs); } });
async function anexar(ob, files){
  const dia = DIA; if(!files.length) return;
  if(!window.SG_anexos){ toast('Anexos indisponíveis agora.'); return; }
  ENV++; desenhar();
  for(const f of files){
    try{ const id = await SG_anexos.guardar(f), c = conf(dia, ob) || {};
      gravar(dia, ob, { anexos:(c.anexos || []).concat({ id, nome:f.name && f.name !== 'image.png' ? f.name : 'print ' + hora(new Date()), tipo:f.type || '', tamanho:f.size || 0 }) });
    }catch(_){ toast('Não consegui anexar ' + (f.name || 'o arquivo') + '.'); }
  }
  ENV--; tudo();
}

const escrevendo = () => { const a = document.activeElement; return a && sec.contains(a) && /TEXTAREA|INPUT/.test(a.tagName); };
const renderAnt = render;
render = function(){ renderAnt.apply(this, arguments); try{ painel(); if(ABA === 'obrigacoes' && !escrevendo()) desenhar(); }catch(err){ console.error(err); } };
/* virou o dia com a agenda aberta: a lista recomeça */
setInterval(() => { const h = hoje(); if(h === HOJE) return; if(DIA === HOJE && !escrevendo()) DIA = h; HOJE = h; render(); }, 60000);
painel();
})();
