/* Agenda Coordenação · Desenvolvimento dos liderados
Uma ficha individual por liderado: onde está hoje, onde precisa chegar, pontos fortes, o que desenvolver,
plano de desenvolvimento (ações com prazo e situação) e a linha do tempo da evolução (texto, link, fotos e documentos).
Os pontos em aberto da Pauta 1:1 da mesma pessoa aparecem na ficha, só para consulta.
DB.desenv = fichas · DB.desenvAcoes = ações (pid = ficha) · DB.desenvNotas = registros de evolução (pid = ficha).
São listas com id, então sincronizam item a item e passam pela lixeira. Carregar depois de pauta11.js e antes de lixeira.js e sync.js. */
(function(){
if(typeof LIBERADO === 'undefined' || !LIBERADO) return;

const ler = k => Array.isArray(DB[k]) ? DB[k] : [];
const por = (k, x) => { if(!Array.isArray(DB[k])) DB[k] = []; DB[k].push(x); };
const fichas = () => ler('desenv'), ficha = id => fichas().find(f => f.id === id);
const acoes = pid => ler('desenvAcoes').filter(a => a.pid === pid);
const notas = pid => ler('desenvNotas').filter(n => n.pid === pid);
const hoje = () => iso(hojeD());
const dmy = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '';
const ST = { fazer:'A fazer', andamento:'Em andamento', feito:'Concluída' };
const TIPOS = ['Evolução','Conquista','Dificuldade','Feedback','Treinamento'];
const atrasada = a => a.status !== 'feito' && a.prazo && a.prazo < hoje();
const ordemNome = (a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
const linkOk = v => { v = String(v || '').trim(); if(!v) return ''; if(!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v; try{ const u = new URL(v); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; }catch(_){ return ''; } };

/* "Fernanda" (Pauta 1:1) e "Fernanda Silveira" (Datas & time) são a mesma pessoa */
const mesma = (a, b) => { a = norm(a).trim(); b = norm(b).trim(); return !!a && !!b && (a === b || a.startsWith(b + ' ') || b.startsWith(a + ' ')); };
const colabs11 = () => (DB.pauta11 && Array.isArray(DB.pauta11.colabs)) ? DB.pauta11.colabs : [];
const pontos11 = f => ((DB.pauta11 && DB.pauta11.pontos) || []).filter(p => p.status !== 'finalizado' && mesma(p.nome, f.nome));
const ehLider = c => /supervis|lider|coorden|gerent/.test(norm(c.cargo));
function candidatos(){
  const time = ler('time'), l = time.filter(c => c.situacao !== 'desligado').map(c => ({ nome:c.nome, cargo:c.setor || '' }));
  colabs11().forEach(c => {
    if(/^(suporte|facebook|instagram|gmail|whatsapp)$/.test(norm(c.nome).trim())) return;   // canais, não pessoas
    if(!time.some(t => mesma(t.nome, c.nome))) l.push({ nome:c.nome, cargo:c.setor || '' });
  });
  return l.filter(c => !fichas().some(f => mesma(f.nome, c.nome))).sort((a, b) => ehLider(b) - ehLider(a) || ordemNome(a, b));
}

/* ---------- anexos (mesmo lugar dos anexos de reunião) ---------- */
const URLS = {};
async function urlDe(id){ if(URLS[id]) return URLS[id]; try{ const u = window.SG_anexos && await SG_anexos.abrirArquivo(id); if(u) URLS[id] = u; return u || ''; }catch(_){ return ''; } }
const anexosHTML = (l, editar) => !l || !l.length ? '' : `<div class="p11-anx">${l.map((a, i) => `<button type="button" class="p11-th" data-dv-arq="${esc(a.id)}" title="${esc(a.nome)}">${/^image\//.test(a.tipo || '') ? `<img data-dv-img="${esc(a.id)}" alt="${esc(a.nome)}">` : `<span>${esc(a.nome || 'arquivo')}</span>`}${editar ? `<span class="p11-x" data-dv-rm="${i}" aria-label="Remover">×</span>` : ''}</button>`).join('')}</div>`;
const carregarImgs = raiz => raiz.querySelectorAll('img[data-dv-img]').forEach(async im => { const u = await urlDe(im.dataset.dvImg); if(u) im.src = u; });
async function abrirArq(id){ const u = await urlDe(id); if(u) window.open(u, '_blank', 'noopener'); else toast('Não consegui abrir esse arquivo agora.'); }

/* ---------- aparência (reaproveita as pastas e cartões da Pauta 1:1) ---------- */
const css = document.createElement('style');
css.textContent = `
.dv-g{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:22px}
.dv-g .p11-pt{margin:0}
.dv-g .txt{margin-top:6px}
.dv-sec{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:22px 0 10px}
.dv-sec h3{margin:0;font-size:17px;font-weight:400}
.dv-bar{height:6px;border-radius:999px;background:rgba(120,70,85,.16);overflow:hidden;margin:0 0 12px}
.dv-bar i{display:block;height:100%;border-radius:999px;background:var(--h-rosa,#b75675)}
.dv-ac{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.dv-ac>div:first-child{flex:1 1 240px;min-width:0}
.dv-ac h4{margin:0;font-size:15px;font-weight:400;line-height:1.4;word-break:break-word}
.dv-ac.feito h4{text-decoration:line-through;opacity:.65}
.dv-ac small{display:block;font-size:12px;color:var(--g2);margin-top:3px}
.dv-ac small.atr{color:#a3123f}
.dv-ac .b{display:flex;gap:6px;align-items:center}
.dv-ac select{width:auto;font-size:12px;padding:6px 10px;border-radius:999px}
.dv-link{display:inline-block;margin-top:8px;font-size:13px;word-break:break-all;color:var(--pink)}
.dv-sug{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px;justify-content:center}
@media (max-width:640px){ .dv-g{grid-template-columns:1fr} }`;
document.head.appendChild(css);

/* ---------- aba ---------- */
const nav = document.querySelector('nav.abas'); if(!nav) return;
const bAba = document.createElement('button');
bAba.setAttribute('role', 'tab'); bAba.dataset.aba = 'desenv'; bAba.setAttribute('aria-selected', 'false');
bAba.innerHTML = 'Desenvolvimento <span class="n" id="dvN" title="Ações com prazo vencido" hidden></span>';
(nav.querySelector('[data-aba="pauta11"]') || nav.lastElementChild).after(bAba);
window.addEventListener('load', () => { const p = nav.querySelector('[data-aba="pauta11"]'); if(p) p.after(bAba); });   // os módulos seguintes também entram depois da Pauta 1:1
const sec = document.createElement('section'); sec.id = 'aba-desenv'; sec.hidden = true;
(document.getElementById('aba-pauta11') || document.getElementById('aba-objetivos')).after(sec);
const irAbaAnt = irAba;
irAba = function(a){ irAbaAnt(a); sec.hidden = a !== 'desenv'; };
bAba.onclick = () => irAba('desenv');

let SEL = '';
function selo(){ const n = ler('desenvAcoes').filter(a => atrasada(a) && ficha(a.pid)).length, s = $('dvN'); s.textContent = n; s.hidden = !n; }

function desenhar(){
  const fs = fichas().slice().sort(ordemNome);
  if(!ficha(SEL)) SEL = fs.length ? fs[0].id : '';
  const f = ficha(SEL);
  if(!f){
    sec.innerHTML = `<div class="card"><div class="p11-cab"><div><span class="k">Desenvolvimento individual</span><h2>Desenvolvimento dos liderados</h2></div><button class="btn" data-dv="novo">+ Liderado</button></div>
<div class="vazio">Escolha um liderado para abrir a ficha dele: pontos fortes, o que desenvolver, plano com prazos e evolução.
<div class="dv-sug">${candidatos().filter(ehLider).map(c => `<button class="pill" data-dv-sug="${esc(c.nome)}">+ ${esc(c.nome)}</button>`).join('')}</div></div></div>`;
    return;
  }
  sec.innerHTML = `<div class="p11"><div class="p11-pastas">
${fs.map(x => { const l = acoes(x.id), ab = l.filter(a => a.status !== 'feito').length; return `<button class="p11-pasta" data-dv-sel="${esc(x.id)}" aria-pressed="${x.id === SEL}"><span class="nm">${esc(x.nome)}<small>${esc(x.cargo || 'sem cargo')}</small></span><span class="ct ${ab ? '' : 'zero'}" title="Ações em aberto">${ab}</span></button>`; }).join('')}
<button class="btn ghost min" data-dv="novo" style="margin-top:6px">+ Liderado</button></div>
<div class="card">${htmlFicha(f)}</div></div>`;
  carregarImgs(sec);
}

function htmlFicha(f){
  const ac = acoes(f.id).sort((a, b) => (a.status === 'feito') - (b.status === 'feito') || (a.prazo || '9').localeCompare(b.prazo || '9'));
  const nt = notas(f.id).sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.criadoEm || '').localeCompare(a.criadoEm || ''));
  const feitas = ac.filter(a => a.status === 'feito').length, pct = ac.length ? Math.round(feitas / ac.length * 100) : 0;
  const pts = pontos11(f), bloco = (k, t) => `<div class="p11-pt"><span class="k">${t}</span><div class="txt">${f[k] ? esc(f[k]) : '<span class="mut">Ainda não preenchido.</span>'}</div></div>`;
  return `<div class="p11-cab"><div><span class="k">Desenvolvimento individual</span><h2>${esc(f.nome)}</h2>
<div class="mut" style="font-size:12px">${esc(f.cargo || 'Cargo não informado')}${f.proxima ? ' · próxima conversa em ' + esc(dmy(f.proxima)) : ''}</div></div>
<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost min" data-dv="copiar">Copiar ficha</button><button class="btn min" data-dv="editar">Editar ficha</button></div></div>
<div class="dv-g">${bloco('hoje', 'Onde está hoje')}${bloco('alvo', 'Onde precisa chegar')}${bloco('fortes', 'Pontos fortes')}${bloco('melhorar', 'O que desenvolver')}</div>
<div class="dv-sec"><h3>Plano de desenvolvimento${ac.length ? ` <span class="mut" style="font-size:12px">${feitas} de ${ac.length} concluída(s)</span>` : ''}</h3><button class="btn min" data-dv="acao">+ Ação</button></div>
${ac.length ? `<div class="dv-bar"><i style="width:${pct}%"></i></div>` : ''}
${ac.map(a => `<div class="p11-pt dv-ac ${a.status === 'feito' ? 'feito' : ''}"><div><h4>${esc(a.titulo)}</h4>${a.como ? `<small style="white-space:pre-wrap">${esc(a.como)}</small>` : ''}<small class="${atrasada(a) ? 'atr' : ''}">${a.status === 'feito' ? 'Concluída em ' + esc(dmy(a.feitoEm)) : a.prazo ? (atrasada(a) ? 'Prazo vencido: ' : 'Prazo: ') + esc(dmy(a.prazo)) : 'Sem prazo'}</small></div>
<div class="b"><select data-dv-st="${esc(a.id)}" aria-label="Situação da ação">${Object.entries(ST).map(([k, t]) => `<option value="${k}" ${k === a.status ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="btn ghost min" data-dv-ac="${esc(a.id)}">Editar</button></div></div>`).join('') || '<div class="vazio">Nenhuma ação ainda.</div>'}
<div class="dv-sec"><h3>Evolução</h3><button class="btn min" data-dv="nota">+ Registro</button></div>
${nt.map(n => `<div class="p11-pt"><div class="top"><span class="p11-tag">${esc(n.tipo)}</span><span>${esc(dmy(n.data))}</span></div>${n.texto ? `<div class="txt">${esc(n.texto)}</div>` : ''}${linkOk(n.link) ? `<a class="dv-link" href="${esc(linkOk(n.link))}" target="_blank" rel="noopener">${esc(n.link)}</a>` : ''}${anexosHTML(n.anexos)}<div class="bts"><button class="btn ghost min" data-dv-nt="${esc(n.id)}">Editar</button></div></div>`).join('') || '<div class="vazio">Nenhum registro ainda. Anote aqui avanços, dificuldades e feedbacks, com data.</div>'}
${pts.length ? `<div class="dv-sec"><h3>Em aberto na Pauta 1:1 <span class="mut" style="font-size:12px">${pts.length}</span></h3><button class="btn ghost min" data-dv="pauta">Abrir a pauta</button></div>
${pts.slice(0, 5).map(p => `<div class="p11-pt"><div class="top">${(p.tags || []).map(t => `<span class="p11-tag">${esc(t)}</span>`).join('')}<span>${esc(dmy(iso(new Date(p.criadoEm))))}</span></div><div class="txt">${esc(p.texto || 'Só anexos')}</div></div>`).join('')}` : ''}`;
}

async function copiar(f){
  const l = ['DESENVOLVIMENTO · ' + f.nome + (f.cargo ? ' (' + f.cargo + ')' : '')];
  [['hoje','Onde está hoje'],['alvo','Onde precisa chegar'],['fortes','Pontos fortes'],['melhorar','O que desenvolver']].forEach(([k, t]) => { if(f[k]) l.push('', t + ':', f[k]); });
  const ac = acoes(f.id); if(ac.length){ l.push('', 'Plano de desenvolvimento:'); ac.forEach(a => l.push('• ' + a.titulo + ' [' + ST[a.status] + (a.prazo ? ', prazo ' + dmy(a.prazo) : '') + ']' + (a.como ? ': ' + a.como.replace(/\s*\n+\s*/g, ' ') : ''))); }
  const nt = notas(f.id).sort((a, b) => (a.data || '').localeCompare(b.data || '')); if(nt.length){ l.push('', 'Evolução:'); nt.forEach(n => l.push('• ' + dmy(n.data) + ' [' + n.tipo + '] ' + (n.texto || '').replace(/\s*\n+\s*/g, ' ') + (n.link ? ' ' + n.link : ''))); }
  try{ await navigator.clipboard.writeText(l.join('\n')); toast('Ficha copiada.'); }catch(_){ toast('Não consegui copiar.'); }
}

sec.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if(b = q('[data-dv-arq]')) return abrirArq(b.dataset.dvArq);
  if(b = q('[data-dv-sel]')){ SEL = b.dataset.dvSel; return desenhar(); }
  if(b = q('[data-dv-sug]')){ const c = candidatos().find(x => x.nome === b.dataset.dvSug); return abrirFicha(null, c); }
  if(b = q('[data-dv-ac]')) return abrirAcao(ler('desenvAcoes').find(a => a.id === b.dataset.dvAc));
  if(b = q('[data-dv-nt]')) return abrirNota(ler('desenvNotas').find(n => n.id === b.dataset.dvNt));
  if(!(b = q('[data-dv]'))) return;
  const f = ficha(SEL), k = b.dataset.dv;
  if(k === 'novo') abrirFicha(null);
  if(k === 'editar') abrirFicha(f);
  if(k === 'copiar') copiar(f);
  if(k === 'acao') abrirAcao(null);
  if(k === 'nota') abrirNota(null);
  if(k === 'pauta' && window.SG_pauta11) SG_pauta11.abrir(pontos11(f)[0].nome);
});
const situacao = (a, s) => { if(s === 'feito' && a.status !== 'feito') a.feitoEm = hoje(); if(s !== 'feito') a.feitoEm = ''; a.status = s; };
sec.addEventListener('change', e => {
  const s = e.target.closest('[data-dv-st]'); if(!s) return;
  const a = ler('desenvAcoes').find(x => x.id === s.dataset.dvSt); if(!a) return;
  situacao(a, s.value); salvar(); render(); toast('Ação: ' + ST[a.status].toLowerCase() + '.');
});

/* ---------- janelas ---------- */
const rodape = p => `<div class="rodape"><button type="button" class="btn perigo min" id="${p}Exc">Excluir</button><div class="dir"><button type="button" class="btn ghost" id="${p}Can">Cancelar</button><button type="submit" class="btn" id="${p}Sal">Salvar</button></div></div>`;
document.body.insertAdjacentHTML('beforeend', `
<dialog id="dlgDvF"><form class="dlg" id="fDvF" method="dialog"><h3 id="dvFTit">Liderado</h3>
<label class="c" id="dvQuemL"><span class="k">Liderado</span><select id="dvQuem"></select></label>
<div class="g2"><label class="c"><span class="k">Nome</span><input id="dvNome" required></label><label class="c"><span class="k">Cargo</span><input id="dvCargo"></label></div>
<label class="c"><span class="k">Onde está hoje</span><textarea id="dvHoje" rows="3" placeholder="Momento atual, responsabilidades e entregas"></textarea></label>
<label class="c"><span class="k">Onde precisa chegar</span><textarea id="dvAlvo" rows="3" placeholder="Próximo passo na função ou na carreira"></textarea></label>
<label class="c"><span class="k">Pontos fortes</span><textarea id="dvFortes" rows="3"></textarea></label>
<label class="c"><span class="k">O que desenvolver</span><textarea id="dvMelhorar" rows="3"></textarea></label>
<label class="c"><span class="k">Próxima conversa de desenvolvimento</span><input type="date" id="dvProx"></label>${rodape('dvF')}</form></dialog>
<dialog id="dlgDvA"><form class="dlg" id="fDvA" method="dialog"><h3 id="dvATit">Ação de desenvolvimento</h3>
<label class="c"><span class="k">O que precisa ser feito</span><input id="dvATxt" required placeholder="Ex.: conduzir sozinha a reunião do turno"></label>
<label class="c"><span class="k">Como vai desenvolver</span><textarea id="dvAComo" rows="3" placeholder="Treinamento, acompanhamento, prática, quem apoia"></textarea></label>
<div class="g2"><label class="c"><span class="k">Prazo</span><input type="date" id="dvAPrazo"></label><label class="c"><span class="k">Situação</span><select id="dvASt">${Object.entries(ST).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label></div>${rodape('dvA')}</form></dialog>
<dialog id="dlgDvN"><form class="dlg" id="fDvN" method="dialog"><h3 id="dvNTit">Registro de evolução</h3>
<div class="g2"><label class="c"><span class="k">Tipo</span><select id="dvNTipo">${TIPOS.map(t => `<option>${t}</option>`).join('')}</select></label><label class="c"><span class="k">Data</span><input type="date" id="dvNData" required></label></div>
<label class="c"><span class="k">O que aconteceu</span><textarea id="dvNTxt" rows="5"></textarea></label>
<label class="c"><span class="k">Link</span><input id="dvNLink" placeholder="Opcional: link do atendimento ou documento"></label>
<div class="c"><span class="k">Fotos e documentos</span><div class="p11-drop" id="dvNDrop">Cole aqui com Ctrl+V, arraste os arquivos ou <label class="btn ghost min" style="cursor:pointer">escolher arquivo<input type="file" id="dvNArq" multiple hidden></label></div><div id="dvNAnx"></div></div>${rodape('dvN')}</form></dialog>`);

let ED = null;
function excluir(p, dlg, fazer){
  $(p + 'Can').onclick = () => $(dlg).close();
  $(p + 'Exc').onclick = () => { const b = $(p + 'Exc'); if(!ED) return; if(b.dataset.c !== '1'){ b.dataset.c = '1'; b.textContent = 'Confirmar exclusão'; return; } fazer(ED.id); salvar(); $(dlg).close(); render(); toast('Excluído. Dá para recuperar em Lixeira e cópias.'); };
}
const abrirDlg = (p, dlg, x) => { ED = x || null; const b = $(p + 'Exc'); b.hidden = !x; b.dataset.c = ''; b.textContent = 'Excluir'; $(dlg).showModal(); };
/* a sincronização pode trocar o DB com a janela aberta: grava sempre no registro que está valendo */
function gravar(k, d){ const at = ED && ler(k).find(x => x.id === ED.id); if(at) return Object.assign(at, d); const n = Object.assign({}, ED || { id:uid(), criadoEm:new Date().toISOString() }, d); por(k, n); return n; }

const CF = { nome:'dvNome', cargo:'dvCargo', hoje:'dvHoje', alvo:'dvAlvo', fortes:'dvFortes', melhorar:'dvMelhorar', proxima:'dvProx' };
let CAND = [];
function abrirFicha(f, sug){
  $('dvFTit').textContent = f ? 'Editar ficha' : 'Novo liderado';
  $('dvQuemL').hidden = !!f; CAND = f ? [] : candidatos();
  $('dvQuem').innerHTML = '<option value="">Escolha do time…</option>' + CAND.map((c, i) => `<option value="${i}">${esc(c.nome)}${c.cargo ? ' · ' + esc(c.cargo) : ''}</option>`).join('') + '<option value="outra">Outra pessoa…</option>';
  Object.entries(CF).forEach(([k, id]) => { $(id).value = f && f[k] || ''; });
  if(sug){ $('dvQuem').value = String(CAND.findIndex(c => c.nome === sug.nome)); $('dvNome').value = sug.nome; $('dvCargo').value = sug.cargo; }
  abrirDlg('dvF', 'dlgDvF', f);
}
$('dvQuem').onchange = e => { const c = CAND[e.target.value]; $('dvNome').value = c ? c.nome : ''; $('dvCargo').value = c ? c.cargo : ''; if(!c) $('dvNome').focus(); };
$('fDvF').addEventListener('submit', e => {
  e.preventDefault();
  const d = {}; Object.entries(CF).forEach(([k, id]) => { d[k] = $(id).value.trim(); });
  if(!d.nome){ toast('Informe o nome.'); return; }
  if(!ED && fichas().some(f => norm(f.nome) === norm(d.nome))){ toast('Essa pessoa já tem ficha.'); return; }
  SEL = gravar('desenv', d).id; salvar(); $('dlgDvF').close(); render(); toast('Ficha de ' + d.nome.split(' ')[0] + ' salva.');
});
excluir('dvF', 'dlgDvF', id => { DB.desenv = fichas().filter(x => x.id !== id); DB.desenvAcoes = ler('desenvAcoes').filter(x => x.pid !== id); DB.desenvNotas = ler('desenvNotas').filter(x => x.pid !== id); });

let PID = '';
function abrirAcao(a){
  PID = a ? a.pid : SEL; $('dvATit').textContent = a ? 'Editar ação' : 'Nova ação de desenvolvimento';
  $('dvATxt').value = a ? a.titulo : ''; $('dvAComo').value = a && a.como || ''; $('dvAPrazo').value = a && a.prazo || ''; $('dvASt').value = a ? a.status : 'fazer';
  abrirDlg('dvA', 'dlgDvA', a);
}
$('fDvA').addEventListener('submit', e => {
  e.preventDefault();
  const titulo = $('dvATxt').value.trim(); if(!titulo){ toast('Escreva o que precisa ser feito.'); return; }
  const a = gravar('desenvAcoes', { pid:PID, titulo, como:$('dvAComo').value.trim(), prazo:$('dvAPrazo').value });
  situacao(a, $('dvASt').value); salvar(); $('dlgDvA').close(); render(); toast('Ação salva.');
});
excluir('dvA', 'dlgDvA', id => { DB.desenvAcoes = ler('desenvAcoes').filter(x => x.id !== id); });

let ANX = [], ENV = 0;
function formAnx(){ $('dvNAnx').innerHTML = anexosHTML(ANX, true) + (ENV ? `<div class="mut" style="font-size:12px;margin-top:6px">Anexando ${ENV}…</div>` : ''); carregarImgs($('dvNAnx')); $('dvNSal').disabled = ENV > 0; }
function abrirNota(n){
  PID = n ? n.pid : SEL; ANX = (n && n.anexos || []).slice(); $('dvNTit').textContent = n ? 'Editar registro' : 'Novo registro de evolução';
  $('dvNTipo').value = n ? n.tipo : TIPOS[0]; $('dvNData').value = n ? n.data : hoje(); $('dvNTxt').value = n && n.texto || ''; $('dvNLink').value = n && n.link || '';
  formAnx(); abrirDlg('dvN', 'dlgDvN', n);
}
async function anexar(files){
  files = [...(files || [])]; if(!files.length) return;
  if(!window.SG_anexos){ toast('Anexos indisponíveis agora.'); return; }
  const lista = ANX;   // se a janela for trocada no meio, o arquivo não cai no registro errado
  for(const f of files){
    ENV++; formAnx();
    try{ const id = await SG_anexos.guardar(f); lista.push({ id, nome:f.name || 'imagem', tipo:f.type || '', tamanho:f.size || 0 }); }catch(_){ toast('Não consegui anexar ' + (f.name || 'o arquivo') + '.'); }
    ENV--; formAnx();
  }
}
$('dvNArq').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; anexar(fs); };
const drop = $('dvNDrop');
drop.ondragover = e => { e.preventDefault(); drop.classList.add('on'); };
drop.ondragleave = () => drop.classList.remove('on');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('on'); anexar(e.dataTransfer.files); };
$('dlgDvN').addEventListener('paste', e => { const fs = [...((e.clipboardData && e.clipboardData.files) || [])]; if(fs.length){ e.preventDefault(); anexar(fs); } });
$('dvNAnx').onclick = e => {
  const rm = e.target.closest('[data-dv-rm]'); if(rm){ ANX.splice(+rm.dataset.dvRm, 1); formAnx(); return; }
  const a = e.target.closest('[data-dv-arq]'); if(a) abrirArq(a.dataset.dvArq);
};
$('fDvN').addEventListener('submit', e => {
  e.preventDefault();
  const texto = $('dvNTxt').value.trim(), link = $('dvNLink').value.trim();
  if(link && !linkOk(link)){ toast('Esse link não parece válido.'); return; }
  if(!texto && !link && !ANX.length){ toast('Escreva o que aconteceu, coloque um link ou anexe algo.'); return; }
  gravar('desenvNotas', { pid:PID, tipo:$('dvNTipo').value, data:$('dvNData').value || hoje(), texto, link, anexos:ANX.slice() });
  salvar(); $('dlgDvN').close(); render(); toast('Registro salvo.');
});
excluir('dvN', 'dlgDvN', id => { DB.desenvNotas = ler('desenvNotas').filter(x => x.id !== id); });

/* ---------- liga tudo ---------- */
const renderAnt = render;
render = function(){ renderAnt.apply(this, arguments); try{ selo(); if(ABA === 'desenv') desenhar(); }catch(err){ console.error(err); } };
selo();
})();
