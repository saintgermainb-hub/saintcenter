/* =====================================================================
   Saint Center · Customer SG — servidor (Google Apps Script)
   ---------------------------------------------------------------------
   Como instalar (uma vez só):
   1. script.google.com > Novo projeto > nome "Saint Center · Customer SG".
   2. Apague o conteúdo de Código.gs e cole este arquivo inteiro. Salve.
   3. Implantar > Nova implantação > tipo "App da Web"
        Executar como: Eu  ·  Quem pode acessar: Qualquer pessoa
      Autorize quando o Google pedir.
   4. Copie o link que termina em /exec e cole em customer/index.html,
      na linha  const API = '...'.
   A planilha com os dados é criada sozinha no seu Drive
   ("Saint Center · Customer SG (dados)") na primeira vez que alguém usar.
   O login é o mesmo do Saint Center: este servidor confere a sessão lá.
   A chave da inteligência (Gemini ou Claude) é colocada pela coordenação
   na aba Configurar e fica guardada só aqui no servidor.
   ===================================================================== */

const SC_API = 'https://script.google.com/macros/s/AKfycbyWR9ceeCuNbgk_yjyzn-8mCQwCgpSVpFrn3gvsS2HGniMxP14pNNmVIRXLGqP8_F3g/exec';
const MOD_KEYS = ['customersg', 'customer']; // chave do sistema em Administração > Sistemas (criada a partir do nome "Customer SG")
const RADAR_KEY = 'radardeconcorrentes'; // sistema "Radar de Concorrentes": quem só tem este acesso vê o radar e nada do Customer SG
const RADAR_FN = ['radarLer', 'radarGravar'];
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const STATUS = ['andamento', 'ganho', 'perda'];

/* ---------------- entrada ---------------- */
function doPost(e) {
  let saida;
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    const fn = API_FN[req.fn];
    if (!fn) throw new Error('Função desconhecida: ' + req.fn);
    const args = req.args || [];
    const ctx = sessao(args[0]);
    if (ctx.soRadar && RADAR_FN.indexOf(req.fn) < 0) throw new Error('Você ainda não tem acesso ao Customer SG. Fale com a coordenação.');
    saida = { ok: true, resultado: fn(ctx, ...args.slice(1)) };
  } catch (er) {
    saida = { ok: false, erro: er.message || String(er) };
  }
  return ContentService.createTextOutput(JSON.stringify(saida)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  return ContentService.createTextOutput('Saint Center · Customer SG: servidor no ar.');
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
  MOD_KEYS.forEach(k => { if (!nivel && perms[k]) nivel = perms[k]; });
  if (!nivel) Object.keys(perms).forEach(k => { if (!nivel && /^customer/.test(k) && perms[k]) nivel = perms[k]; });
  const admin = nivel === 'admin' || !!u.centerAdmin;
  if (!admin && !nivel && perms[RADAR_KEY]) return { token, u, admin: false, soRadar: true, adminRadar: perms[RADAR_KEY] === 'admin' };
  if (!admin && !nivel) throw new Error('Você ainda não tem acesso ao Customer SG. Fale com a coordenação.');
  return { token, u, admin };
}
function soAdmin(ctx) { if (!ctx.admin) throw new Error('Só a coordenação pode fazer isso.'); }

/* ---------------- planilha ---------------- */
const ABAS = {
  dias: ['chave', 'data', 'login', 'nome', 'json', 'em'],
  processos: ['id', 'json', 'por', 'em'],
  radar: ['chave', 'json', 'em'],
  rotina: ['chave', 'data', 'login', 'nome', 'json', 'em'],
  config: ['chave', 'json', 'em'],
  log: ['em', 'login', 'acao', 'detalhe']
};
function planilha() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('PLANILHA');
  let ss = null;
  if (id) { ss = abrirSegura_(id); if (!ss) throw new Error('Os dados deste sistema estão indisponíveis agora. Nada foi apagado: tente de novo em alguns minutos ou avise a coordenação.'); }
  if (!ss) {
    ss = SpreadsheetApp.create('Saint Center · Customer SG (dados)');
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
function gravarLinha(nome, chave, row) {
  const r = acharLinha(nome, chave);
  if (r) aba(nome).getRange(r, 1, 1, row.length).setValues([row]);
  else aba(nome).appendRow(row);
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
function checarData(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d || ''))) throw new Error('Data inválida.');
  return String(d);
}
function json(t, padrao) { try { const v = JSON.parse(t || ''); return v == null ? padrao : v; } catch (_) { return padrao; } }
const txt = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 300);
const inteiro = v => { const n = parseInt(v, 10); return isNaN(n) || n < 0 ? 0 : n; };
function dinheiro(v) {
  if (typeof v === 'number') return isFinite(v) ? Math.round(v * 100) / 100 : 0;
  const s = String(v || '').replace(/[^\d,.-]/g, '');
  const n = parseFloat(s.indexOf(',') >= 0 ? s.replace(/\./g, '').replace(',', '.') : s);
  return isNaN(n) ? 0 : Math.round(n * 100) / 100;
}
const uf = v => { const s = String(v || '').trim().toUpperCase(); return UFS.indexOf(s) >= 0 ? s : ''; };
const link = v => /^https:\/\//i.test(String(v || '').trim()) ? String(v).trim().slice(0, 600) : '';

