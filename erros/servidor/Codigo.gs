/* =====================================================================
   Saint Center · Erros de Produção — servidor (Google Apps Script)
   ---------------------------------------------------------------------
   Como instalar (uma vez só):
   1. script.google.com > Novo projeto > nome "Saint Center · Erros de Produção".
   2. Apague o conteúdo de Código.gs e cole este arquivo inteiro. Salve.
   3. Implantar > Nova implantação > tipo "App da Web"
        Executar como: Eu  ·  Quem pode acessar: Qualquer pessoa
      Autorize quando o Google pedir.
   4. Copie o link que termina em /exec e cole em erros/config.js.
   5. No Saint Center > Sistemas, inclua "Erros de Produção" (já abre para todo o time).

   O login é o do Saint Center: este servidor confere a sessão lá em todo pedido.
   Toda pessoa ativa no Saint Center entra como Equipe; em Pessoas e acessos se escolhe quem é Administração (chave que começa com "erros").
   Expedição: usa um link próprio, sem login (botão "Link da expedição"). Só vê e apresenta; a administração troca ou desliga.
   Equipe: registra, edita e apresenta. Administração: também exclui de qualquer pessoa, restaura e ajusta as listas.

   O mês de cada registro é o da DATA DA RECLAMAÇÃO (nunca o da data do pedido).
   As fotos têm dados de clientes: ficam PRIVADAS no Drive e só saem por aqui, para quem está logado.
   Nada é apagado: excluir só esconde (Excluídos), toda edição guarda a versão anterior na aba "log",
   e a planilha ganha uma cópia de segurança por dia de uso (ficam as últimas 30).
   ===================================================================== */

const SC_API = 'https://script.google.com/macros/s/AKfycbyWR9ceeCuNbgk_yjyzn-8mCQwCgpSVpFrn3gvsS2HGniMxP14pNNmVIRXLGqP8_F3g/exec';
const TOTAL_FOTOS = 4;
const LISTAS_PADRAO = {
  plataformas: ['Site', 'TikTok', 'Shopee', 'Mercado Livre', 'Amazon', 'Reclame Aqui'],
  motivos: ['Produto faltante', 'Item errado', 'Cor errada', 'Troca de etiqueta', 'Caixa vazia', 'Item a mais', 'Quebrado ou torto', 'Oxidado', 'Arranhado ou manchado', 'Personalização errada', 'Outro'],
  setores: ['Expedição', 'Qualidade', 'Estoque', 'Pós-venda', 'A definir']
};

/* ---------------- entrada ---------------- */
function doPost(e) {
  let saida;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!Object.prototype.hasOwnProperty.call(API_FN, req.fn)) throw new Error('Função desconhecida: ' + req.fn);
    const args = req.args || [];
    const ctx = /^link:/.test(String(args[0] || '')) ? sessaoLink(String(args[0]).slice(5)) : sessao(args[0]);
    if (ctx.soVer && SO_VER.indexOf(req.fn) < 0) throw new Error('Este link é só para ver e apresentar.');
    let r = API_FN[req.fn](ctx, ...args.slice(1));
    if (ctx.soVer) r = Array.isArray(r) ? r.map(semAutor) : r && r.registros ? Object.assign(r, { registros: r.registros.map(semAutor) }) : r;
    saida = { ok: true, resultado: r };
  } catch (er) {
    saida = { ok: false, erro: er.message || String(er) };
  }
  return ContentService.createTextOutput(JSON.stringify(saida)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('Saint Center · Erros de Produção: servidor no ar.'); }

