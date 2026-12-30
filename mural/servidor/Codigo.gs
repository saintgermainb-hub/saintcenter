/* =====================================================================
   Saint Center · Mural de Avisos — servidor (Google Apps Script)
   ---------------------------------------------------------------------
   Como instalar (uma vez só):
   1. script.google.com > Novo projeto > nome "Saint Center · Mural de Avisos".
   2. Apague o conteúdo de Código.gs e cole este arquivo inteiro. Salve.
   3. Implantar > Nova implantação > tipo "App da Web"
        Executar como: Eu  ·  Quem pode acessar: Qualquer pessoa
      Autorize quando o Google pedir.
   4. Copie o link que termina em /exec e cole em mural/config.js.
   A planilha com os avisos e as leituras é criada sozinha no seu Drive
   ("Saint Center · Mural de Avisos (dados)") na primeira vez que alguém usar.
   O login é o mesmo do Saint Center: este servidor confere a sessão lá.
   As fotos dos avisos ficam na pasta "Saint Center · Mural de Avisos (fotos)",
   criada sozinha no seu Drive na primeira foto enviada. Os PDFs vão para a mesma pasta.

   Ao atualizar este arquivo: cole tudo, salve e vá em Implantar > Gerenciar
   implantações > lápis > Versão: "Nova versão" > Implantar. Assim o link /exec
   continua o mesmo. Se o Google pedir autorização nova (acesso ao Drive), aceite.

   Quem publica: coordenação (admin do Saint Center), quem tem o nível
   "Publicar" no Mural em Pessoas e acessos, e quem tem cargo de
   supervisão, liderança ou coordenação. O resto do time só lê.
   Depois que a coordenação salva a tela Permissões do mural (config.restrito), vale só
   o nível de cada pessoa em Pessoas e acessos: sem nível não entra, Visualizar lê, Publicar publica.
   Cada aviso pode ser para todos ou só para algumas pessoas (coluna "para").
   Aviso mensal (coluna "mensal" = dia do mês, ou dois dias: "29 e 30", para pegar as duas equipes da escala 12x36):
   aparece só nesses dias, todo mês, e o ciente começa do zero a cada mês (um OK vale para os dois dias).
   Em mês mais curto, valem os últimos dias do mês (29 e 30 viram 27 e 28 em fevereiro).
   Popup rosa (coluna "cor" = rosa): cobre a tela do Saint Center até a pessoa dar OK. O suporte vê toda vez que abre o
   Saint Center; liderança e supervisão (pelo cargo) veem uma vez só. A administração vê apenas o cartão no mural, sem piscar.
   ===================================================================== */

const SC_API = 'https://script.google.com/macros/s/AKfycbyWR9ceeCuNbgk_yjyzn-8mCQwCgpSVpFrn3gvsS2HGniMxP14pNNmVIRXLGqP8_F3g/exec';
const CARGOS_QUE_PUBLICAM = /supervis|l[ií]der|lideran|coordena|gerente|gest[aã]o/i;
const CATEGORIAS_PADRAO = ['Geral', 'Processo', 'Operação', 'Escala e turnos', 'RH', 'Sistemas', 'Reconhecimento'];

/* ---------------- entrada ---------------- */
function doPost(e) {
  let saida;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fn = API_FN[req.fn];
    if (!fn) throw new Error('Função desconhecida: ' + req.fn);
    const args = req.args || [];
    const ctx = sessao(args[0]);
    if (!ctx.acesso && req.fn !== 'resumo') throw new Error('Você não tem acesso ao Mural de Avisos. Fale com a coordenação.');
    saida = { ok: true, resultado: fn(ctx, ...args.slice(1)) };
  } catch (er) {
    saida = { ok: false, erro: er.message || String(er) };
  }
  return ContentService.createTextOutput(JSON.stringify(saida)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  return ContentService.createTextOutput('Saint Center · Mural de Avisos: servidor no ar.');
}