/* ---------------- config ---------------- */
function lerConfig() {
  const r = acharLinha('config', 'geral');
  return r ? json(aba('config').getRange(r, 2).getValue(), {}) : {};
}
function chaveIA() { return String(PropertiesService.getScriptProperties().getProperty('IA_CHAVE') || '').trim(); }

/* ---------------- limpeza do que chega da página ---------------- */
function limparDia(o) {
  o = o || {};
  const f = o.furos || {};
  return {
    ra: (Array.isArray(o.ra) ? o.ra : []).slice(0, 300).map(r => ({
      motivo: txt(r.motivo, 80), pedido: txt(r.pedido, 60), cliente: txt(r.cliente, 120),
      suporte: r.suporte === 'sim' || r.suporte === 'nao' ? r.suporte : ''
    })).filter(r => r.motivo || r.pedido || r.cliente),
    procon: (Array.isArray(o.procon) ? o.procon : []).slice(0, 200).map(r => ({
      uf: uf(r.uf), motivo: txt(r.motivo, 80), pedido: txt(r.pedido, 60), cliente: txt(r.cliente, 120)
    })).filter(r => r.uf || r.motivo || r.pedido || r.cliente),
    furos: {
      total: inteiro(f.total), enviados: inteiro(f.enviados), cancelados: inteiro(f.cancelados), pendentes: inteiro(f.pendentes),
      motivos: (Array.isArray(f.motivos) ? f.motivos : []).slice(0, 40).map(m => ({ motivo: txt(m.motivo, 80), qtd: inteiro(m.qtd) })).filter(m => m.motivo)
    },
    obs: txt(o.obs, 2000)
  };
}
/* rotina diária (checklist) */
const ROTINA_IDS = ['site', 'instagram', 'facebook', 'ra', 'grupos', 'furos', 'juridico', 'relra'];
function limparRotina(o) {
  o = o || {};
  const it = o.itens || {}, out = {};
  ROTINA_IDS.forEach(id => {
    const x = it[id];
    if (!x || typeof x !== 'object') return;
    const v = { ok: x.ok === true, qtd: inteiro(x.qtd), nota: txt(x.nota, 4000), plano: txt(x.plano, 4000), em: txt(x.em, 40) };
    if (v.ok || v.qtd || v.nota || v.plano) out[id] = v;
  });
  return { itens: out };
}
function lerRotinas(ini, fim) {
  return linhas('rotina').filter(l => String(l[1]) >= ini && String(l[1]) <= fim)
    .map(l => ({ data: String(l[1]), login: String(l[2]), nome: String(l[3]), r: json(l[4], {}), em: String(l[5] || '') }));
}
function limparProcesso(p) {
  p = p || {};
  return {
    cliente: txt(p.cliente, 140), cpf: txt(p.cpf, 20), cidade: txt(p.cidade, 80), uf: uf(p.uf),
    pedido: txt(p.pedido, 60), pedidoValor: dinheiro(p.pedidoValor),
    tribunal: txt(p.tribunal, 140), numero: txt(p.numero, 60), causa: dinheiro(p.causa),
    entrada: /^\d{4}-\d{2}-\d{2}$/.test(String(p.entrada || '')) ? String(p.entrada) : '',
    motivo: txt(p.motivo, 80), pede: txt(p.pede, 200), resumo: txt(p.resumo, 8000), docs: link(p.docs),
    status: STATUS.indexOf(p.status) >= 0 ? p.status : 'andamento'
  };
}
function lerProcessos() {
  return linhas('processos').map(l => Object.assign(json(l[1], {}), { id: String(l[0]) })).filter(p => p.cliente || p.numero || p.causa);
}

