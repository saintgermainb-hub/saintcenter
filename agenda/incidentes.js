/* Agenda Coordenação · Incidentes do suporte
Registro do que aconteceu fora do normal (site fora do ar, atraso de transportadora, falha no WMS, campanha, erro de expedição…)
e gerou aumento de atendimento ou sobrecarga no suporte. Serve para consultar depois: "o que aconteceu no dia X?".
Os dados ficam no DB da Agenda (DB.incidentes) e sincronizam como o resto. */
(function(){
if(typeof LIBERADO === 'undefined' || !LIBERADO) return;

const CATS_BASE = ['Site / sistema fora do ar','Falha no WMS / estoque','Atraso de transportadora','Erro de expedição','Campanha / promoção','Pagamento / checkout','Problema de produto / lote','Atraso nas lentes','Disparo ou comunicação errada','Equipe reduzida','Outro'];
const CANAIS = ['WhatsApp','E-mail','Telefone','Reclame Aqui','Procon','Redes sociais','Marketplaces','Lentes','Saint Trocas','Live TikTok','Live Shopee','Live Instagram'];
const IMPACTOS = ['Baixo','Médio','Alto','Crítico'];
const COR_IMP = { 'Baixo':'#5b7a5b', 'Médio':'#8a6d1f', 'Alto':'#b4541f', 'Crítico':'#a3203a' };
const MESES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const p2 = n => String(n).padStart(2, '0');
const isoD = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const dmy = s => s ? s.slice(8,10) + '/' + s.slice(5,7) + '/' + s.slice(0,4) : '';
const mesNome = ym => { const [a, m] = ym.split('-'); return MESES[+m - 1] + ' de ' + a; };
const quando = s => s ? new Date(s).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '';
const SEM = ['dom','seg','ter','qua','qui','sex','sáb'];
const diaSem = s => s ? SEM[new Date(s + 'T12:00:00').getDay()] : '';

/* ---------- dados ---------- */
function base(){
if(!DB.incidentes || typeof DB.incidentes !== 'object') DB.incidentes = {};
const b = DB.incidentes;
if(!Array.isArray(b.lista)) b.lista = [];
if(!Array.isArray(b.cats)) b.cats = [];
return b;
}
const lista = () => base().lista;
const todasCats = () => CATS_BASE.concat(base().cats.filter(c => !CATS_BASE.includes(c)));
const fimDe = i => i.dataFim || (i.status === 'andamento' ? isoD(new Date()) : i.data);
const cobre = (i, d) => i.data && i.data <= d && d <= fimDe(i);
const dias = i => { if(!i.data) return 0; return Math.round((new Date(fimDe(i) + 'T12:00:00') - new Date(i.data + 'T12:00:00')) / 864e5) + 1; };
const aumento = i => { const v = +i.volume, m = +i.media; return v > 0 && m > 0 ? Math.round((v - m) / m * 100) : null; };
const periodo = i => { const f = i.dataFim && i.dataFim !== i.data ? i.dataFim : ''; return dmy(i.data) + ' (' + diaSem(i.data) + ')' + (f ? ' a ' + dmy(f) + ' (' + diaSem(f) + ')' : (i.status === 'andamento' ? ' · ainda em andamento' : '')); };

/* ---------- anexos (mesmo guardador dos outros módulos) ---------- */
const URLS = {};
async function urlDe(id){
if(URLS[id]) return URLS[id];
try{ const u = window.SG_anexos && await SG_anexos.abrirArquivo(id); if(u) URLS[id] = u; return u || ''; }catch(_){ return ''; }
}
function anexosHTML(l, editar){
if(!l || !l.length) return '';
return `<div class="inc-anx">${l.map((a, i) => {
const img = /^image\//.test(a.tipo || '');
return `<button type="button" class="inc-th" data-inc-arq="${esc(a.id)}" title="${esc(a.nome)}">${img ? `<img data-inc-img="${esc(a.id)}" alt="${esc(a.nome)}">` : `<span>${esc(a.nome || 'arquivo')}</span>`}${editar ? `<span class="inc-x" data-inc-rm="${i}" aria-label="Remover">×</span>` : ''}</button>`;
}).join('')}</div>`;
}
function carregarImgs(raiz){
raiz.querySelectorAll('img[data-inc-img]').forEach(async im => { const u = await urlDe(im.dataset.incImg); if(u) im.src = u; });
}
async function abrirArq(id){
const u = await urlDe(id);
if(u) window.open(u, '_blank', 'noopener'); else toast('Esse arquivo não está neste computador.');
}

/* ---------- aparência ---------- */
const css = document.createElement('style');
css.textContent = `
.inc-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:14px}
.inc-cab h2{font-size:24px!important;margin:4px 0 2px!important}
.inc-res{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}
.inc-res div{border:1px solid #f4dcea;border-radius:14px;padding:12px 14px;background:#fff}
.inc-res b{display:block;font-weight:400;font-size:22px;line-height:1.2;color:var(--fg)}
.inc-res span{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--g2)}
.inc-dia{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 14px;border-radius:14px;background:var(--rosa-bg);border:1px solid #f4dcea;margin-bottom:12px}
.inc-dia input{width:auto;padding:7px 10px}
.inc-dia .k{margin-right:4px}
.inc-fil{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:14px}
.inc-fil select{width:auto;padding:7px 10px;border-radius:999px}
.inc-fil input{flex:1 1 200px;width:auto;border-radius:999px}
.inc-mes{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--g2);margin:18px 0 8px;display:flex;gap:10px;align-items:center}
.inc-mes::after{content:"";flex:1;height:1px;background:#f4dcea}
.inc-it{display:grid;grid-template-columns:92px minmax(0,1fr);gap:14px;border:1px solid #f4dcea;border-radius:14px;padding:14px 16px;background:#fff;margin-bottom:10px}
.inc-it.andamento{border-left:4px solid #b4541f}
.inc-dt{text-align:center;border-right:1px solid #f4dcea;padding-right:12px}
.inc-dt b{display:block;font-weight:400;font-size:28px;line-height:1}
.inc-dt span{display:block;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--g2);margin-top:4px}
.inc-dt small{display:block;font-size:10px;color:var(--g3);margin-top:6px}
.inc-it h4{margin:0;font-size:16px;font-weight:400;line-height:1.35}
.inc-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 0;font-size:11px;color:var(--g2)}
.inc-tag{display:inline-block;font-size:9px;letter-spacing:.14em;text-transform:uppercase;padding:3px 9px;border-radius:999px;background:var(--rosa-claro);color:var(--pink);border:1px solid #f7c6e2}
.inc-imp{display:inline-block;font-size:9px;letter-spacing:.14em;text-transform:uppercase;padding:3px 9px;border-radius:999px;color:#fff}
.inc-can{display:inline-block;font-size:10px;padding:2px 8px;border-radius:999px;background:#f6f2f4;color:var(--g1)}
.inc-vol{display:inline-flex;gap:6px;align-items:baseline;font-size:12px;margin-top:8px;padding:6px 10px;border-radius:10px;background:#fff5ec;border:1px solid #f6dcc4;color:#7a4a1f}
.inc-vol b{font-weight:600}
.inc-bl{margin-top:10px}
.inc-bl .k{display:block;margin-bottom:2px}
.inc-bl p{margin:0;white-space:pre-wrap;font-size:14px;line-height:1.55;word-break:break-word}
.inc-bts{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.inc-anx{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.inc-th{position:relative;width:78px;height:78px;border-radius:12px;border:1px solid #f4dcea;background:#faf7fb;overflow:hidden;display:grid;place-items:center;padding:4px;font-size:10px;line-height:1.2;color:var(--g1);word-break:break-all}
.inc-th img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.inc-x{position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;font-size:14px;line-height:22px;text-align:center;z-index:2}
.inc-drop{border:1.5px dashed #f0c9df;border-radius:14px;padding:12px;text-align:center;color:var(--g2);font-size:12px;background:var(--rosa-bg)}
.inc-drop.on{border-color:var(--pink);color:var(--pink)}
.inc-pills{display:flex;flex-wrap:wrap;gap:6px}
.inc-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.inc-3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
@media (max-width:760px){ .inc-res{grid-template-columns:1fr 1fr} .inc-it{grid-template-columns:1fr} .inc-dt{border-right:0;border-bottom:1px solid #f4dcea;padding:0 0 8px;text-align:left;display:flex;gap:10px;align-items:baseline} .inc-3{grid-template-columns:1fr 1fr} }
`;
document.head.appendChild(css);

/* ---------- aba ---------- */
const nav = document.querySelector('nav.abas');
const bAba = document.createElement('button');
bAba.setAttribute('role', 'tab'); bAba.dataset.aba = 'incidentes'; bAba.setAttribute('aria-selected', 'false'); bAba.textContent = 'Incidentes';
const refA = nav && (nav.querySelector('[data-aba="radar"]') || nav.querySelector('[data-aba="pauta11"]') || nav.querySelector('[data-aba="datas"]'));
if(refA) refA.after(bAba); else if(nav) nav.appendChild(bAba);
const sec = document.createElement('section'); sec.id = 'aba-incidentes'; sec.hidden = true;
(document.getElementById('aba-radar') || document.getElementById('aba-pauta11') || document.getElementById('aba-datas') || document.getElementById('aba-objetivos')).after(sec);
const irAbaAnt = irAba;
irAba = function(a){ irAbaAnt(a); sec.hidden = a !== 'incidentes'; };
bAba.onclick = () => irAba('incidentes');

let DIA = '', MES = '', CAT = '', ST = '', BUSCA = '';

function filtrados(){
const q = norm(BUSCA);
return lista().filter(i => (!DIA || cobre(i, DIA))
&& (DIA || !MES || (i.data || '').slice(0, 7) === MES || (fimDe(i) >= MES + '-01' && (i.data || '') <= MES + '-31'))
&& (!CAT || i.categoria === CAT)
&& (!ST || i.status === ST)
&& (!q || norm([i.titulo, i.categoria, i.oque, i.porque, i.acoes, i.pedidos, (i.canais || []).join(' ')].join(' ')).includes(q)))
.sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.criadoEm || '').localeCompare(a.criadoEm || ''));
}