/* ---------------- link da expedição (sem login, só ver e apresentar) ---------------- */
const SO_VER = ['iniciar', 'periodo', 'buscar', 'foto'];
const semAutor = r => Object.assign({}, r, { autorLogin: '', autorNome: '', editadoPor: '' });
function sessaoLink(chave) {
  const certa = PropertiesService.getScriptProperties().getProperty('LINK_EXPEDICAO');
  if (!certa || chave !== certa) throw new Error('Este link foi trocado ou desligado. Peça o novo para a coordenação.');
  return { u: { login: 'link-expedicao', nome: 'Expedição' }, admin: false, soVer: true };
}
function linkVer(ctx) { exigirAdmin(ctx); return { chave: PropertiesService.getScriptProperties().getProperty('LINK_EXPEDICAO') || '' }; }
/* ligar: cria um link novo (o anterior para na hora); desligar: ninguém mais entra sem login */
function linkMudar(ctx, ligar) {
  exigirAdmin(ctx);
  const props = PropertiesService.getScriptProperties();
  travar(() => {
    if (ligar) props.setProperty('LINK_EXPEDICAO', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
    else props.deleteProperty('LINK_EXPEDICAO');
    registrarLog(ctx, ligar ? 'criou link da expedição' : 'desligou link da expedição', '');
  });
  return linkVer(ctx);
}

/* ---------------- sessão (login do Saint Center) ---------------- */
function sessao(token) {
  if (!token) throw new Error('Sua sessão expirou. Entre de novo pelo Saint Center.');
  const cache = CacheService.getScriptCache();
  const ck = 'tk:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token)));
  const c = cache.get(ck);
  let u = c ? JSON.parse(c) : null;
  if (!u) {
    const r = UrlFetchApp.fetch(SC_API, {
      method: 'post', contentType: 'text/plain;charset=utf-8', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({ fn: 'eu', args: [token] })
    });
    let j;
    try { j = JSON.parse(r.getContentText()); } catch (_) { throw new Error('Não consegui conferir seu login no Saint Center. Tente de novo.'); }
    if (!j.ok) throw new Error(j.erro || 'Sua sessão expirou. Entre de novo pelo Saint Center.');
    u = (j.resultado && j.resultado.usuario) || j.resultado;
    if (u && u.login) cache.put(ck, JSON.stringify(u), 300);
  }
  if (!u || !u.login) throw new Error('Sua sessão expirou. Entre de novo pelo Saint Center.');
  if (u.ativo === false) throw new Error('Seu acesso está desativado.');
  const perms = u.perms || {};
  let nivel = '';
  Object.keys(perms).forEach(k => { if (/^erros/.test(k) && perms[k] && nivel !== 'admin') nivel = perms[k]; });
  const admin = !!u.centerAdmin || nivel === 'admin';
  return { u, admin };
}

/* ---------------- planilha ---------------- */
const ABAS = {
  registros: ['id', 'mes', 'dataReclamacao', 'pedido', 'plataforma', 'dataPedido', 'sku', 'motivos', 'detalhe', 'setor', 'fotos', 'status', 'autorLogin', 'autorNome', 'criadoEm', 'editadoEm', 'editadoPor', 'origem'],
  config: ['chave', 'json'],
  log: ['em', 'login', 'acao', 'registro', 'antes']
};
function planilha() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PLANILHA');
  if (id) {
    const ss = abrirSegura_(id);
    if (!ss) throw new Error('Os dados deste sistema estão indisponíveis agora. Nada foi apagado: tente de novo em alguns minutos ou avise a coordenação.');
    return ss;
  }
  return travar(() => { // duas pessoas abrindo juntas na primeira vez não criam duas planilhas
    const ja = props.getProperty('PLANILHA');
    if (ja) return SpreadsheetApp.openById(ja);
    const ss = SpreadsheetApp.create('Saint Center · Erros de Produção (dados)');
    Object.keys(ABAS).forEach(nome => {
      const sh = ss.insertSheet(nome);
      sh.getRange('A:Z').setNumberFormat('@');
      sh.getRange(1, 1, 1, ABAS[nome].length).setValues([ABAS[nome]]).setFontWeight('bold');
      sh.setFrozenRows(1);
    });
    ss.getSheets().forEach(s => { if (!ABAS[s.getName()]) ss.deleteSheet(s); });
    props.setProperty('PLANILHA', ss.getId());
    return ss;
  });
}
/* Se a planilha registrada não abrir, tenta 3 vezes e PARA. Nunca cria outra vazia no lugar. */
function abrirSegura_(id) {
  for (let t = 0; t < 3; t++) {
    try { return SpreadsheetApp.openById(id); } catch (_) { if (t < 2) Utilities.sleep(800 * (t + 1)); }
  }
  return null;
}
function aba(nome) {
  const sh = planilha().getSheetByName(nome);
  if (!sh) throw new Error('A aba "' + nome + '" da planilha de dados não foi encontrada. Avise a coordenação.');
  return sh;
}
function linhas(nome) {
  const sh = aba(nome), n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, ABAS[nome].length).getValues();
}
function acharLinha(nome, chave) {
  const sh = aba(nome);
  if (sh.getLastRow() < 2) return 0;
  const f = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(String(chave)).matchEntireCell(true).findNext();
  return f ? f.getRow() : 0;
}
/* tudo entra como texto: número de pedido do TikTok tem 18 dígitos (viraria 5,87E+17) e "=..." não vira fórmula */
const cel = v => { const s = String(v == null ? '' : v); return s ? "'" + s : ''; };
function gravar(nome, linha, valores) {
  const sh = aba(nome);
  sh.getRange(linha || sh.getLastRow() + 1, 1, 1, valores.length).setValues([valores.map(cel)]);
}
let travado_ = false;
function travar(fn) {
  if (travado_) return fn();
  const l = LockService.getScriptLock();
  if (!l.tryLock(20000)) throw new Error('Muitas gravações agora. Tente de novo em alguns segundos.');
  travado_ = true;
  try { const r = fn(); SpreadsheetApp.flush(); return r; } finally { travado_ = false; l.releaseLock(); }
}
const agora = () => new Date().toISOString();
const hojeBR = () => Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd');
const txt = v => v instanceof Date ? v.toISOString() : String(v == null ? '' : v);
const lista = v => { try { const l = JSON.parse(v || '[]'); return Array.isArray(l) ? l.map(String) : []; } catch (_) { return []; } };

