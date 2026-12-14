/* Agenda Coordenação · Cofre de acessos
Guarda logins e senhas criptografados (AES-GCM 256) com uma senha mestra que só existe na cabeça da dona.
A chave é derivada no navegador (PBKDF2, 310 mil voltas) e nunca é salva nem enviada: no servidor e no
GitHub só fica texto embaralhado. Tranca sozinho após 5 min sem uso ou ao trocar de aba por mais de 1 min. */
(function(){
if(typeof LIBERADO === 'undefined' || !LIBERADO) return;
if(!window.crypto || !crypto.subtle){ return; }

const VOLTAS = 310000, OCIOSO = 5 * 60 * 1000, ESCONDIDO = 60 * 1000;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const quando = s => s ? new Date(s).toLocaleDateString('pt-BR') : '';

/* ---------- dados (só texto criptografado) ---------- */
const lista = () => { if(!Array.isArray(DB.cofre)) DB.cofre = []; return DB.cofre; };
const chaveInfo = () => (DB.cofreChave && DB.cofreChave.sal) ? DB.cofreChave : null;

let CHAVE_MEM = null, ABERTOS = [], BUSCA = '', VER = {}, tOcioso = null, tEsc = null;

async function derivar(senha, sal){
  const base = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name:'PBKDF2', salt:sal, iterations:VOLTAS, hash:'SHA-256' }, base, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
}
async function cifrar(chave, obj){
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name:'AES-GCM', iv }, chave, enc.encode(JSON.stringify(obj)));
  return { iv:b64(iv), ct:b64(ct) };
}
async function decifrar(chave, x){
  const pt = await crypto.subtle.decrypt({ name:'AES-GCM', iv:deB64(x.iv) }, chave, deB64(x.ct));
  return JSON.parse(dec.decode(pt));
}

async function criarCofre(senha){
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const chave = await derivar(senha, sal);
  const v = await cifrar(chave, { ok:'cofre-saint' });
  DB.cofreChave = { sal:b64(sal), voltas:VOLTAS, iv:v.iv, ct:v.ct, criadoEm:new Date().toISOString() };
  salvar();
  return chave;
}
async function abrirCom(senha){
  const ci = chaveInfo();
  const chave = await derivar(senha, deB64(ci.sal));
  try{ const v = await decifrar(chave, ci); if(v.ok !== 'cofre-saint') throw 0; }catch(_){ return null; }
  return chave;
}
async function carregarAbertos(){
  const out = [];
  for(const x of lista()){
    try{ out.push(Object.assign({ id:x.id, em:x.em }, await decifrar(CHAVE_MEM, x))); }catch(_){ out.push({ id:x.id, em:x.em, nome:'(não consegui abrir este item)', erro:true }); }
  }
  ABERTOS = out;
}
function trancar(msg){
  CHAVE_MEM = null; ABERTOS = []; VER = {};
  ['dlgCofreItem','dlgCofreTroca'].forEach(id => { const d = document.getElementById(id); if(d && d.open) d.close(); });
  desenhar(); if(msg) toast(msg);
}
function mexeu(){ if(!CHAVE_MEM) return; clearTimeout(tOcioso); tOcioso = setTimeout(() => trancar('Cofre trancado por inatividade.'), OCIOSO); }
['pointerdown','keydown','scroll'].forEach(ev => document.addEventListener(ev, mexeu, { passive:true }));
document.addEventListener('visibilitychange', () => {
  clearTimeout(tEsc);
  if(document.hidden && CHAVE_MEM) tEsc = setTimeout(() => trancar(), ESCONDIDO);
});

