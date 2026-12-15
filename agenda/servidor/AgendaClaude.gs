/**
 * AGENDA COORDENAÇÃO · conexão com o Claude (conector personalizado)
 *
 * Arquivo à parte, para colar no projeto do Apps Script "Saint Center", DEPOIS de Agenda.gs.
 * Não muda nada do que já existe: só responde quando o endereço tem ?mcp=1&chave=...
 * Sem a chave certa, nada é lido nem gravado.
 *
 * O que o Claude pode fazer na agenda:
 *   - ver e buscar itens (tarefas, reuniões, compromissos, objetivos, planos de ação) e projetos
 *   - criar itens novos
 *   - mudar título, data, horário, prioridade, pessoa, notas, projeto e pauta de um item
 *   - marcar tarefa, compromisso ou plano como feito
 * O que o Claude NÃO pode:
 *   - abrir o Cofre, o 1:1, o time, as entradas coladas ou os anexos
 *   - concluir reunião (só a Karine conclui, pelo botão "Reunião concluída")
 *   - mudar reunião concluída (fica só para leitura)
 *   - mudar data ou horário de reunião que já aconteceu
 *   - excluir itens
 *
 * Como ligar (uma vez só):
 *   1. Cole este arquivo no projeto "Saint Center" (Arquivo + > Script, nome AgendaClaude).
 *   2. Selecione a função  criarChaveClaude  lá em cima e clique em Executar.
 *      O registro de execução mostra o endereço do conector. Ele é secreto: não mande por mensagem.
 *   3. Implantar > Gerenciar implantações > editar a implantação atual > Nova versão > Implantar.
 *   4. No app do Claude: Ajustes > Conectores > Adicionar conector personalizado > cole o endereço.
 * Para desligar a qualquer hora: execute  revogarChaveClaude  (o endereço antigo para de funcionar na hora).
 */

var CLAUDE_LOGIN = 'karine';          // dona da agenda que o Claude enxerga
var CLAUDE_FUSO = 'America/Sao_Paulo';
var CLAUDE_TIPOS = { tarefa: 'Tarefa', reuniao: 'Reunião', compromisso: 'Compromisso', objetivo: 'Objetivo', plano: 'Plano de ação' };
var CLAUDE_PRIOS = ['diretoria', 'alta', 'media', 'baixa'];
var CLAUDE_RECS = ['', 'diaria', 'semanal', 'mensal'];
var CLAUDE_VERSOES = ['2025-06-18', '2025-03-26', '2024-11-05'];

var doPostAntesClaude_ = doPost;
var doGetAntesClaude_ = doGet;