/* ---------------- inteligência: organiza o texto colado ---------------- */
const MOTIVOS = ['Produto não recebido', 'Atraso na entrega', 'Recusa na entrega', 'Produto com defeito', 'Produto errado ou faltando',
  'Troca', 'Devolução / reembolso', 'Cancelamento', 'Endereço', 'Furo de estoque', 'Lentes', 'Atendimento', 'Cobrança'];
const MOTIVOS_CANCEL = ['Cliente não quis aguardar', 'Sem previsão de reposição', 'Produto descontinuado', 'Cliente trocou por outro produto', 'Prazo estourado'];
function pedidoIA(texto, temImg, hoje) {
  return 'Você organiza o relatório diário de uma pessoa do time de Customer da Saint Germain (e-commerce de óculos, relógios e acessórios). Hoje é ' + hoje + '.\n' +
    'Leia o MATERIAL (mensagens do jurídico, resumos de caso, textos de Reclame Aqui, notificações do Procon, listas de furos de estoque' + (temImg ? ' e as imagens anexadas' : '') + ') e extraia SOMENTE o que estiver nele. Não invente nada: campo sem informação fica "".\n\n' +
    'Responda só com JSON, neste formato:\n' +
    '{"ra":[{"cliente":"","pedido":"","motivo":"","suporte":""}],\n' +
    ' "procon":[{"cliente":"","pedido":"","uf":"","motivo":""}],\n' +
    ' "furos":null,\n' +
    ' "processos":[{"cliente":"","cpf":"","cidade":"","uf":"","pedido":"","pedidoValor":"","tribunal":"","numero":"","causa":"","entrada":"","motivo":"","pede":"","resumo":"","docs":"","status":"andamento"}]}\n' +
    'Quando houver furos de estoque, "furos" vira {"total":0,"enviados":0,"cancelados":0,"pendentes":0,"motivos":[{"motivo":"","qtd":0}]}.\n\n' +
    'Regras:\n' +
    '- motivo: frase curta. Use um destes quando servir: ' + MOTIVOS.join('; ') + '. Motivos de cancelamento de furo: ' + MOTIVOS_CANCEL.join('; ') + '.\n' +
    '- uf: sigla com 2 letras ("Tribunal do Rio de Janeiro" → "RJ"; "Magé/RJ" → "RJ").\n' +
    '- Valores em reais no formato brasileiro, sem "R$" (ex.: "5.000,00"). pedidoValor = quanto o cliente pagou no pedido; causa = valor da causa.\n' +
    '- pedido: número do pedido. numero: número do processo. tribunal: como veio. entrada: data da citação em AAAA-MM-DD se o material disser, senão "".\n' +
    '- pede: o que o cliente quer no processo, curto ("Quer os produtos", "Reembolso e danos morais").\n' +
    '- resumo: se houver um resumo do caso, copie-o inteiro, do jeito que veio. Se não houver, "".\n' +
    '- docs: link da documentação (Google Drive etc.), só se começar com https://.\n' +
    '- status: "andamento", a não ser que o material diga que o processo foi ganho ("ganho") ou perdido ("perda").\n' +
    '- A mensagem do jurídico e o resumo sobre o MESMO cliente formam UM processo só.\n' +
    '- RA suporte: "sim" se o cliente falou com o suporte antes de abrir o RA, "nao" se não falou, "" se não diz.\n' +
    '- Furos: se vier uma lista de pedidos, conte enviados, cancelados e pendentes por ela.\n' +
    '- Listas sem itens ficam [].\n\nMATERIAL:\n<<<\n' + texto + '\n>>>';
}
function lerRespostaJson(t) {
  t = String(t || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch (_) { }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (_) { } }
  throw new Error('A inteligência respondeu num formato que não consegui ler. Tente de novo.');
}
function chamarGemini(k, prompt, imagens) {
  const parts = [{ text: prompt }].concat(imagens.map(i => ({ inline_data: { mime_type: i.tipo, data: i.b64 } })));
  const corpo = { contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json', maxOutputTokens: 8192 } };
  const props = PropertiesService.getScriptProperties();
  const LISTA = ['gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-2.5-flash'];
  const bom = props.getProperty('IA_MODELO') || '';
  const modelos = bom ? [bom].concat(LISTA.filter(m => m !== bom)) : LISTA;
  let ult = 'sem resposta';
  for (let i = 0; i < modelos.length; i++) {
    const r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modelos[i] + ':generateContent', {
      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': k }, payload: JSON.stringify(corpo), muteHttpExceptions: true
    });
    const st = r.getResponseCode(), j = json(r.getContentText(), {});
    if (st === 200) {
      const t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join('');
      if (t) { props.setProperty('IA_MODELO', modelos[i]); return t; }
      ult = 'resposta vazia'; continue;
    }
    ult = (j.error && j.error.message) || ('erro ' + st);
    if (st === 401 || st === 403 || (st === 400 && /api key|API_KEY/i.test(ult))) throw new Error('A chave da inteligência não foi aceita. A coordenação confere em Configurar.');
    if (st !== 404 && st !== 429 && st < 500) break;
  }
  throw new Error('A inteligência não respondeu agora (' + ult + '). Tente de novo em instantes.');
}
function chamarClaude(k, prompt, imagens) {
  const content = imagens.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.tipo, data: i.b64 } })).concat([{ type: 'text', text: prompt }]);
  let ult = 'sem resposta';
  const modelos = ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-haiku-4-5', 'claude-sonnet-4-5'];
  for (let i = 0; i < modelos.length; i++) {
    const r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': k, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: modelos[i], max_tokens: 8192, temperature: 0.1, messages: [{ role: 'user', content }] })
    });
    const st = r.getResponseCode(), j = json(r.getContentText(), {});
    if (st === 200) return (j.content || []).map(c => c.text || '').join('');
    ult = (j.error && j.error.message) || ('erro ' + st);
    if (st === 401 || st === 403) throw new Error('A chave da inteligência não foi aceita. A coordenação confere em Configurar.');
    if (st !== 404 && st !== 429 && st < 500) break;
  }
  throw new Error('A inteligência não respondeu agora (' + ult + '). Tente de novo em instantes.');
}