/* ---------- estilo ---------- */
const css = document.createElement('style');
css.textContent = `
.cf-cab{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.cf-cab h2{margin:2px 0 4px}
.cf-trava{max-width:420px;margin:10px auto;text-align:center;padding:16px 6px}
.cf-trava svg{width:42px;height:42px;color:var(--g2);margin-bottom:8px}
.cf-trava input{width:100%;margin:10px 0 8px;text-align:center}
.cf-aviso{font-size:12px;line-height:1.5;color:var(--g2);background:#faf7fb;border:1px solid #f4dcea;border-radius:12px;padding:10px 12px;text-align:left;margin-top:10px}
.cf-fil{display:flex;gap:8px;align-items:center;margin-bottom:14px}
.cf-fil input{flex:1;border-radius:999px}
.cf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}
.cf-it{border:1px solid #f4dcea;border-radius:14px;padding:14px 16px;background:#fff}
.cf-it .t{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.cf-it .t b{font-weight:400;font-size:15px;word-break:break-word}
.cf-it .g{font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:var(--g2)}
.cf-ln{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:13px}
.cf-ln .k{min-width:58px;font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:var(--g3)}
.cf-ln .v{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px}
.cf-ln button{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--g2);padding:3px 6px;border-radius:8px}
.cf-ln button:hover{background:#faf7fb;color:var(--fg)}
.cf-ln a{color:inherit}
.cf-obs{margin-top:8px;font-size:12px;color:var(--g2);white-space:pre-wrap;word-break:break-word}
.cf-rod{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:10px;color:var(--g3)}
.cf-gera{display:flex;gap:6px}.cf-gera input{flex:1}
`;
document.head.appendChild(css);
const CADEADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2"/></svg>';

/* ---------- aba ---------- */
const nav = document.querySelector('nav.abas');
const bAba = document.createElement('button');
bAba.setAttribute('role','tab'); bAba.dataset.aba = 'cofre'; bAba.setAttribute('aria-selected','false'); bAba.textContent = 'Cofre';
if(nav) nav.appendChild(bAba);
const sec = document.createElement('section'); sec.id = 'aba-cofre'; sec.hidden = true;
const ancora = document.getElementById('aba-pauta11') || document.getElementById('aba-objetivos');
ancora.after(sec);
const irAbaAnt = irAba;
irAba = function(a){ irAbaAnt(a); sec.hidden = a !== 'cofre'; if(a === 'cofre') desenhar(); };
bAba.onclick = () => irAba('cofre');
// o render geral da agenda roda a cada sincronização: se chegou item novo de outro aparelho, reabre a lista
const renderAnt = render;
render = function(){ renderAnt.apply(this, arguments); if(!sec.hidden && CHAVE_MEM && lista().length !== ABERTOS.length) carregarAbertos().then(desenhar); };