function paraObj(l) {
  return { id: txt(l[0]), mes: txt(l[1]), dataReclamacao: txt(l[2]), pedido: txt(l[3]), plataforma: txt(l[4]), dataPedido: txt(l[5]), sku: txt(l[6]),
    motivos: lista(l[7]), detalhe: txt(l[8]), setor: txt(l[9]), fotos: lista(l[10]), status: txt(l[11]) || 'ativo',
    autorLogin: txt(l[12]), autorNome: txt(l[13]), criadoEm: txt(l[14]), editadoEm: txt(l[15]), editadoPor: txt(l[16]), origem: txt(l[17]) };
}
const paraLinha = r => [r.id, r.mes, r.dataReclamacao, r.pedido, r.plataforma, r.dataPedido, r.sku, JSON.stringify(r.motivos), r.detalhe, r.setor,
  JSON.stringify(r.fotos), r.status, r.autorLogin, r.autorNome, r.criadoEm, r.editadoEm, r.editadoPor, r.origem || ''];
const todos = () => linhas('registros').map(paraObj);
function lerRegistro(id) {
  const n = acharLinha('registros', id);
  return n ? { n, r: paraObj(aba('registros').getRange(n, 1, 1, ABAS.registros.length).getValues()[0]) } : null;
}
function registrarLog(ctx, acao, id, antes) { gravar('log', 0, [agora(), ctx.u.login, acao, id, antes ? JSON.stringify(antes) : '']); }

function lerListas() {
  const cache = CacheService.getScriptCache(), c = cache.get('listas');
  if (c) return JSON.parse(c);
  const n = acharLinha('config', 'listas');
  let g = {};
  if (n) { try { g = JSON.parse(txt(aba('config').getRange(n, 2).getValue())); } catch (_) { g = {}; } }
  const r = {};
  Object.keys(LISTAS_PADRAO).forEach(k => r[k] = Array.isArray(g[k]) && g[k].length ? g[k] : LISTAS_PADRAO[k]);
  cache.put('listas', JSON.stringify(r), 600);
  return r;
}