/* ---------------- sessão (login do Saint Center) ---------------- */
function sessao(token) {
  if (!token) throw new Error('Sua sessão expirou. Entre de novo pelo Saint Center.');
  const cache = CacheService.getScriptCache();
  const ck = 'tk:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  let u = null;
  const c = cache.get(ck);
  if (c) u = JSON.parse(c);
  else {
    const r = UrlFetchApp.fetch(SC_API, {
      method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({ fn: 'eu', args: [token] })
    });
    let j;
    try { j = JSON.parse(r.getContentText()); } catch (_) { throw new Error('Não consegui conferir seu login no Saint Center. Tente de novo.'); }
    if (!j.ok) throw new Error(j.erro || 'Sua sessão expirou. Entre de novo pelo Saint Center.');
    u = (j.resultado && j.resultado.usuario) || j.resultado;
    cache.put(ck, JSON.stringify(u), 300);
  }
  if (!u || !u.login) throw new Error('Sua sessão expirou. Entre de novo pelo Saint Center.');
  if (u.ativo === false) throw new Error('Seu acesso está desativado.');
  const perms = u.perms || {};
  let nivel = '';
  Object.keys(perms).forEach(k => { if (!nivel && /^mural/.test(k) && perms[k]) nivel = perms[k]; });
  const restrito = !!lerConfig().restrito;
  const publica = !!u.centerAdmin || nivel === 'admin' || (!restrito && CARGOS_QUE_PUBLICAM.test(String(u.cargo || '')));
  const acesso = !restrito || !!u.centerAdmin || !!nivel;
  registrarPessoa(u);
  if (u.centerAdmin) atualizarEquipe(token);
  return { token, u, publica, acesso, restrito };
}
function exigirPublica(ctx) {
  if (!ctx.publica) throw new Error('Só supervisão, liderança e coordenação podem publicar no mural.');
}

/* ---------------- planilha ---------------- */
const ABAS = {
  avisos: ['id', 'titulo', 'texto', 'categoria', 'prioridade', 'fixado', 'link', 'autorLogin', 'autorNome', 'criadoEm', 'editadoEm', 'status', 'expiraEm', 'fotos', 'pdfs', 'para', 'mensal', 'cor'],
  leituras: ['chave', 'avisoId', 'login', 'nome', 'em'],
  pessoas: ['login', 'nome', 'cargo', 'ultimo'],
  config: ['chave', 'json'],
  log: ['em', 'login', 'acao', 'detalhe']
};
function planilha() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PLANILHA');
  let ss = null;
  if (id) { ss = abrirSegura_(id); if (!ss) throw new Error('Os dados deste sistema estão indisponíveis agora. Nada foi apagado: tente de novo em alguns minutos ou avise a coordenação.'); }
  if (!ss) {
    ss = SpreadsheetApp.create('Saint Center · Mural de Avisos (dados)');
    props.setProperty('PLANILHA', ss.getId());
  }
  return ss;
}
function aba(nome) {
  const ss = planilha();
  let sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.getRange(1, 1, 1, ABAS[nome].length).setValues([ABAS[nome]]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A:Z').setNumberFormat('@');
    const s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Página1') || ss.getSheetByName('Planilha1');
    if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  } else if (sh.getLastColumn() < ABAS[nome].length) {
    // coluna nova (ex.: fotos) em planilha antiga: completa o cabeçalho
    sh.getRange(1, 1, 1, ABAS[nome].length).setValues([ABAS[nome]]).setFontWeight('bold');
  }
  return sh;
}
function linhas(nome) {
  const sh = aba(nome);
  const n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, ABAS[nome].length).getValues();
}
function acharLinha(nome, chave) {
  const sh = aba(nome);
  if (sh.getLastRow() < 2) return 0;
  const f = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(String(chave)).matchEntireCell(true).findNext();
  return f ? f.getRow() : 0;
}
function travar(fn) {
  const l = LockService.getScriptLock();
  if (!l.tryLock(15000)) throw new Error('Muitas gravações agora. Tente de novo em alguns segundos.');
  try { return fn(); } finally { l.releaseLock(); }
}
function agora() { return new Date().toISOString(); }
function log(ctx, acao, detalhe) {
  try { aba('log').appendRow([agora(), ctx.u.login, acao, String(detalhe || '').slice(0, 500)]); } catch (_) { }
}
function registrarPessoa(u) {
  const cache = CacheService.getScriptCache();
  if (cache.get('p:' + u.login)) return;
  cache.put('p:' + u.login, '1', 3600);
  try {
    travar(() => {
      const r = acharLinha('pessoas', u.login);
      const row = [u.login, u.nome || u.login, u.cargo || '', agora()];
      if (r) aba('pessoas').getRange(r, 1, 1, 4).setValues([row]);
      else aba('pessoas').appendRow(row);
    });
    CacheService.getScriptCache().remove('pessoas');
  } catch (_) { }
}

