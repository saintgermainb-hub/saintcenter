const BASE = 'https://saintgermain.desk.avantt.ia.br';
const PAINEL = 'https://saintgermainb-hub.github.io/saintcenter/tv/';

async function pagina(caminho) {
  const r = await fetch(BASE + caminho, { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(40000) });
  if (r.status === 401 || r.status === 403) throw new Error('login');
  if (!r.ok) throw new Error('rede');
  if (new URL(r.url).pathname !== new URL(BASE + caminho).pathname) throw new Error('login');
  return r.text();
}

chrome.runtime.onMessage.addListener((m, quem, responder) => {
  if (m !== 'buscar') return;
  Promise.all([pagina('/relatorios/visao-geral'), pagina('/relatorios/individual?p=hoje')])
    .then(([geral, agentes]) => responder({ geral, agentes }), e => responder({ erro: e.message === 'login' ? 'login' : 'rede' }));
  return true;
});

chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: PAINEL }));
