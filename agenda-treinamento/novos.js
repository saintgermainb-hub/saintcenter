/* Novos colaboradores · a mesma tela na Agenda Coordenação e na Agenda Treinamento.
   Quem começa em teste, os 3 dias, e a resposta de cada dia com o motivo.
   Uso: SG_novos.ligar({ call, toast, mudou, cores }) e SG_novos.em(elemento). */
window.SG_novos = (() => {
  let H = null, L = null, ERRO = '', FIL = 'andamento', BUSCA = '', AB = '', RAIZ = null, ultima = 0, lendo = false;
  const R = {}, OCUP = new Set(); // R = respostas ainda não salvas
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const p2 = n => String(n).padStart(2, '0'), hoje = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const limpo = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const dia = s => { if(!s) return ''; const [a, m, d] = s.split('-').map(Number), x = new Date(a, m - 1, d); return ['dom','seg','ter','qua','qui','sex','sáb'][x.getDay()] + ', ' + p2(d) + '/' + p2(m) + (a !== new Date().getFullYear() ? '/' + a : ''); };
  const hora = d => d.ini && d.fim ? d.ini + ' às ' + d.fim : d.ini ? 'a partir das ' + d.ini : d.fim ? 'até ' + d.fim : '';
  const PERG = ['Vai avançar para o dia 2?', 'Vai avançar para o dia 3?', 'Aprovar para contratação?'];
  const SETORES = ['Rastreio','Trocas','Marketplace','Lentes','Cancelamentos','Reclame Aqui','Customer Success'], TURNOS = ['1º turno','2º turno','Comercial'];

  /* dia em que a pessoa está (0, 1, 2) ou -1 se já terminou */
  const etapa = x => { for(let i = 0; i < 3; i++) if(x.dias[i].decisao !== 'sim') return x.dias[i].decisao ? -1 : i; return -1; };
  function situacao(x){
    if(x.dias[2].decisao) return x.dias[2].decisao === 'sim' ? ['aprovado', 'Aprovado para contratação'] : ['parou', 'Não aprovado'];
    const n = x.dias.findIndex(d => d.decisao === 'nao'); if(n >= 0) return ['parou', 'Parou no dia ' + (n + 1)];
    const e = etapa(x), d = x.dias[e].data;
    if(d && d < hoje()) return ['andamento', 'Falta responder o dia ' + (e + 1), 1];
    if(d === hoje()) return ['andamento', 'Hoje é o dia ' + (e + 1)];
    return ['andamento', d ? (e ? 'Dia ' + (e + 1) + ':' : 'Começa') + ' ' + dia(d) : 'Marcar o dia ' + (e + 1), d ? 0 : 1];
  }
  const vivos = () => (L || []).filter(x => !x.excluido);
  const doDia = d => vivos().flatMap(x => { const e = etapa(x), i = x.dias.findIndex((q, k) => q.data === d && (q.decisao || k === e)); return i < 0 ? [] : [{ id:x.id, nome:x.nome, n:i + 1, ini:x.dias[i].ini, fim:x.dias[i].fim, setor:x.setor, turno:x.turno, ok:!!x.dias[i].decisao }]; });

  const css = document.createElement('style');
  css.textContent = `
.nv,.nv-dlg{--c:#fff;--c2:#faf6f8;--fg:#221c1f;--sub:#6b5f65;--ln:#e7dbe1;--bd:#a08f97;--pb:#1a1517;--pf:#fff;--fo:#1a1517;color:var(--fg);font-size:15px;line-height:1.5;text-align:left}
.nv *,.nv-dlg *{box-sizing:border-box}
.nv h2,.nv h3,.nv-dlg h2{font-weight:400!important;margin:0!important;color:var(--fg)!important;letter-spacing:0!important;text-transform:none!important}
.nv h2{font-size:28px!important;line-height:1.2}.nv h3{font-size:20px!important;line-height:1.25;overflow-wrap:anywhere}.nv-dlg h2{font-size:24px!important}
.nv button,.nv-dlg button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--ln);background:var(--c2);color:var(--fg);border-radius:12px;padding:8px 16px;font-size:14px;line-height:1.4;min-height:40px;text-align:center}
.nv button:hover,.nv-dlg button:hover{border-color:var(--bd)}.nv button:focus-visible,.nv-dlg button:focus-visible{outline:2px solid var(--fo);outline-offset:2px}
.nv button.p,.nv-dlg button.p{background:var(--pb);border-color:var(--pb);color:var(--pf)}.nv button.l,.nv-dlg button.l{border-color:transparent;background:none;color:var(--sub);padding:8px 10px}.nv button.l:hover,.nv-dlg button.l:hover{color:var(--fg)}
.nv button[aria-pressed=true]{background:var(--pb);border-color:var(--pb);color:var(--pf)}.nv button[disabled],.nv-dlg button[disabled]{opacity:.55;cursor:default}
.nv input,.nv textarea,.nv-dlg input,.nv-dlg textarea{width:100%;margin:0;border:1px solid var(--bd)!important;background:var(--c);color:var(--fg);border-radius:12px;padding:10px 13px;font:inherit;font-size:15px;min-width:0;box-shadow:none}.nv textarea,.nv-dlg textarea{min-height:76px;resize:vertical;display:block}
.nv input:focus,.nv textarea:focus,.nv-dlg input:focus,.nv-dlg textarea:focus{outline:2px solid var(--fo);outline-offset:0}
.nv-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:16px}.nv-cab p{margin:2px 0 0;color:var(--sub);font-size:14px}
.nv-fil{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}.nv-fil input{flex:1 1 180px;width:auto}
.nv-x{background:var(--c);border:1px solid var(--ln);border-radius:20px;margin-bottom:12px;overflow:hidden}
.nv .nv-top{display:flex;width:100%;gap:10px 14px;align-items:center;border:0;border-radius:0;background:none;padding:16px 20px;text-align:left;justify-content:flex-start;flex-wrap:wrap}.nv-top>span:first-child{flex:1 1 200px;min-width:0}.nv-top b{font-weight:400;font-size:18px;display:block;overflow-wrap:anywhere}.nv-top small{color:var(--sub);font-size:13.5px;display:block}
.nv-s{border:1px solid var(--bd);border-radius:999px;padding:2px 12px;font-size:13px}.nv-s.f{background:var(--pb);border-color:var(--pb);color:var(--pf)}
.nv-pts{display:flex;gap:5px}.nv-pts i{width:26px;height:6px;border-radius:4px;background:var(--ln)}.nv-pts .sim{background:var(--pb)}.nv-pts .nao{background:repeating-linear-gradient(90deg,var(--pb) 0 4px,transparent 4px 8px)}.nv-pts .ag{box-shadow:inset 0 0 0 1.5px var(--pb)}
.nv-dt{padding:0 20px 18px}.nv-dt>p{margin:0 0 14px;color:var(--sub);white-space:pre-line;overflow-wrap:anywhere}
.nv-ds{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px}.nv-d{border:1px solid var(--ln);background:var(--c2);border-radius:16px;padding:16px;min-width:0}.nv-d.off{opacity:.72}
.nv-d small{color:var(--sub);font-size:13.5px;display:block}.nv-d .q{margin:14px 0 8px}.nv-d p{margin:6px 0;white-space:pre-line;overflow-wrap:anywhere}
.nv-sn{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}.nv-sn+textarea+button{margin-top:8px;width:100%}
.nv-ro{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;align-items:center}.nv-ro small{color:var(--sub);margin-left:auto;font-size:13px}
.nv-v{color:var(--sub);padding:10px 0}
.nv-dlg{border:1px solid var(--ln);border-radius:22px;padding:24px;width:min(560px,calc(100vw - 24px));max-width:none;background:var(--c);max-height:90vh;overflow:auto}.nv-dlg::backdrop{background:rgba(0,0,0,.6)}
.nv-dlg label{display:block;font-size:13.5px;color:var(--sub);margin-top:12px;letter-spacing:0;text-transform:none}.nv-dlg label input,.nv-dlg label textarea{margin-top:4px}
.nv-g{display:grid;gap:0 12px;grid-template-columns:1fr 1fr}.nv-g.t{grid-template-columns:1.4fr 1fr 1fr}.nv-g.t+.nv-g.t label{margin-top:8px}.nv-ch{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.nv-dlg .nv-ch button{padding:4px 12px;min-height:32px;font-size:13px}
.nv-dlg .er{background:var(--pb);color:var(--pf);border-radius:12px;padding:10px 14px;margin:14px 0 0}.nv-f{display:flex;gap:8px;justify-content:flex-end;margin-top:20px}
@media(max-width:720px){.nv input,.nv textarea,.nv-dlg input,.nv-dlg textarea{font-size:16px}.nv button{min-height:44px}.nv-g.t{grid-template-columns:1fr 1fr}.nv-g.t label:first-child{grid-column:1/-1}.nv-top{padding:14px 16px}.nv-dt{padding:0 16px 16px}.nv-dlg{padding:20px 16px}}`;
  document.head.appendChild(css);
  const dlg = document.createElement('dialog'); dlg.className = 'nv-dlg'; document.body.appendChild(dlg);

  /* ---------- servidor ---------- */
  const avisa = () => { try{ H.mudou && H.mudou(); }catch(e){ console.error(e); } };
  async function ler(){
    if(!H || lendo) return; lendo = true; ultima = Date.now();
    try{ const l = await H.call('novLer'), mudou = JSON.stringify(l) !== JSON.stringify(L); L = l; const tinha = ERRO; ERRO = ''; if(mudou || tinha){ desenhar(); avisa(); } }
    catch(e){ if(!L){ ERRO = e.servidor ? e.message : 'Não consegui carregar agora. Verifique a internet.'; desenhar(); } }
    lendo = false;
  }
  const troca = i => { L = L || []; const k = L.findIndex(x => x.id === i.id); if(k < 0) L.push(i); else L[k] = i; };
  async function gravar(x){
    const r = await H.call('novSalvar', x, x.versao || 0); troca(r.item);
    if(r.conflito) throw Object.assign(new Error('Alguém acabou de mudar este cadastro. Já atualizei a tela: confira e salve de novo.'), { servidor:true });
    return r.item;
  }
  const texto = e => e && e.servidor ? e.message : e && e.message && !/fetch|network|json/i.test(e.message) ? e.message : 'Não consegui salvar agora. O que você escreveu continua aqui.';

  /* ---------- tela ---------- */
  function cartaoDia(x, i){
    const d = x.dias[i], e = etapa(x), k = x.id + i, r = R[k], q = [dia(d.data), hora(d)].filter(Boolean).join(', ');
    const topo = `<h3>Dia ${i + 1}</h3><small>${esc(q || 'Data a marcar')}</small>`;
    if(d.decisao && !r) return `<div class="nv-d">${topo}<div class="q">${PERG[i]}</div><span class="nv-s ${d.decisao === 'sim' ? 'f' : ''}">${d.decisao === 'sim' ? (i === 2 ? 'Sim, aprovar' : 'Sim, avança') : (i === 2 ? 'Não aprovar' : 'Não avança')}</span><p>${esc(d.motivo)}</p><small>${esc(d.respPor || '')}${d.respEm ? ', ' + new Date(d.respEm).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : ''}</small>${i === 2 || !x.dias[i + 1].decisao ? `<button class="l" data-nv="alterar" data-id="${x.id}" data-i="${i}" style="margin-left:-10px">Alterar resposta</button>` : ''}</div>`;
    if(!r && i !== e) return `<div class="nv-d off">${topo}<div class="q">${e === -1 ? 'Não chegou a este dia.' : `Abre quando avançar do dia ${i}.`}</div></div>`;
    if(!r && d.data > hoje()) return `<div class="nv-d">${topo}<div class="q">A resposta abre em ${dia(d.data)}.</div></div>`;
    const v = r || { decisao:'', motivo:'' }, oc = OCUP.has(k);
    return `<div class="nv-d">${topo}<div class="q">${PERG[i]}</div><div class="nv-sn"><button data-nv="sn" data-id="${x.id}" data-i="${i}" data-v="sim" aria-pressed="${v.decisao === 'sim'}">Sim</button><button data-nv="sn" data-id="${x.id}" data-i="${i}" data-v="nao" aria-pressed="${v.decisao === 'nao'}">Não</button></div><textarea data-nvm="${x.id}" data-i="${i}" aria-label="Motivo do dia ${i + 1}" placeholder="${v.decisao === 'sim' ? (i === 2 ? 'Por que vai aprovar?' : 'Por que vai avançar?') : v.decisao === 'nao' ? (i === 2 ? 'Por que não vai aprovar?' : 'Por que não vai avançar?') : 'Explique o motivo'}">${esc(v.motivo)}</textarea><button class="p" data-nv="responder" data-id="${x.id}" data-i="${i}" ${oc ? 'disabled' : ''}>${oc ? 'Salvando…' : 'Salvar resposta'}</button>${d.decisao ? `<button class="l" data-nv="desistir" data-id="${x.id}" data-i="${i}">Cancelar</button>` : ''}</div>`;
  }
  function desenhar(){
    if(!RAIZ || !RAIZ.isConnected) return;
    if(!L){ RAIZ.innerHTML = `<div class="nv-cab"><h2>Novos colaboradores</h2></div><p class="nv-v">${esc(ERRO || 'Carregando…')}</p>${ERRO ? '<button data-nv="tentar">Tentar de novo</button>' : ''}`; return; }
    const v = vivos(), n = { andamento:0, aprovado:0, parou:0 }; v.forEach(x => n[situacao(x)[0]]++);
    const ex = L.filter(x => x.excluido), q = limpo(BUSCA).split(/\s+/).filter(Boolean);
    if(FIL === 'excluidos' && !ex.length) FIL = 'andamento';
    const chave = x => { const e = etapa(x); return e < 0 ? '9' + x.dias[0].data : (x.dias[e].data || '0'); };
    const l = (FIL === 'excluidos' ? ex : v.filter(x => FIL === 'todos' || situacao(x)[0] === FIL)).filter(x => { const t = limpo([x.nome, x.setor, x.turno, x.obs, x.por].concat(x.dias.map(d => d.motivo)).join(' ')); return q.every(p => t.includes(p)); }).sort((a, b) => FIL === 'andamento' ? chave(a).localeCompare(chave(b)) : b.dias[0].data.localeCompare(a.dias[0].data));
    const f = document.activeElement, foco = RAIZ.contains(f) ? (f.dataset.nvm ? `[data-nvm="${f.dataset.nvm}"][data-i="${f.dataset.i}"]` : f.dataset.nvb !== undefined ? '[data-nvb]' : '') : '', pos = foco ? f.selectionStart : 0;
    RAIZ.innerHTML = `<div class="nv-cab"><div><h2>Novos colaboradores</h2><p>Esta lista é a mesma para a Coordenação e para a Supervisão de Treinamento.</p></div><button class="p" data-nv="novo">Novo colaborador</button></div>
    <div class="nv-fil">${[['andamento','Em teste',n.andamento],['aprovado','Aprovados',n.aprovado],['parou','Não seguiram',n.parou],['todos','Todos',v.length]].concat(ex.length ? [['excluidos','Excluídos',ex.length]] : []).map(([k, t, c]) => `<button data-nv="fil" data-v="${k}" aria-pressed="${FIL === k}">${t} ${c}</button>`).join('')}<input type="search" data-nvb placeholder="Buscar nome, setor ou motivo" aria-label="Buscar novos colaboradores" value="${esc(BUSCA)}"></div>
    ${l.map(x => { const s = situacao(x), ab = AB === x.id, e = etapa(x); return `<article class="nv-x"><button class="nv-top" data-nv="abrir" data-id="${x.id}" aria-expanded="${ab}"><span><b>${esc(x.nome)}</b><small>${esc([x.setor, x.turno, 'começa ' + dia(x.dias[0].data)].filter(Boolean).join(' · '))}</small></span><span class="nv-pts" aria-hidden="true">${x.dias.map((d, i) => `<i class="${d.decisao || (i === e ? 'ag' : '')}"></i>`).join('')}</span><span class="nv-s ${s[0] === 'aprovado' || s[2] ? 'f' : ''}">${esc(s[1])}</span></button>
      ${ab ? `<div class="nv-dt">${x.obs ? `<p>${esc(x.obs)}</p>` : ''}<div class="nv-ds">${[0,1,2].map(i => cartaoDia(x, i)).join('')}</div><div class="nv-ro">${x.excluido ? `<button data-nv="recuperar" data-id="${x.id}">Recuperar</button>` : `<button data-nv="editar" data-id="${x.id}">Editar cadastro e dias</button><button class="l" data-nv="excluir" data-id="${x.id}">Excluir</button>`}<small>Incluído por ${esc(x.por)}</small></div></div>` : ''}</article>`; }).join('') || `<p class="nv-v">${v.length ? 'Ninguém aqui com esse filtro.' : 'Ninguém cadastrado ainda. Inclua quem vai começar em teste, com o setor, o turno e os dias.'}</p>`}`;
    if(foco){ const c = RAIZ.querySelector(foco); if(c){ c.focus(); try{ c.setSelectionRange(pos, pos); }catch(_){} } }
  }

  /* ---------- cadastro ---------- */
  function cadastro(x){
    const usados = (k, l) => [...new Set(l.concat((L || []).map(y => y[k]).filter(Boolean)))], ch = (k, l) => `<div class="nv-ch">${l.map(t => `<button type="button" data-ch="${k}" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
    const v = x || { nome:'', setor:'', turno:'', obs:'', dias:[{ data:hoje() }, {}, {}] };
    dlg.innerHTML = `<form method="dialog"><h2>${x ? 'Editar cadastro' : 'Novo colaborador'}</h2><label>Nome<input name="nome" required autocomplete="off" value="${esc(v.nome)}"></label>
      <label>Setor<input name="setor" required autocomplete="off" value="${esc(v.setor)}"></label>${ch('setor', usados('setor', SETORES))}<label>Turno<input name="turno" required autocomplete="off" value="${esc(v.turno)}"></label>${ch('turno', usados('turno', TURNOS))}
      ${[0,1,2].map(i => `<div class="nv-g t"${i ? '' : ' style="margin-top:8px"'}><label>${i ? `Dia ${i + 1}, se já souber` : 'Dia 1, quando começa'}<input type="date" name="d${i}" ${i ? '' : 'required'} value="${esc(v.dias[i].data)}"></label><label>Entra<input type="time" name="i${i}" value="${esc(v.dias[i].ini)}"></label><label>Sai<input type="time" name="f${i}" value="${esc(v.dias[i].fim)}"></label></div>`).join('')}
      <label>Observação<textarea name="obs">${esc(v.obs)}</textarea></label><p class="er" role="alert" hidden></p><div class="nv-f"><button type="button" data-fecha>Cancelar</button><button class="p" type="submit">Salvar</button></div></form>`;
    const fm = dlg.querySelector('form'), er = t => { const p = dlg.querySelector('.er'); p.textContent = t; p.hidden = !t; if(t) p.scrollIntoView({ block:'nearest' }); };
    dlg.onclick = e => { const b = e.target.closest('button'); if(!b) return; if(b.dataset.ch) fm.elements[b.dataset.ch].value = b.dataset.v; else if('fecha' in b.dataset) dlg.close(); };
    fm.onsubmit = async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(fm)), b = fm.querySelector('.p');
      const dias = [0,1,2].map(i => Object.assign({ decisao:'', motivo:'' }, x && x.dias[i], { data:f['d' + i], ini:f['i' + i], fim:f['f' + i] }));
      if(dias.some((d, i) => i && d.data && dias.slice(0, i).some(a => a.data && a.data >= d.data))) return er('Os dias precisam estar em ordem: o dia 2 depois do dia 1, e o dia 3 depois do dia 2.');
      if(dias.some(d => !d.data && (d.ini || d.fim))) return er('Há um horário sem data. Escolha o dia ou apague o horário.');
      er(''); b.disabled = true; b.textContent = 'Salvando…';
      try{ const n = await gravar({ id:x ? x.id : novoId(), versao:x && x.versao, nome:f.nome, setor:f.setor, turno:f.turno, obs:f.obs, dias, excluido:false }); AB = n.id; if(!x){ FIL = 'andamento'; BUSCA = ''; } dlg.close(); H.toast(x ? 'Cadastro atualizado' : n.nome + ' entrou na lista'); }
      catch(e2){ er(texto(e2)); const at = x && L.find(y => y.id === x.id); if(at) x = at; b.disabled = false; b.textContent = 'Salvar'; }
      desenhar(); avisa();
    };
    dlg.showModal();
  }

  /* ---------- ações ---------- */
  async function clique(e){
    const b = e.target.closest('[data-nv]'); if(!b || b.disabled) return; const s = b.dataset, x = (L || []).find(y => y.id === s.id), i = +s.i, k = s.id + s.i;
    if(s.nv === 'tentar'){ ERRO = ''; desenhar(); return ler(); }
    if(s.nv === 'novo') return cadastro();
    if(s.nv === 'fil'){ FIL = s.v; AB = ''; return desenhar(); }
    if(!x) return;
    if(s.nv === 'abrir'){ AB = AB === x.id ? '' : x.id; return desenhar(); }
    if(s.nv === 'editar') return cadastro(x);
    if(s.nv === 'sn'){ R[k] = Object.assign({ motivo:'' }, R[k], { decisao:s.v }); return desenhar(); }
    if(s.nv === 'alterar'){ R[k] = { decisao:x.dias[i].decisao, motivo:x.dias[i].motivo }; return desenhar(); }
    if(s.nv === 'desistir'){ delete R[k]; return desenhar(); }
    if(s.nv === 'excluir' && b.dataset.c !== '1'){ b.dataset.c = '1'; b.textContent = 'Confirmar exclusão'; return; }
    if(s.nv === 'excluir' || s.nv === 'recuperar'){ b.disabled = true; try{ await gravar(Object.assign({}, x, { excluido:s.nv === 'excluir' })); H.toast(s.nv === 'excluir' ? 'Excluído. Dá para recuperar em Excluídos.' : 'Recuperado'); }catch(er){ H.toast(texto(er)); } desenhar(); return avisa(); }
    if(s.nv === 'responder'){
      const r = R[k] || {}; if(!r.decisao) return H.toast('Escolha Sim ou Não'); if(!String(r.motivo || '').trim()) return H.toast('Explique o motivo antes de salvar');
      OCUP.add(k); desenhar();
      try{ const n = await gravar(Object.assign({}, x, { dias:x.dias.map((d, j) => j === i ? Object.assign({}, d, { decisao:r.decisao, motivo:r.motivo }) : d) })); delete R[k];
        H.toast('Resposta salva'); if(i < 2 && r.decisao === 'sim' && !n.dias[i + 1].data) setTimeout(() => { if(!dlg.open) cadastro(n); H.toast('Marque a data do dia ' + (i + 2)); }, 300); }
      catch(er){ H.toast(texto(er)); }
      OCUP.delete(k); desenhar(); avisa();
    }
  }
  function digita(e){ const t = e.target; if(t.dataset.nvm){ const k = t.dataset.nvm + t.dataset.i; R[k] = Object.assign({ decisao:'' }, R[k], { motivo:t.value }); } else if(t.dataset.nvb !== undefined){ BUSCA = t.value; desenhar(); } }
  const naTela = () => { if(document.visibilityState !== 'visible') return false; try{ if(window.frameElement && window.frameElement.hidden) return false; }catch(_){} return true; };

  return {
    ligar(h){ H = h; if(h.cores) Object.entries(h.cores).forEach(([k, v]) => dlg.style.setProperty(k, v)); ler(); setInterval(() => { if(naTela() && !dlg.open && !OCUP.size && Date.now() - ultima > 45000) ler(); }, 9000); },
    em(el){ if(!el.classList.contains('nv')){ el.classList.add('nv'); if(H && H.cores) Object.entries(H.cores).forEach(([k, v]) => el.style.setProperty(k, v)); el.addEventListener('click', clique); el.addEventListener('input', digita); } RAIZ = el; desenhar(); if(H && Date.now() - ultima > 20000) ler(); },
    abrir(id){ const x = (L || []).find(y => y.id === id); if(!x) return; AB = id; BUSCA = ''; FIL = situacao(x)[0]; desenhar(); },
    novo:() => cadastro(), doDia, lista:vivos, situacao,
    contas:() => { const v = vivos().filter(x => situacao(x)[0] === 'andamento'); return { teste:v.length, pendentes:v.filter(x => situacao(x)[2]).length }; }
  };
})();