/* ---------------- equipe do Saint Center ----------------
   "Todos" = pessoas ativas em Pessoas e acessos. A lista é atualizada sempre que a
   coordenação usa o mural (no máximo a cada 20 min) e fica guardada aqui. */
function atualizarEquipe(token, agoraMesmo) {
  try {
    const props = PropertiesService.getScriptProperties();
    const atual = JSON.parse(props.getProperty('EQUIPE') || 'null');
    if (!agoraMesmo && atual && Date.now() - atual.em < 20 * 60000) return true;
    const r = UrlFetchApp.fetch(SC_API, {
      method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({ fn: 'listarPessoas', args: [token] })
    });
    const j = JSON.parse(r.getContentText());
    if (!j.ok || !Array.isArray(j.resultado)) return;
    const lista = j.resultado.filter(p => p && p.login && p.ativo !== false).map(p => ({ login: String(p.login), nome: String(p.nome || p.login), cargo: String(p.cargo || ''), ac: p.centerAdmin || Object.keys(p.perms || {}).some(k => /^mural/.test(k) && p.perms[k]) ? 1 : 0 }));
    if (!lista.length) return;
    props.setProperty('EQUIPE', JSON.stringify({ em: Date.now(), lista }));
    return true;
  } catch (_) { }
}
/* quem precisa dar ciente: a equipe do Saint Center (ou, enquanto ela não foi lida, quem já abriu o mural) */
function equipe() {
  try {
    const e = JSON.parse(PropertiesService.getScriptProperties().getProperty('EQUIPE') || 'null');
    if (e && e.lista && e.lista.length) return lerConfig().restrito ? e.lista.filter(p => p.ac !== 0) : e.lista;
  } catch (_) { }
  return todasPessoas();
}

/* ---------------- leitura com cache ---------------- */
function cacheJson(chave, seg, fn) {
  const cache = CacheService.getScriptCache();
  const c = cache.get(chave);
  if (c) return JSON.parse(c);
  const v = fn();
  try { cache.put(chave, JSON.stringify(v), seg); } catch (_) { } // acima de 100 KB o cache recusa: só lê da planilha
  return v;
}
function limparCache() { CacheService.getScriptCache().removeAll(['avisos', 'leituras', 'pessoas']); }