/* ---------------- funções chamadas pela página ---------------- */
const API_FN = {
  iniciar(ctx) {
    return { eu: { login: ctx.u.login, nome: ctx.u.nome || ctx.u.login }, admin: ctx.admin, ia: !!chaveIA() };
  },

  /* relatório do dia de quem está usando */
  dia(ctx, data) {
    data = checarData(data);
    const r = acharLinha('dias', data + '|' + ctx.u.login);
    if (!r) return null;
    const v = aba('dias').getRange(r, 1, 1, 6).getValues()[0];
    return Object.assign(json(v[4], {}), { _em: String(v[5] || '') });
  },
  salvarDia(ctx, data, obj) {
    data = checarData(data);
    const limpo = limparDia(obj);
    return travar(() => {
      const em = agora();
      gravarLinha('dias', data + '|' + ctx.u.login, [data + '|' + ctx.u.login, data, ctx.u.login, ctx.u.nome || ctx.u.login, JSON.stringify(limpo), em]);
      log(ctx, 'salvar dia', data);
      return { _em: em };
    });
  },

  /* rotina diária (checklist) de quem está usando */
  rotina(ctx, data) {
    data = checarData(data);
    const r = acharLinha('rotina', data + '|' + ctx.u.login);
    if (!r) return null;
    const v = aba('rotina').getRange(r, 1, 1, 6).getValues()[0];
    return Object.assign(json(v[4], {}), { _em: String(v[5] || '') });
  },
  salvarRotina(ctx, data, obj) {
    data = checarData(data);
    const limpo = limparRotina(obj);
    return travar(() => {
      const em = agora();
      gravarLinha('rotina', data + '|' + ctx.u.login, [data + '|' + ctx.u.login, data, ctx.u.login, ctx.u.nome || ctx.u.login, JSON.stringify(limpo), em]);
      return { _em: em };
    });
  },
  /* anotações do time na semana (base do relatório de sexta do Reclame Aqui) */
  rotinaSemana(ctx, ini, fim) {
    ini = checarData(ini); fim = checarData(fim);
    const out = [];
    lerRotinas(ini, fim).forEach(l => ['ra', 'site'].forEach(id => {
      const x = ((l.r || {}).itens || {})[id];
      if (x && x.nota) out.push({ data: l.data, nome: l.nome, item: id, nota: x.nota });
    }));
    return out;
  },

  /* processos */
  processos(ctx) {
    return lerProcessos();
  },
  salvarProcesso(ctx, p) {
    p = p || {};
    const limpo = limparProcesso(p);
    if (!limpo.cliente && !limpo.numero) throw new Error('Informe pelo menos o nome do cliente ou o número do processo.');
    return travar(() => {
      const id = /^[a-z0-9]{6,20}$/.test(String(p.id || '')) ? String(p.id) : Utilities.getUuid().replace(/-/g, '').slice(0, 12);
      const r = acharLinha('processos', id);
      const ant = r ? json(aba('processos').getRange(r, 2).getValue(), {}) : null;
      const em = agora(), quem = ctx.u.nome || ctx.u.login;
      const novo = Object.assign({}, limpo, {
        entrada: limpo.entrada || (ant && ant.entrada) || em.slice(0, 10),
        criadoPor: (ant && ant.criadoPor) || quem, criadoLogin: (ant && ant.criadoLogin) || ctx.u.login, criadoEm: (ant && ant.criadoEm) || em,
        historico: (ant && Array.isArray(ant.historico) ? ant.historico : []).slice(-60),
        atualizadoPor: quem, atualizadoEm: em
      });
      if (!ant) novo.historico.push({ em, por: quem, o: 'Processo cadastrado' });
      else if (ant.status !== novo.status) novo.historico.push({ em, por: quem, o: 'Status: ' + ({ andamento: 'Em andamento', ganho: 'Ganho', perda: 'Perda' })[novo.status] });
      else novo.historico.push({ em, por: quem, o: 'Ficha atualizada' });
      gravarLinha('processos', id, [id, JSON.stringify(novo), quem, em]);
      log(ctx, ant ? 'editar processo' : 'novo processo', id + ' ' + novo.cliente);
      return Object.assign(novo, { id });
    });
  },
  excluirProcesso(ctx, id) {
    soAdmin(ctx);
    return travar(() => {
      const r = acharLinha('processos', String(id));
      if (!r) return true;
      aba('processos').deleteRow(r);
      log(ctx, 'excluir processo', id);
      return true;
    });
  },

  /* organiza o texto colado (e prints) */
  organizar(ctx, texto, imagens) {
    const k = chaveIA();
    if (!k) throw new Error('A leitura automática ainda não foi ligada. A coordenação liga em Customer SG › Configurar.');
    texto = String(texto || '').slice(0, 60000);
    imagens = (Array.isArray(imagens) ? imagens : []).slice(0, 4)
      .filter(i => i && /^image\/(png|jpeg|webp|gif)$/.test(i.tipo) && typeof i.b64 === 'string' && i.b64.length < 7e6);
    if (!texto.trim() && !imagens.length) throw new Error('Cole o texto ou anexe um print primeiro.');
    const hoje = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd');
    const prompt = pedidoIA(texto, imagens.length > 0, hoje);
    const t = /^sk-ant-/.test(k) ? chamarClaude(k, prompt, imagens) : chamarGemini(k, prompt, imagens);
    const o = lerRespostaJson(t) || {};
    log(ctx, 'organizar', (texto.slice(0, 80) || '[print]'));
    return {
      ra: limparDia({ ra: o.ra }).ra,
      procon: limparDia({ procon: o.procon }).procon,
      furos: o.furos && typeof o.furos === 'object' ? limparDia({ furos: o.furos }).furos : null,
      processos: (Array.isArray(o.processos) ? o.processos : []).map(limparProcesso).filter(p => p.cliente || p.numero)
    };
  },

  /* painel da coordenação */
  painel(ctx, ini, fim) {
    soAdmin(ctx);
    ini = checarData(ini); fim = checarData(fim);
    const dias = linhas('dias').filter(l => String(l[1]) >= ini && String(l[1]) <= fim)
      .map(l => ({ data: String(l[1]), login: String(l[2]), nome: String(l[3]), r: json(l[4], {}), em: String(l[5] || '') }));
    return { dias, processos: lerProcessos(), rotina: lerRotinas(ini, fim) };
  },

  /* jornada do cliente (radar de concorrentes) — mesma tela da Agenda */
  radarLer(ctx) {
    const r = acharLinha('radar', 'radar');
    const o = r ? json(aba('radar').getRange(r, 2).getValue(), {}) : {};
    ['empresas', 'snapshots', 'jornada'].forEach(c => { if (!o[c] || typeof o[c] !== 'object') o[c] = {}; });
    o.podeEditar = !!(ctx.admin || ctx.adminRadar);
    return o;
  },
  radarGravar(ctx, col, id, dados) {
    if (['empresas', 'snapshots', 'jornada'].indexOf(col) < 0 || !id) throw new Error('Caminho inválido.');
    return travar(() => {
      const o = API_FN.radarLer(ctx);
      delete o.podeEditar;
      const existe = !!o[col][id];
      if (!ctx.admin && !ctx.adminRadar && !(col === 'jornada' && !existe && dados)) throw new Error('Só a coordenação altera o radar. Você pode registrar observações da jornada.');
      const antes = o[col][id];
      if (dados == null) delete o[col][id];
      else o[col][id] = Object.assign(col === 'jornada' && !existe ? { por: ctx.u.nome || ctx.u.login } : {}, dados);
      o.alteradoEm = agora();
      // o que o time muda aqui fica marcado até a Agenda da coordenação trazer para ela (vistoEm em radarImportar)
      if (!o.edicoes || typeof o.edicoes !== 'object') o.edicoes = {};
      o.edicoes[col + '/' + id] = o.alteradoEm;
      log(ctx, dados == null ? 'radar: tirou' : antes ? 'radar: editou' : 'radar: incluiu', col + '/' + id);
      gravarLinha('radar', 'radar', ['radar', JSON.stringify(o), o.alteradoEm]);
      return true;
    });
  },
  radarImportar(ctx, vindo) {
    soAdmin(ctx);
    vindo = vindo || {};
    return travar(() => {
      const o = API_FN.radarLer(ctx);
      delete o.podeEditar;
      // um aparelho com a Agenda desatualizada não sobrescreve dados mais novos
      const em = String(vindo.alteradoEm || '');
      if (em && o.agendaAlteradoEm && em < o.agendaAlteradoEm) return { atualizados: 0, antigo: true };
      const visto = String(vindo.vistoEm || ''), ed = o.edicoes || {};
      let n = 0, pendentes = 0;
      ['empresas', 'snapshots', 'jornada'].forEach(c => {
        Object.keys(vindo[c] || {}).forEach(id => {
          if (ed[c + '/' + id] && ed[c + '/' + id] > visto) { pendentes++; return; } // o time mudou depois: não sobrescreve
          const novo = JSON.stringify(vindo[c][id]);
          if (JSON.stringify(o[c][id]) !== novo) { o[c][id] = JSON.parse(novo); n++; }
        });
      });
      if (em) o.agendaAlteradoEm = em;
      if (n) { o.alteradoEm = agora(); o.daAgendaEm = agora(); gravarLinha('radar', 'radar', ['radar', JSON.stringify(o), o.alteradoEm]); }
      return { atualizados: n, pendentes };
    });
  },

  /* configurar */
  configLer(ctx) {
    soAdmin(ctx);
    const k = chaveIA();
    return { ia: k ? (/^sk-ant-/.test(k) ? 'Claude' : 'Gemini') + ' · termina em ' + k.slice(-4) : '' };
  },
  configChave(ctx, chave) {
    soAdmin(ctx);
    chave = String(chave || '').trim();
    if (chave && !/^(AIza[0-9A-Za-z_\-]{30,}|AQ\.[0-9A-Za-z_\-.]{20,}|sk-ant-[0-9A-Za-z_\-]{20,})$/.test(chave)) throw new Error('Essa chave não parece do Gemini (AIza… ou AQ.…) nem do Claude (sk-ant-…).');
    const props = PropertiesService.getScriptProperties();
    if (chave) props.setProperty('IA_CHAVE', chave); else props.deleteProperty('IA_CHAVE');
    props.deleteProperty('IA_MODELO');
    log(ctx, 'chave IA', chave ? 'trocada' : 'removida');
    return API_FN.configLer(ctx);
  }
};

/* Proteção: se a planilha registrada não abrir, tenta 3 vezes e PARA. Nunca cria outra vazia no lugar. */
function abrirSegura_(id) {
  for (var t = 0; t < 3; t++) {
    try { return SpreadsheetApp.openById(id); } catch (_) { if (t < 2) Utilities.sleep(800 * (t + 1)); }
  }
  return null;
}
