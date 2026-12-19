// Os números vêm da extensão "Conector" (pasta conector/), que lê o AvantDesk com o login deste navegador.
// Também aceita os números da própria página do AvantDesk, quando o painel está aberto dentro dela.
const DESK = 'https://saintgermain.desk.avantt.ia.br';
const META_PADRAO = 600;
const INTERVALO = 60000;

const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('pt-BR');

const lerLocal = k => { try { return localStorage.getItem(k); } catch (_) { return null; } };

let pedido = 0;
function buscar() {
  return new Promise((ok, erro) => {
    const id = ++pedido;
    let t = setTimeout(() => fim(erro, 'conector'), 3000);
    function fim(f, v) { clearTimeout(t); removeEventListener('message', ouvir); f(f === erro ? new Error(v) : v); }
    function ouvir(e) {
      const m = e.data;
      const confiavel = e.source === window || (e.source === parent && e.origin === DESK);
      if (!confiavel || !m || m.id !== id) return;
      if (m.sgtv === 'recebido') { clearTimeout(t); t = setTimeout(() => fim(erro, 'rede'), 50000); }
      if (m.sgtv === 'dados') m.erro ? fim(erro, m.erro) : fim(ok, m.dados);
    }
    addEventListener('message', ouvir);
    postMessage({ sgtv: 'pedir', id }, location.origin);
    if (parent !== window && location.ancestorOrigins?.[0] === DESK) parent.postMessage({ sgtv: 'pedir', id }, DESK);
  });
}

let dados = null, ultima = null;
let meta = Number(lerLocal('tv-meta')) || META_PADRAO;
const hoje = () => new Date().toLocaleDateString('sv-SE');

function desenharMeta() {
  $('metaVal').textContent = fmt(meta);
  $('metaVelha').hidden = lerLocal('tv-meta-dia') === hoje();
  if (!dados) return;
  const falta = meta - dados.time, ok = falta <= 0;
  $('metaBox').classList.toggle('batida', ok);
  $('falta').textContent = ok ? (falta ? '+' + fmt(-falta) : fmt(dados.time)) : fmt(falta);
  $('faltaTxt').textContent = ok ? (falta ? 'acima da meta' : 'Meta batida!') : (falta === 1 ? 'falta para a meta' : 'faltam para a meta');
  $('barra').style.width = Math.min(100, dados.time / meta * 100) + '%';
  $('feitos').textContent = fmt(dados.time) + ' resolvidos';
  $('pct').textContent = Math.floor(dados.time / meta * 100) + '%';
}

function desenhar() {
  $('criados').textContent = fmt(dados.criados);
  $('resolvidos').textContent = fmt(dados.time);
  $('resolvidosSub').textContent = `+ ${fmt(dados.regua)} encerrados pela régua`;
  $('atendidos').textContent = fmt(dados.atendidos);
  $('atendidosSub').textContent = `+ ${fmt(dados.semResolver)} respondidos sem resolver`;
  $('abertos').textContent = fmt(dados.abertos);
  $('abertosSub').textContent = `${fmt(dados.aguardando)} aguardando o time`;
  $('top').replaceChildren(...dados.top.map((p, i) => {
    const tr = document.createElement('tr');
    [i + 1, p.nome, fmt(p.resolvidos), fmt(p.atendidos), p.pendentes == null ? '–' : fmt(p.pendentes)].forEach(v => { tr.insertCell().textContent = v; });
    return tr;
  }));
  if (!dados.top.length) {
    const td = $('top').insertRow().insertCell(); td.colSpan = 5; td.className = 'vazio'; td.textContent = 'Ninguém resolveu tickets hoje ainda.';
  }
  desenharMeta();
}

const ERROS = {
  conector: 'O conector parou de responder. Recarregue a página.',
  login: 'Entre no AvantDesk neste navegador para o painel voltar a atualizar.',
  layout: 'O AvantDesk mudou a tela de relatórios e o painel não conseguiu ler os números.',
  rede: 'Sem resposta do AvantDesk. Tentando de novo em 1 minuto.'
};

async function atualizar() {
  try {
    dados = await buscar();
    $('aviso').hidden = true;
    ultima = new Date();
    desenhar();
    document.querySelector('footer').className = '';
    $('status').textContent = `Atualizado às ${ultima.toLocaleTimeString('pt-BR')}. Atualiza a cada minuto.`;
  } catch (e) {
    if (e.message === 'conector' && !ultima) $('aviso').hidden = false;
    document.querySelector('footer').className = 'erro';
    $('status').textContent = (ERROS[e.message] || ERROS.rede) + (ultima ? ` Números de ${ultima.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` : '');
  }
  setTimeout(atualizar, INTERVALO);
}

function relogio() {
  const d = new Date();
  $('hora').textContent = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  $('data').textContent = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
}

$('metaBtn').onclick = () => { $('metaLinha').hidden = true; $('metaForm').hidden = false; $('metaIn').value = meta; $('metaIn').select(); };
const fechar = () => { $('metaLinha').hidden = false; $('metaForm').hidden = true; };
$('metaForm').onsubmit = e => { e.preventDefault(); meta = Number($('metaIn').value); try { localStorage.setItem('tv-meta', meta); localStorage.setItem('tv-meta-dia', hoje()); } catch (_) {} fechar(); desenharMeta(); };
$('metaIn').onkeydown = e => { if (e.key === 'Escape') fechar(); };
$('cheia').onclick = () => document.documentElement.requestFullscreen();

// Impede a TV de apagar a tela enquanto o painel está aberto.
const acordado = () => navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden) acordado(); });

acordado(); relogio(); setInterval(relogio, 1000); desenharMeta(); atualizar();
$('favorito').onclick = e => { e.preventDefault(); $('favAviso').textContent = 'Não é para clicar aqui: arraste o botão até a barra de favoritos.'; };