/* a planilha às vezes transforma texto em data: devolve sempre texto */
function txt(v) { return v instanceof Date ? v.toISOString() : String(v == null ? '' : v); }
function dia(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone() || 'America/Sao_Paulo', 'yyyy-MM-dd');
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v || ''));
  return m ? m[1] : '';
}
function hojeBR() { return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd'); }
/* aviso mensal: no dia certo aparece como aviso novo do mês; nos outros dias fica fora do mural */
function doMes(a, hoje) {
  if (!a.mensal) return a;
  const mes = hoje.slice(0, 7), p = mes.split('-').map(Number);
  let limite = new Date(Date.UTC(p[0], p[1], 0)).getUTCDate(); // último dia do mês
  const dias = diasDe(a.mensal).reverse().map(d => { d = Math.min(d, limite); limite = d - 1; return d; });
  if (dias.indexOf(Number(hoje.slice(8, 10))) < 0) return Object.assign({}, a, { foraDoDia: true });
  const inicio = hoje + 'T03:00:00.000Z'; // 0h em Brasília
  return Object.assign({}, a, { criadoEm: a.criadoEm > inicio ? a.criadoEm : inicio });
}
/* onde ficam os cientes do aviso: o mensal tem uma lista por mês */
const chaveLei = a => a.mensal ? a.id + '@' + hojeBR().slice(0, 7) : a.id;
function todosAvisos() { const h = hojeBR(); return avisosGuardados().map(a => doMes(a, h)); }
function avisosGuardados() {
  return cacheJson('avisos', 600, () => linhas('avisos').map(l => ({
    id: String(l[0]), titulo: String(l[1] || ''), texto: String(l[2] || ''), categoria: String(l[3] || 'Geral'),
    prioridade: String(l[4] || 'normal'), fixado: String(l[5]) === 'sim', link: String(l[6] || ''),
    autorLogin: String(l[7] || ''), autorNome: String(l[8] || ''), criadoEm: txt(l[9]), editadoEm: txt(l[10]),
    status: String(l[11] || 'ativo'), expiraEm: dia(l[12]),
    fotos: String(l[13] || '').split(',').map(x => x.trim()).filter(Boolean),
    pdfs: lerPdfs(l[14]), para: lerPara(l[15]), mensal: limparDia(l[16]), cor: limparCor(l[17])
  })));
}
/* dias do aviso mensal, em ordem: 29 ou "29 e 30" */
const diasDe = v => [...new Set((String(v == null ? '' : v).match(/\d+/g) || []).map(Number).filter(n => n >= 1 && n <= 31))].sort((x, y) => x - y).slice(0, 2);
function limparDia(v) { const l = diasDe(v); return l.length > 1 ? l.join(' e ') : l[0] || 0; }
const celulaDia = v => typeof v === 'string' ? "'" + v : v || ''; // texto na planilha, para não virar número
function limparCor(v) { return String(v || '') === 'rosa' ? 'rosa' : ''; }
/* para quem é o aviso: lista de logins; vazia = todos. Texto ilegível não vira "todos": só o autor vê. */
function lerPara(v) {
  v = String(v == null ? '' : v).trim();
  if (!v) return [];
  try { const l = JSON.parse(v); if (Array.isArray(l) && l.length) return l.map(String); } catch (_) { }
  return ['?'];
}
function limparPara(v) {
  if (v === undefined) return null; // página antiga, que não conhece esta escolha
  if (v === 'todos') return [];
  const l = [...new Set((Array.isArray(v) ? v : []).map(x => String(x).trim()).filter(x => /^[\w.\-]{1,60}$/.test(x)))].slice(0, 300);
  if (!l.length) throw new Error('Escolha pelo menos uma pessoa para ver este aviso.');
  return l;
}
const ehPara = (a, login) => !a.para || !a.para.length || a.para.indexOf(login) >= 0 || a.autorLogin === login;
const CARGOS_POPUP = /suporte|l[ií]der|supervis/i, CARGOS_POPUP_UMA_VEZ = /l[ií]der|supervis/i;
/* de quem se espera o ciente */
const ehAlvo = (a, p) => ehPara(a, p.login) && (a.cor !== 'rosa' || (!p.centerAdmin && CARGOS_POPUP.test(String(p.cargo || ''))));
function avisoVisivel(ctx, id) {
  const a = todosAvisos().find(x => x.id === String(id));
  if (!a || !ehPara(a, ctx.u.login)) throw new Error('Aviso não encontrado.');
  return a;
}
/* leituras agrupadas: { avisoId: { login: em } } */
function todasLeituras() {
  return cacheJson('leituras', 600, () => {
    const m = {};
    linhas('leituras').forEach(l => { const a = String(l[1]); (m[a] = m[a] || {})[String(l[2])] = txt(l[4]); });
    return m;
  });
}
function todasPessoas() {
  return cacheJson('pessoas', 600, () => linhas('pessoas').map(l => ({ login: String(l[0]), nome: String(l[1] || l[0]), cargo: String(l[2] || '') })));
}
function lerConfig() {
  return cacheJson('cfg', 600, () => {
    const r = acharLinha('config', 'geral');
    let cfg = {};
    if (r) { try { cfg = JSON.parse(aba('config').getRange(r, 2).getValue() || '{}'); } catch (_) { cfg = {}; } }
    cfg.categorias = Array.isArray(cfg.categorias) && cfg.categorias.length ? cfg.categorias : CATEGORIAS_PADRAO.slice();
    return cfg;
  });
}

function expirado(a) { return a.foraDoDia || a.expiraEm && a.expiraEm < Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'America/Sao_Paulo', 'yyyy-MM-dd'); }