/* ---------------- funções chamadas pela página ---------------- */
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
function iniciar(ctx, mes) {
  const tudo = todos().filter(r => r.status === 'ativo'), meses = {};
  tudo.forEach(r => meses[r.mes] = (meses[r.mes] || 0) + 1);
  mes = MES.test(mes) ? mes : hojeBR().slice(0, 7);
  return { soVer: !!ctx.soVer, eu: { login: ctx.u.login, nome: ctx.u.nome || ctx.u.login }, admin: ctx.admin, listas: lerListas(), hoje: hojeBR(), meses, mes, registros: tudo.filter(r => r.mes === mes) };
}
/* registros entre dois dias (data da reclamação): usado na apresentação */
function periodo(ctx, de, ate) {
  if (!ehDia(de) || !ehDia(ate) || de > ate) throw new Error('Confira o período escolhido.');
  return todos().filter(r => r.status === 'ativo' && r.dataReclamacao >= de && r.dataReclamacao <= ate);
}
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function buscar(ctx, q) {
  q = norm(q).trim();
  if (q.length < 3) return [];
  return todos().filter(r => r.status === 'ativo' && norm([r.pedido, r.sku, r.detalhe].join(' ')).indexOf(q) >= 0)
    .sort((a, b) => a.dataReclamacao < b.dataReclamacao ? 1 : -1).slice(0, 60);
}
function ehDia(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d || ''))) return false;
  const x = new Date(d + 'T12:00:00Z');
  return !isNaN(x) && x.toISOString().slice(0, 10) === d;
}
const ID_FOTO = /^[\w-]{20,80}$/;
function limpar(d, atual) {
  const L = lerListas(), t = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  const r = { pedido: t(d.pedido, 60), plataforma: t(d.plataforma, 40), dataPedido: t(d.dataPedido, 10), dataReclamacao: t(d.dataReclamacao, 10),
    sku: t(d.sku, 200).toUpperCase(), detalhe: t(d.detalhe, 300), setor: t(d.setor, 40),
    motivos: [...new Set((Array.isArray(d.motivos) ? d.motivos : []).map(m => t(m, 60)).filter(Boolean))],
    fotos: [...new Set((Array.isArray(d.fotos) ? d.fotos : []).map(String).filter(x => ID_FOTO.test(x)))] };
  // um item tirado das listas continua valendo no registro que já usava ele
  const vale = (k, v, antes) => L[k].indexOf(v) >= 0 || (antes || []).indexOf(v) >= 0;
  if (!r.pedido) throw new Error('Informe o número do pedido.');
  if (!vale('plataformas', r.plataforma, atual && [atual.plataforma])) throw new Error('Escolha a plataforma.');
  if (!r.motivos.length || r.motivos.some(m => !vale('motivos', m, atual && atual.motivos))) throw new Error('Escolha o motivo.');
  if (r.motivos.indexOf('Outro') >= 0 && !r.detalhe) throw new Error('No motivo "Outro", conte o que aconteceu.');
  const antigo = !!(atual && atual.origem); // veio dos slides antigos: pode não ter 4 fotos nem data do pedido
  if (!ehDia(r.dataPedido) && !(antigo && !r.dataPedido)) throw new Error('Informe a data do pedido.');
  if (!ehDia(r.dataReclamacao)) throw new Error('Informe a data da reclamação.');
  if (r.dataReclamacao > hojeBR()) throw new Error('A data da reclamação está no futuro.');
  if (r.dataPedido > r.dataReclamacao) throw new Error('A data do pedido está depois da data da reclamação.');
  if (!vale('setores', r.setor, atual && [atual.setor])) throw new Error('Escolha o time responsável.');
  if (r.fotos.length > TOTAL_FOTOS) throw new Error('São no máximo ' + TOTAL_FOTOS + ' fotos.');
  if (r.fotos.length !== TOTAL_FOTOS && !antigo) throw new Error('São ' + TOTAL_FOTOS + ' fotos em todo registro. Faltam ' + (TOTAL_FOTOS - r.fotos.length) + '.');
  r.mes = r.dataReclamacao.slice(0, 7);
  return r;
}
/* o id vem da página: se a internet cair e ela mandar de novo, não duplica */
function salvar(ctx, id, dados, versao) {
  if (!/^E[a-z0-9]{12,40}$/.test(String(id || ''))) throw new Error('Registro inválido. Recarregue a página.');
  const salvo = travar(() => {
    const ja = lerRegistro(id);
    if (ja && ja.r.status !== 'ativo') throw new Error('Este registro foi excluído por outra pessoa.');
    if (ja && versao === '' ) return ja.r; // reenvio do mesmo registro novo
    if (!ja && versao) throw new Error('Registro não encontrado.');
    if (ja && versao !== (ja.r.editadoEm || ja.r.criadoEm)) throw new Error('Outra pessoa editou este registro agora há pouco. Feche, abra de novo e refaça a mudança.');
    const r = Object.assign({}, limpar(dados || {}, ja && ja.r), { id, status: 'ativo' });
    if (ja) Object.assign(r, { autorLogin: ja.r.autorLogin, autorNome: ja.r.autorNome, criadoEm: ja.r.criadoEm, origem: ja.r.origem, editadoEm: agora(), editadoPor: ctx.u.nome || ctx.u.login });
    else Object.assign(r, { autorLogin: ctx.u.login, autorNome: ctx.u.nome || ctx.u.login, criadoEm: agora(), editadoEm: '', editadoPor: '' });
    if (ja) registrarLog(ctx, 'editou', id, ja.r);
    gravar('registros', ja ? ja.n : 0, paraLinha(r));
    if (!ja) registrarLog(ctx, 'criou', id);
    return r;
  });
  copiaDoDia_();
  return salvo;
}
function mudarStatus(ctx, id, status) {
  return travar(() => {
    const ja = lerRegistro(id);
    if (!ja) throw new Error('Registro não encontrado.');
    if (!ctx.admin && ja.r.autorLogin !== ctx.u.login) throw new Error('Só quem registrou ou a administração pode excluir.');
    registrarLog(ctx, status === 'ativo' ? 'restaurou' : 'excluiu', id, ja.r);
    ja.r.status = status;
    gravar('registros', ja.n, paraLinha(ja.r));
    return ja.r;
  });
}
const excluir = (ctx, id) => mudarStatus(ctx, id, 'excluido');
const restaurar = (ctx, id) => { exigirAdmin(ctx); return mudarStatus(ctx, id, 'ativo'); };
function excluidos(ctx) { exigirAdmin(ctx); return todos().filter(r => r.status !== 'ativo').reverse().slice(0, 200); }
function exigirAdmin(ctx) { if (!ctx.admin) throw new Error('Só a administração pode fazer isso.'); }

