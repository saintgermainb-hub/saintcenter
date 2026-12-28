/* Agenda Coordenação · Obrigações do dia
A mesma lista volta todos os dias. Em cada obrigação: "Fluindo OK", "Identificado problema" (comentário + time responsável notificado) ou "Pausado".
"Identificado problema" e "Pausado" continuam nos dias seguintes, com o que já foi escrito, até "Resolvido"
(o.problemas = [{id, tipo:'erro'|'pausado', ini, de, res}]:
ini = dia em que entrou aqui, de = dia em que foi identificado ou pausado, res = dia em que foi resolvido). No dia seguinte ao resolvido volta ao normal.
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
/* pausa marcada na versão anterior (o.pausas) vale como pausa aberta; só é regravada no formato novo quando ela mexe na obrigação */
const probs = o => { const l = o.problemas || [], a = (o.pausas || []).find(p => !p.ate); return a && !l.some(p => !p.res) ? l.concat({ id:'pz' + o.id, tipo:'pausado', ini:a.de, de:a.de, res:'' }) : l; };
const fixar = ob => { const o = obrs().find(x => x.id === ob); if(o && o.pausas){ o.problemas = probs(o); delete o.pausas; } };
const problema = (dia, ob) => { const o = obrs().find(x => x.id === ob); return o ? probs(o).find(p => p.ini <= dia && (!p.res || dia <= p.res)) : null; };
const sit = (dia, ob) => {
  const c = conf(dia, ob), p = problema(dia, ob);
  if(c && c.r && fech(dia)) return c.r;   // dia finalizado não muda mais
  if(p) return p.res === dia ? 'resolvido' : p.tipo || 'erro';
  return c && c.r || '';
};
/* registro que vale no dia: o do próprio dia ou, com problema aberto, o último que ela atualizou */
function vale(dia, ob){
  const c = conf(dia, ob); if(c) return c;
  const p = problema(dia, ob); if(!p) return {};
  return confs().filter(x => x.ob === ob && x.dia >= p.ini && x.dia < dia).sort((a, b) => b.dia.localeCompare(a.dia))[0] || {};
}
const identif = (dia, ob) => { const p = problema(dia, ob), c = conf(dia, ob); return (p && p.de) || (c && c.de) || dia; };
const tipoDe = (dia, ob) => { const p = problema(dia, ob), c = conf(dia, ob); return p ? p.tipo || 'erro' : (c && (c.tipo || (c.r === 'pausado' && 'pausado'))) || 'erro'; };
const temDepois = (dia, ob) => confs().some(c => c.ob === ob && c.dia > dia && c.r);
const dma = s => s.split('-').reverse().join('/');
const ROTULO = { ok:'Fluindo OK', erro:'Identificado problema', pausado:'Pausado', resolvido:'Resolvido' };
const linkOk = v => { v = String(v || '').trim(); if(!v) return ''; if(!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v; try{ const u = new URL(v); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; }catch(_){ return ''; } };
/* o que valia naquele dia: criada até o dia, mais o que já tem registro (mesmo que tenha saído da lista depois) */
function doDia(dia){
  const l = obrs().filter(o => (o.desde || '') <= dia || conf(dia, o.id));
  confs().forEach(c => { if(c.dia === dia && c.r && !l.some(o => o.id === c.ob)) l.push({ id:c.ob, nome:c.nome, grupo:c.grupo, fora:true }); });
  const f = fech(dia);
  return f ? l.filter(o => (f.obs || []).includes(o.id)) : l;
}
function resumo(dia){
  const l = doDia(dia), r = { total:l.length, ok:0, erro:0, resolvido:0, pausado:0, falta:[], pend:[] };
  l.forEach(o => { const c = vale(dia, o.id), st = sit(dia, o.id);
    if(!st) r.falta.push(o.nome); else r[st]++;
    if(st === 'pausado' && !(c.comentario || '').trim() && !(c.anexos || []).length) r.pend.push(o.nome + ' (por que foi pausado)');
    if(st === 'erro'){ const f = []; if(!(c.comentario || '').trim() && !(c.anexos || []).length) f.push('comentário'); if(!c.notificadoEm) f.push('marcar o time como notificado'); if(f.length) r.pend.push(o.nome + ' (' + f.join(' e ') + ')'); } });
  return r;
}
function garantir(dia, ob){
  let c = conf(dia, ob);
  if(!c){ const v = vale(dia, ob); c = { id:dia + '-' + ob, dia, ob, r:'', comentario:v.comentario || '', anexos:(v.anexos || []).slice() }; if(v.time) c.time = v.time; if(v.notificadoEm) c.notificadoEm = v.notificadoEm; confs().push(c); }
  const o = obrs().find(x => x.id === ob); if(o){ c.nome = o.nome; c.grupo = o.grupo || ''; }
  return c;
}
function gravar(dia, ob, muda){ const c = garantir(dia, ob); Object.assign(c, muda, { em:new Date().toISOString() }); salvar(); return c; }
function marcar(dia, ob, r){
  fixar(ob);
  const o = obrs().find(x => x.id === ob), st = sit(dia, ob), novo = st === r ? '' : r, p = problema(dia, ob);
  if(r === 'resolvido'){
    if(st === 'erro' || st === 'pausado'){ const tipo = tipoDe(dia, ob); if(p) p.res = dia; gravar(dia, ob, { r:'resolvido', tipo }); toast(p ? 'Resolvido. No próximo dia volta ao normal.' : 'Resolvido.'); }
    else if(st === 'resolvido'){ if(temDepois(dia, ob)){ toast('Os dias seguintes já foram conferidos.'); return; } const tipo = tipoDe(dia, ob); if(p) p.res = ''; gravar(dia, ob, { r:tipo }); }
    return;
  }
  if(p && (p.ini < dia || p.res)) return;   // problema que veio de outro dia só sai em "Resolvido"
  if(p) o.problemas = o.problemas.filter(x => x !== p);
  if((novo === 'erro' || novo === 'pausado') && o && !temDepois(dia, ob)) (o.problemas = o.problemas || []).push({ id:uid(), tipo:novo, ini:dia, de:dia, res:'' });
  const muda = { r:novo }; if(novo === 'erro' || novo === 'pausado'){ muda.de = dia; muda.tipo = novo; }
  if(novo === 'erro' && o){ const c = conf(dia, ob); if(!c || !c.time) muda.time = o.time || ''; }
  gravar(dia, ob, muda);
}

/* ---------- aparência ---------- */
const css = document.createElement('style');
css.textContent = `
.ob-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:14px}
.ob-cab h2{font-size:24px!important;margin:4px 0 2px!important}
.ob-dia{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.ob-dia input{width:auto;padding:7px 10px}
.ob-it{border:1px solid #f4dcea;border-left:4px solid #d9c9cf;border-radius:14px;padding:14px 16px;background:#fff;margin-bottom:10px;color:#2a2024}
.ob-it.ok{border-left-color:#4f7a55}.ob-it.pausado{border-left-color:#8a6d1f}
.ob-g{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--g1);margin:20px 0 8px}
.ob-t{flex:1 1 240px;min-width:0}.ob-t p{margin:4px 0 0;font-size:13px;line-height:1.5;color:#5d4a52;white-space:pre-wrap;word-break:break-word}
.ob-link{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px}.ob-link input{flex:1 1 200px;max-width:360px;width:auto;padding:8px 11px}
.ob-link a.btn{text-decoration:none}
.ob-not{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}.ob-not input{flex:1 1 180px;max-width:300px;width:auto}
.ob-it input,.ob-ed input,.ob-ed textarea,.ob-novo input{border:1px solid #cdb9c1!important}.ob-it.erro{border-left-color:#a3203a}.ob-it.resolvido{border-left-color:#2f5f7a}
.ob-l{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.ob-l h4{margin:0;font-size:16px;font-weight:400;line-height:1.4;word-break:break-word}
.ob-b{display:flex;gap:6px;flex-wrap:wrap}
.ob-r{font:inherit;font-size:12px;line-height:1.2;padding:9px 14px;border-radius:999px;border:1px solid #cdb9c1;background:#fff;color:#3a2a30;cursor:pointer}
.ob-r[aria-pressed="true"].ok{background:#3f6b46;border-color:#3f6b46;color:#fff}
.ob-r[aria-pressed="true"].erro{background:#a3203a;border-color:#a3203a;color:#fff}
.ob-r[aria-pressed="true"].pausado{background:#76590f;border-color:#76590f;color:#fff}
.ob-r[aria-pressed="true"].resolvido{background:#2f5f7a;border-color:#2f5f7a;color:#fff}
.ob-r.resolvido{border-color:#2f5f7a;color:#24495e}
.ob-id{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;font-size:13px;color:#5d4a52}.ob-id input{width:auto!important;padding:7px 10px}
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
.ob-ed{border:1px solid #f4dcea;border-radius:14px;background:#fff;padding:14px 16px;margin-bottom:10px;color:#2a2024}
.ob-ed .g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ob-ed .g .tudo{grid-column:1/-1}.ob-ed .ob-b{margin-top:10px}
@media (max-width:640px){.ob-ed .g{grid-template-columns:1fr}}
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

let DIA = hoje(), HOJE = DIA, EDITAR = false, CONFIRMA = '', ENV = 0, NOVA = null;   // NOVA = rascunho da nova tarefa, guardado para não se perder quando a tela redesenha

const extra = r => (r.erro ? ' · ' + r.erro + ' com problema' : '') + (r.resolvido ? ' · ' + r.resolvido + (r.resolvido > 1 ? ' resolvidos' : ' resolvido') : '') + (r.pausado ? ' · ' + r.pausado + (r.pausado > 1 ? ' pausados' : ' pausado') : '');
function painel(){
  const f = fech(hoje()), r = resumo(hoje()), n = r.falta.length;
  $('obN').hidden = !!f || !n; $('obN').textContent = n;
  const t = !obrs().length ? 'Cadastre a sua lista fixa do dia' : f ? (f.tipo === 'conferido' ? 'Dia finalizado e conferido' : 'Dia finalizado sem conferência') + extra(r)
    : (r.total - n) + ' de ' + r.total + ' conferidas' + extra(r) + ' · dia ainda não finalizado';
  pn.innerHTML = `<div><span class="k">Obrigações do dia</span><br><b>${esc(t)}</b></div><button class="btn min">${obrs().length ? (f ? 'Ver' : 'Conferir') : 'Cadastrar'}</button>`;
}

function linha(o, trava){
  const c = vale(DIA, o.id), r = sit(DIA, o.id), pb = !!r && r !== 'ok', tp = tipoDe(DIA, o.id), pz = tp === 'pausado', p = problema(DIA, o.id), veio = !!p && p.ini < DIA, de = identif(DIA, o.id), nd = Math.round((deIso(DIA) - deIso(de)) / 864e5), id = esc(o.id), d = trava ? 'disabled' : '', ro = trava ? 'readonly' : '', url = linkOk(o.link);
  const anx = (c.anexos || []).map((a, i) => `<span class="f"><button type="button" data-ob-arq="${esc(a.id)}">${esc(a.nome || 'arquivo')}</button>${trava ? '' : `<button type="button" data-ob-rm="${i}" data-ob="${id}" aria-label="Remover ${esc(a.nome || 'arquivo')}">×</button>`}</span>`).join('');
  const bt = k => `<button type="button" class="ob-r ${k}" data-ob-r="${k}" data-ob="${id}" aria-pressed="${r === k}" ${d}>${ROTULO[k]}</button>`;
  return `<div class="ob-it ${r}" data-ob-it="${id}"><div class="ob-l"><div class="ob-t"><h4>${esc(o.nome)}</h4>${o.detalhe ? `<p>${esc(o.detalhe)}</p>` : ''}
${o.fora ? '' : url ? `<div class="ob-link"><a class="btn ghost min" href="${esc(url)}" target="_blank" rel="noopener">Abrir ↗</a></div>` : `<div class="ob-link"><input type="url" data-ob-link="${id}" aria-label="Link de ${esc(o.nome)}" placeholder="Cole o link do site ou da tarefa"><button type="button" class="btn ghost min" data-ob-salvalink="${id}">Salvar link</button></div>`}</div>
<div class="ob-b">${pb && (veio || r === 'resolvido') ? (r === 'resolvido' ? '' : bt(r)) : bt('ok') + bt('erro') + bt('pausado')}${pb ? bt('resolvido') : ''}</div></div>
${trava && !c.comentario && !anx && !pb ? '' : `<div class="ob-ex">${pb ? `<div class="ob-id"><label>${pz ? 'Pausado em' : 'Problema identificado em'} <input type="date" data-ob-de="${id}" value="${de}" max="${DIA}" ${d}></label>${nd > 0 ? `<span>há ${nd} ${nd > 1 ? 'dias' : 'dia'}</span>` : ''}${r === 'resolvido' ? `<span>· resolvido em ${dma(DIA)}</span>` : ''}</div>` : ''}<label class="c"><span class="k">${pb ? (pz ? 'Por que foi pausado' : 'O que aconteceu') : 'Comentário'}</span><textarea rows="${pb ? 3 : 1}" data-ob-ex="${id}" ${ro} placeholder="${pb ? (pz ? 'Motivo da pausa, quem pediu, o que falta para voltar…' : 'Ex.: disparos atrasados desde tal dia, quais clientes, quantos…') : 'Se quiser, coloque mais detalhe'}">${esc(c.comentario || '')}</textarea></label>
${pb && !pz ? `<div class="ob-not"><input data-ob-time="${id}" ${ro} aria-label="Time responsável" placeholder="Time responsável" value="${esc(c.time || '')}"><button type="button" class="ob-r ok" data-ob-not="${id}" aria-pressed="${!!c.notificadoEm}" ${d}>${c.notificadoEm ? 'Time notificado · ' + esc(hora(c.notificadoEm)) : 'Marcar time notificado'}</button><button type="button" class="btn ghost min" data-ob-aviso="${id}">Copiar aviso</button></div>` : ''}
${pb || anx ? `<div class="ob-anx">${anx}${trava ? '' : `<label class="btn ghost min" style="cursor:pointer">Anexar print<input type="file" multiple hidden data-ob-file="${id}"></label><span class="mut" style="font-size:11px">${ENV ? 'Anexando…' : 'ou cole com Ctrl+V no comentário'}</span>`}</div>` : ''}</div>`}</div>`;
}
function linhas(l, trava){
  const g = []; l.forEach(o => { const n = o.grupo || '', x = g.find(y => norm(y.n) === norm(n)); if(x) x.l.push(o); else g.push({ n, l:[o] }); });
  return g.map(x => (x.n ? `<div class="ob-g">${esc(x.n)}</div>` : g.length > 1 ? '<div class="ob-g">Outras</div>' : '') + x.l.map(o => linha(o, trava)).join('')).join('');
}
function edicao(){
  const c = (o, k, t, ph, cls) => `<label class="c ${cls || ''}"><span class="k">${t}</span>${k === 'detalhe' ? `<textarea rows="2" data-ob-campo="${k}" data-ob="${esc(o.id)}" placeholder="${ph}">${esc(o[k] || '')}</textarea>` : `<input data-ob-campo="${k}" data-ob="${esc(o.id)}" placeholder="${ph}" value="${esc(o[k] || '')}">`}</label>`;
  return `<div style="margin-bottom:18px">${obrs().map(o => `<div class="ob-ed"><div class="g">${c(o, 'nome', 'Obrigação', '')}${c(o, 'grupo', 'Sistema', 'Ex.: Martz')}${c(o, 'detalhe', 'Quais são esses disparos ou tarefas', 'Explique o que precisa ser olhado', 'tudo')}${c(o, 'link', 'Link', 'https://')}${c(o, 'time', 'Time responsável', 'Quem avisar quando der problema')}</div><div class="ob-b"><button class="btn ghost min" data-ob-sobe="${esc(o.id)}">Subir</button><button class="btn perigo min" data-ob-tira="${esc(o.id)}">Tirar da lista</button></div></div>`).join('')}
<div class="ob-novo"><textarea id="obNovo" rows="4" aria-label="Novas obrigações" placeholder="Uma obrigação por linha. Pode colar a lista inteira."></textarea><input id="obGrupo" style="width:auto" aria-label="Sistema" placeholder="Sistema (ex.: Martz)"><button class="btn" data-ob-a="add">Adicionar</button></div></div>`;
}
function novaTarefa(){
  const c = (k, t, ph, cls) => `<label class="c ${cls || ''}"><span class="k">${t}</span>${k === 'detalhe' ? `<textarea rows="2" data-ob-nova="${k}" placeholder="${ph}">${esc(NOVA[k] || '')}</textarea>` : `<input data-ob-nova="${k}" placeholder="${ph}" value="${esc(NOVA[k] || '')}">`}</label>`;
  return `<div class="ob-ed" id="obNovaT"><div class="g">${c('nome', 'Nova tarefa', 'O que você precisa conferir todo dia', 'tudo')}${c('grupo', 'Sistema (opcional)', 'Ex.: Nuvem, Martz')}${c('time', 'Time responsável (opcional)', 'Quem avisar quando der problema')}${c('link', 'Link (opcional)', 'https://', 'tudo')}${c('detalhe', 'Detalhe (opcional)', 'Explique o que precisa ser olhado', 'tudo')}</div><div class="ob-b"><button type="button" class="btn" data-ob-a="salvanova">Adicionar tarefa</button><button type="button" class="btn ghost" data-ob-a="cancelanova">Cancelar</button></div></div>`;
}
function adicionarNova(){
  const v = k => String(NOVA && NOVA[k] || '').trim(), nome = v('nome');
  const foco = k => { const i = sec.querySelector(`[data-ob-nova="${k}"]`); if(i) i.focus(); };
  if(!nome){ toast('Escreva o nome da tarefa.'); foco('nome'); return; }
  if(obrs().some(o => norm(o.nome) === norm(nome))){ toast('Essa tarefa já está na lista.'); foco('nome'); return; }
  const link = linkOk(v('link')); if(v('link') && !link){ toast('Esse link não é válido.'); foco('link'); return; }
  const o = { id:uid(), nome, grupo:v('grupo'), desde:hoje() }; if(link) o.link = link; ['detalhe', 'time'].forEach(k => { if(v(k)) o[k] = v(k); });
  obrs().push(o); NOVA = null; DIA = hoje(); salvar(); tudo();
  toast(fech(DIA) ? 'Tarefa adicionada. O dia de hoje já foi finalizado, então ela começa amanhã.' : 'Tarefa adicionada. Ela aparece todos os dias.');
  const it = sec.querySelector(`[data-ob-it="${o.id}"]`); if(it) it.scrollIntoView({ block:'center' });
}
function fim(l, f, r){
  if(!l.length) return '';
  if(f) return `<div class="ob-fim ${f.tipo}"><p>${f.tipo === 'conferido' ? 'Finalizado e conferido' : 'Finalizado sem conferência'} em ${esc(hora(f.em))}.${r.falta.length ? '<br>Ficou sem conferir: ' + esc(r.falta.join(', ')) + '.' : ''}${extra(r) ? '<br>' + esc(extra(r).slice(3)) + '.' : ''}</p><button class="btn ghost min" data-ob-a="reabrir">Reabrir o dia</button></div>`;
  if(DIA > hoje()) return '';
  const pode = !r.falta.length && !r.pend.length;
  const m = r.falta.length ? 'Falta conferir ' + r.falta.length + ' de ' + r.total + '.' : r.pend.length ? 'Falta completar: ' + esc(r.pend.join('; ')) + '.' : 'Tudo conferido' + (extra(r) || ', sem problema') + '.';
  return `<div class="ob-fim" id="obFim"><p>${m}</p><div class="ob-b"><button class="btn" data-ob-a="conferido" ${pode ? '' : 'disabled style="opacity:.45"'}>Finalizar conferido</button>${!pode ? `<button class="btn ghost" data-ob-a="sem">${CONFIRMA === DIA ? 'Confirmar: finalizar sem conferência' : 'Finalizar sem conferência'}</button>` : ''}</div></div>`;
}
function historico(){
  const ini = obrs().map(o => o.desde).concat(fechs().map(f => f.id), confs().map(c => c.dia)).filter(Boolean).sort()[0];
  let h = '';
  for(let i = 1; ini && i <= 30; i++){
    const d = iso(somaDias(hojeD(), -i)); if(d < ini) break;
    const f = fech(d), r = resumo(d); if(!r.total) continue;
    h += `<button type="button" class="ob-h" data-ob-dia="${d}"><span>${esc(dataLonga(d))}</span><span>${f ? (f.tipo === 'conferido' ? 'Conferido' : 'Sem conferência') : 'Não finalizado'}${extra(r) || (f && f.tipo === 'conferido' ? ' · sem problema' : '')}${r.falta.length ? ' · ' + r.falta.length + ' sem conferir' : ''}</span></button>`;
  }
  return h ? `<div class="ob-tit">Dias anteriores</div>${h}` : '';
}
function desenhar(){
  const l = doDia(DIA), f = fech(DIA), r = resumo(DIA), edita = EDITAR || !obrs().length;
  sec.innerHTML = `<div class="card"><div class="ob-cab"><div><span class="k">${DIA === hoje() ? 'Hoje' : 'Outro dia'}</span><h2>Obrigações do dia</h2><div class="mut" style="font-size:13px">${esc(dataLonga(DIA))}</div></div>
<div class="ob-dia"><button class="btn ghost min" data-ob-a="ant" aria-label="Dia anterior">‹</button><input type="date" id="obDia" aria-label="Dia" value="${DIA}" max="${hoje()}"><button class="btn ghost min" data-ob-a="prox" aria-label="Próximo dia" ${DIA >= hoje() ? 'disabled' : ''}>›</button>${DIA !== hoje() ? '<button class="btn ghost min" data-ob-a="hoje">Hoje</button>' : ''}<button class="btn min" data-ob-a="nova" aria-expanded="${!!NOVA}">+ Nova tarefa</button>${obrs().length ? `<button class="btn ghost min" data-ob-a="editar">${edita ? 'Fechar edição' : 'Editar lista'}</button>` : ''}</div></div>
${NOVA ? novaTarefa() : ''}${edita ? edicao() : ''}
${linhas(l, !!f) || (obrs().length ? '<div class="vazio">Nenhuma obrigação nesse dia.</div>' : '<div class="vazio">A lista que você cadastrar aqui aparece todos os dias para conferir.</div>')}
${fim(l, f, r)}${historico()}</div>`;
}
const tudo = () => { painel(); desenhar(); };

/* ---------- ações ---------- */
function finalizar(tipo){
  doDia(DIA).forEach(o => { const st = sit(DIA, o.id); if(st){ const c = garantir(DIA, o.id); c.r = st; if(st !== 'ok'){ c.de = identif(DIA, o.id); c.tipo = tipoDe(DIA, o.id); } } });
  const f = { id:DIA, tipo, em:new Date().toISOString(), obs:doDia(DIA).map(o => o.id) }, at = fechs().find(x => x.id === DIA);
  if(at) Object.assign(at, f); else fechs().push(f);
  CONFIRMA = ''; salvar(); render(); toast(tipo === 'conferido' ? 'Dia finalizado e conferido.' : 'Dia finalizado sem conferência.');
}
sec.addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return; const d = b.dataset, a = d.obA;
  if(a !== 'sem') CONFIRMA = '';
  if(d.obR){ marcar(DIA, d.ob, d.obR); tudo(); if(['erro', 'pausado'].includes(sit(DIA, d.ob))){ const t = sec.querySelector(`[data-ob-ex="${d.ob}"]`); if(t) t.focus(); } return; }
  if(d.obSalvalink){ salvarLink(d.obSalvalink); return; }
  if(d.obNot){ const c = vale(DIA, d.obNot); gravar(DIA, d.obNot, { notificadoEm:c.notificadoEm ? '' : new Date().toISOString() }); tudo(); return; }
  if(d.obAviso){
    const o = doDia(DIA).find(x => x.id === d.obAviso) || {}, c = vale(DIA, d.obAviso);
    const t = ['Problema identificado' + (o.grupo ? ' na ' + o.grupo : '') + ': ' + o.nome, 'Identificado em: ' + dma(identif(DIA, d.obAviso)), c.comentario ? 'O que aconteceu: ' + c.comentario.trim() : '', linkOk(o.link) ? 'Link: ' + linkOk(o.link) : '', 'Podem verificar e me dar retorno, por favor?'].filter(Boolean).join('\n');
    try{ await navigator.clipboard.writeText(t); toast('Aviso copiado. Cole para o time e marque como notificado.'); }catch(_){ toast('Não consegui copiar.'); } return;
  }
  if(d.obRm){ const c = vale(DIA, d.ob); if(c.anexos){ gravar(DIA, d.ob, { anexos:c.anexos.filter((_, i) => i !== +d.obRm) }); tudo(); } return; }
  if(d.obArq){ let u = ''; try{ u = window.SG_anexos && await SG_anexos.abrirArquivo(d.obArq); }catch(_){} if(u) window.open(u, '_blank', 'noopener'); else toast('Não consegui abrir esse arquivo.'); return; }
  if(d.obDia){ DIA = d.obDia; desenhar(); sec.scrollIntoView({ block:'start' }); return; }
  if(d.obTira){ DB.obrigacoes = obrs().filter(o => o.id !== d.obTira); salvar(); tudo(); toast('Saiu da lista. Dá para recuperar em Lixeira e cópias.'); return; }
  if(d.obSobe){ const l = obrs(), i = l.findIndex(o => o.id === d.obSobe); if(i > 0){ const x = l.splice(i, 1)[0]; l.splice(i - 1, 0, x); salvar(); tudo(); } return; }
  if(a === 'ant' || a === 'prox'){ DIA = iso(somaDias(deIso(DIA), a === 'ant' ? -1 : 1)); desenhar(); }
  if(a === 'hoje'){ DIA = hoje(); desenhar(); }
  if(a === 'editar'){ EDITAR = !EDITAR; desenhar(); }
  if(a === 'nova'){ NOVA = NOVA || {}; desenhar(); sec.querySelector('[data-ob-nova="nome"]').focus(); }
  if(a === 'cancelanova'){ NOVA = null; desenhar(); }
  if(a === 'salvanova') adicionarNova();
  if(a === 'add'){
    const n = $('obNovo').value.split('\n').map(s => s.replace(/^\s*(?:[-•*–]|\d+[.)])\s*/, '').trim()).filter(Boolean);
    if(!n.length){ toast('Escreva uma obrigação por linha.'); return; }
    const grupo = $('obGrupo').value.trim(); n.forEach(nome => { if(!obrs().some(o => norm(o.nome) === norm(nome))) obrs().push({ id:uid(), nome, grupo, desde:hoje() }); });
    EDITAR = false; salvar(); tudo(); toast('Lista atualizada. Ela aparece todos os dias.');
  }
  if(a === 'conferido'){ const r = resumo(DIA); if(!r.falta.length && !r.pend.length) finalizar('conferido'); else desenhar(); }
  if(a === 'sem'){ if(CONFIRMA === DIA) finalizar('sem'); else { CONFIRMA = DIA; desenhar(); } }
  if(a === 'reabrir'){ const f = fech(DIA); if(f){ f.tipo = ''; salvar(); render(); } }
});
function salvarLink(id){
  const i = sec.querySelector(`[data-ob-link="${id}"]`), o = obrs().find(x => x.id === id), v = linkOk(i && i.value);
  if(!o || !v){ toast('Cole um link válido.'); return; } o.link = v; salvar(); tudo(); toast('Link salvo.');
}
sec.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.dataset.obNova){ e.preventDefault(); adicionarNova(); return; } if(e.key === 'Enter' && e.target.dataset.obLink){ e.preventDefault(); salvarLink(e.target.dataset.obLink); } });
let tEx = null;
sec.addEventListener('input', e => {
  if(NOVA && e.target.dataset.obNova){ NOVA[e.target.dataset.obNova] = e.target.value; return; }
  const d = e.target.dataset, ob = d.obEx || d.obTime; if(!ob || e.target.readOnly) return;
  const dia = DIA, muda = { [d.obEx ? 'comentario' : 'time']:e.target.value };
  Object.assign(garantir(dia, ob), muda);
  if(d.obTime){ const o = obrs().find(x => x.id === ob); if(o) o.time = e.target.value; }
  const f = $('obFim'); if(f) f.outerHTML = fim(doDia(DIA), null, resumo(DIA));
  clearTimeout(tEx); tEx = setTimeout(() => gravar(dia, ob, muda), 500);
});
sec.addEventListener('change', e => {
  const d = e.target.dataset;
  if(e.target.id === 'obDia' && e.target.value){ DIA = e.target.value > hoje() ? hoje() : e.target.value; desenhar(); }
  if(d.obCampo){ const o = obrs().find(x => x.id === d.ob), k = d.obCampo; let v = e.target.value.trim();
    if(k === 'link' && v){ v = linkOk(v); if(!v){ toast('Esse link não é válido.'); return; } }
    if(o && (v || k !== 'nome') && v !== (o[k] || '')){ o[k] = v; salvar(); } }
  if(d.obDe){ const v = e.target.value; if(!v || v > DIA){ toast('Escolha um dia até ' + dma(DIA) + '.'); desenhar(); return; } fixar(d.obDe); const p = problema(DIA, d.obDe); if(p) p.de = v; gravar(DIA, d.obDe, { de:v }); desenhar(); }
  if(d.obFile){ anexar(d.obFile, [...e.target.files]); }
});
sec.addEventListener('paste', e => { const ob = e.target.dataset && e.target.dataset.obEx, fs = [...((e.clipboardData && e.clipboardData.files) || [])]; if(ob && !e.target.readOnly && fs.length){ e.preventDefault(); anexar(ob, fs); } });
async function anexar(ob, files){
  const dia = DIA; if(!files.length) return;
  if(!window.SG_anexos){ toast('Anexos indisponíveis agora.'); return; }
  ENV++; desenhar();
  for(const f of files){
    try{ const id = await SG_anexos.guardar(f), c = vale(dia, ob);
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