/* ---------------- funções chamadas pela página ---------------- */
function iniciar(ctx) {
  const avisos = todosAvisos().filter(a => ehAlvo(a, ctx.u) || (ctx.publica && ehPara(a, ctx.u.login)));
  const lei = todasLeituras();
  const lidos = {};
  avisos.forEach(a => { const k = chaveLei(a), x = lei[k] && lei[k][ctx.u.login]; if (x) lidos[a.id] = x; });
  const visiveis = avisos.filter(a => ctx.publica || (a.status === 'ativo' && !expirado(a)));
  const eq = equipe();
  return {
    eu: { login: ctx.u.login, nome: ctx.u.nome || ctx.u.login, cargo: ctx.u.cargo || '' },
    publica: ctx.publica,
    admin: !!ctx.u.centerAdmin,
    restrito: ctx.restrito,
    categorias: lerConfig().categorias,
    avisos: visiveis.map(a => {
      const l = lei[chaveLei(a)] || {};
      const alvo = eq.filter(p => ehAlvo(a, p)), total = alvo.length;
      const faltam = alvo.filter(p => !l[p.login]).length; // enquanto faltar alguém, o aviso pisca no mural
      return Object.assign({}, a, { faltam, alvo: ehAlvo(a, ctx.u) }, ctx.publica ? { leram: total - faltam, pessoas: total } : { para: a.para.length ? [ctx.u.login] : [] }); // o time não vê a lista de quem mais recebeu
    }),
    lidos
  };
}

/* resumo leve para o Saint Center mostrar quantos avisos novos a pessoa tem */
function resumo(ctx) {
  if (!ctx.acesso) return { novos: 0, urgentes: 0, restrito: true };
  const lei = todasLeituras();
  const meus = todosAvisos().filter(a => ehAlvo(a, ctx.u) && a.status === 'ativo' && !expirado(a));
  const novos = meus.filter(a => !(lei[chaveLei(a)] || {})[ctx.u.login]);
  return { novos: novos.length, urgentes: novos.filter(a => a.prioridade === 'urgente').length, restrito: ctx.restrito,
    popups: (CARGOS_POPUP_UMA_VEZ.test(String(ctx.u.cargo || '')) ? novos : meus).filter(a => a.cor === 'rosa').map(a => ({ id: a.id, titulo: a.titulo, texto: a.texto })) };
}