function salvarListas(ctx, novas) {
  exigirAdmin(ctx);
  const r = {};
  Object.keys(LISTAS_PADRAO).forEach(k => {
    r[k] = [...new Set((Array.isArray(novas && novas[k]) ? novas[k] : []).map(x => String(x).trim().slice(0, 40)).filter(Boolean))].slice(0, 40);
    if (!r[k].length) throw new Error('Deixe pelo menos um item em cada lista.');
  });
  travar(() => { registrarLog(ctx, 'mudou as listas', '', lerListas()); gravar('config', acharLinha('config', 'listas'), ['listas', JSON.stringify(r)]); });
  CacheService.getScriptCache().remove('listas');
  return r;
}

/* ---------------- fotos (privadas) ---------------- */
function pasta_(prop, nome) {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty(prop);
  if (id) return DriveApp.getFolderById(id);
  return travar(() => {
    const ja = props.getProperty(prop);
    if (ja) return DriveApp.getFolderById(ja);
    const p = DriveApp.createFolder(nome);
    props.setProperty(prop, p.getId());
    return p;
  });
}
const pastaFotos = () => pasta_('PASTA_FOTOS', 'Saint Center · Erros de Produção (fotos)');
function enviarFoto(ctx, dataUrl, pedido) {
  const s = String(dataUrl || ''), m = /^data:(image\/(?:jpeg|png|webp));base64,/.exec(s.slice(0, 40));
  if (!m) throw new Error('Esse arquivo não é uma imagem aceita. Use JPG ou PNG.');
  const bytes = Utilities.base64Decode(s.slice(m[0].length));
  if (bytes.length > 6 * 1024 * 1024) throw new Error('Foto grande demais (máx. 6 MB).');
  const nome = (String(pedido || '').replace(/[^\w-]/g, '').slice(0, 40) || 'pedido') + '_' + hojeBR() + '.' + m[1].split('/')[1].replace('jpeg', 'jpg');
  return { id: pastaFotos().createFile(Utilities.newBlob(bytes, m[1], nome)).getId() };
}
function foto(ctx, id) {
  if (!ID_FOTO.test(String(id || ''))) throw new Error('Foto não encontrada.');
  let f, dentro = false;
  try { f = DriveApp.getFileById(id); } catch (_) { throw new Error('Foto não encontrada.'); }
  const minha = pastaFotos().getId(), ps = f.getParents();
  while (ps.hasNext()) if (ps.next().getId() === minha) dentro = true;
  if (!dentro) throw new Error('Foto não encontrada.'); // só entrega o que é deste sistema, nunca outro arquivo do Drive
  const b = f.getBlob();
  return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
}

/* ---------------- slides antigos (ERROS PRODUÇÃO 2026) ----------------
   Só a administração. A apresentação é apenas lida, e o id dela vem no pedido (este código é público). O id do registro sai do id do slide: repetir não duplica. */
