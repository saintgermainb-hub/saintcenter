/* Agenda Coordenação · Cofre: Meus acessos + Meu 1:1 (anotações para conversar com a liderança)
Guarda logins e senhas criptografados (AES-GCM 256) com uma senha mestra que só existe na cabeça da dona.
A chave é derivada no navegador (PBKDF2, 310 mil voltas) e nunca é salva nem enviada: no servidor e no
GitHub só fica texto embaralhado. Tranca sozinho após 5 min sem uso ou ao trocar de aba por mais de 1 min.
Os campos daqui levam data-sem-corretor: o corretor manda texto para um serviço externo e nada do cofre pode sair. */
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
const notas = () => { if(!Array.isArray(DB.cofre11)) DB.cofre11 = []; return DB.cofre11; };
const chaveInfo = () => (DB.cofreChave && DB.cofreChave.sal) ? DB.cofreChave : null;

let CHAVE_MEM = null, ABERTOS = [], BUSCA = '', VER = {}, tOcioso = null, tEsc = null;
// Meu 1:1
const PESSOAS = ['Gerente', 'Diretora', 'Diretor'], SO_MIM = 'Só para mim';
const TIPOS11 = ['Preciso falar', 'Pontual', 'Pedido / apoio', 'Decisão', 'Ideia', 'Desabafo'];
const RASC0 = () => ({ texto:'', com:PESSOAS[0], tipo:TIPOS11[0], urg:false, outra:'' });
let VISTA = 'acessos', NOTAS = [], QUEM = '', VERFALADOS = false, RASC = RASC0();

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
const assinatura = () => lista().concat(notas()).map(x => x.id + x.em).join();
let ASSIN = '', SAL_MEM = '';
async function carregarAbertos(){
  const chave = CHAVE_MEM, ass = assinatura(), out = [], ns = [];
  for(const x of lista()){
    try{ out.push(Object.assign({ id:x.id, em:x.em }, await decifrar(chave, x))); }catch(_){ out.push({ id:x.id, em:x.em, nome:'(não consegui abrir este item)', erro:true }); }
  }
  for(const x of notas()){
    try{ ns.push(Object.assign({ id:x.id, em:x.em }, await decifrar(chave, x))); }catch(_){ ns.push({ id:x.id, em:x.em, texto:'(não consegui abrir esta anotação)', com:SO_MIM, erro:true }); }
  }
  if(CHAVE_MEM !== chave) return;   // trancou enquanto abria: não deixa nada aberto na memória
  ABERTOS = out; NOTAS = ns; ASSIN = ass; SAL_MEM = chaveInfo().sal;
}
function trancar(msg, semGuardar){
  if(!semGuardar) guardarPendente();
  CHAVE_MEM = null; ABERTOS = []; NOTAS = []; VER = {}; RASC = RASC0(); QUEM = ''; BUSCA = '';
  ['fCofreItem','fCofreNota','fCofreTroca'].forEach(id => { const f = document.getElementById(id); if(f) f.reset(); });
  ['dlgCofreItem','dlgCofreTroca','dlgCofreNota'].forEach(id => { const d = document.getElementById(id); if(d && d.open) d.close(); });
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
.cf-sub,.n11-fil{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.cf-sub button,.n11-fil button{border:1px solid #f2d3e6;background:#fff;color:var(--g1);border-radius:999px;padding:8px 15px;font-size:11px;letter-spacing:.08em}
.cf-sub button[aria-pressed=true],.n11-fil button[aria-pressed=true]{background:var(--rosa-claro);border-color:var(--rosa);color:var(--fg)}
.n11-novo{background:var(--rosa-bg);border:1px solid #f4dcea;border-radius:14px;padding:14px;margin-bottom:18px}
.n11-op{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}
.n11-op select,.n11-op input[type=text]{width:auto;flex:1 1 150px;max-width:220px}
.n11-op label,.n11-chk{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--g1)}
.n11-op input[type=checkbox],.n11-chk input{width:auto}
.n11-op .btn{margin-left:auto}
.n11-it{display:flex;gap:12px;align-items:flex-start;border:1px solid #f4dcea;border-radius:14px;padding:14px 16px;background:#fff;margin-bottom:8px}
.n11-it.urg{border-left:3px solid var(--rosa)}
.n11-it .b{flex:1;min-width:0}
.n11-it .tx{font-size:14.5px;line-height:1.5;white-space:pre-wrap;word-break:break-word}
.n11-it.ok .tx{color:var(--g2)}
.n11-meta{margin-top:6px;font-size:11.5px;color:var(--g2)}
.n11-comb{margin-top:8px;font-size:13px;line-height:1.5;color:var(--g1);background:#faf7fb;border-radius:10px;padding:8px 11px;white-space:pre-wrap;word-break:break-word}
.n11-ac{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.n11-tit{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:18px 0 10px}
@media(max-width:640px){.n11-it{flex-direction:column}.n11-ac{justify-content:flex-start}.n11-op .btn{margin-left:0;width:100%}}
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
render = function(){ renderAnt.apply(this, arguments);
  // senha mestra trocada em outro aparelho: a chave daqui não vale mais
  if(CHAVE_MEM && SAL_MEM && chaveInfo() && chaveInfo().sal !== SAL_MEM){ trancar('A senha mestra foi trocada em outro aparelho. Destranque de novo.', true); return; }
  if(!sec.hidden && CHAVE_MEM && assinatura() !== ASSIN) carregarAbertos().then(desenhar); };

function desenhar(){
  if(sec.hidden) return;
  if(!chaveInfo()){
    sec.innerHTML = `<div class="card"><div class="cf-trava">${CADEADO}
      <span class="k">Cofre</span><h2>Criar senha mestra</h2>
      <div class="mut" style="font-size:13px">Ela tranca e destranca os seus logins e as anotações do seu 1:1. Use uma que você não usa em nenhum outro lugar.</div>
      <form id="cfCriar"><input type="password" id="cfS1" placeholder="Senha mestra (mín. 10 caracteres)" autocomplete="new-password" minlength="10" required>
      <input type="password" id="cfS2" placeholder="Repita a senha mestra" autocomplete="new-password" required style="margin-top:0">
      <button class="btn" style="width:100%">Criar cofre</button></form>
      <div class="cf-aviso"><b>Importante:</b> a senha mestra não fica guardada em lugar nenhum, nem no servidor. Se esquecer, ninguém consegue recuperar os acessos e as anotações do cofre, nem a TI. Anote num lugar seguro fora do computador.</div>
    </div></div>`;
    return;
  }
  if(!CHAVE_MEM){
    sec.innerHTML = `<div class="card"><div class="cf-trava">${CADEADO}
      <span class="k">Cofre</span><h2>Cofre trancado</h2>
      <div class="mut" style="font-size:13px">Seus acessos e o seu 1:1, criptografados.</div>
      <form id="cfAbrir"><input type="password" id="cfS" placeholder="Senha mestra" autocomplete="current-password" required>
      <button class="btn" style="width:100%">Destrancar</button></form>
    </div></div>`;
    setTimeout(() => { const i = $('cfS'); if(i) i.focus(); }, 30);
    return;
  }
  if(VISTA === '1a1'){ desenhar11(); return; }
  const q = norm(BUSCA);
  const l = ABERTOS.filter(x => !q || norm([x.nome, x.grupo, x.usuario, x.link, x.obs].join(' ')).includes(q))
    .sort((a, b) => String(a.grupo || '').localeCompare(String(b.grupo || ''), 'pt-BR') || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'));
  sec.innerHTML = `<div class="card">${subAbas()}
    <div class="cf-cab"><div><span class="k">Cofre · destrancado</span><h2>Meus acessos</h2>
      <div class="mut" style="font-size:12px">${ABERTOS.length} acesso(s) · tranca sozinho após 5 min sem uso</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost min" data-cf="troca">Trocar senha mestra</button><button class="btn ghost min" data-cf="trancar">Trancar</button><button class="btn" data-cf="novo">+ Novo acesso</button></div></div>
    <div class="cf-fil"><input type="search" id="cfBusca" placeholder="Buscar sistema, usuário, grupo…" value="${esc(BUSCA)}" autocomplete="off"></div>
    ${l.length ? `<div class="cf-grid">${l.map(cartao).join('')}</div>` : `<div class="vazio">${ABERTOS.length ? 'Nada com essa busca.' : 'Nenhum acesso ainda. Use “Novo acesso” para guardar o primeiro login.'}</div>`}
  </div>`;
}
const subAbas = () => `<div class="cf-sub">${[['acessos', 'Meus acessos'], ['1a1', 'Meu 1:1']].map(([v, t]) => `<button data-cf-vista="${v}" aria-pressed="${VISTA === v}">${t}</button>`).join('')}</div>`;

/* ---------- Meu 1:1 ---------- */
const pessoas11 = () => PESSOAS.concat(Array.from(new Set(NOTAS.map(n => n.com).filter(c => c && c !== SO_MIM && !PESSOAS.includes(c)))).sort((a, b) => a.localeCompare(b, 'pt-BR')));
const opcoes = (l, v) => l.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
const opPessoas = v => opcoes(pessoas11().concat(SO_MIM), v) + `<option value="+"${v === '+' ? ' selected' : ''}>Outra pessoa…</option>`;
function desenhar11(){
  const foco = document.activeElement && document.activeElement.id, pos = foco === 'n11Texto' ? $('n11Texto').selectionStart : 0;
  const pend = NOTAS.filter(n => !n.falado), ve = n => !QUEM || n.com === QUEM;
  const ab = pend.filter(ve).sort((a, b) => (b.urg ? 1 : 0) - (a.urg ? 1 : 0) || String(a.criado || '').localeCompare(String(b.criado || '')));
  const fe = NOTAS.filter(n => n.falado && ve(n)).sort((a, b) => String(b.falado).localeCompare(String(a.falado)));
  const filtros = [''].concat(pessoas11(), SO_MIM);
  sec.innerHTML = `<div class="card">${subAbas()}
    <div class="cf-cab"><div><span class="k">Cofre · só você vê</span><h2>Meu 1:1</h2>
      <div class="mut" style="font-size:12px">O que eu não quero esquecer de falar · tranca sozinho após 5 min sem uso</div></div>
      <button class="btn ghost min" data-cf="trancar">Trancar</button></div>
    <form id="n11Novo" class="n11-novo" autocomplete="off">
      <textarea id="n11Texto" rows="3" data-sem-corretor spellcheck="false" aria-label="Nova anotação" placeholder="Anote do seu jeito. Ninguém mais lê isto.">${esc(RASC.texto)}</textarea>
      <div class="n11-op"><select id="n11Com" aria-label="Com quem">${opPessoas(RASC.com)}</select>
        <input type="text" id="n11Outra" data-sem-corretor spellcheck="false" aria-label="Nome da outra pessoa" placeholder="Nome" value="${esc(RASC.outra)}"${RASC.com === '+' ? '' : ' hidden'}>
        <select id="n11Tipo" aria-label="Tipo">${opcoes(TIPOS11, RASC.tipo)}</select>
        <label><input type="checkbox" id="n11Urg"${RASC.urg ? ' checked' : ''}> Prioridade</label>
        <button class="btn">Anotar</button></div></form>
    <div class="n11-fil">${filtros.map(p => `<button data-n11-q="${esc(p)}" aria-pressed="${QUEM === p}">${esc(p || 'Todos')} · ${pend.filter(n => !p || n.com === p).length}</button>`).join('')}</div>
    ${ab.length ? ab.map(nota11).join('') : `<div class="vazio">${QUEM ? 'Nada pendente aqui.' : 'Nada pendente. Anote acima o que quiser levar para a próxima conversa.'}</div>`}
    ${fe.length ? `<div class="n11-tit"><span class="k">Já conversado · ${fe.length}</span><button class="btn ghost min" data-n11-fe>${VERFALADOS ? 'Esconder' : 'Mostrar'}</button></div>${VERFALADOS ? fe.map(nota11).join('') : ''}` : ''}
  </div>`;
  if(foco && /^n11/.test(foco) && $(foco)){ $(foco).focus(); if(foco === 'n11Texto') $(foco).setSelectionRange(pos, pos); }
}
function nota11(n){
  const id = esc(n.id);
  if(n.erro) return `<div class="n11-it"><div class="b"><div class="tx">${esc(n.texto)}</div></div><div class="n11-ac"><button class="btn ghost min" data-n11-del="${id}">Apagar</button></div></div>`;
  return `<div class="n11-it${n.urg && !n.falado ? ' urg' : ''}${n.falado ? ' ok' : ''}"><div class="b"><div class="tx">${esc(n.texto)}</div>
    <div class="n11-meta">${[n.urg ? 'Prioridade' : '', n.com, n.tipo, 'anotado em ' + quando(n.criado), n.falado ? 'conversado em ' + quando(n.falado) : ''].filter(Boolean).map(esc).join(' · ')}</div>
    ${n.comb ? `<div class="n11-comb"><b>Combinado:</b> ${esc(n.comb)}</div>` : ''}</div>
    <div class="n11-ac"><button class="btn ghost min" data-n11-ed="${id}">Editar</button>${n.falado ? `<button class="btn ghost min" data-n11-volta="${id}">Reabrir</button>` : n.com === SO_MIM ? '' : `<button class="btn min" data-n11-ok="${id}">Já falei</button>`}</div></div>`;
}
async function gravarNota(n, chave){
  const { id, em, erro, ...d } = n, agora = new Date().toISOString();
  const c = await cifrar(chave, d), reg = { id, em:agora, iv:c.iv, ct:c.ct };
  const i = notas().findIndex(y => y.id === id);
  if(i >= 0) notas()[i] = reg; else notas().push(reg);
  salvar();
  if(CHAVE_MEM !== chave) return;
  const ab = Object.assign({ id, em:agora }, d), j = NOTAS.findIndex(y => y.id === id);
  if(j >= 0) NOTAS[j] = ab; else NOTAS.push(ab);
  ASSIN = assinatura();
}
const notaDoRasc = () => ({ id:uid(), texto:RASC.texto.trim(), com:RASC.com === '+' ? (RASC.outra.trim() || SO_MIM) : RASC.com, tipo:RASC.tipo, urg:RASC.urg, criado:new Date().toISOString() });
function notaDoDialogo(){
  const n = NOTAS.find(y => y.id === EDIT11); if(!n) return null;
  const com = $('n1Com').value === '+' ? ($('n1Outra').value.trim() || n.com) : $('n1Com').value;
  const o = Object.assign({}, n, { texto:$('n1Texto').value.trim() || n.texto, com, tipo:$('n1Tipo').value, urg:$('n1Urg').checked, comb:$('n1Comb').value.trim() });
  if(FALEI) o.falado = new Date().toISOString();
  return o;
}
// trancou sozinho no meio de uma anotação: guarda criptografado antes de fechar, para não perder o texto
function guardarPendente(){
  if(!CHAVE_MEM) return;
  if(RASC.texto.trim()) gravarNota(notaDoRasc(), CHAVE_MEM);
  const d = $('dlgCofreNota');
  if(d && d.open){ FALEI = false; const n = notaDoDialogo(); if(n) gravarNota(n, CHAVE_MEM); }
}
let EDIT11 = null, FALEI = false;
function abrirNota(id, falei){
  const n = NOTAS.find(y => y.id === id); if(!n) return;
  EDIT11 = id; FALEI = !!falei;
  $('n1Tit').textContent = falei ? 'Já falei sobre isso' : 'Editar anotação';
  $('n1Texto').value = n.texto; $('n1Com').innerHTML = opPessoas(n.com); $('n1Tipo').innerHTML = opcoes(TIPOS11, n.tipo);
  $('n1Outra').value = ''; $('n1Outra').hidden = true; $('n1Urg').checked = !!n.urg; $('n1Comb').value = n.comb || '';
  $('n1Campos').hidden = !!falei; $('n1CombCx').hidden = !falei && !n.falado; $('n1Apagar').hidden = !!falei;
  $('n1Salvar').textContent = falei ? 'Concluir' : 'Salvar';
  $('dlgCofreNota').showModal(); $(falei ? 'n1Comb' : 'n1Texto').focus();
}
function apagarNota(id){
  if(!confirmarApagar({ id })) return;
  DB.cofre11 = notas().filter(y => y.id !== id); NOTAS = NOTAS.filter(y => y.id !== id); ASSIN = assinatura();
  salvar(); if($('dlgCofreNota').open) $('dlgCofreNota').close(); desenhar(); toast('Anotação apagada.');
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
    CHAVE_MEM = await criarCofre(a); ABERTOS = []; NOTAS = []; SAL_MEM = chaveInfo().sal; ASSIN = assinatura(); mexeu(); desenhar(); toast('Cofre criado.');
  }
  if(e.target.id === 'n11Novo'){
    if(!CHAVE_MEM) return;
    if(!RASC.texto.trim()){ toast('Escreva a anotação primeiro.'); $('n11Texto').focus(); return; }
    if(RASC.com === '+' && !RASC.outra.trim()){ toast('Diga o nome da pessoa.'); $('n11Outra').focus(); return; }
    const n = notaDoRasc(); RASC = Object.assign(RASC0(), { com:n.com, tipo:n.tipo }); if(QUEM && QUEM !== n.com) QUEM = '';
    await gravarNota(n, CHAVE_MEM); desenhar(); if($('n11Texto')) $('n11Texto').focus(); toast('Anotado.');
  }
  if(e.target.id === 'cfAbrir'){
    const bt = e.target.querySelector('button'); bt.disabled = true; bt.textContent = 'Abrindo…';
    const ch = await abrirCom($('cfS').value);
    if(!ch){ bt.disabled = false; bt.textContent = 'Destrancar'; $('cfS').value = ''; $('cfS').focus(); toast('Senha mestra incorreta.'); return; }
    CHAVE_MEM = ch; await carregarAbertos(); mexeu(); desenhar();
  }
});
function lerRasc(e){
  if(!/^n11/.test(e.target.id || '') || !$('n11Texto')) return;
  RASC = { texto:$('n11Texto').value, com:$('n11Com').value, tipo:$('n11Tipo').value, urg:$('n11Urg').checked, outra:$('n11Outra').value };
  if(e.target.id === 'n11Com'){ $('n11Outra').hidden = RASC.com !== '+'; if(RASC.com === '+') $('n11Outra').focus(); }
}
sec.addEventListener('change', lerRasc);
sec.addEventListener('input', lerRasc);
sec.addEventListener('input', e => { if(e.target.id === 'cfBusca'){ BUSCA = e.target.value; const p = e.target.selectionStart; desenhar(); const i = $('cfBusca'); i.focus(); try{ i.setSelectionRange(p, p); }catch(_){} } });
sec.addEventListener('click', async e => {
  const cp = e.target.closest('[data-cf-cp]');
  if(cp){ const [t, id] = cp.dataset.cfCp.split(':'); const x = ABERTOS.find(y => y.id === id); if(!x) return;
    try{ await navigator.clipboard.writeText(t === 's' ? x.senha : x.usuario); toast(t === 's' ? 'Senha copiada.' : 'Usuário copiado.'); }catch(_){ toast('Não consegui copiar.'); } return; }
  const v = e.target.closest('[data-cf-ver]'); if(v){ VER[v.dataset.cfVer] = !VER[v.dataset.cfVer]; desenhar(); return; }
  const ed = e.target.closest('[data-cf-ed]'); if(ed){ abrirItem(ABERTOS.find(y => y.id === ed.dataset.cfEd)); return; }
  const del = e.target.closest('[data-cf-del]'); if(del){ apagar(del.dataset.cfDel); return; }
  const vi = e.target.closest('[data-cf-vista]'); if(vi){ VISTA = vi.dataset.cfVista; desenhar(); return; }
  const q = e.target.closest('[data-n11-q]'); if(q){ QUEM = q.dataset.n11Q; if(QUEM && !RASC.texto.trim()) RASC.com = QUEM; desenhar(); return; }
  if(e.target.closest('[data-n11-fe]')){ VERFALADOS = !VERFALADOS; desenhar(); return; }
  const n = e.target.closest('[data-n11-ed],[data-n11-ok],[data-n11-volta],[data-n11-del]');
  if(n){ const d = n.dataset;
    if(d.n11Ed) abrirNota(d.n11Ed);
    if(d.n11Ok) abrirNota(d.n11Ok, true);
    if(d.n11Del) apagarNota(d.n11Del);
    if(d.n11Volta){ const x = NOTAS.find(y => y.id === d.n11Volta); if(x){ await gravarNota(Object.assign({}, x, { falado:'' }), CHAVE_MEM); desenhar(); } }
    return; }
  const b = e.target.closest('[data-cf]'); if(!b) return;
  if(b.dataset.cf === 'novo') abrirItem(null);
  if(b.dataset.cf === 'trancar') trancar('Cofre trancado.');
  if(b.dataset.cf === 'troca'){ $('fCofreTroca').reset(); $('dlgCofreTroca').showModal(); }
});

/* ---------- diálogos ---------- */
document.body.insertAdjacentHTML('beforeend', `
<dialog id="dlgCofreItem"><form class="dlg" id="fCofreItem" method="dialog" autocomplete="off">
  <h3 id="cfTit">Novo acesso</h3>
  <label class="c"><span class="k">Sistema / site</span><input id="cfNome" data-sem-corretor spellcheck="false" required placeholder="Ex.: AvantDesk, Reclame Aqui, WMS"></label>
  <label class="c"><span class="k">Grupo (opcional)</span><input id="cfGrupo" data-sem-corretor spellcheck="false" list="cfGrupos" placeholder="Ex.: Atendimento, Marketplaces, E-mail"><datalist id="cfGrupos"></datalist></label>
  <label class="c"><span class="k">Link (opcional)</span><input id="cfLink" data-sem-corretor spellcheck="false" placeholder="https://"></label>
  <label class="c"><span class="k">Usuário / e-mail</span><input id="cfUsu" data-sem-corretor spellcheck="false" autocomplete="off"></label>
  <label class="c"><span class="k">Senha</span><div class="cf-gera"><input id="cfSen" data-sem-corretor spellcheck="false" type="password" autocomplete="new-password"><button type="button" class="btn ghost min" id="cfVerSen">Ver</button><button type="button" class="btn ghost min" id="cfGerar">Gerar</button></div></label>
  <label class="c"><span class="k">Observações (opcional)</span><textarea id="cfObs" data-sem-corretor spellcheck="false" rows="2" placeholder="Ex.: 2FA no celular da coordenação, PIN, quem mais usa"></textarea></label>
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
</form></dialog>
<dialog id="dlgCofreNota"><form class="dlg" id="fCofreNota" method="dialog" autocomplete="off">
  <h3 id="n1Tit">Editar anotação</h3>
  <label class="c"><span class="k">Anotação</span><textarea id="n1Texto" rows="4" data-sem-corretor spellcheck="false"></textarea></label>
  <div id="n1Campos"><div class="n11-op" style="margin-top:0"><select id="n1Com" aria-label="Com quem"></select><input type="text" id="n1Outra" data-sem-corretor spellcheck="false" aria-label="Nome da outra pessoa" placeholder="Nome" hidden><select id="n1Tipo" aria-label="Tipo"></select>
    <label><input type="checkbox" id="n1Urg"> Prioridade</label></div></div>
  <label class="c" id="n1CombCx"><span class="k">O que ficou combinado (opcional)</span><textarea id="n1Comb" rows="3" data-sem-corretor spellcheck="false" placeholder="Ex.: retorno até sexta, ela vai levar para a diretoria"></textarea></label>
  <div style="display:flex;gap:8px;justify-content:space-between;margin-top:8px">
    <button type="button" class="btn ghost min" id="n1Apagar">Apagar</button>
    <span style="display:flex;gap:8px;margin-left:auto"><button type="button" class="btn ghost" id="n1Cancelar">Cancelar</button><button class="btn" id="n1Salvar">Salvar</button></span>
  </div>
</form></dialog>`);
$('n1Cancelar').onclick = () => $('dlgCofreNota').close();
$('n1Apagar').onclick = () => { if(EDIT11) apagarNota(EDIT11); };
$('n1Com').onchange = () => { $('n1Outra').hidden = $('n1Com').value !== '+'; if(!$('n1Outra').hidden) $('n1Outra').focus(); };
$('fCofreNota').addEventListener('submit', async e => {
  e.preventDefault(); const n = CHAVE_MEM && notaDoDialogo(); if(!n){ $('dlgCofreNota').close(); return; }
  const falei = FALEI; await gravarNota(n, CHAVE_MEM);
  $('dlgCofreNota').close(); desenhar(); toast(falei ? 'Marcado como conversado.' : 'Anotação salva.');
});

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
  if(ABERTOS.concat(NOTAS).some(x => x.erro)){ toast('Algum item não abriu; troca cancelada para não perder dados.'); return; }
  // cifra tudo com a chave nova antes de trocar, e só então grava de uma vez
  const sal = crypto.getRandomValues(new Uint8Array(16)), nova = await derivar(b, sal), v = await cifrar(nova, { ok:'cofre-saint' });
  const novos = [], novas = [];
  for(const x of ABERTOS){ const { id, em, ...d } = x; const cc = await cifrar(nova, d); novos.push({ id, em, iv:cc.iv, ct:cc.ct }); }
  for(const x of NOTAS){ const { id, em, ...d } = x; const cc = await cifrar(nova, d); novas.push({ id, em, iv:cc.iv, ct:cc.ct }); }
  // o que está na lixeira do cofre também passa para a senha nova, para continuar recuperável
  for(const e of (DB.lixeira || []).filter(e => e.col === 'cofre' || e.col === 'cofre11')){ try{ const cc = await cifrar(nova, await decifrar(atual, e.dado)); e.dado = Object.assign({}, e.dado, { iv:cc.iv, ct:cc.ct }); }catch(_){} }
  DB.cofreChave = { sal:b64(sal), voltas:VOLTAS, iv:v.iv, ct:v.ct, criadoEm:new Date().toISOString() };
  DB.cofre = novos; DB.cofre11 = novas; CHAVE_MEM = nova; SAL_MEM = DB.cofreChave.sal; ASSIN = assinatura(); salvar();
  $('dlgCofreTroca').close(); desenhar(); toast('Senha mestra trocada.');
});
})();