/* PDFs do aviso: [{ id, nome }], guardados em JSON na coluna pdfs */
function lerPdfs(v) { try { return limparPdfs(JSON.parse(v || '[]')); } catch (_) { return []; } }
function limparPdfs(l) {
  return (Array.isArray(l) ? l : []).filter(x => x && /^[\w-]{20,80}$/.test(String(x.id)))
    .map(x => ({ id: String(x.id), nome: String(x.nome || 'Documento.pdf').slice(0, 120) })).slice(0, MAX_PDFS);
}
function limparAviso(d) {
  const titulo = String(d.titulo || '').trim().slice(0, 160);
  const texto = String(d.texto || '').trim().slice(0, 8000);
  if (!titulo) throw new Error('Dê um título ao aviso.');
  if (!texto) throw new Error('Escreva o aviso.');
  const prioridade = ['normal', 'importante', 'urgente'].indexOf(d.prioridade) >= 0 ? d.prioridade : 'normal';
  let link = String(d.link || '').trim().slice(0, 500);
  if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
  const expiraEm = /^\d{4}-\d{2}-\d{2}$/.test(String(d.expiraEm || '')) ? String(d.expiraEm) : '';
  const fotos = [...new Set((Array.isArray(d.fotos) ? d.fotos : []).map(String).filter(x => /^[\w-]{20,80}$/.test(x)))].slice(0, MAX_FOTOS);
  return { titulo, texto, categoria: String(d.categoria || 'Geral').trim().slice(0, 40) || 'Geral', prioridade, fixado: !!d.fixado, link, expiraEm, fotos,
    pdfs: d.pdfs === undefined ? null : limparPdfs(d.pdfs), para: limparPara(d.para),
    mensal: d.mensal === undefined ? null : limparDia(d.mensal), cor: d.cor === undefined ? null : limparCor(d.cor) }; // null = página antiga, que não conhece PDF
}

function publicar(ctx, dados) {
  exigirPublica(ctx);
  const a = limparAviso(dados || {});
  const id = 'A' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  travar(() => {
    aba('avisos').appendRow([id, a.titulo, a.texto, a.categoria, a.prioridade, a.fixado ? 'sim' : 'nao', a.link,
      ctx.u.login, ctx.u.nome || ctx.u.login, agora(), '', 'ativo', a.expiraEm ? "'" + a.expiraEm : '', a.fotos.join(','), JSON.stringify(a.pdfs || []), a.para && a.para.length ? JSON.stringify(a.para) : '', celulaDia(a.mensal), a.cor || '']);
    const lid = chaveLei({ id, mensal: a.mensal });
    // quem publica já fica como ciente
    aba('leituras').appendRow([lid + '|' + ctx.u.login, lid, ctx.u.login, ctx.u.nome || ctx.u.login, agora()]);
  });
  limparCache();
  log(ctx, 'publicou', a.titulo);
  return iniciar(ctx);
}

function editar(ctx, id, dados) {
  exigirPublica(ctx);
  avisoVisivel(ctx, id);
  const a = limparAviso(dados || {});
  travar(() => {
    const r = acharLinha('avisos', id);
    if (!r) throw new Error('Aviso não encontrado.');
    const sh = aba('avisos');
    sh.getRange(r, 2, 1, 6).setValues([[a.titulo, a.texto, a.categoria, a.prioridade, a.fixado ? 'sim' : 'nao', a.link]]);
    sh.getRange(r, 11).setValue(agora());
    sh.getRange(r, 13, 1, 2).setValues([[a.expiraEm ? "'" + a.expiraEm : '', a.fotos.join(',')]]);
    if (a.pdfs) sh.getRange(r, 15).setValue(JSON.stringify(a.pdfs));
    if (a.para) sh.getRange(r, 16).setValue(a.para.length ? JSON.stringify(a.para) : '');
    if (a.mensal !== null) sh.getRange(r, 17).setValue(celulaDia(a.mensal));
    if (a.cor !== null) sh.getRange(r, 18).setValue(a.cor);
  });
  limparCache();
  log(ctx, 'editou', a.titulo);
  return iniciar(ctx);
}

function fixar(ctx, id, sim) {
  exigirPublica(ctx);
  avisoVisivel(ctx, id);
  travar(() => {
    const r = acharLinha('avisos', id);
    if (!r) throw new Error('Aviso não encontrado.');
    aba('avisos').getRange(r, 6).setValue(sim ? 'sim' : 'nao');
  });
  limparCache();
  return iniciar(ctx);
}