function imagensDoSlide_(s) {
  const l = [];
  const ver = e => {
    const t = e.getPageElementType();
    if (t === SlidesApp.PageElementType.IMAGE) l.push(e.asImage());
    else if (t === SlidesApp.PageElementType.GROUP) e.asGroup().getChildren().forEach(ver);
  };
  s.getPageElements().forEach(ver);
  return l;
}
function lerSlides(ctx, ap, de, ate) {
  exigirAdmin(ctx);
  const ss = SlidesApp.openById(ap).getSlides();
  return { total: ss.length, slides: ss.slice(de, ate).map((s, i) => ({
    n: de + i + 1, id: s.getObjectId(), imgs: imagensDoSlide_(s).length,
    textos: s.getShapes().map(x => { try { return x.getText().asString().trim(); } catch (_) { return ''; } }).filter(Boolean)
  })) };
}
function importarSlides(ctx, apId, itens) {
  exigirAdmin(ctx);
  const ap = SlidesApp.openById(apId), pasta = pastaFotos();
  return itens.map(d => {
    const id = 'Eslide' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, d.slide).slice(0, 12).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
    try {
      if (acharLinha('registros', id)) return { slide: d.slide, ja: true };
      if (!ehDia(d.dataReclamacao) || !Array.isArray(d.motivos) || !d.motivos.length) throw new Error('dados incompletos');
      const s = ap.getSlideById(d.slide);
      if (!s) throw new Error('slide não encontrado');
      const imgs = imagensDoSlide_(s).map(i => ({ i, area: i.getWidth() * i.getHeight(), y: i.getTop(), x: i.getLeft() }))
        .sort((a, b) => b.area - a.area).slice(0, TOTAL_FOTOS).sort((a, b) => a.x - b.x || a.y - b.y);
      const fotos = imgs.map((o, k) => { const b = o.i.getBlob(); b.setName('antigo_' + String(d.pedido).replace(/[^\w-]/g, '').slice(0, 40) + '_' + (k + 1)); return pasta.createFile(b).getId(); });
      const r = { id, mes: d.dataReclamacao.slice(0, 7), dataReclamacao: d.dataReclamacao, pedido: String(d.pedido), plataforma: String(d.plataforma), dataPedido: '', sku: String(d.sku || ''),
        motivos: d.motivos.map(String), detalhe: String(d.detalhe || ''), setor: String(d.setor || 'A definir'), fotos, status: 'ativo', autorLogin: ctx.u.login, autorNome: 'Slides antigos',
        criadoEm: agora(), editadoEm: '', editadoPor: '', origem: String(d.origem || 'Slide antigo') };
      const novo = travar(() => { if (acharLinha('registros', id)) return false; gravar('registros', 0, paraLinha(r)); return true; });
      if (!novo) fotos.forEach(f => DriveApp.getFileById(f).setTrashed(true)); // outro pedido gravou primeiro: tira as fotos repetidas deste
      return { slide: d.slide, fotos: fotos.length };
    } catch (er) { return { slide: d.slide, erro: String(er.message || er) }; }
  });
}

/* ---------------- cópia de segurança ---------------- */
function copiaDoDia_() {
  try {
    const props = PropertiesService.getScriptProperties(), h = hojeBR();
    if (props.getProperty('COPIA') === h) return;
    props.setProperty('COPIA', h);
    const p = pasta_('PASTA_COPIAS', 'Saint Center · Erros de Produção (cópias de segurança)');
    DriveApp.getFileById(planilha().getId()).makeCopy('Erros de Produção · cópia ' + h, p);
    const fs = [], it = p.getFiles();
    while (it.hasNext()) { const f = it.next(); if (/^Erros de Produção · cópia \d{4}-\d{2}-\d{2}$/.test(f.getName())) fs.push(f); }
    fs.sort((a, b) => a.getName() < b.getName() ? 1 : -1).slice(30).forEach(f => f.setTrashed(true));
  } catch (er) { console.error('Cópia de segurança falhou: ' + er); PropertiesService.getScriptProperties().deleteProperty('COPIA'); }
}

const API_FN = { iniciar, periodo, buscar, salvar, excluir, restaurar, excluidos, salvarListas, enviarFoto, foto, linkVer, linkMudar, lerSlides, importarSlides };