doPost = function (e) {
  if (!claudeEhMcp_(e)) return doPostAntesClaude_(e);
  if (!claudeChaveOk_(e)) return claudeJson_({ jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Acesso negado.' } });
  var corpo;
  try { corpo = JSON.parse((e && e.postData && e.postData.contents) || ''); }
  catch (_) { return claudeJson_({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido.' } }); }
  if (Array.isArray(corpo)) {
    var res = corpo.map(claudeRpc_).filter(function (r) { return r; });
    return res.length ? claudeJson_(res) : ContentService.createTextOutput('');
  }
  var r = claudeRpc_(corpo);
  return r ? claudeJson_(r) : ContentService.createTextOutput('');
};

doGet = function (e) {
  if (!claudeEhMcp_(e)) return doGetAntesClaude_(e);
  return claudeJson_({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Use POST.' } });
};

function claudeEhMcp_(e) { return !!(e && e.parameter && e.parameter.mcp); }

function claudeChaveOk_(e) {
  var certa = PropertiesService.getScriptProperties().getProperty('CLAUDE_CHAVE') || '';
  var veio = String((e && e.parameter && e.parameter.chave) || '');
  if (certa.length < 40 || veio.length !== certa.length) return false;
  var dif = 0;
  for (var i = 0; i < certa.length; i++) dif |= certa.charCodeAt(i) ^ veio.charCodeAt(i);
  return dif === 0;
}

function claudeJson_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- protocolo MCP (JSON-RPC) ---------------- */
function claudeRpc_(m) {
  if (!m || typeof m !== 'object') return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Pedido inválido.' } };
  var temId = m.id !== undefined && m.id !== null;
  if (!temId) return null; // notificações (ex.: notifications/initialized) não têm resposta
  try {
    var p = m.params || {};
    if (m.method === 'initialize') {
      var v = CLAUDE_VERSOES.indexOf(p.protocolVersion) >= 0 ? p.protocolVersion : CLAUDE_VERSOES[0];
      return { jsonrpc: '2.0', id: m.id, result: {
        protocolVersion: v,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'agenda-coordenacao', title: 'Agenda Coordenação', version: '1.0.0' },
        instructions: 'Agenda Coordenação da Karine (Saint Germain). Datas no formato AAAA-MM-DD e horários HH:MM, no horário de Brasília. ' +
          'Antes de mudar um item, ache o id com agenda_listar. Para remarcar, use agenda_alterar no item existente, nunca crie outro. ' +
          'Reunião concluída é só leitura, reunião que já aconteceu não muda de data nem de horário, e só a Karine conclui reunião.'
      } };
    }
    if (m.method === 'ping') return { jsonrpc: '2.0', id: m.id, result: {} };
    if (m.method === 'tools/list') return { jsonrpc: '2.0', id: m.id, result: { tools: claudeFerramentas_() } };
    if (m.method === 'tools/call') {
      var fn = CLAUDE_ACOES_[p.name];
      if (!fn) return { jsonrpc: '2.0', id: m.id, error: { code: -32602, message: 'Ferramenta desconhecida: ' + p.name } };
      try {
        var out = fn(p.arguments || {});
        return { jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: JSON.stringify(out) }], structuredContent: out } };
      } catch (err) {
        return { jsonrpc: '2.0', id: m.id, result: { isError: true, content: [{ type: 'text', text: String((err && err.message) || err) }] } };
      }
    }
    return { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Método não suportado: ' + m.method } };
  } catch (err) {
    return { jsonrpc: '2.0', id: m.id, error: { code: -32603, message: String((err && err.message) || err) } };
  }
}

function claudeFerramentas_() {
  var tipos = Object.keys(CLAUDE_TIPOS);
  var campos = {
    titulo: { type: 'string' },
    data: { type: 'string', description: 'AAAA-MM-DD. Vazio tira a data.' },
    hora: { type: 'string', description: 'HH:MM (24h). Vazio tira o horário.' },
    prioridade: { type: 'string', enum: CLAUDE_PRIOS },
    pessoa: { type: 'string', description: 'Com quem ou responsável.' },
    notas: { type: 'string' },
    repetir: { type: 'string', enum: CLAUDE_RECS, description: 'diaria = todo dia útil.' },
    projeto_id: { type: 'string', description: 'Id de agenda_projetos. Vazio tira do projeto.' },
    objetivo_id: { type: 'string', description: 'Só para plano de ação: id do objetivo a que pertence.' },
    pauta: { type: 'array', items: { type: 'string' }, description: 'Só reunião: tópicos da pauta (problemas a tratar). Substitui a pauta inteira.' }
  };
  function so(lista) { var o = {}; lista.forEach(function (k) { o[k] = campos[k]; }); return o; }
  var editaveis = ['titulo', 'data', 'hora', 'prioridade', 'pessoa', 'notas', 'repetir', 'projeto_id', 'objetivo_id', 'pauta'];
  var criar = so(editaveis); criar.tipo = { type: 'string', enum: tipos };
  var alterar = so(editaveis); alterar.id = { type: 'string' };
  return [
    { name: 'agenda_listar', title: 'Listar itens da agenda',
      description: 'Lista itens da Agenda Coordenação (tarefas, reuniões, compromissos, objetivos, planos de ação). Sem filtros, traz os abertos de hoje em diante e os atrasados.',
      annotations: { readOnlyHint: true },
      inputSchema: { type: 'object', properties: {
        de: { type: 'string', description: 'AAAA-MM-DD' }, ate: { type: 'string', description: 'AAAA-MM-DD' },
        tipo: { type: 'string', enum: tipos }, busca: { type: 'string', description: 'Palavra no título, pessoa ou notas.' },
        incluir_feitos: { type: 'boolean' }, limite: { type: 'integer', minimum: 1, maximum: 200 } } } },
    { name: 'agenda_ver', title: 'Ver um item', description: 'Mostra um item inteiro: notas, pauta, anotações e resumo da reunião, passos e projeto.',
      annotations: { readOnlyHint: true },
      inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
    { name: 'agenda_projetos', title: 'Listar projetos', description: 'Lista os projetos da agenda (id e nome), para vincular itens.',
      annotations: { readOnlyHint: true }, inputSchema: { type: 'object', properties: {} } },
    { name: 'agenda_criar', title: 'Criar item', description: 'Cria um item novo na agenda.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: { type: 'object', properties: criar, required: ['tipo', 'titulo'] } },
    { name: 'agenda_alterar', title: 'Alterar item', description: 'Muda campos de um item que já existe (remarcar, renomear, mudar prioridade, pauta...). Só os campos enviados mudam.',
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
      inputSchema: { type: 'object', properties: alterar, required: ['id'] } },
    { name: 'agenda_marcar_feito', title: 'Marcar como feito', description: 'Marca tarefa, compromisso, objetivo ou plano como feito (ou reabre com feito=false). Item que repete ganha a próxima data. Não serve para reunião.',
      annotations: { readOnlyHint: false, destructiveHint: false },
      inputSchema: { type: 'object', properties: { id: { type: 'string' }, feito: { type: 'boolean' } }, required: ['id'] } }
  ];
}

var CLAUDE_ACOES_ = {
  agenda_listar: function (a) {
    var db = claudeLer_().db, hoje = claudeHoje_();
    var de = claudeData_(a.de, 'de', true), ate = claudeData_(a.ate, 'ate', true);
    var busca = claudeNorm_(a.busca), lim = Math.min(Math.max(Number(a.limite) || 60, 1), 200);
    if (a.tipo && !CLAUDE_TIPOS[a.tipo]) throw new Error('Tipo inválido.');
    var lista = db.itens.filter(function (it) {
      if (!it || !it.id) return false;
      if (a.tipo && it.tipo !== a.tipo) return false;
      if (!a.incluir_feitos && (it.feito || it.concluida)) return false;
      if (busca && claudeNorm_([it.titulo, it.pessoa, it.notas].join(' ')).indexOf(busca) < 0) return false;
      if (de || ate) {
        if (!it.data) return false;
        if (de && it.data < de) return false;
        if (ate && it.data > ate) return false;
      } else if (!busca && it.data && it.data < hoje && (it.feito || it.concluida)) return false;
      return true;
    }).sort(function (x, y) {
      return String(x.data || '9999').localeCompare(String(y.data || '9999')) || String(x.hora || '99').localeCompare(String(y.hora || '99'));
    });
    var proj = claudeProjetos_(db);
    return { hoje: hoje, total: lista.length, itens: lista.slice(0, lim).map(function (it) { return claudeResumo_(it, proj); }) };
  },

  agenda_ver: function (a) {
    var db = claudeLer_().db, it = claudeAchar_(db, a.id), proj = claudeProjetos_(db);
    var o = claudeResumo_(it, proj);
    o.notas = String(it.notas || '');
    o.passos = (it.sub || []).map(function (s) { return { texto: s.t, ok: !!s.ok }; });
    if (it.paiId) { var pai = db.itens.filter(function (x) { return x.id === it.paiId; })[0]; o.objetivo = pai ? { id: pai.id, titulo: pai.titulo } : null; }
    if (it.tipo === 'reuniao') {
      o.pauta = (it.pauta || []).map(function (t) { return { texto: t.t, ok: !!t.ok }; });
      o.anotacoes = String(it.anotacoes || '');
      o.resumo = String(it.resumo || '');
      o.concluida = !!it.concluida;
    }
    o.anexos = (it.anexos || []).map(function (x) { return x && (x.nome || x.id); }).filter(Boolean);
    o.criado_em = it.criadoEm || '';
    return o;
  },

  agenda_projetos: function () {
    var db = claudeLer_().db;
    return { projetos: (Array.isArray(db.projetos) ? db.projetos : []).filter(function (p) { return p && p.id && p.ativo !== false; })
      .map(function (p) { return { id: p.id, nome: p.nome, descricao: p.descricao || '' }; }) };
  },

  agenda_criar: function (a) {
    if (!CLAUDE_TIPOS[a.tipo]) throw new Error('Tipo inválido. Use: ' + Object.keys(CLAUDE_TIPOS).join(', ') + '.');
    var titulo = String(a.titulo || '').trim();
    if (!titulo) throw new Error('Falta o título.');
    var criado = null;
    claudeGravar_(function (db) {
      var it = { id: claudeUid_(), tipo: a.tipo, titulo: titulo, data: '', hora: '', prioridade: a.tipo === 'objetivo' ? 'alta' : 'media',
        pessoa: '', notas: '', rec: '', sub: [], paiId: '', feito: false, feitoEm: '', criadoEm: new Date().toISOString(), origem: 'claude' };
      if (a.tipo === 'reuniao') { it.pauta = []; it.anotacoes = ''; }
      claudeAplicar_(db, it, a, true);
      db.itens.push(it);
      criado = claudeResumo_(it, claudeProjetos_(db));
    });
    return { ok: true, item: criado };
  },

  agenda_alterar: function (a) {
    var mudou = null;
    claudeGravar_(function (db) {
      var it = claudeAchar_(db, a.id);
      if (it.tipo === 'reuniao' && it.concluida) throw new Error('Essa reunião já foi concluída e está só para leitura.');
      claudeAplicar_(db, it, a, false);
      it.alteradoEm = new Date().toISOString();
      mudou = claudeResumo_(it, claudeProjetos_(db));
    });
    return { ok: true, item: mudou };
  },

  agenda_marcar_feito: function (a) {
    var feito = a.feito === undefined ? true : !!a.feito, res = null;
    claudeGravar_(function (db) {
      var it = claudeAchar_(db, a.id);
      if (it.tipo === 'reuniao') throw new Error('Reunião só a Karine conclui, pelo botão "Reunião concluída".');
      it.feito = feito;
      it.feitoEm = feito ? new Date().toISOString() : '';
      res = { ok: true, id: it.id, feito: feito };
      if (feito && it.rec && it.data) {
        var prox = claudeProxima_(it.data, it.rec);
        var novo = JSON.parse(JSON.stringify(it));
        novo.id = claudeUid_(); novo.data = prox; novo.feito = false; novo.feitoEm = ''; novo.criadoEm = new Date().toISOString();
        novo.sub = (it.sub || []).map(function (s) { return { t: s.t, ok: false }; });
        it.rec = '';
        db.itens.push(novo);
        res.proxima = { id: novo.id, data: prox };
      }
    });
    return res;
  }
};

/* ---------------- leitura e gravação (mesma planilha e mesmo controle de conflito do app) ---------------- */
function claudeDona_() {
  var p = pessoas_().filter(function (x) { return x.login === CLAUDE_LOGIN; })[0];
  if (!p || !p.ativo) throw new Error('Acesso desativado.');
  return p;
}

function claudeLer_() {
  var r = agendaLer_(claudeDona_());
  var db = r.dados ? JSON.parse(r.dados) : null;
  if (!db || !Array.isArray(db.itens)) throw new Error('A agenda ainda não foi sincronizada com o servidor. Abra a agenda no Saint Center uma vez.');
  return { db: db, em: r.em };
}

function claudeGravar_(mudar) {
  var dona = claudeDona_();
  for (var t = 0; t < 4; t++) {
    var l = claudeLer_();
    mudar(l.db);
    var r = agendaSalvar_(dona, JSON.stringify(l.db), l.em);
    if (!r.conflito) return r;
    Utilities.sleep(300);
  }
  throw new Error('A agenda está sendo salva em outro aparelho agora. Tente de novo em alguns segundos.');
}

/* ---------------- regras dos campos ---------------- */
function claudeAplicar_(db, it, a, novo) {
  var tem = function (k) { return Object.prototype.hasOwnProperty.call(a, k) && a[k] !== undefined && a[k] !== null; };
  var mudaQuando = tem('data') || tem('hora');
  if (!novo && mudaQuando && it.tipo === 'reuniao' && claudeJaPassou_(it)) {
    var dataIgual = !tem('data') || String(a.data) === String(it.data || '');
    var horaIgual = !tem('hora') || String(a.hora) === String(it.hora || '');
    if (!(dataIgual && horaIgual)) throw new Error('Essa reunião já aconteceu: data e horário ficam travados.');
  }
  if (tem('titulo')) { var t = String(a.titulo).trim(); if (!t) throw new Error('O título não pode ficar vazio.'); it.titulo = t.slice(0, 300); }
  if (tem('data')) it.data = claudeData_(a.data, 'data', true);
  if (tem('hora')) it.hora = claudeHora_(a.hora);
  if (tem('prioridade')) { if (CLAUDE_PRIOS.indexOf(a.prioridade) < 0) throw new Error('Prioridade inválida.'); it.prioridade = a.prioridade; }
  if (tem('pessoa')) it.pessoa = String(a.pessoa).trim().slice(0, 200);
  if (tem('notas')) it.notas = String(a.notas).slice(0, 20000);
  if (tem('repetir')) { if (CLAUDE_RECS.indexOf(a.repetir) < 0) throw new Error('Repetição inválida.'); it.rec = a.repetir; }
  if (tem('projeto_id')) {
    var pid = String(a.projeto_id);
    if (pid && !claudeProjetos_(db)[pid]) throw new Error('Projeto não encontrado. Veja os ids em agenda_projetos.');
    if (pid) it.projetoId = pid; else delete it.projetoId;
  }
  if (tem('objetivo_id')) {
    var oid = String(a.objetivo_id);
    if (oid) {
      if (it.tipo !== 'plano') throw new Error('Só plano de ação fica dentro de um objetivo.');
      var obj = db.itens.filter(function (x) { return x.id === oid && x.tipo === 'objetivo'; })[0];
      if (!obj) throw new Error('Objetivo não encontrado.');
    }
    it.paiId = oid;
  }
  if (tem('pauta')) {
    if (it.tipo !== 'reuniao') throw new Error('Pauta é só para reunião.');
    if (!Array.isArray(a.pauta)) throw new Error('A pauta precisa ser uma lista de tópicos.');
    var antes = {};
    (it.pauta || []).forEach(function (x) { antes[claudeNorm_(x.t)] = x; });
    it.pauta = a.pauta.map(function (s) { return String(s || '').trim(); }).filter(Boolean).map(function (s) {
      var velho = antes[claudeNorm_(s)];
      return velho ? velho : { t: s, ok: false, enc: it.id };
    });
  }
}

function claudeAchar_(db, id) {
  id = String(id || '');
  var it = db.itens.filter(function (x) { return x && x.id === id; })[0];
  if (!it) throw new Error('Item não encontrado: ' + id);
  return it;
}

function claudeProjetos_(db) {
  var m = {};
  (Array.isArray(db.projetos) ? db.projetos : []).forEach(function (p) { if (p && p.id) m[p.id] = p.nome || ''; });
  return m;
}

function claudeResumo_(it, proj) {
  var o = { id: it.id, tipo: it.tipo, tipo_nome: CLAUDE_TIPOS[it.tipo] || it.tipo, titulo: it.titulo || '', data: it.data || '', hora: it.hora || '',
    prioridade: it.prioridade || '', pessoa: it.pessoa || '', feito: !!it.feito, repetir: it.rec || '' };
  if (it.tipo === 'reuniao') o.concluida = !!it.concluida;
  if (it.projetoId) o.projeto = { id: it.projetoId, nome: (proj || {})[it.projetoId] || '' };
  if (it.paiId) o.objetivo_id = it.paiId;
  if (it.notas) o.notas_inicio = String(it.notas).slice(0, 200);
  return o;
}

function claudeJaPassou_(it) {
  if (!it.data) return false;
  var agora = Utilities.formatDate(new Date(), CLAUDE_FUSO, 'yyyy-MM-dd HH:mm');
  return (it.data + ' ' + (it.hora || '23:59')) < agora;
}

function claudeHoje_() { return Utilities.formatDate(new Date(), CLAUDE_FUSO, 'yyyy-MM-dd'); }

function claudeData_(v, nome, vazioOk) {
  v = String(v === undefined || v === null ? '' : v).trim();
  if (!v) { if (vazioOk) return ''; throw new Error('Falta ' + nome + '.'); }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error('Data inválida em ' + nome + ': use AAAA-MM-DD.');
  var p = v.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2]);
  if (d.getFullYear() !== p[0] || d.getMonth() !== p[1] - 1 || d.getDate() !== p[2]) throw new Error('Data inexistente: ' + v);
  return v;
}

function claudeHora_(v) {
  v = String(v || '').trim();
  if (!v) return '';
  var m = /^(\d{1,2}):(\d{2})$/.exec(v);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error('Horário inválido: use HH:MM.');
  return ('0' + m[1]).slice(-2) + ':' + m[2];
}

function claudeProxima_(data, rec) {
  var p = data.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2]);
  if (rec === 'diaria') { do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0 || d.getDay() === 6); }
  else if (rec === 'semanal') d.setDate(d.getDate() + 7);
  else if (rec === 'mensal') d = new Date(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}

function claudeUid_() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function claudeNorm_(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }

/* ---------------- liga e desliga (rodar no editor) ---------------- */
function criarChaveClaude() {
  var chave = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('CLAUDE_CHAVE', chave);
  var url = String(ScriptApp.getService().getUrl() || '');
  if (!/\/exec$/.test(url)) url = '(cole aqui o link do Saint Center que termina em /exec)';
  Logger.log('Endereço do conector (secreto, não mande por mensagem):\n' + url + '?mcp=1&chave=' + chave);
}

function revogarChaveClaude() {
  PropertiesService.getScriptProperties().deleteProperty('CLAUDE_CHAVE');
  Logger.log('Conexão com o Claude desligada.');
}