function arquivar(ctx, id, sim) {
  exigirPublica(ctx);
  avisoVisivel(ctx, id);
  travar(() => {
    const r = acharLinha('avisos', id);
    if (!r) throw new Error('Aviso não encontrado.');
    aba('avisos').getRange(r, 12).setValue(sim ? 'arquivado' : 'ativo');
  });
  limparCache();
  log(ctx, sim ? 'arquivou' : 'reativou', id);
  return iniciar(ctx);
}

function ciente(ctx, id) {
  const a = avisoVisivel(ctx, id);
  if (a.foraDoDia) throw new Error('Este aviso só recebe ciente no dia dele.');
  const k = chaveLei(a), lei = todasLeituras();
  if (lei[k] && lei[k][ctx.u.login]) return { id: a.id, em: lei[k][ctx.u.login] };
  const em = agora();
  travar(() => {
    if (!acharLinha('leituras', k + '|' + ctx.u.login))
      aba('leituras').appendRow([k + '|' + ctx.u.login, k, ctx.u.login, ctx.u.nome || ctx.u.login, em]);
  });
  CacheService.getScriptCache().remove('leituras');
  return { id: a.id, em };
}

function leitores(ctx, id) {
  exigirPublica(ctx);
  const aviso = avisoVisivel(ctx, id);
  const k = chaveLei(aviso), lei = todasLeituras()[k] || {};
  const nomes = {};
  todasPessoas().forEach(p => nomes[p.login] = p.nome);
  linhas('leituras').forEach(l => { if (String(l[1]) === k) nomes[String(l[2])] = nomes[String(l[2])] || String(l[3]); });
  const leram = Object.keys(lei).map(login => ({ login, nome: nomes[login] || login, em: lei[login] })).sort((a, b) => a.em < b.em ? -1 : 1);
  equipe().forEach(p => nomes[p.login] = nomes[p.login] || p.nome);
  const faltam = equipe().filter(p => ehAlvo(aviso, p) && !lei[p.login]).map(p => ({ login: p.login, nome: p.nome, cargo: p.cargo })).sort((a, b) => a.nome.localeCompare(b.nome));
  return { leram, faltam };
}

/* pessoas que podem ser escolhidas em "Quem vê este aviso" */
function pessoas(ctx) {
  exigirPublica(ctx);
  return equipe().map(p => ({ login: p.login, nome: p.nome, cargo: p.cargo }));
}
/* chamada pela tela Permissões depois de gravar o nível de cada pessoa no Saint Center */
function aplicarPermissoes(ctx) {
  if (!ctx.u.centerAdmin) throw new Error('Só a coordenação define quem vê o mural.');
  if (!atualizarEquipe(ctx.token, true)) throw new Error('Não consegui ler Pessoas e acessos. Tente salvar de novo.');
  travar(() => {
    const cfg = lerConfig(); cfg.restrito = true;
    const r = acharLinha('config', 'geral');
    if (r) aba('config').getRange(r, 2).setValue(JSON.stringify(cfg));
    else aba('config').appendRow(['geral', JSON.stringify(cfg)]);
  });
  CacheService.getScriptCache().remove('cfg');
  log(ctx, 'permissões', 'acesso só para quem foi liberado');
  ctx.restrito = true;
  return iniciar(ctx);
}

function salvarCategorias(ctx, lista) {
  exigirPublica(ctx);
  const cats = (Array.isArray(lista) ? lista : []).map(c => String(c || '').trim().slice(0, 40)).filter(Boolean);
  if (!cats.length) throw new Error('Deixe pelo menos uma categoria.');
  travar(() => {
    const cfg = lerConfig(); cfg.categorias = [...new Set(cats)];
    const r = acharLinha('config', 'geral');
    if (r) aba('config').getRange(r, 2).setValue(JSON.stringify(cfg));
    else aba('config').appendRow(['geral', JSON.stringify(cfg)]);
  });
  CacheService.getScriptCache().remove('cfg');
  return lerConfig().categorias;
}