function desenhar(){
  if(sec.hidden) return;
  if(!chaveInfo()){
    sec.innerHTML = `<div class="card"><div class="cf-trava">${CADEADO}
      <span class="k">Cofre de acessos</span><h2>Criar senha mestra</h2>
      <div class="mut" style="font-size:13px">Ela tranca e destranca todos os seus logins. Use uma que você não usa em nenhum outro lugar.</div>
      <form id="cfCriar"><input type="password" id="cfS1" placeholder="Senha mestra (mín. 10 caracteres)" autocomplete="new-password" minlength="10" required>
      <input type="password" id="cfS2" placeholder="Repita a senha mestra" autocomplete="new-password" required style="margin-top:0">
      <button class="btn" style="width:100%">Criar cofre</button></form>
      <div class="cf-aviso"><b>Importante:</b> a senha mestra não fica guardada em lugar nenhum, nem no servidor. Se esquecer, ninguém consegue recuperar os acessos do cofre, nem a TI. Anote num lugar seguro fora do computador.</div>
    </div></div>`;
    return;
  }
  if(!CHAVE_MEM){
    sec.innerHTML = `<div class="card"><div class="cf-trava">${CADEADO}
      <span class="k">Cofre de acessos</span><h2>Cofre trancado</h2>
      <div class="mut" style="font-size:13px">${lista().length} acesso(s) guardado(s), criptografados.</div>
      <form id="cfAbrir"><input type="password" id="cfS" placeholder="Senha mestra" autocomplete="current-password" required>
      <button class="btn" style="width:100%">Destrancar</button></form>
    </div></div>`;
    setTimeout(() => { const i = $('cfS'); if(i) i.focus(); }, 30);
    return;
  }
  const q = norm(BUSCA);
  const l = ABERTOS.filter(x => !q || norm([x.nome, x.grupo, x.usuario, x.link, x.obs].join(' ')).includes(q))
    .sort((a, b) => String(a.grupo || '').localeCompare(String(b.grupo || ''), 'pt-BR') || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'));
  sec.innerHTML = `<div class="card">
    <div class="cf-cab"><div><span class="k">Cofre de acessos · destrancado</span><h2>Meus acessos</h2>
      <div class="mut" style="font-size:12px">${ABERTOS.length} acesso(s) · tranca sozinho após 5 min sem uso</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost min" data-cf="troca">Trocar senha mestra</button><button class="btn ghost min" data-cf="trancar">Trancar</button><button class="btn" data-cf="novo">+ Novo acesso</button></div></div>
    <div class="cf-fil"><input type="search" id="cfBusca" placeholder="Buscar sistema, usuário, grupo…" value="${esc(BUSCA)}" autocomplete="off"></div>
    ${l.length ? `<div class="cf-grid">${l.map(cartao).join('')}</div>` : `<div class="vazio">${ABERTOS.length ? 'Nada com essa busca.' : 'Nenhum acesso ainda. Use “Novo acesso” para guardar o primeiro login.'}</div>`}
  </div>`;
}
function cartao(x){
  if(x.erro) return `<div class="cf-it"><div class="t"><b>${esc(x.nome)}</b></div><div class="cf-rod"><span></span><button class="btn ghost min" data-cf-del="${esc(x.id)}">Apagar</button></div></div>`;
  const link = x.link ? (/^https?:\/\//i.test(x.link) ? x.link : 'https://' + x.link) : '';
  return `<div class="cf-it">
    <div class="t"><b>${esc(x.nome || 'Sem nome')}</b>${x.grupo ? `<span class="g">${esc(x.grupo)}</span>` : ''}</div>
    ${link ? `<div class="cf-ln"><span class="k">Link</span><span class="v"><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(x.link)}</a></span></div>` : ''}
    ${x.usuario ? `<div class="cf-ln"><span class="k">Usuário</span><span class="v">${esc(x.usuario)}</span><button data-cf-cp="u:${esc(x.id)}">Copiar</button></div>` : ''}
    ${x.senha ? `<div class="cf-ln"><span class="k">Senha</span><span class="v">${VER[x.id] ? esc(x.senha) : '••••••••••'}</span><button data-cf-ver="${esc(x.id)}">${VER[x.id] ? 'Ocultar' : 'Ver'}</button><button data-cf-cp="s:${esc(x.id)}">Copiar</button></div>` : ''}
    ${x.obs ? `<div class="cf-obs">${esc(x.obs)}</div>` : ''}
    <div class="cf-rod"><span>${x.em ? 'Atualizado em ' + esc(quando(x.em)) : ''}</span><button class="btn ghost min" data-cf-ed="${esc(x.id)}">Editar</button></div>
  </div>`;
}

sec.addEventListener('submit', async e => {
  e.preventDefault();
  if(e.target.id === 'cfCriar'){
    const a = $('cfS1').value, b = $('cfS2').value;
    if(a.length < 10){ toast('Use pelo menos 10 caracteres.'); return; }
    if(a !== b){ toast('As duas senhas não estão iguais.'); return; }
    if(chaveInfo()){ desenhar(); return; }
    CHAVE_MEM = await criarCofre(a); ABERTOS = []; mexeu(); desenhar(); toast('Cofre criado.');
  }
  if(e.target.id === 'cfAbrir'){
    const bt = e.target.querySelector('button'); bt.disabled = true; bt.textContent = 'Abrindo…';
    const ch = await abrirCom($('cfS').value);
    if(!ch){ bt.disabled = false; bt.textContent = 'Destrancar'; $('cfS').value = ''; $('cfS').focus(); toast('Senha mestra incorreta.'); return; }
    CHAVE_MEM = ch; await carregarAbertos(); mexeu(); desenhar();
  }
});
sec.addEventListener('input', e => { if(e.target.id === 'cfBusca'){ BUSCA = e.target.value; const p = e.target.selectionStart; desenhar(); const i = $('cfBusca'); i.focus(); try{ i.setSelectionRange(p, p); }catch(_){} } });
sec.addEventListener('click', async e => {
  const cp = e.target.closest('[data-cf-cp]');
  if(cp){ const [t, id] = cp.dataset.cfCp.split(':'); const x = ABERTOS.find(y => y.id === id); if(!x) return;
    try{ await navigator.clipboard.writeText(t === 's' ? x.senha : x.usuario); toast(t === 's' ? 'Senha copiada.' : 'Usuário copiado.'); }catch(_){ toast('Não consegui copiar.'); } return; }
  const v = e.target.closest('[data-cf-ver]'); if(v){ VER[v.dataset.cfVer] = !VER[v.dataset.cfVer]; desenhar(); return; }
  const ed = e.target.closest('[data-cf-ed]'); if(ed){ abrirItem(ABERTOS.find(y => y.id === ed.dataset.cfEd)); return; }
  const del = e.target.closest('[data-cf-del]'); if(del){ apagar(del.dataset.cfDel); return; }
  const b = e.target.closest('[data-cf]'); if(!b) return;
  if(b.dataset.cf === 'novo') abrirItem(null);
  if(b.dataset.cf === 'trancar') trancar('Cofre trancado.');
  if(b.dataset.cf === 'troca'){ $('fCofreTroca').reset(); $('dlgCofreTroca').showModal(); }
});

/* ---------- diálogos ---------- */
document.body.insertAdjacentHTML('beforeend', `
<dialog id="dlgCofreItem"><form class="dlg" id="fCofreItem" method="dialog" autocomplete="off">
  <h3 id="cfTit">Novo acesso</h3>
  <label class="c"><span class="k">Sistema / site</span><input id="cfNome" required placeholder="Ex.: AvantDesk, Reclame Aqui, WMS"></label>
  <label class="c"><span class="k">Grupo (opcional)</span><input id="cfGrupo" list="cfGrupos" placeholder="Ex.: Atendimento, Marketplaces, E-mail"><datalist id="cfGrupos"></datalist></label>
  <label class="c"><span class="k">Link (opcional)</span><input id="cfLink" placeholder="https://"></label>
  <label class="c"><span class="k">Usuário / e-mail</span><input id="cfUsu" autocomplete="off"></label>
  <label class="c"><span class="k">Senha</span><div class="cf-gera"><input id="cfSen" type="password" autocomplete="new-password"><button type="button" class="btn ghost min" id="cfVerSen">Ver</button><button type="button" class="btn ghost min" id="cfGerar">Gerar</button></div></label>
  <label class="c"><span class="k">Observações (opcional)</span><textarea id="cfObs" rows="2" placeholder="Ex.: 2FA no celular da coordenação, PIN, quem mais usa"></textarea></label>
  <div style="display:flex;gap:8px;justify-content:space-between;margin-top:8px">
    <button type="button" class="btn ghost min" id="cfApagar">Apagar</button>
    <span style="display:flex;gap:8px"><button type="button" class="btn ghost" id="cfCancelar">Cancelar</button><button class="btn" id="cfSalvar">Salvar</button></span>
  </div>
</form></dialog>
<dialog id="dlgCofreTroca"><form class="dlg" id="fCofreTroca" method="dialog">
  <h3>Trocar senha mestra</h3>
  <label class="c"><span class="k">Senha mestra atual</span><input type="password" id="cfTa" autocomplete="current-password" required></label>
  <label class="c"><span class="k">Nova senha mestra (mín. 10)</span><input type="password" id="cfTb" autocomplete="new-password" minlength="10" required></label>
  <label class="c"><span class="k">Repita a nova</span><input type="password" id="cfTc" autocomplete="new-password" required></label>
  <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button type="button" class="btn ghost" id="cfTCancelar">Cancelar</button><button class="btn">Trocar</button></div>
</form></dialog>`);

let EDIT = null;
function abrirItem(x){
  EDIT = x ? x.id : null;
  $('cfTit').textContent = x ? 'Editar acesso' : 'Novo acesso';
  $('cfNome').value = x ? x.nome || '' : ''; $('cfGrupo').value = x ? x.grupo || '' : '';
  $('cfLink').value = x ? x.link || '' : ''; $('cfUsu').value = x ? x.usuario || '' : '';
  $('cfSen').value = x ? x.senha || '' : ''; $('cfSen').type = 'password'; $('cfVerSen').textContent = 'Ver';
  $('cfObs').value = x ? x.obs || '' : '';
  $('cfApagar').hidden = !x;
  $('cfGrupos').innerHTML = Array.from(new Set(ABERTOS.map(y => y.grupo).filter(Boolean))).map(g => `<option value="${esc(g)}">`).join('');
  $('dlgCofreItem').showModal();
}
function gerarSenha(n = 18){
  const C = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?-_';
  const r = crypto.getRandomValues(new Uint32Array(n));
  return Array.from(r, v => C[v % C.length]).join('');
}
$('cfGerar').onclick = () => { $('cfSen').value = gerarSenha(); $('cfSen').type = 'text'; $('cfVerSen').textContent = 'Ocultar'; };
$('cfVerSen').onclick = () => { const t = $('cfSen').type === 'password'; $('cfSen').type = t ? 'text' : 'password'; $('cfVerSen').textContent = t ? 'Ocultar' : 'Ver'; };
$('cfCancelar').onclick = () => $('dlgCofreItem').close();
$('cfTCancelar').onclick = () => $('dlgCofreTroca').close();
$('cfApagar').onclick = () => { if(EDIT) apagar(EDIT, true); };

$('fCofreItem').addEventListener('submit', async e => {
  e.preventDefault(); if(!CHAVE_MEM){ $('dlgCofreItem').close(); return; }
  const dados = { nome:$('cfNome').value.trim(), grupo:$('cfGrupo').value.trim(), link:$('cfLink').value.trim(), usuario:$('cfUsu').value.trim(), senha:$('cfSen').value, obs:$('cfObs').value.trim() };
  if(!dados.nome){ toast('Dê um nome ao acesso.'); return; }
  const id = EDIT || uid(), em = new Date().toISOString();
  const c = await cifrar(CHAVE_MEM, dados);
  const reg = { id, em, iv:c.iv, ct:c.ct };
  const i = lista().findIndex(y => y.id === id);
  if(i >= 0) lista()[i] = reg; else lista().push(reg);
  salvar();
  const j = ABERTOS.findIndex(y => y.id === id); const ab = Object.assign({ id, em }, dados);
  if(j >= 0) ABERTOS[j] = ab; else ABERTOS.push(ab);
  $('dlgCofreItem').close(); desenhar(); toast('Acesso salvo no cofre.');
});

function apagar(id, doDialogo){
  const x = ABERTOS.find(y => y.id === id);
  if(!confirmarApagar(x)) return;
  DB.cofre = lista().filter(y => y.id !== id); ABERTOS = ABERTOS.filter(y => y.id !== id);
  salvar(); if(doDialogo) $('dlgCofreItem').close(); desenhar(); toast('Acesso apagado.');
}
// confirmação em dois cliques no próprio botão (sem janela do navegador)
let armado = '', tArm = null;
function confirmarApagar(x){
  const id = x ? x.id : '';
  if(armado === id){ armado = ''; clearTimeout(tArm); return true; }
  armado = id; clearTimeout(tArm); tArm = setTimeout(() => armado = '', 4000);
  toast('Clique em Apagar de novo para confirmar.'); return false;
}

$('fCofreTroca').addEventListener('submit', async e => {
  e.preventDefault();
  const a = $('cfTa').value, b = $('cfTb').value, c = $('cfTc').value;
  if(b.length < 10){ toast('Use pelo menos 10 caracteres.'); return; }
  if(b !== c){ toast('As novas senhas não estão iguais.'); return; }
  const atual = await abrirCom(a); if(!atual){ toast('Senha mestra atual incorreta.'); return; }
  CHAVE_MEM = atual; await carregarAbertos();
  if(ABERTOS.some(x => x.erro)){ toast('Algum item não abriu; troca cancelada para não perder dados.'); return; }
  const nova = await criarCofre(b);
  const novos = [];
  for(const x of ABERTOS){ const { id, em, ...d } = x; const cc = await cifrar(nova, d); novos.push({ id, em, iv:cc.iv, ct:cc.ct }); }
  DB.cofre = novos; CHAVE_MEM = nova; salvar();
  $('dlgCofreTroca').close(); desenhar(); toast('Senha mestra trocada.');
});
})();