function desenhar(){
base();
const l = filtrados();
const meses = [...new Set(lista().map(i => (i.data || '').slice(0, 7)).filter(Boolean))].sort().reverse();
const nDias = new Set(); l.forEach(i => { if(!i.data) return; const d = new Date(i.data + 'T12:00:00'); for(let k = 0; k < Math.min(dias(i), 120); k++){ nDias.add(isoD(d)); d.setDate(d.getDate() + 1); } });
const contCat = {}; l.forEach(i => { contCat[i.categoria] = (contCat[i.categoria] || 0) + 1; });
const topCat = Object.entries(contCat).sort((a, b) => b[1] - a[1])[0];
const andamento = lista().filter(i => i.status === 'andamento').length;

let html = '', ult = '';
l.forEach(i => { const m = (i.data || '').slice(0, 7); if(!DIA && m !== ult){ html += `<div class="inc-mes">${esc(m ? mesNome(m) : 'Sem data')}</div>`; ult = m; } html += cartao(i); });

sec.innerHTML = `<div class="card">
<div class="inc-cab"><div><span class="k">Suporte ao cliente</span><h2>Incidentes que geraram sobrecarga</h2>
<div class="mut" style="font-size:12px">O que aconteceu fora do normal e por que o atendimento aumentou. Registre no dia e consulte depois por data.</div></div>
<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-inc="novo">+ Registrar incidente</button></div></div>
<div class="inc-dia"><span class="k">O que aconteceu em</span><input type="date" id="incDia" value="${esc(DIA)}">
${DIA ? `<button class="btn ghost min" data-inc="limpar">Ver todos</button><span class="mut" style="font-size:12px">${l.length ? l.length + ' incidente(s) afetando ' + esc(dmy(DIA)) + ' (' + diaSem(DIA) + ')' : 'Nenhum incidente registrado para ' + esc(dmy(DIA)) + '.'}</span>` : '<span class="mut" style="font-size:12px">Escolha uma data para ver o que afetou o suporte naquele dia.</span>'}</div>
<div class="inc-res">
<div><b>${l.length}</b><span>incidentes${DIA ? ' no dia' : MES ? ' no mês' : ''}</span></div>
<div><b>${nDias.size}</b><span>dias impactados</span></div>
<div><b>${andamento}</b><span>em andamento</span></div>
<div><b style="font-size:14px;line-height:1.35;padding-top:6px">${topCat ? esc(topCat[0]) : '—'}</b><span>causa mais frequente</span></div>
</div>
<div class="inc-fil">
<select id="incMes" aria-label="Mês" ${DIA ? 'disabled' : ''}><option value="">Todos os meses</option>${meses.map(m => `<option value="${m}" ${m === MES ? 'selected' : ''}>${esc(mesNome(m))}</option>`).join('')}</select>
<select id="incCat" aria-label="Causa"><option value="">Todas as causas</option>${todasCats().map(c => `<option ${c === CAT ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
<button class="pill" data-inc-st="" aria-pressed="${!ST}">Todos</button>
<button class="pill" data-inc-st="andamento" aria-pressed="${ST === 'andamento'}">Em andamento</button>
<button class="pill" data-inc-st="resolvido" aria-pressed="${ST === 'resolvido'}">Resolvidos</button>
<input type="search" id="incBusca" placeholder="Buscar pedido, palavra, canal…" value="${esc(BUSCA)}">
</div>
${html || `<div class="vazio">${lista().length ? 'Nada aqui com esse filtro.' : 'Nenhum incidente ainda. Quando algo fora do normal aumentar o atendimento (site fora do ar, atraso de transportadora, campanha, erro de expedição…), use “Registrar incidente”.'}</div>`}
</div>`;
carregarImgs(sec);
}

function cartao(i){
const imp = i.impacto || 'Médio';
const au = aumento(i);
const nd = dias(i);
return `<div class="inc-it ${i.status === 'andamento' ? 'andamento' : ''}">
<div class="inc-dt"><b>${esc((i.data || '').slice(8, 10))}</b><span>${esc(i.data ? MESES[+i.data.slice(5, 7) - 1].slice(0, 3) + ' ' + i.data.slice(0, 4) : '')}</span><small>${nd > 1 ? nd + ' dias' : esc(diaSem(i.data))}</small></div>
<div>
<h4>${esc(i.titulo || i.categoria || 'Incidente')}</h4>
<div class="inc-meta"><span class="inc-imp" style="background:${COR_IMP[imp] || '#777'}">${esc(imp)}</span>${i.categoria ? `<span class="inc-tag">${esc(i.categoria)}</span>` : ''}<span>${esc(periodo(i))}</span>${i.hora ? `<span>· desde ${esc(i.hora)}</span>` : ''}<span>· ${i.status === 'andamento' ? 'Em andamento' : 'Resolvido'}</span></div>
${(i.canais || []).length ? `<div class="inc-meta">${i.canais.map(c => `<span class="inc-can">${esc(c)}</span>`).join('')}</div>` : ''}
${i.volume || i.media ? `<div class="inc-vol">${i.volume ? `<span><b>${esc(i.volume)}</b> atendimentos no pico</span>` : ''}${i.media ? `<span>· média normal ${esc(i.media)}</span>` : ''}${au !== null ? `<b>· ${au >= 0 ? '+' : ''}${au}%</b>` : ''}</div>` : ''}
${i.oque ? `<div class="inc-bl"><span class="k">O que aconteceu</span><p>${esc(i.oque)}</p></div>` : ''}
${i.porque ? `<div class="inc-bl"><span class="k">Por que sobrecarregou o suporte</span><p>${esc(i.porque)}</p></div>` : ''}
${i.acoes ? `<div class="inc-bl"><span class="k">O que foi feito</span><p>${esc(i.acoes)}</p></div>` : ''}
${i.pedidos ? `<div class="inc-bl"><span class="k">Pedidos / protocolos de exemplo</span><p>${esc(i.pedidos)}</p></div>` : ''}
${anexosHTML(i.anexos, false)}
<div class="inc-bts"><button class="btn ghost min" data-inc-ed="${esc(i.id)}">Editar</button><button class="btn ghost min" data-inc-cp="${esc(i.id)}">Copiar resumo</button>${i.status === 'andamento' ? `<button class="btn min" data-inc-ok="${esc(i.id)}">Marcar resolvido</button>` : ''}<span class="mut" style="font-size:11px;align-self:center">Registrado em ${esc(quando(i.criadoEm))}${i.por ? ' por ' + esc(i.por) : ''}</span></div>
</div></div>`;
}

function textoResumo(i){
const au = aumento(i);
return ['INCIDENTE · ' + (i.titulo || i.categoria || ''),
'Quando: ' + periodo(i) + (i.hora ? ' · desde ' + i.hora : ''),
'Causa: ' + (i.categoria || '—') + ' · Impacto: ' + (i.impacto || '—') + ' · ' + (i.status === 'andamento' ? 'Em andamento' : 'Resolvido'),
(i.canais || []).length ? 'Canais: ' + i.canais.join(', ') : '',
i.volume || i.media ? 'Volume: ' + (i.volume || '—') + ' no pico · média ' + (i.media || '—') + (au !== null ? ' (' + (au >= 0 ? '+' : '') + au + '%)' : '') : '',
i.oque ? 'O que aconteceu: ' + i.oque : '',
i.porque ? 'Por que sobrecarregou: ' + i.porque : '',
i.acoes ? 'O que foi feito: ' + i.acoes : '',
i.pedidos ? 'Exemplos: ' + i.pedidos : ''].filter(Boolean).join('\n');
}

sec.addEventListener('click', async e => {
const arq = e.target.closest('[data-inc-arq]'); if(arq){ abrirArq(arq.dataset.incArq); return; }
const st = e.target.closest('[data-inc-st]'); if(st){ ST = st.dataset.incSt; desenhar(); return; }
const ed = e.target.closest('[data-inc-ed]'); if(ed){ abrirInc(lista().find(i => i.id === ed.dataset.incEd)); return; }
const ok = e.target.closest('[data-inc-ok]'); if(ok){ const i = lista().find(x => x.id === ok.dataset.incOk); if(i){ i.status = 'resolvido'; if(!i.dataFim) i.dataFim = isoD(new Date()); salvar(); render(); toast('Incidente marcado como resolvido.'); } return; }
const cp = e.target.closest('[data-inc-cp]'); if(cp){ const i = lista().find(x => x.id === cp.dataset.incCp); try{ await navigator.clipboard.writeText(textoResumo(i)); toast('Resumo copiado.'); }catch(_){ toast('Não consegui copiar.'); } return; }
const b = e.target.closest('[data-inc]'); if(!b) return;
if(b.dataset.inc === 'novo') abrirInc(null);
if(b.dataset.inc === 'limpar'){ DIA = ''; desenhar(); }
});
sec.addEventListener('change', e => {
if(e.target.id === 'incDia'){ DIA = e.target.value; desenhar(); }
if(e.target.id === 'incMes'){ MES = e.target.value; desenhar(); }
if(e.target.id === 'incCat'){ CAT = e.target.value; desenhar(); }
});
sec.addEventListener('input', e => { if(e.target.id === 'incBusca'){ BUSCA = e.target.value; const pos = e.target.selectionStart; desenhar(); const i = $('incBusca'); i.focus(); try{ i.setSelectionRange(pos, pos); }catch(_){} } });

/* ---------- diálogo ---------- */
document.body.insertAdjacentHTML('beforeend', `
<dialog id="dlgInc"><form class="dlg" id="fInc" method="dialog">
<h3 id="incTit">Registrar incidente</h3>
<label class="c"><span class="k">Título curto</span><input id="incTitulo" placeholder="Ex.: Site fora do ar no checkout" required></label>
<div class="inc-3">
<label class="c"><span class="k">Começou em</span><input type="date" id="incData" required></label>
<label class="c"><span class="k">Hora (opcional)</span><input type="time" id="incHora"></label>
<label class="c"><span class="k">Terminou em</span><input type="date" id="incFim"></label>
</div>
<div class="inc-2">
<label class="c"><span class="k">Causa</span><select id="incCatSel"></select></label>
<label class="c"><span class="k">Situação</span><select id="incStatus"><option value="resolvido">Resolvido</option><option value="andamento">Em andamento</option></select></label>
</div>
<div style="display:flex;gap:8px;margin-top:-4px" id="incCatNovaBox" hidden><input id="incCatNova" placeholder="Nome da nova causa"><button type="button" class="btn ghost min" id="incCatAdd">Adicionar</button></div>
<div class="c"><span class="k">Impacto no suporte</span><div class="inc-pills" id="incImp"></div></div>
<div class="c"><span class="k">Canais que receberam mais contato</span><div class="inc-pills" id="incCanais"></div></div>
<div class="inc-2">
<label class="c"><span class="k">Atendimentos no pico (dia)</span><input type="number" min="0" id="incVol" placeholder="Ex.: 480"></label>
<label class="c"><span class="k">Média de um dia normal</span><input type="number" min="0" id="incMedia" placeholder="Ex.: 220"></label>
</div>
<label class="c"><span class="k">O que aconteceu</span><textarea id="incOque" rows="3" placeholder="Ex.: a Jadlog parou a coleta por 2 dias e os pedidos ficaram sem rastreio"></textarea></label>
<label class="c"><span class="k">Por que gerou sobrecarga no suporte</span><textarea id="incPorque" rows="3" placeholder="Ex.: clientes sem atualização de rastreio abriram chamado, WhatsApp e RA ao mesmo tempo"></textarea></label>
<label class="c"><span class="k">O que foi feito</span><textarea id="incAcoes" rows="3" placeholder="Ex.: resposta padrão no AvantDesk, aviso no site, reforço do 2º turno"></textarea></label>
<label class="c"><span class="k">Pedidos / protocolos de exemplo (opcional)</span><input id="incPedidos" placeholder="Ex.: #1137152, RA 12345"></label>
<div class="c"><span class="k">Prints e documentos</span>
<div class="inc-drop" id="incDrop">Cole aqui com Ctrl+V, arraste os arquivos ou <label class="btn ghost min" style="cursor:pointer">escolher arquivo<input type="file" id="incArq" multiple hidden></label></div>
<div id="incAnx"></div></div>
<div class="rodape"><button type="button" class="btn perigo min" id="incExcluir">Excluir</button>
<div class="dir"><button type="button" class="btn ghost" id="incCancelar">Cancelar</button><button type="submit" class="btn" id="incSalvar">Salvar</button></div></div>
</form></dialog>`);

let ED = null, R = null, ENV = 0;
function abrirInc(i){
ED = i || null;
R = { categoria: i ? i.categoria : '', impacto: i ? (i.impacto || 'Médio') : 'Médio', canais: (i && i.canais || []).slice(), anexos: (i && i.anexos || []).slice() };
$('incTit').textContent = i ? 'Editar incidente' : 'Registrar incidente';
$('incExcluir').hidden = !i; $('incExcluir').dataset.c = ''; $('incExcluir').textContent = 'Excluir';
$('incTitulo').value = i ? (i.titulo || '') : '';
$('incData').value = i ? (i.data || '') : (DIA || isoD(new Date()));
$('incHora').value = i ? (i.hora || '') : '';
$('incFim').value = i ? (i.dataFim || '') : '';
$('incStatus').value = i ? (i.status || 'resolvido') : 'resolvido';
$('incVol').value = i ? (i.volume || '') : '';
$('incMedia').value = i ? (i.media || '') : (base().ultimaMedia || '');
$('incOque').value = i ? (i.oque || '') : '';
$('incPorque').value = i ? (i.porque || '') : '';
$('incAcoes').value = i ? (i.acoes || '') : '';
$('incPedidos').value = i ? (i.pedidos || '') : '';
$('incCatNovaBox').hidden = true; $('incCatNova').value = '';

formI();
$('dlgInc').showModal(); setTimeout(() => $('incTitulo').focus(), 40);
}
function formI(){
$('incCatSel').innerHTML = '<option value="">Selecione…</option>' + todasCats().map(c => `<option ${c === R.categoria ? 'selected' : ''}>${esc(c)}</option>`).join('') + '<option value="__nova">+ Outra causa…</option>';
$('incImp').innerHTML = IMPACTOS.map(t => `<button type="button" class="pill" data-inc-imp="${t}" aria-pressed="${R.impacto === t}">${t}</button>`).join('');
$('incCanais').innerHTML = CANAIS.map(t => `<button type="button" class="pill" data-inc-can="${esc(t)}" aria-pressed="${R.canais.includes(t)}">${esc(t)}</button>`).join('');
$('incAnx').innerHTML = anexosHTML(R.anexos, true) + (ENV ? `<div class="mut" style="font-size:12px;margin-top:6px">Anexando ${ENV}…</div>` : '');
carregarImgs($('incAnx'));
$('incSalvar').disabled = ENV > 0;
}
$('incCatSel').onchange = e => {
if(e.target.value === '__nova'){ e.target.value = R.categoria || ''; $('incCatNovaBox').hidden = false; $('incCatNova').focus(); return; }
R.categoria = e.target.value;
};
$('incCatAdd').onclick = () => {
const t = $('incCatNova').value.trim(); if(!t) return;
const ja = todasCats().find(x => norm(x) === norm(t));
const nome = ja || t.charAt(0).toUpperCase() + t.slice(1);
if(!ja){ base().cats.push(nome); salvar(); }
R.categoria = nome; $('incCatNovaBox').hidden = true; $('incCatNova').value = ''; formI();
};
$('incCatNova').onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); $('incCatAdd').click(); } };
$('incImp').onclick = e => { const b = e.target.closest('[data-inc-imp]'); if(b){ R.impacto = b.dataset.incImp; formI(); } };
$('incCanais').onclick = e => { const b = e.target.closest('[data-inc-can]'); if(!b) return; const t = b.dataset.incCan; R.canais = R.canais.includes(t) ? R.canais.filter(x => x !== t) : R.canais.concat(t); formI(); };
$('incAnx').onclick = e => {
const rm = e.target.closest('[data-inc-rm]'); if(rm){ e.preventDefault(); e.stopPropagation(); R.anexos.splice(+rm.dataset.incRm, 1); formI(); return; }
const a = e.target.closest('[data-inc-arq]'); if(a) abrirArq(a.dataset.incArq);
};
async function anexar(files){
files = [...(files || [])].filter(Boolean); if(!files.length) return;
if(!window.SG_anexos){ toast('Anexos indisponíveis agora.'); return; }
for(const f of files){
ENV++; formI();
try{
const ext = (f.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
const nome = f.name && f.name !== 'image.png' ? f.name : 'print-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.' + ext;
const id = await SG_anexos.guardar(f);
R.anexos.push({ id, nome, tipo:f.type || '', tamanho:f.size || 0 });
}catch(_){ toast('Não consegui anexar ' + (f.name || 'o arquivo') + '.'); }
ENV--; formI();
}
}
$('incArq').onchange = e => { anexar(e.target.files); e.target.value = ''; };
const drop = $('incDrop');
drop.ondragover = e => { e.preventDefault(); drop.classList.add('on'); };
drop.ondragleave = () => drop.classList.remove('on');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('on'); anexar(e.dataTransfer.files); };
$('dlgInc').addEventListener('paste', e => { const fs = [...((e.clipboardData && e.clipboardData.files) || [])]; if(fs.length){ e.preventDefault(); anexar(fs); } });

function quem(){
try{ const u = JSON.parse(localStorage.getItem('sc-usuario') || 'null'); if(u && (u.nome || u.email)) return u.nome || u.email; }catch(_){}
return '';
}
$('fInc').addEventListener('submit', e => {
e.preventDefault();
const titulo = $('incTitulo').value.trim(), data = $('incData').value;
if(!titulo){ toast('Dê um título curto ao incidente.'); return; }
if(!data){ toast('Informe a data em que começou.'); return; }
let fim = $('incFim').value;
if(fim && fim < data){ toast('A data de término está antes do início.'); return; }
const status = $('incStatus').value;
if(fim === data) fim = '';
const d = { titulo, data, hora:$('incHora').value, dataFim:fim, status, categoria:R.categoria || 'Outro', impacto:R.impacto, canais:R.canais.slice(),
volume:$('incVol').value, media:$('incMedia').value, oque:$('incOque').value.trim(), porque:$('incPorque').value.trim(),
acoes:$('incAcoes').value.trim(), pedidos:$('incPedidos').value.trim(), anexos:R.anexos.slice() };
if(d.media) base().ultimaMedia = d.media;
if(ED){ // a sincronização pode ter trocado a lista com a janela aberta: grava no registro atual
const at = lista().find(x => x.id === ED.id), ed = { editadoEm:new Date().toISOString() };
if(at) Object.assign(at, d, ed); else lista().push(Object.assign({}, ED, d, ed));
}
else lista().push(Object.assign({ id:uid(), criadoEm:new Date().toISOString(), por:quem() }, d));
salvar(); $('dlgInc').close(); render();
toast(ED ? 'Incidente atualizado.' : 'Incidente registrado.');
});
$('incCancelar').onclick = () => $('dlgInc').close();
$('incExcluir').onclick = () => {
if(!ED) return;
if($('incExcluir').dataset.c !== '1'){ $('incExcluir').dataset.c = '1'; $('incExcluir').textContent = 'Confirmar: mandar para a lixeira'; return; }
base().lista = lista().filter(i => i.id !== ED.id); salvar(); $('dlgInc').close(); render(); toast('Incidente na lixeira. Dá para recuperar em Lixeira e cópias.');
};

/* ---------- liga tudo ---------- */
const renderAnt = render;
render = function(){ renderAnt.apply(this, arguments); try{ if(ABA === 'incidentes') desenhar(); }catch(err){ console.error(err); } };

window.SG_incidentes = {
lista: () => lista().map(i => Object.assign({}, i)),
naData: d => lista().filter(i => cobre(i, d)).map(i => ({ titulo:i.titulo, categoria:i.categoria, impacto:i.impacto, oque:i.oque, porque:i.porque })),
abrir(d){ DIA = d || ''; irAba('incidentes'); }
};
base();
})();