/* ---------------- fotos ----------------
   A página reduz a foto antes de enviar (até 1600 px). Cada foto vira um arquivo na
   pasta do mural no Drive, aberto para quem tem o link, e o aviso guarda só o id. */
const MAX_FOTOS = 6;
function pastaFotos() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PASTA_FOTOS');
  if (id) { try { return DriveApp.getFolderById(id); } catch (_) { } }
  const p = DriveApp.createFolder('Saint Center · Mural de Avisos (fotos)');
  props.setProperty('PASTA_FOTOS', p.getId());
  return p;
}
function enviarFoto(ctx, dataUrl, nome) {
  exigirPublica(ctx);
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+\/=]+)$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('Esse arquivo não é uma imagem aceita. Use JPG, PNG ou WEBP.');
  const bytes = Utilities.base64Decode(m[2]);
  if (bytes.length > 6 * 1024 * 1024) throw new Error('Foto grande demais (máx. 6 MB).');
  const ext = m[1].split('/')[1].replace('jpeg', 'jpg');
  const base = String(nome || 'foto').replace(/\.[^.]*$/, '').replace(/[^\w\- À-ú]/g, '').trim().slice(0, 60) || 'foto';
  const f = pastaFotos().createFile(Utilities.newBlob(bytes, m[1], base + '.' + ext));
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (_) { } // se o Google Workspace bloquear, a página usa foto() abaixo
  log(ctx, 'enviou foto', f.getId());
  return { id: f.getId() };
}
/* PDF do aviso: vai para a mesma pasta, aberto para quem tem o link */
const MAX_PDFS = 3;
function enviarPdf(ctx, dataUrl, nome) {
  exigirPublica(ctx);
  const m = /^data:application\/pdf;base64,/.exec(String(dataUrl || '').slice(0, 40));
  if (!m) throw new Error('Esse arquivo não é um PDF.');
  const bytes = Utilities.base64Decode(String(dataUrl).slice(m[0].length));
  if (bytes.length > 10 * 1024 * 1024) throw new Error('PDF grande demais (máx. 10 MB).');
  if (bytes[0] !== 37 || bytes[1] !== 80 || bytes[2] !== 68 || bytes[3] !== 70) throw new Error('Esse arquivo não é um PDF válido.'); // %PDF
  const base = String(nome || '').replace(/\.pdf$/i, '').replace(/[^\w\-. À-ú]/g, '').trim().slice(0, 100) || 'Documento';
  const f = pastaFotos().createFile(Utilities.newBlob(bytes, 'application/pdf', base + '.pdf'));
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
  catch (_) { f.setTrashed(true); throw new Error('O Google Drive não deixou compartilhar o PDF com o time.'); }
  log(ctx, 'enviou pdf', f.getId());
  return { id: f.getId(), nome: base + '.pdf' };
}
/* devolve a foto em texto, para quando o Drive não deixa abrir pelo link */
function foto(ctx, id) {
  id = String(id || '');
  const a = todosAvisos().find(x => x.fotos.indexOf(id) >= 0 && ehPara(x, ctx.u.login) && (ctx.publica || (x.status === 'ativo' && !expirado(x))));
  if (!a) throw new Error('Foto não encontrada.');
  const b = DriveApp.getFileById(id).getBlob();
  return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
}

const API_FN = { iniciar, resumo, publicar, editar, fixar, arquivar, ciente, leitores, salvarCategorias, enviarFoto, foto, enviarPdf, pessoas, aplicarPermissoes };

/* Proteção: se a planilha registrada não abrir, tenta 3 vezes e PARA. Nunca cria outra vazia no lugar. */
function abrirSegura_(id) {
  for (var t = 0; t < 3; t++) {
    try { return SpreadsheetApp.openById(id); } catch (_) { if (t < 2) Utilities.sleep(800 * (t + 1)); }
  }
  return null;
}
